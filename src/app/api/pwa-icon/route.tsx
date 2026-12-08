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
          background: "#0F172A",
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
            d="M46 25C43.3 18 36.4 13 28.4 13C18 13 9.5 21.5 9.5 31.9C9.5 42.3 18 50.8 28.4 50.8C35.1 50.8 41 47.3 44.3 42"
            stroke="#10B981"
            strokeWidth="7.5"
            strokeLinecap="butt"
          />
          <path
            d="M22.5 31.5L31.5 39.5L53 16.5"
            stroke="#10B981"
            strokeWidth="7"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <path
            d="M34.5 37L46 50"
            stroke="#10B981"
            strokeWidth="7"
            strokeLinecap="square"
          />
        </svg>
      </div>
    ),
    { width: dim, height: dim }
  );
}
