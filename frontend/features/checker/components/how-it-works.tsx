"use client";

import { useRef, type ReactNode } from "react";
import { EXPECTATIONS } from "./about-checker";
import { splitPercents, TONE_COLOR, type Tone } from "../verdict";

/* The figures below are drawn from how the checker really works (the steps, the sentence colours and the test
 * results), not from stock art. The "example" values are illustrative and labelled so. */

const EXAMPLE = { human: 0.18, mixed: 0.19, ai: 0.63 }; // one made-up result

const STEPS = [
  { title: "Clean", text: "Formatting, emoji and code blocks are stripped out." },
  { title: "Split", text: "The text is cut into sentences." },
  { title: "Group", text: "Sentences are grouped into passages of a few hundred words." },
  { title: "Read", text: "Our trained model reads each passage and scores it, and every sentence in it." },
  { title: "Decide", text: "Passage scores are combined, the sentence pattern is checked for a mix, and a verdict is set." },
];

const SAMPLE_SENTENCES: { text: string; p: number; tone: Tone }[] = [
  { text: "I almost skipped the lecture, honestly, because the bus was late again.", p: 0.03, tone: "human" },
  { text: "Furthermore, it is important to note that effective time management is crucial.", p: 0.99, tone: "ai" },
  { text: "The results were not what we expected.", p: 0.5, tone: "unsure" },
];

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`hiw-${n}`} className="border-t border-[var(--border-medium)] pt-6 first:border-0 first:pt-0">
      <h3 id={`hiw-${n}`} className="font-headline flex items-baseline gap-2.5 text-[17px] font-bold leading-snug">
        <span className="font-data text-[13px] opacity-50">{String(n).padStart(2, "0")}</span>
        {title}
      </h3>
      <div className="mt-2 space-y-3 text-[14px] leading-relaxed opacity-90 [&_p]:max-w-[62ch]">{children}</div>
    </section>
  );
}

function Figure({ label, caption, children }: { label: string; caption?: string; children: ReactNode }) {
  return (
    <figure className="mt-4 rounded-xl border border-[var(--border-medium)] bg-[var(--surface-2)] p-4">
      <div role="img" aria-label={label}>
        {children}
      </div>
      {caption && <figcaption className="mt-3 text-[12.5px] leading-relaxed opacity-70">{caption}</figcaption>}
    </figure>
  );
}

/** Five steps from pasted text to verdict. Vertical on phones, a row on wider screens. */
function Pipeline() {
  return (
    <Figure label="Five steps: clean, split, group, read, decide" caption="Everything runs on our own model and server. Your text is not sent to a third-party AI service.">
      <ol className="grid gap-2 md:grid-cols-5 md:gap-0">
        {STEPS.map((s, i) => (
          <li key={s.title} className="relative flex gap-3 md:flex-col md:gap-0 md:pr-3">
            <div className="flex items-center md:w-full">
              <span className="font-data flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--marketing-accent)] text-[12px] text-white">
                {i + 1}
              </span>
              {i < STEPS.length - 1 && <span aria-hidden className="ml-2 hidden h-px flex-1 bg-[var(--border-strong,var(--border-medium))] md:block" />}
            </div>
            <div className="md:mt-2.5">
              <p className="text-[13.5px] font-semibold">{s.title}</p>
              <p className="mt-0.5 text-[12.5px] leading-snug opacity-70">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </Figure>
  );
}

/** The model's three-way confidence for one example text, as a stacked bar that adds up to 100. */
function SplitBar() {
  const [h, m, a] = splitPercents(EXAMPLE.human, EXAMPLE.mixed, EXAMPLE.ai);
  const rows: { name: string; pct: number; fill: string }[] = [
    { name: "Human", pct: h, fill: TONE_COLOR.human.fill },
    { name: "Mixed", pct: m, fill: "var(--verdict-mixed-fill)" },
    { name: "AI", pct: a, fill: TONE_COLOR.ai.fill },
  ];
  return (
    <Figure
      label={`Example split: Human ${h}%, Mixed ${m}%, AI ${a}%, adding up to 100%.`}
      caption="A made-up example. These are confidences about the whole text, not the share of sentences that are AI."
    >
      <div aria-hidden className="flex h-3.5 w-full gap-0.5 overflow-hidden rounded-full">
        {rows.map((r) => (
          <div key={r.name} style={{ width: `${r.pct}%`, backgroundColor: r.fill }} />
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-3 text-[13px]">
        {rows.map((r) => (
          <div key={r.name}>
            <dt className="flex items-center gap-1.5 opacity-80">
              <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: r.fill }} />
              {r.name}
            </dt>
            <dd className="font-data mt-0.5 text-[18px] font-semibold">{r.pct}%</dd>
          </div>
        ))}
      </dl>
    </Figure>
  );
}

/** Three sample sentences coloured the way the text view colours them, each with its AI probability. */
function SentenceExample() {
  return (
    <Figure
      label="Three example sentences, each coloured by how likely the model thinks it is AI-written"
      caption="A sentence is Human at 8% or below and AI at 96% or above; in between it is Unsure. Examples are made up."
    >
      <ul className="space-y-2.5">
        {SAMPLE_SENTENCES.map((s) => (
          <li key={s.text} className="flex items-start justify-between gap-3">
            <span className="font-reading text-[14px] leading-[1.7]">
              <span className={`sentence-mark sentence-mark--${s.tone}`}>{s.text}</span>
            </span>
            <span className="font-data shrink-0 rounded-md px-1.5 py-0.5 text-[11.5px]" style={{ backgroundColor: TONE_COLOR[s.tone].soft, color: TONE_COLOR[s.tone].text }}>
              {Math.round(s.p * 100)}% AI
            </span>
          </li>
        ))}
      </ul>
    </Figure>
  );
}

/** Test results by kind of text, drawn from the same figures the "can and can't do" table shows. */
function Results() {
  return (
    <Figure
      label="Results from our own tests, by kind of text"
      caption="Our own tests on tens of thousands of held-out texts. Your texts will differ, so treat these as ranges, not promises."
    >
      <ul className="space-y-3.5">
        {EXPECTATIONS.filter((e) => !e.hard).map((e) => {
          const tone: Tone = e.kind === "flagged" ? "human" : "ai";
          return (
            <li key={e.what}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[12.5px]">
                <span className="font-medium">{e.what}</span>
                <span className="font-data opacity-80">
                  {e.inline ? (
                    e.inline
                  ) : (
                    <>
                      {e.kind === "flagged" ? "wrongly flagged " : "caught "}
                      {e.lo}–{e.hi}%
                    </>
                  )}
                </span>
              </div>
              <div aria-hidden className="relative mt-1.5 h-2 rounded-full bg-[var(--surface-3)]">
                <div className="absolute inset-y-0 rounded-full" style={{ left: `${e.lo}%`, width: `${Math.max(e.hi - e.lo, 1.5)}%`, backgroundColor: TONE_COLOR[tone].fill }} />
              </div>
            </li>
          );
        })}
      </ul>
      <div aria-hidden className="font-data mt-1.5 flex justify-between text-[10.5px] opacity-50">
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>
    </Figure>
  );
}

/** The "how does AI detection work?" link and the dialog it opens. Uses the native <dialog>, so focus handling,
 *  Escape to close and the backdrop come with the browser. */
export function HowItWorks({ className }: { className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={className ?? "text-[13px] font-medium text-[var(--marketing-accent-text)] underline decoration-dotted underline-offset-4 hover:decoration-solid"}>
        How our AI Checker works
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="how-it-works-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        className="m-auto w-[min(820px,calc(100vw-2rem))] rounded-2xl border border-[var(--border-medium)] bg-[var(--paper-bg)] p-0 text-[var(--paper-text)] shadow-2xl backdrop:bg-black/50"
      >
        <div className="max-h-[88vh] overflow-y-auto p-5 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="how-it-works-title" className="font-headline text-[22px] font-bold leading-tight">
                How the Querex AI Checker works
              </h2>
              <p className="mt-1 max-w-[60ch] text-[13.5px] leading-relaxed opacity-70">
                What happens to your text, what the numbers mean, and where the checker is weak.
              </p>
            </div>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="rounded-md p-1 opacity-60 hover:opacity-100">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div className="mt-6 space-y-6">
            <Section n={1} title="From your text to a verdict">
              <p>
                People and AI models tend to write differently in ways that are hard to spot by eye: word choice, how sentences are built, how much the rhythm varies. We trained a model on a large collection of
                human-written and AI-written text so it learns those differences.
              </p>
              <Pipeline />
            </Section>

            <Section n={2} title="The percentages are a confidence, not a percentage of AI">
              <p>
                For the whole text you see how sure the checker is of three answers, shown as three pills: AI, Mixed (human and AI together) and Human. Tap a pill to see what it means. “AI 80%” is about the text as a whole, not 80% of your sentences. We adjusted these figures on
                separate practice texts so they match how often each answer turned out right. In tests they were close on average, but a figure between 70% and 90% was right somewhat less often than it says. No figure is shown
                above 95%+. Below them you see the share of sentences that read as human, unsure or AI.
              </p>
              <SplitBar />
            </Section>

            <Section n={3} title="Why it sometimes says “Unsure”">
              <p>
                The verdict is set strictly on purpose. Calling a text AI needs very strong signs. When a text reads as both, it is called “Mixed”. When the model can’t tell, we would rather say “Unsure” than guess, because a
                wrong accusation costs more than a shrug.
              </p>
            </Section>

            <Section n={4} title="What the colours in your text mean">
              <p>
                Each sentence is scored on its own, then coloured. The model reads the sentences around it too, so the same sentence can score differently in a different passage.
              </p>
              <SentenceExample />
            </Section>

            <Section n={5} title="What it catches, and what it misses">
              <p>
                Text that has been edited or polished with an AI tool is much harder to catch. Text rewritten by a humanizer tool is caught more often, but not always. The checker also only works on English.
              </p>
              <Results />
            </Section>

            <Section n={6} title="When to believe someone used AI">
              <p>
                Never on a detector result alone. A high AI result is a reason to start a conversation, such as asking about the drafting process or looking at earlier work. It is not proof. No detector, ours included, is
                certain.
              </p>
            </Section>
          </div>
        </div>
      </dialog>
    </>
  );
}
