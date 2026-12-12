"use client";

import * as React from "react";
import { Download, PlusSquare, Share, X } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "qweenel_install_prompt_dismissed";

export function PwaInstallPrompt({
  triggerOnApproval = false,
}: {
  triggerOnApproval?: boolean;
}) {
  const [visible, setVisible] = React.useState(false);
  const [isIos, setIsIos] = React.useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;

    if (isStandalone) return;
    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // ignore
    }

    const ua = window.navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) && !("MSStream" in window);
    const android = /Android/i.test(ua);
    setIsIos(ios);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (triggerOnApproval) setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    if (triggerOnApproval || ios || android) {
      const timer = setTimeout(() => setVisible(true), 600);
      return () => {
        clearTimeout(timer);
        window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      };
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, [triggerOnApproval]);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      dismiss();
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:items-center">
      <Card className="w-full max-w-[400px] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon.svg"
              alt="Qweenel"
              className="h-11 w-11 shrink-0 rounded-2xl border border-border bg-white object-contain p-1 shadow-sm"
            />
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Add Qweenel to Home Screen
              </h3>
              <p className="text-xs text-muted-foreground">
                Open your PG dashboard in 1 tap — no browser needed.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close install dialog"
            className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {deferredPrompt ? (
          <div className="mt-4 flex flex-col gap-2">
            <Button onClick={handleInstall} className="w-full justify-center">
              <Download className="h-4 w-4" />
              Install Qweenel App
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={dismiss}
              className="w-full justify-center"
            >
              Maybe Later
            </Button>
          </div>
        ) : isIos ? (
          <div className="mt-4 space-y-3">
            <div className="space-y-2 rounded-2xl bg-muted/70 p-3.5 text-xs text-foreground">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--fy-soft)] font-bold text-[var(--fy-text)]">
                  1
                </span>
                <span className="flex items-center gap-1.5">
                  Tap the <Share className="inline h-3.5 w-3.5 text-[var(--fy-mark)]" />{" "}
                  <strong>Share</strong> button in Safari
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--fy-soft)] font-bold text-[var(--fy-text)]">
                  2
                </span>
                <span className="flex items-center gap-1.5">
                  Select{" "}
                  <PlusSquare className="inline h-3.5 w-3.5 text-[var(--fy-mark)]" />{" "}
                  <strong>Add to Home Screen</strong>
                </span>
              </div>
            </div>
            <Button
              type="button"
              onClick={dismiss}
              className="w-full justify-center"
            >
              Got It
            </Button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="rounded-2xl bg-muted/70 p-3 text-xs text-muted-foreground">
              Tap your browser menu (<strong>⋮</strong>) and select{" "}
              <strong>Install app</strong> or{" "}
              <strong>Add to Home screen</strong>.
            </p>
            <Button
              type="button"
              onClick={dismiss}
              className="w-full justify-center"
            >
              Got It
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
