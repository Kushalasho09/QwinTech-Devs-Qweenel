import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export function GET(req: NextRequest) {
  const raw = Number(req.nextUrl.searchParams.get("size") || 192);
  const dim = raw === 512 ? 512 : 192;
  const svgDim = Math.round(dim * 0.72);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#FFFFFF",
          borderRadius: Math.round(dim * 0.22),
        }}
      >
        <svg
          width={svgDim}
          height={svgDim}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M44.5 22.5A17 17 0 1 0 44.5 41.5"
            stroke="#00A859"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M22.5 31.5L29.5 38.5L47.5 19.5"
            stroke="#00A859"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M34.5 37.5L44.5 47.5"
            stroke="#00A859"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    { width: dim, height: dim }
  );
}
