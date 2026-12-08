"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MessageSquareWarning,
  Upload,
} from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { QwintechFooter } from "@/components/qwintech-footer";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import { formatIndianPhoneInput } from "@/lib/validators";

const CATEGORIES = [
  "Electrical / Light / Fan",
  "Plumbing / Water",
  "WiFi / Internet",
  "AC / Appliance",
  "Room Cleaning",
  "Food / Kitchen",
  "Security / Keys",
  "Other",
];

function ComplaintFormContent() {
  const params = useParams<{ pgId: string }>();
  const pgId = params?.pgId || "";

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [pgName, setPgName] = React.useState("Qweenel PG");
  const [rooms, setRooms] = React.useState<string[]>([]);

  const [tenantName, setTenantName] = React.useState("");
  const [tenantPhone, setTenantPhone] = React.useState("+91 ");
  const [roomNumber, setRoomNumber] = React.useState("");
  const [category, setCategory] = React.useState(CATEGORIES[0]);
  const [description, setDescription] = React.useState("");
  const [photoDataUrl, setPhotoDataUrl] = React.useState("");
  const [photoName, setPhotoName] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/complaints?pgId=${encodeURIComponent(pgId)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Complaint link is invalid.");
        } else {
          setPgName(data.pgName || "Qweenel PG");
          if (Array.isArray(data.rooms)) {
            setRooms(data.rooms);
            if (data.rooms.length > 0) setRoomNumber(data.rooms[0]);
          }
        }
      } catch {
        if (active) setError("Unable to load PG complaint form.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [pgId]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pgId,
          tenantName,
          tenantPhone,
          roomNumber,
          category,
          description,
          photoDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit complaint.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Network error while submitting complaint.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading complaint form...
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-6 text-foreground">
        <Card className="w-full max-w-md p-6 text-center sm:p-8">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--fy-soft)] text-[var(--fy-mark)]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold tracking-tight">
            Complaint Submitted!
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your issue has been sent directly to the{" "}
            <span className="font-semibold text-foreground">{pgName}</span>{" "}
            owner. You can close this page now.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background px-3 py-6 text-foreground sm:px-6 sm:py-10">
      <div className="mx-auto max-w-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <QwinBotLogo size="sm" />
          <Badge variant="emerald">{pgName}</Badge>
        </div>

        <Card className="p-5 sm:p-7">
          <div className="flex items-start gap-3 border-b border-border/60 pb-4">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--fy-soft)] text-[var(--fy-mark)]">
              <MessageSquareWarning className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                Raise a PG Complaint
              </h1>
              <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                Submit any room, WiFi, water, or food issue directly to your PG
                owner.
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[var(--fy-rose-bg)] px-4 py-3 text-xs font-medium text-[var(--fy-rose)]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Your Name
                <Input
                  required
                  value={tenantName}
                  onChange={(e) => setTenantName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                />
              </label>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                WhatsApp Number
                <Input
                  value={tenantPhone}
                  onChange={(e) =>
                    setTenantPhone(formatIndianPhoneInput(e.target.value))
                  }
                  className="font-mono"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Room Number
                {rooms.length > 0 ? (
                  <Select
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                  >
                    {rooms.map((r) => (
                      <option key={r} value={r}>
                        Room {r}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    required
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="e.g. A1 or 102"
                  />
                )}
              </label>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Issue Category
                <Select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </label>
            </div>

            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              Describe Your Issue
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write details clearly (e.g. Bathroom tap leaking since morning)..."
                className="w-full rounded-2xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-[var(--fy-mark)]"
              />
            </label>

            <label className="block cursor-pointer rounded-2xl border border-dashed border-border bg-muted/30 p-4 text-center transition-colors hover:bg-muted/50">
              <Upload className="mx-auto h-5 w-5 text-muted-foreground" />
              <p className="mt-1.5 text-xs font-medium text-foreground">
                {photoName || "Attach Photo (Optional)"}
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full justify-center"
            >
              {submitting ? "Sending Complaint..." : "Submit Complaint"}
            </Button>
          </form>
        </Card>

        <QwintechFooter />
      </div>
    </div>
  );
}

export default function ComplaintPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background p-6 text-sm text-muted-foreground">
          Loading complaint form...
        </div>
      }
    >
      <ComplaintFormContent />
    </React.Suspense>
  );
}
