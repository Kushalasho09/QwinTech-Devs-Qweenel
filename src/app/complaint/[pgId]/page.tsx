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
import { formatIndianPhoneInput, validateIndianMobile } from "@/lib/validators";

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

interface TenantOption {
  id: string;
  name: string;
  phone: string;
  roomNumber: string;
}

function ComplaintFormContent() {
  const params = useParams<{ pgId: string }>();
  const pgId = params?.pgId || "";

  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [pgName, setPgName] = React.useState("Qweenel PG");
  const [rooms, setRooms] = React.useState<string[]>([]);
  const [tenants, setTenants] = React.useState<TenantOption[]>([]);

  const [roomNumber, setRoomNumber] = React.useState("");
  const [selectedTenantKey, setSelectedTenantKey] = React.useState("__other__");
  const [manualName, setManualName] = React.useState("");
  const [tenantPhone, setTenantPhone] = React.useState("+91 ");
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
          setLoadError(data.error || "Complaint link is invalid.");
        } else {
          setPgName(data.pgName || "Qweenel PG");
          const loadedRooms: string[] = Array.isArray(data.rooms)
            ? data.rooms
            : [];
          const loadedTenants: TenantOption[] = Array.isArray(data.tenants)
            ? data.tenants
            : [];
          setRooms(loadedRooms);
          setTenants(loadedTenants);
          if (loadedRooms.length > 0) {
            const firstRoom = loadedRooms[0];
            setRoomNumber(firstRoom);
            const firstMatch = loadedTenants.find(
              (t) => t.roomNumber === firstRoom
            );
            if (firstMatch) {
              setSelectedTenantKey(firstMatch.id);
              setTenantPhone(
                firstMatch.phone
                  ? formatIndianPhoneInput(firstMatch.phone)
                  : "+91 "
              );
            } else {
              setSelectedTenantKey("__other__");
            }
          }
        }
      } catch {
        if (active) setLoadError("Unable to load PG complaint form.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [pgId]);

  const roomTenants = React.useMemo(
    () => tenants.filter((t) => t.roomNumber === roomNumber),
    [tenants, roomNumber]
  );

  const isOtherSelected = selectedTenantKey === "__other__";

  const handleRoomChange = (nextRoom: string) => {
    setRoomNumber(nextRoom);
    const list = tenants.filter((t) => t.roomNumber === nextRoom);
    if (list.length > 0) {
      setSelectedTenantKey(list[0].id);
      setTenantPhone(
        list[0].phone ? formatIndianPhoneInput(list[0].phone) : "+91 "
      );
    } else {
      setSelectedTenantKey("__other__");
      setTenantPhone("+91 ");
    }
  };

  const handleTenantChange = (val: string) => {
    setSelectedTenantKey(val);
    if (val === "__other__") {
      setManualName("");
      setTenantPhone("+91 ");
    } else {
      const found = tenants.find((t) => t.id === val);
      if (found) {
        setTenantPhone(
          found.phone ? formatIndianPhoneInput(found.phone) : "+91 "
        );
      }
    }
  };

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
    const selectedTenant = tenants.find((t) => t.id === selectedTenantKey);
    const finalName = isOtherSelected
      ? manualName.trim()
      : selectedTenant?.name || "";
    const finalRoom = roomNumber.trim();

    if (!finalRoom) {
      setError("Please enter or select your room number.");
      return;
    }
    if (!finalName) {
      setError("Please enter your name.");
      return;
    }
    const phoneErr = validateIndianMobile(tenantPhone, true);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pgId,
          tenantName: finalName,
          tenantPhone,
          roomNumber: finalRoom,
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

  if (loadError) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-6 text-foreground">
        <Card className="w-full max-w-md p-6 text-center sm:p-8">
          <AlertCircle className="mx-auto h-9 w-9 text-[var(--fy-rose)]" />
          <h1 className="mt-3 text-lg font-semibold">Complaint Link Unavailable</h1>
          <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
        </Card>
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
                Room Number
                {rooms.length > 0 ? (
                  <Select
                    value={roomNumber}
                    onChange={(e) => handleRoomChange(e.target.value)}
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
                Select Your Name
                <Select
                  value={selectedTenantKey}
                  onChange={(e) => handleTenantChange(e.target.value)}
                >
                  {roomTenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                  <option value="__other__">Other (Enter manually)</option>
                </Select>
              </label>
            </div>

            {isOtherSelected && (
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Enter Your Name
                <Input
                  required
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Type your full name"
                />
              </label>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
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
