import { ImageResponse } from "next/og";
import { badgeData } from "@/lib/results/badge";
import { getReport } from "@/lib/reports/get";

export const alt = "Akiba LLM cost pass: what this workload could save";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#f4f4f5";
const MUTED = "rgba(244,244,245,0.6)";
const ACCENT = "#338ced";

/** The share card: the savings pass laid out landscape for link previews. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await getReport(slug);
  const badge = report ? badgeData(report.result, report.inputs, new Date(report.createdAt)) : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "radial-gradient(circle at 85% 10%, rgba(51,140,237,0.35), #060607 60%)",
          color: INK,
          padding: 72,
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            border: "2px solid rgba(255,255,255,0.12)",
            borderRadius: 36,
            padding: "48px 56px",
            background: "linear-gradient(135deg, #17181b 0%, #0c0d0f 55%, #060607 100%)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", fontSize: 34, letterSpacing: 8 }}>AKIBA</div>
            <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, color: MUTED }}>LLM COST PASS</div>
          </div>

          {badge ? (
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: 24, letterSpacing: 4, color: MUTED }}>
                  {badge.efficient ? "ALREADY EFFICIENT" : "ANNUAL SAVINGS"}
                </div>
                <div style={{ display: "flex", fontSize: 150, letterSpacing: -4, lineHeight: 1.05 }}>
                  {badge.headline}
                </div>
                <div style={{ display: "flex", fontSize: 30, color: MUTED }}>{badge.headlineCaption}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 18, alignItems: "flex-end" }}>
                {(
                  [
                    ["TODAY", badge.today],
                    ["OPTIMISED", badge.optimised],
                    ["CUT", badge.cut],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                    <div style={{ display: "flex", fontSize: 18, letterSpacing: 3, color: MUTED }}>{label}</div>
                    <div style={{ display: "flex", fontSize: 40 }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", fontSize: 64 }}>Find the savings in your LLM bill</div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            {badge?.topLever ? (
              <div
                style={{
                  display: "flex",
                  fontSize: 22,
                  letterSpacing: 3,
                  color: "#d6e8fc",
                  border: `2px solid ${ACCENT}`,
                  background: "rgba(51,140,237,0.18)",
                  borderRadius: 999,
                  padding: "10px 24px",
                }}
              >
                {`TOP LEVER · ${badge.topLever.toUpperCase()}`}
              </div>
            ) : (
              <div style={{ display: "flex" }} />
            )}
            <div style={{ display: "flex", fontSize: 20, letterSpacing: 3, color: MUTED }}>
              FROM OFFICIAL LIST PRICES
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
