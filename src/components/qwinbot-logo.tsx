import * as React from "react";
import { cn } from "@/lib/utils";

interface QwinBotLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function QwinBotLogo({
  className,
  size = "md",
}: QwinBotLogoProps) {
  const heightClass = {
    sm: "h-9",
    md: "h-11",
    lg: "h-14",
  }[size];

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-md select-none dark:bg-white/95 dark:px-2.5 dark:py-1",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/qweenel-logo.png"
        alt="Qweenel"
        className={cn(heightClass, "w-auto object-contain")}
      />
    </div>
  );
}
