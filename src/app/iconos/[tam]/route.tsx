import { ImageResponse } from "next/og";

export async function GET(_: Request, { params }: { params: Promise<{ tam: string }> }) {
  const { tam } = await params;
  const s = tam === "512" ? 512 : tam === "180" ? 180 : 192;
  return new ImageResponse(
    (
      <div style={{ width: s, height: s, background: "#0f766e", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: s * 0.42, fontWeight: 800, letterSpacing: -s * 0.02 }}>
        SD
      </div>
    ),
    { width: s, height: s }
  );
}
