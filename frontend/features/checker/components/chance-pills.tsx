"use client";

import { useState } from "react";

import { AI_DISPLAY_CAP, TONE_COLOR, splitPercents } from "@/features/checker/verdict";

type Name = "AI" | "Mixed" | "Human";

const EXPLAIN: Record<Name, string> = {
  Human: "How confident the model is that the whole text was written by a person.",
  Mixed: "How confident the model is that the text combines human and AI writing, for example AI text a person has edited.",
  AI: "How confident the model is that the whole text was written, or heavily rewritten, by an AI model.",
};

/** The model's three confidences for the whole text as three pills. The most likely one is outlined and bold, the
 *  others are muted, and each opens to say what its number means. Calibrated figures, held at the display cap. */
export function ChancePills({ human, mixed, ai }: { human: number; mixed: number; ai: number }) {
  const [open, setOpen] = useState<Name | null>(null);
  const [humanPct, mixedPct, aiPct] = splitPercents(human, mixed, ai);
  const pills: { name: Name; pct: number; fill: string }[] = [
    { name: "AI", pct: aiPct, fill: TONE_COLOR.ai.fill },
    { name: "Mixed", pct: mixedPct, fill: "var(--verdict-mixed-fill)" },
    { name: "Human", pct: humanPct, fill: TONE_COLOR.human.fill },
  ];
  const top = pills.reduce((a, b) => (b.pct > a.pct ? b : a)).name;
  const show = (n: number) => (n >= AI_DISPLAY_CAP ? `${AI_DISPLAY_CAP}%+` : `${n}%`);
  const active = pills.find((p) => p.name === open);

  return (
    <section aria-label="How the model scored this" className="space-y-2">
      <p className="text-[13px] font-medium text-zinc-300">How sure the model is that the whole text is&hellip;</p>
      <div className="flex flex-nowrap gap-1.5">
        {pills.map((p) => {
          const isTop = p.name === top;
          const isOpen = open === p.name;
          return (
            <button
              key={p.name}
              type="button"
              aria-expanded={isOpen}
              aria-controls="chance-explain"
              onClick={() => setOpen(isOpen ? null : p.name)}
              className={`flex min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border-2 px-2.5 py-1.5 text-[13px] transition-colors hover-surface ${
                isTop ? "font-semibold text-[var(--text-primary)]" : "font-medium text-zinc-400"
              }`}
              style={{ borderColor: isTop ? p.fill : `color-mix(in srgb, ${p.fill} 35%, transparent)` }}
            >
              {p.name} <span className="font-data">{show(p.pct)}</span>
              <svg
                className={`h-3 w-3 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
                aria-hidden
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          );
        })}
      </div>
      {active && (
        <p id="chance-explain" className="border-l-2 pl-3 text-[12.5px] leading-relaxed text-zinc-400" style={{ borderColor: active.fill }}>
          <span className="font-medium text-[var(--text-primary)]">Confidence, not a share of your sentences.</span> {EXPLAIN[active.name]} The verdict above is
          stricter, so go by it.
        </p>
      )}
    </section>
  );
}
