/** What the checker can and can't do, in plain words. The figures come from our own evaluation on several
 *  thousand held-out texts. Update them whenever the model changes. */
type Expectation = {
  what: string;
  result: string;
  lo: number;
  hi: number;
  kind: "caught" | "flagged";
  hard: boolean;
  /** Headline figure and small print, when the plain range is not the clearest way to say it. */
  big?: string;
  small?: string;
  inline?: string;
};

export const EXPECTATIONS: Expectation[] = [
  { what: "Text written by ChatGPT, Claude and Gemini", result: "Caught about 89–99% of the time", lo: 89, hi: 99, kind: "caught", hard: false },
  { what: "AI text rewritten by other humanizer tools", result: "Caught about 60–99% of the time", lo: 60, hi: 99, kind: "caught", hard: false },
  { what: "Real human writing", result: "Wrongly called AI under 1% of the time overall, up to 4% for some kinds of text", lo: 0, hi: 4, kind: "flagged", hard: false, big: "Under 1%", small: "wrongly flagged overall \u00B7 up to 4% for some kinds of text", inline: "wrongly flagged under 1% overall, up to 4%" },
  { what: "Text edited or polished with AI tools", result: "Often missed: caught about 20–75% of the time", lo: 20, hi: 75, kind: "caught", hard: true },
];

const NOTES = [
  { title: "Your text stays private", body: "It is sent over an encrypted connection to our own checker, scored, and not saved." },
  { title: "Built for English", body: "The checker is built and tested for English text only. Other languages are not supported." },
  { title: "Edited and polished text is harder", body: "Text that has been edited or polished with an AI tool is caught less reliably: about 20\u201375% in our tests, and in about 1 test in 5 it was called human. A light polish of a person\u2019s own writing can fairly read as human, so a \u201Chuman\u201D result there isn\u2019t always wrong. Text rewritten by a humanizer tool is caught more often (about 60\u201399%). Stories and recipes are also harder." },
  { title: "Part-AI documents", body: "A document that is partly AI was called Mixed about 80% of the time overall in our tests, from about 10% to 100% depending on the kind of text. When only a small part is AI, it is often missed. Human writing is sometimes called Mixed, about 1 time in 110, more often for casual or glued-together text (up to about 1 in 11)." },
  { title: "A guide, not a verdict", body: "A detector can be wrong in both directions. Never use a result on its own to accuse or penalise anyone." },
];

export function AboutChecker() {
  return (
    <section aria-labelledby="about-title" className="glass-card rounded-xl p-6 md:p-8">
      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
        <div>
          <h2 id="about-title" className="font-headline text-[19px] font-bold text-[var(--text-primary)]">
            What this checker can and can&rsquo;t do
          </h2>
          <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-zinc-400">
            No AI detector is certain, ours included. The checker was built and tested on more than 100,000 texts. These figures come from tens of thousands of held-out ones, so you can judge a result for yourself.
          </p>

          <ul className="mt-6 divide-y divide-[var(--border-subtle)]">
            {EXPECTATIONS.filter((row) => !row.hard).map((row) => {
              const flagged = row.kind === "flagged";
              return (
                <li key={row.what} className="py-4 first:pt-0">
                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                    <p className="min-w-0 text-[14px] leading-snug text-[var(--text-primary)]">{row.what}</p>
                    <p className="min-w-0 sm:max-w-[48%] sm:shrink-0 sm:text-right">
                      <span className="font-headline text-[20px] font-bold leading-none text-[var(--text-primary)]">
                        {row.big ?? (flagged ? `${row.hi}% or less` : `Up to ${row.hi}%`)}
                      </span>
                      <span className="mt-1 block text-[11.5px] text-zinc-400">
                        {row.small ? (
                          row.small
                        ) : (
                          <>
                            {flagged ? "wrongly flagged" : "caught"} &middot; {row.lo}&ndash;{row.hi}% in our tests
                          </>
                        )}
                      </span>
                    </p>
                  </div>
                  <div aria-hidden className="relative mt-3 h-1 rounded-full bg-[var(--surface-3)]">
                    <div
                      className="absolute inset-y-0 rounded-full bg-[var(--marketing-accent)]"
                      style={{ left: `${row.lo}%`, width: `${Math.max(row.hi - row.lo, 1.5)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[12px] text-zinc-500">Bars run from 0% to 100%. Treat them as ranges, not promises: your texts will differ.</p>
        </div>

        <div className="space-y-6 lg:border-l lg:border-[var(--border-subtle)] lg:pl-10">
          {NOTES.map((n) => (
            <div key={n.title}>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">{n.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-400">{n.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
