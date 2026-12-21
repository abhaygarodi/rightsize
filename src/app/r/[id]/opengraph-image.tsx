import { ImageResponse } from "next/og";
import { formatPercent, formatUsd } from "@/lib/format";
import { getStoredReport, summarise } from "./data";

/** The link preview is the growth loop: the savings figure has to read at thumbnail size. */
export const alt = "Rightsize LLM cost report: monthly savings found";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "linear-gradient(135deg, #0f2847 0%, #1757ac 100%)";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const stored = await getStoredReport(id);
  const summary = stored ? summarise(stored) : null;
  const t = summary?.report.totals;
  const efficient = summary?.report.band === "efficient";

  const kicker = !t ? "Rightsize" : efficient ? "LLM cost report" : "This LLM bill could drop by";
  const big = !t ? "Report not found" : efficient ? "Already efficient" : `${formatUsd(t.monthlySavings)}/mo`;
  const sub = !t
    ? "Check what your LLM bill should be"
    : efficient
      ? `${formatUsd(t.currentMonthly)}/month, with no meaningful savings left`
      : `${formatUsd(t.currentMonthly)} → ${formatUsd(t.optimisedMonthly)} a month · ${formatPercent(t.savingsShare)} lower · ${formatUsd(t.annualSavings)} a year`;

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 72, background: BG, color: "white" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 36, fontWeight: 700 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ width: 54, height: 11, borderRadius: 6, background: "rgba(255,255,255,0.45)" }} />
            <div style={{ width: 36, height: 11, borderRadius: 6, background: "white" }} />
            <div style={{ width: 21, height: 11, borderRadius: 6, background: "white" }} />
          </div>
          Rightsize
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 40, opacity: 0.85 }}>{kicker}</div>
          <div style={{ fontSize: 128, fontWeight: 700, letterSpacing: -4, lineHeight: 1.05 }}>{big}</div>
          <div style={{ fontSize: 36, opacity: 0.9, marginTop: 12 }}>{sub}</div>
        </div>
        <div style={{ display: "flex", fontSize: 28, opacity: 0.8 }}>
          {summary ? `${summary.models.slice(0, 3).join(" · ")}${summary.models.length > 3 ? " · …" : ""}` : "Free LLM cost check"}
        </div>
      </div>
    ),
    size,
  );
}
