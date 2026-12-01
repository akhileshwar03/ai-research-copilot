import { SENTENCE_LABELS, TONE_COLOR, splitPercents, type Tone } from "@/features/checker/verdict";
import type { SentenceScore } from "@/services/api/checker-api";

const ORDER: Tone[] = ["human", "unsure", "ai"];

/** How the sentences read, as counts: "5 human, 3 unsure, 0 AI". Sentence labels come from a separate sentence
 *  model, so these counts can differ from the whole-text verdict above; both are shown on purpose. */
export function SentenceSummary({ sentences, showShare = false }: { sentences: SentenceScore[]; showShare?: boolean }) {
  const counts: Record<Tone, number> = { human: 0, unsure: 0, ai: 0 };
  sentences.forEach((s) => {
    counts[s.label] += 1;
  });
  const total = sentences.length;
  if (total === 0) return null;

  const name = (t: Tone) => (t === "ai" ? "AI" : SENTENCE_LABELS[t].name.toLowerCase());
  const [human, unsure, ai] = splitPercents(counts.human / total, counts.unsure / total, counts.ai / total);
  const percent: Record<Tone, number> = { human, unsure, ai };
  const summary = ORDER.map((t) => `${showShare ? `${percent[t]}% ` : ""}${counts[t]} ${name(t)}`).join(", ");

  return (
    <section aria-labelledby="sentence-summary-title" className="space-y-2">
      <h3 id="sentence-summary-title" className="text-[13px] font-medium text-zinc-400">
        {showShare ? `Share of ${total} ` : `How the ${total} `}
        {total === 1 ? "sentence" : "sentences"}
        {showShare ? "" : total === 1 ? " reads" : " read"}
      </h3>
      <div
        role="img"
        aria-label={summary}
        className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--surface-3)]"
      >
        {ORDER.map(
          (t) =>
            counts[t] > 0 && (
              <div key={t} className="h-full" style={{ width: `${(counts[t] / total) * 100}%`, backgroundColor: TONE_COLOR[t].fill }} />
            ),
        )}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-zinc-300">
        {ORDER.map((t) => (
          <li key={t} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: TONE_COLOR[t].fill }} aria-hidden />
            <span className="font-data font-semibold text-[var(--text-primary)]">{showShare ? `${percent[t]}%` : counts[t]}</span>
            <span>
              {name(t)}
              {showShare ? ` (${counts[t]})` : ""}
            </span>
          </li>
        ))}
      </ul>
      {showShare && (
        <p className="text-[12px] leading-relaxed text-zinc-400">
          Counted sentence by sentence, so it can differ from the confidence figures above. Single sentences are judged less reliably than the whole text.
        </p>
      )}
    </section>
  );
}
