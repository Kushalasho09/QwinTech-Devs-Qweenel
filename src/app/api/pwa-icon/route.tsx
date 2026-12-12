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
            d="M39.3 21.8A15.25 15.25 0 1 0 38.5 43.2"
            stroke="#00A651"
            strokeWidth="7.5"
            strokeLinecap="butt"
          />
          <path
            d="M21 29H29.5L33.5 33.5L48.5 15H56L37 37L46 48H38.5L21 29Z"
            fill="#00A651"
          />
        </svg>
      </div>
    ),
    { width: dim, height: dim }
  );
}
