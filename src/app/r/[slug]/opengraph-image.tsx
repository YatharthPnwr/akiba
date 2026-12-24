import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { PreviewImage } from "@/components/report/PreviewImage";
import { getReport } from "@/lib/reports/get";

export const alt = "An Akiba cost pass: which models go, which take over, and what this LLM bill saves a year";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const display = await readFile(join(process.cwd(), "assets/DelaGothicOne-Regular.ttf"));
const mono = await readFile(join(process.cwd(), "assets/GeistMono-Medium.ttf"));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await getReport(slug);

  return new ImageResponse(
    <PreviewImage
      report={report && { lines: report.inputs, result: report.result, issuedOn: new Date(report.createdAt) }}
    />,
    {
      ...size,
      fonts: [
        { name: "Dela", data: display, style: "normal", weight: 400 },
        { name: "Mono", data: mono, style: "normal", weight: 500 },
      ],
    },
  );
}
