import { ImageResponse } from "next/og";

export const alt = "Rightsize: find out what your LLM bill should be";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: "100%", height: "100%", padding: 80, background: "linear-gradient(135deg, #0f2847 0%, #1757ac 100%)", color: "white" }}>
        <div style={{ fontSize: 40, fontWeight: 700, opacity: 0.9 }}>Rightsize</div>
        <div style={{ fontSize: 88, fontWeight: 700, letterSpacing: -3, lineHeight: 1.05, marginTop: 24 }}>Find out what your LLM bill should be</div>
        <div style={{ fontSize: 34, opacity: 0.85, marginTop: 28 }}>Cheaper models that meet your quality bar, caching, batch and routing. Free, no signup.</div>
      </div>
    ),
    size,
  );
}
