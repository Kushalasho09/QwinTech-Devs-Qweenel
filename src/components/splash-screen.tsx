"use client";

import * as React from "react";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { cn } from "@/lib/utils";

export function SplashScreen({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = React.useState(false);
  const [fading, setFading] = React.useState(false);
  const [videoReady, setVideoReady] = React.useState(false);
  const [showFallbackLogo, setShowFallbackLogo] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  const dismiss = React.useCallback(() => {
    setFading(true);
    setTimeout(() => {
      try {
        sessionStorage.setItem("qweenel_splash_shown", "1");
      } catch {
        // ignore
      }
      setVisible(false);
    }, 380);
  }, []);

  React.useEffect(() => {
    const path = typeof window !== "undefined" ? window.location.pathname : "";
    if (
      path.startsWith("/pay") ||
      path.startsWith("/notice") ||
      path.startsWith("/complete-profile") ||
      path.startsWith("/welcome") ||
      path.startsWith("/login") ||
      path.startsWith("/onboard")
    ) {
      setVisible(false);
      return;
    }

    if (path === "/") {
      try {
        if (!localStorage.getItem("qwinbot_logged_in_phone")) {
          setVisible(false);
          return;
        }
      } catch {
        setVisible(false);
        return;
      }
    }

    try {
      const alreadyShown = sessionStorage.getItem("qweenel_splash_shown");
      if (alreadyShown) {
        setVisible(false);
        return;
      }
    } catch {
      // ignore
    }

    setVisible(true);

    const logoFallbackTimer = setTimeout(() => {
      const vid = videoRef.current;
      if (!vid || vid.paused || vid.readyState < 2) {
        setShowFallbackLogo(true);
      }
    }, 900);

    const maxDurationTimer = setTimeout(() => {
      dismiss();
    }, 6500);

    return () => {
      clearTimeout(logoFallbackTimer);
      clearTimeout(maxDurationTimer);
    };
  }, [dismiss]);

  React.useEffect(() => {
    if (!visible) return;
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = true;
    vid.defaultMuted = true;
    const playPromise = vid.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        setShowFallbackLogo(true);
      });
    }
  }, [visible]);

  return (
    <>
      {visible && (
        <div
          className={cn(
            "fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-white transition-opacity duration-400",
            fading ? "opacity-0" : "opacity-100"
          )}
        >
          {showFallbackLogo && !videoReady && (
            <div className="pointer-events-none flex flex-col items-center justify-center gap-3">
              <div className="animate-pulse">
                <QwinBotLogo size="lg" />
              </div>
            </div>
          )}

          <video
            ref={videoRef}
            src="/splash-intro.mp4"
            autoPlay
            muted
            playsInline
            preload="auto"
            onCanPlay={() => setVideoReady(true)}
            onPlaying={() => setVideoReady(true)}
            onEnded={dismiss}
            onError={() => {
              setShowFallbackLogo(true);
              setTimeout(dismiss, 1400);
            }}
            style={{
              WebkitMaskImage:
                "radial-gradient(ellipse 68% 62% at 50% 50%, #000 45%, transparent 94%)",
              maskImage:
                "radial-gradient(ellipse 68% 62% at 50% 50%, #000 45%, transparent 94%)",
            }}
            className={cn(
              "aspect-video h-auto w-full max-w-3xl object-contain brightness-[1.12] contrast-[1.08] transition-opacity duration-300",
              videoReady ? "opacity-100" : "opacity-0"
            )}
          />

          <button
            type="button"
            onClick={dismiss}
            className="fixed bottom-6 right-6 z-10 cursor-pointer rounded-full border border-slate-200 bg-white/90 px-4 py-1.5 text-xs font-semibold text-slate-600 shadow-xs backdrop-blur-xs transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Skip →
          </button>
        </div>
      )}
      {children}
    </>
  );
}
