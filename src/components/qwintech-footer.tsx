"use client";

import { Mail, Phone, UserCheck } from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";

export function QwintechFooter() {
  return (
    <footer className="mt-6 rounded-[20px] border border-border/70 bg-card/90 px-4 py-4 text-xs text-muted-foreground shadow-[var(--fy-shadow)] sm:px-5">
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3 sm:justify-start">
          <QwinBotLogo size="sm" />
          <div className="hidden h-4 w-px bg-border sm:block" />
          <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-foreground sm:bg-transparent sm:p-0 sm:text-xs">
            Qwintech Devs
          </span>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-border/60 pt-3 text-[11.5px] sm:flex-row sm:items-center sm:gap-4 sm:border-t-0 sm:pt-0">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <UserCheck className="h-3.5 w-3.5 shrink-0 text-[var(--fy-mark)]" />
            Asodia Kushal
          </span>
          <a
            href="tel:+919978217711"
            className="inline-flex items-center gap-1.5 font-mono transition-colors hover:text-[var(--fy-mark)]"
          >
            <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--fy-mark)]" />
            +91 9978217711
          </a>
          <a
            href="mailto:kushalasho39@gmail.com"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--fy-mark)]"
          >
            <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--fy-mark)]" />
            kushalasho39@gmail.com
          </a>
        </div>
      </div>
    </footer>
  );
}
