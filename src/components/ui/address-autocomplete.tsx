"use client";

import * as React from "react";
import { Loader2, LocateFixed, MapPin } from "lucide-react";
import { Input } from "@/components/ui/primitives";

interface OsmSuggestion {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface AddressAutocompleteProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  inputClassName?: string;
}

export function AddressAutocomplete({
  label = "Permanent Address",
  value,
  onChange,
  placeholder = "Type city, area or street (OpenStreetMap)...",
  required = false,
  inputClassName,
}: AddressAutocompleteProps) {
  const [suggestions, setSuggestions] = React.useState<OsmSuggestion[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [locating, setLocating] = React.useState(false);
  const [locationError, setLocationError] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const skipNextFetchRef = React.useRef(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  React.useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    const q = value.trim();
    if (q.length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=5&q=${encodeURIComponent(q)}`,
          {
            headers: { Accept: "application/json" },
            signal: controller.signal,
          }
        );
        if (res.ok) {
          const data: OsmSuggestion[] = await res.json();
          setSuggestions(data);
          setOpen(data.length > 0);
        }
      } catch {
        // Ignore abort / transient network errors
      } finally {
        setSearching(false);
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const handleUseCurrentLocation = () => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lon = pos.coords.longitude.toFixed(6);
        skipNextFetchRef.current = true;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`,
            { headers: { Accept: "application/json" } }
          );
          if (res.ok) {
            const data = await res.json();
            if (data.display_name) {
              onChange(data.display_name);
            } else {
              onChange(`${lat}, ${lon}`);
            }
          } else {
            onChange(`${lat}, ${lon}`);
          }
        } catch {
          onChange(`${lat}, ${lon}`);
        } finally {
          setLocating(false);
          setSuggestions([]);
          setOpen(false);
        }
      },
      () => {
        setLocating(false);
        setLocationError("Location permission denied. Type address manually.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div ref={containerRef} className="relative grid gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-[var(--fy-mark)] transition hover:bg-primary/15 disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <LocateFixed className="h-3 w-3" />
          )}
          {locating ? "Locating..." : "Use Current Location"}
        </button>
      </div>

      <div className="relative">
        <Input
          value={value}
          onChange={(e) => {
            setLocationError(null);
            onChange(e.target.value);
          }}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          placeholder={placeholder}
          required={required}
          className={inputClassName ? `pr-8 ${inputClassName}` : "pr-8"}
        />
        {searching && (
          <Loader2 className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </div>

      {locationError && (
        <p className="text-[11px] text-amber-700 dark:text-amber-400">
          {locationError}
        </p>
      )}

      {open && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-52 overflow-y-auto rounded-2xl border border-border bg-card p-1.5 shadow-lg">
          {suggestions.map((s) => (
            <button
              key={s.place_id}
              type="button"
              onClick={() => {
                skipNextFetchRef.current = true;
                onChange(s.display_name);
                setSuggestions([]);
                setOpen(false);
              }}
              className="flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition hover:bg-muted"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--fy-mark)]" />
              <span className="line-clamp-2 text-foreground">
                {s.display_name}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
