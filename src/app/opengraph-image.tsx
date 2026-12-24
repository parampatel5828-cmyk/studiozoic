import { ImageResponse } from "next/og";

export const alt = "STUDIOZOIC® — Independent AI Creative Studio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#050505",
          color: "#EAE8E3",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundImage:
            "radial-gradient(circle at 80% 35%, rgba(234, 232, 227, 0.08), transparent 55%), radial-gradient(circle at 20% 80%, rgba(167, 167, 167, 0.05), transparent 50%)",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 18,
            letterSpacing: "0.24em",
            color: "#A7A7A7",
          }}
        >
          <span>INDEPENDENT CREATIVE TECHNOLOGY STUDIO</span>
          <span>EST. 2026</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 108,
              fontWeight: 800,
              lineHeight: 0.9,
              letterSpacing: "-0.04em",
              color: "#EAE8E3",
            }}
          >
            STUDIOZOIC®
          </div>
          <div
            style={{
              fontSize: 30,
              fontWeight: 600,
              letterSpacing: "0.06em",
              color: "#A7A7A7",
            }}
          >
            WE CREATE WHAT DOESN&apos;T EXIST YET.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #171717",
            paddingTop: 24,
            fontSize: 18,
            letterSpacing: "0.18em",
            color: "#A7A7A7",
          }}
        >
          <span>AI UGC · CINEMATIC PRODUCT FILMS · EXPERIMENTAL CAMPAIGNS</span>
          <span style={{ color: "#EAE8E3" }}>CREATIVITY WITHOUT CONVENTION</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
