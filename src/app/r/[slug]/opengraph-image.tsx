import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LEVER_ORDER } from "@/lib/engine";
import { formatUsd, formatUsdWhole } from "@/lib/format";
import { getReport } from "@/lib/reports/get";
import { LEVER_LABELS } from "@/lib/results/present";

export const alt = "An Akiba receipt: what this LLM workload costs today and what it could cost";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const display = await readFile(join(process.cwd(), "assets/DelaGothicOne-Regular.ttf"));
const mono = await readFile(join(process.cwd(), "assets/GeistMono-Medium.ttf"));

const INK = "#14171f";
const MUTED = "#4c5360";
const YELLOW = "#ffd91a";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "7px 0" }}>
      <div style={{ display: "flex" }}>{label}</div>
      <div style={{ display: "flex" }}>{value}</div>
    </div>
  );
}

const Rule = () => <div style={{ display: "flex", borderTop: "2px dashed #b9bec6", margin: "16px 0" }} />;

/**
 * The link preview: the saving on the left, the receipt on the right. Line
 * names are left out, because they are free text in any language and this
 * image only has Latin fonts.
 */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await getReport(slug);
  const totals = report?.result.totals;
  const efficient = report?.result.flag === "efficient";
  const levers = totals ? LEVER_ORDER.filter((k) => Math.abs(totals.byLever[k]) >= 0.5) : [];

  const [lead, big, tail] = !totals
    ? ["What should your", "LLM bill", "be?"]
    : efficient
      ? ["This LLM bill is", "already", "efficient"]
      : ["This LLM bill could be", formatUsdWhole(totals.annualSavings), "a year lower"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          justifyContent: "space-between",
          background: "#f1f3f4",
          color: INK,
          paddingLeft: 72,
          paddingRight: 72,
          fontFamily: "Dela",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 0" }}>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", background: YELLOW, padding: "4px 18px 10px", fontSize: 38 }}>Akiba</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
            <div style={{ display: "flex", fontSize: 46 }}>{lead}</div>
            <div
              style={{
                display: "flex",
                background: YELLOW,
                // Shrinks with the figure so it never runs under the receipt.
                fontSize: Math.min(128, Math.floor(756 / big.length)),
                lineHeight: 1,
                letterSpacing: -4,
                padding: "10px 20px 24px",
                margin: "14px 0 10px -20px",
              }}
            >
              {big}
            </div>
            <div style={{ display: "flex", fontSize: 46 }}>{tail}</div>
          </div>
          <div style={{ display: "flex", fontFamily: "Mono", fontSize: 22, color: MUTED }}>
            Priced from each provider&apos;s own page
          </div>
        </div>

        {totals && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: 420,
              // Runs off the bottom edge, like paper still feeding out.
              height: 640,
              marginTop: 44,
              padding: "34px 32px",
              background: "#ffffff",
              boxShadow: "0 24px 48px rgba(20,23,31,0.18)",
              fontFamily: "Mono",
              fontSize: 21,
            }}
          >
            <div style={{ display: "flex", justifyContent: "center", fontFamily: "Dela", fontSize: 34 }}>AKIBA</div>
            <Rule />
            <Row label="Today, a month" value={formatUsd(totals.currentMonthly)} />
            {levers.map((k) => (
              <Row
                key={k}
                label={k === "commit" ? "Meterline commit" : LEVER_LABELS[k]}
                value={`${totals.byLever[k] > 0 ? "-" : "+"}${formatUsd(Math.abs(totals.byLever[k]))}`}
              />
            ))}
            <Rule />
            <Row label="Could be" value={formatUsd(totals.optimisedMonthly)} />
            <Rule />
            <div style={{ display: "flex", height: 84 }}>
              {[3, 6, 2, 4, 8, 3, 2, 7, 3, 5, 2, 9, 4, 2, 6, 3, 8, 2, 4, 5, 3, 7, 2, 6, 4, 3, 8, 2].map((w, i) => (
                <div
                  key={i}
                  style={{ display: "flex", width: w * 1.35, marginRight: 6, height: "100%", background: "#20242d" }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Dela", data: display, style: "normal", weight: 400 },
        { name: "Mono", data: mono, style: "normal", weight: 500 },
      ],
    },
  );
}
