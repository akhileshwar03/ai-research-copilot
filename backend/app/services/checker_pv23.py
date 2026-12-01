"""Verdict rules and calibrated percentages for the pv23 checker model.

Everything here was fitted on practice documents only and then tested once. The weights are in
checker_pv23_weights.json. Do not change a number without re-running that test.
"""

import json
import math
from pathlib import Path

MODEL_PREFIX = "ck_pv23"
SCORE_AI = 0.9998         # score (1 - P(human)) above this: "AI"
SCORE_LIKELY_AI = 0.9996  # above this: "likely AI"
SCORE_HUMAN = 0.02        # at or below: "human"
SCORE_LIKELY_HUMAN = 0.50
MIXED_P = 0.5
UNSURE_AI_FROM = 0.95
# An "unsure" whose calibrated chance of a mix is at least this is called "mixed".
UNSURE_TO_MIXED = 0.5
# Sentence colours, as shown to the user. Green up to 0.2: plainly human prose often scores 0.1-0.2 per sentence, and
# on practice sentences this colours only about half a point more AI sentences green than 0.09 did.
SENTENCE_HUMAN_MAX = 0.2
SENTENCE_AI_MIN = 0.99
# The calibration was fitted counting "human" sentences at this cut. It is separate from the colours on purpose:
# changing it would change the percentages.
CALIBRATION_HUMAN_MAX = 0.09

_WEIGHTS = json.loads(Path(__file__).with_name("checker_pv23_weights.json").read_text())
_RULE = _WEIGHTS["mixed_rule"]
_CAL = _WEIGHTS["calibration"]


def _logit(p: float) -> float:
    p = min(max(p, 1e-5), 1 - 1e-5)
    return math.log(p / (1 - p))


def _rule_features(p: dict, sp: list[float]) -> list[float] | None:
    """Features of the sentence pattern. The two blocks used by "mixed rule" are one run of sentences against the rest,
    chosen to make the difference in AI likelihood as large as possible. Order matters: it matches the weights."""
    n = len(sp)
    if n < 8:
        return None
    total = [0.0]
    for value in sp:
        total.append(total[-1] + value)
    best = (-math.inf, 0.0, 0.0, 0)
    for i in range(n + 1):
        for j in range(i + 4, min(n, i + n - 4) + 1):
            length, rest = j - i, n - (j - i)
            inside = (total[j] - total[i]) / length
            outside = (total[n] - total[j] + total[i]) / rest
            gain = (inside - outside) * math.sqrt(length * rest) / n
            if gain > best[0]:
                best = (gain, inside, outside, length)
    gain, inside, outside, length = best
    high = sum(v >= 0.97 for v in sp) / n
    low = sum(v <= 0.09 for v in sp) / n
    run = longest = 0
    for value in sp:
        run = run + 1 if value >= 0.97 else 0
        longest = max(longest, run)
    rolling = [sum(sp[i : i + 4]) / 4 for i in range(n - 3)]
    return [
        1.0, gain, inside, outside, inside - outside, length / n, high, low, min(high, low), sum(sp) / n,
        longest / n, min(longest, 10) / 10, max(rolling), min(rolling),
        sum(abs(sp[i + 1] - sp[i]) for i in range(n - 1)) / (n - 1), math.log(n),
        _logit(p["mixed"]) / 5, _logit(p["ai"]) / 5, _logit(p["human"]) / 5,
    ]


def _rule_score(p: dict, sp: list[float]) -> float | None:
    features = _rule_features(p, sp)
    if features is None:
        return None
    return sum((x - m) / s * w for x, m, s, w in zip(features, _RULE["mu"], _RULE["sd"], _RULE["w"], strict=True))


def _windows_disagree(sp: list[float]) -> bool:
    if len(sp) < 20:
        return False
    means = [sum(sp[i : i + 6]) / 6 for i in range(len(sp) - 5)]
    return min(sum(m > 0.8 for m in means), sum(m < 0.2 for m in means)) / len(means) >= 0.4


def _shares(score: float, p: dict, sp: list[float], rule: float | None, kind: str) -> dict:
    """Calibrated chance that the whole text is human, mixed or AI. On held-out texts (human, mixed and AI weighted
    40/20/40) these were within about 2 points of how often each was true."""
    count = max(len(sp), 1)
    ai_share = sum(v >= SENTENCE_AI_MIN for v in sp) / count
    human_share = sum(v <= CALIBRATION_HUMAN_MAX for v in sp) / count
    features = [
        1.0, _logit(p["human"]) / 5, _logit(p["mixed"]) / 5, _logit(p["ai"]) / 5, _logit(score) / 5,
        0.0 if rule is None else max(-15.0, min(15.0, rule)) / 5, float(rule is None), ai_share, human_share,
        sum(sp) / count, min(ai_share, human_share), math.log(count) / 3,
        float(kind == "human"), float(kind == "mixed"), float(kind == "ai"),
    ]
    scaled = [(x - m) / s for x, m, s in zip(features, _CAL["mu"], _CAL["sd"], strict=True)]
    logits = [sum(x * row[k] for x, row in zip(scaled, _CAL["w"], strict=True)) for k in range(3)]
    top = max(logits)
    odds = [math.exp(v - top) for v in logits]
    human, mixed, ai = (v / sum(odds) for v in odds)
    return {"human": human, "mixed": mixed, "ai": ai}


def judge(score: float, p: dict, p_ai_sentences: list[float | None]) -> tuple[str, str | None, dict]:
    """The verdict level, which way "unsure" and "mixed" lean, and the calibrated percentages."""
    sp = [x for x in p_ai_sentences if x is not None]
    rule = _rule_score(p, sp)
    if p["mixed"] >= MIXED_P or _windows_disagree(sp) or (rule is not None and rule > _RULE["th"]):
        level, kind = "mixed", "mixed"
    elif score > SCORE_LIKELY_AI:
        level, kind = ("ai" if score > SCORE_AI else "likely_ai"), "ai"
    elif score <= SCORE_LIKELY_HUMAN:
        level, kind = ("human" if score <= SCORE_HUMAN else "likely_human"), "human"
    else:
        level, kind = "unsure", "unsure"
    shares = _shares(score, p, sp, rule, kind)
    # The percentages stay as calibrated for "unsure": only the verdict changes.
    if level == "unsure" and shares["mixed"] >= UNSURE_TO_MIXED:
        level = "mixed"
    lean = None
    if level == "mixed":
        lean = "ai" if shares["ai"] >= shares["human"] else "human"
    elif level == "unsure":
        # Never say "leans human" beside figures that put more on AI, or the other way round.
        ai_on_top = shares["ai"] > max(shares["human"], shares["mixed"])
        lean = "ai" if ai_on_top and score > UNSURE_AI_FROM else "human"
    return level, lean, shares
