"""Verdict rules and calibrated percentages for the ck_r2 checker model (round 2, trained from the clean base).

Same structure as checker_pv23, with its own cut-offs, mixed-rule weights and calibration, all fitted on practice
documents only and then tested once (checker_r2_weights.json). Do not change a number without re-running that test.
"""

import json
import math
from pathlib import Path

from app.services.checker_pv23 import _logit, _rule_features, _windows_disagree

MODEL_PREFIX = "ck_r2"
_WEIGHTS = json.loads(Path(__file__).with_name("checker_r2_weights.json").read_text())
_RULE = _WEIGHTS["mixed_rule"]
_CAL = _WEIGHTS["calibration"]
_CUTS = _WEIGHTS["cuts"]

SCORE_AI = _CUTS["AI"]                    # score (1 - P(human)) above this: "AI"
SCORE_LIKELY_AI = _CUTS["LIKELY_AI"]      # above this: "likely AI"
SCORE_HUMAN = _CUTS["HUMAN"]              # at or below: "human"
SCORE_LIKELY_HUMAN = _CUTS["LIKELY_HUMAN"]
MIXED_P = 0.5
UNSURE_AI_FROM = 0.95
UNSURE_TO_MIXED = 0.5
# Sentence colours as shown to the user. Fitted on practice sentences: about 2% of AI sentences are coloured green
# and about 1.5% of human sentences red.
SENTENCE_HUMAN_MAX = 0.08
SENTENCE_AI_MIN = 0.96
# The calibration was fitted counting sentences at these cuts; they are separate from the colours on purpose.
CALIBRATION_HUMAN_MAX = 0.09
CALIBRATION_AI_MIN = 0.99


def _rule_score(p: dict, sp: list[float]) -> float | None:
    features = _rule_features(p, sp)
    if features is None:
        return None
    return sum((x - m) / s * w for x, m, s, w in zip(features, _RULE["mu"], _RULE["sd"], _RULE["w"], strict=True))


def _shares(score: float, p: dict, sp: list[float], rule: float | None, kind: str) -> dict:
    """Calibrated chance that the whole text is human, mixed or AI."""
    count = max(len(sp), 1)
    ai_share = sum(v >= CALIBRATION_AI_MIN for v in sp) / count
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
    if level == "unsure" and shares["mixed"] >= UNSURE_TO_MIXED:
        level = "mixed"
    lean = None
    if level == "mixed":
        lean = "ai" if shares["ai"] >= shares["human"] else "human"
    elif level == "unsure":
        ai_on_top = shares["ai"] > max(shares["human"], shares["mixed"])
        lean = "ai" if ai_on_top and score > UNSURE_AI_FROM else "human"
    return level, lean, shares
