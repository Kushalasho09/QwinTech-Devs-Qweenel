"use client";

import { Mail, Phone, UserCheck } from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";

export function QwintechFooter({ compact = false }: { compact?: boolean }) {
  return (
    <footer className="mt-6 rounded-[20px] border border-border/70 bg-card/90 px-4 py-3.5 text-xs text-muted-foreground shadow-[var(--fy-shadow)] sm:px-5">
      <div
        className={
          compact
            ? "flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11.5px]"
            : "flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
        }
      >
        {!compact && (
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <div className="shrink-0">
              <QwinBotLogo size="sm" />
            </div>
            <div className="hidden h-4 w-px bg-border sm:block" />
            <span className="whitespace-nowrap rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-foreground sm:bg-transparent sm:p-0 sm:text-xs">
              Qwintech Devs
            </span>
          </div>
        )}

        <div
          className={
            compact
              ? "contents"
              : "flex flex-col gap-2 border-t border-border/60 pt-3 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-1.5 lg:border-t-0 lg:pt-0"
          }
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap font-medium text-foreground">
            <UserCheck className="h-3.5 w-3.5 shrink-0 text-[var(--fy-mark)]" />
            Asodia Kushal
          </span>
          <a
            href="tel:+919978217711"
            className="inline-flex items-center gap-2 whitespace-nowrap tabular-nums transition-colors hover:text-[var(--fy-mark)]"
          >
            <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--fy-mark)]" />
            +91 9978217711
          </a>
          <a
            href="mailto:kushalasho39@gmail.com"
            className="inline-flex items-center gap-2 whitespace-nowrap transition-colors hover:text-[var(--fy-mark)]"
          >
            <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--fy-mark)]" />
            kushalasho39@gmail.com
          </a>
        </div>
      </div>
    </footer>
  );
}
