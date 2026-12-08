"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";

export type ExpandingTabItem =
  | { id: string; label: string; icon: LucideIcon; disabled?: boolean }
  | { separator: true };

interface ExpandingIconTabsProps {
  items: ExpandingTabItem[];
  activeId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
}

/**
 * Expanding icon toolbar adapted to QwinBot's Fernly Emerald & Slate theme.
 * Shows icons by default and smoothly expands the active/hovered tab label.
 */
export function ExpandingIconTabs({
  items,
  activeId,
  onSelect,
  ariaLabel = "Navigation",
}: ExpandingIconTabsProps) {
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);

  const moveFocus = (delta: number) => {
    const tabs = Array.from(
      rootRef.current?.querySelectorAll<HTMLButtonElement>("[data-tab]") ?? []
    );
    if (!tabs.length) return;
    const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next = index < 0 ? 0 : (index + delta + tabs.length) % tabs.length;
    tabs[next].focus({ preventScroll: true });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      moveFocus(event.key === "ArrowRight" ? 1 : -1);
    }
  };

  return (
    <div
      ref={rootRef}
      role="toolbar"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className="inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-card p-1.5 text-xs shadow-[var(--fy-pop)]"
    >
      {items.map((item, index) => {
        if ("separator" in item) {
          return (
            <span
              key={`separator-${index}`}
              className="mx-0.5 h-5 w-px flex-none bg-border"
              role="separator"
              aria-orientation="vertical"
            />
          );
        }

        const isActive = activeId === item.id;
        const isExpanded = isActive || hoveredId === item.id;
        const Icon = item.icon;

        return (
          <button
            key={item.id}
            type="button"
            data-tab=""
            disabled={item.disabled}
            aria-label={item.label}
            aria-pressed={isActive}
            onMouseEnter={() => !item.disabled && setHoveredId(item.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => !item.disabled && onSelect(item.id)}
            className={`inline-flex h-10 items-center rounded-full border-0 text-xs font-semibold [transition:gap_.45s_cubic-bezier(.32,.72,0,1),padding_.45s_cubic-bezier(.32,.72,0,1),background-color_.25s_ease,color_.25s_ease] motion-reduce:[transition-duration:.01ms] ${
              item.disabled
                ? "cursor-not-allowed gap-0 px-2.5 text-muted-foreground/35"
                : isActive
                  ? "fy-primary cursor-pointer gap-1.5 px-3.5"
                  : isExpanded
                    ? "cursor-pointer gap-1.5 bg-[var(--fy-soft)] px-3 text-[var(--fy-text)]"
                    : "cursor-pointer gap-0 bg-transparent px-2.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <span className="grid flex-none place-items-center">
              <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
            </span>
            <span
              className={`grid overflow-hidden [transition:grid-template-columns_.45s_cubic-bezier(.32,.72,0,1),opacity_.25s_ease] motion-reduce:[transition-duration:.01ms] ${
                isExpanded
                  ? "grid-cols-[1fr] opacity-100"
                  : "grid-cols-[0fr] opacity-0"
              }`}
              aria-hidden="true"
            >
              <span className="min-w-0 overflow-hidden whitespace-nowrap">
                {item.label}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default ExpandingIconTabs;
