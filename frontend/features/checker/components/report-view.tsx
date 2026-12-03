import { AnnotatedDocument } from "@/features/checker/components/annotated-document";
import { ReportBand } from "@/features/checker/components/report-band";
import { TONE_COLOR, headlineOf, presentVerdict } from "@/features/checker/verdict";
import type { CheckResult } from "@/services/api/checker-api";

/** One line with the verdict, shown on phones above the text so the answer and the text are both on the first screen.
 *  Tapping it jumps to the full result, which sits below the text on a narrow screen. */
function ResultStrip({ result }: { result: CheckResult }) {
  const info = presentVerdict(result);
  const color = TONE_COLOR[info.tone];
  const { percent, side, capped } = headlineOf(result);
  return (
    <a
      href="#result-details"
      className="glass-card flex items-center justify-between gap-3 rounded-xl px-4 py-3 lg:hidden"
      style={{ borderLeft: `4px solid ${color.fill}` }}
    >
      <span className="min-w-0">
        <span className="block text-[11.5px] text-zinc-400">Result</span>
        <span className="font-headline block text-[20px] font-bold leading-tight" style={{ color: color.text }}>
          {info.label}
        </span>
      </span>
      <span className="shrink-0 text-right">
        {percent !== null && side !== null && (
          <span className="block">
            <span className="font-data text-[20px] font-semibold leading-none text-[var(--text-primary)]">
              {percent}%{capped ? "+" : ""}
            </span>{" "}
            <span className="text-[11.5px] text-zinc-400">{side === "AI" ? "AI" : "human"} confidence</span>
          </span>
        )}
        <span className="mt-0.5 block text-[12.5px] font-medium text-[var(--marketing-accent-text)] underline decoration-dotted underline-offset-4">
          Full result &darr;
        </span>
      </span>
    </a>
  );
}

/** The result screen. Wide screens: text on the left, result card on the right. Phones: verdict line, then the text,
 *  then the full result. */
export function ReportView({
  result,
  source,
  onEdit,
  onNewCheck,
  onHumanize,
}: {
  result: CheckResult;
  source?: string;
  onEdit: () => void;
  onNewCheck: () => void;
  onHumanize?: () => void;
}) {
  return (
    <div className="space-y-3 lg:space-y-4">
      <ResultStrip result={result} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <AnnotatedDocument result={result} source={source} onEdit={onEdit} onNewCheck={onNewCheck} />
        </div>
        <ReportBand result={result} onHumanize={onHumanize} />
      </div>
    </div>
  );
}
