"use client";

import * as React from "react";
import {
  CheckCircle2,
  Copy,
  IndianRupee,
  Loader2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";

interface RoomOption {
  id: string;
  number: string;
}

interface TenantBillItem {
  tenantId: string;
  tenantName: string;
  roomId: string;
  roomNumber: string;
  bedLabel: string;
  billStatus: "paid" | "sent" | "pending";
  rent: number;
  elec: number;
  guest: number;
  total: number;
  existingProof: { id: string; uploadedAt: string } | null;
}

export default function UniversalPayPage() {
  const [loading, setLoading] = React.useState(true);
  const [pgName, setPgName] = React.useState("Qweenel PG");
  const [upiId, setUpiId] = React.useState("");
  const [upiQrDataUrl, setUpiQrDataUrl] = React.useState("");
  const [rooms, setRooms] = React.useState<RoomOption[]>([]);
  const [tenants, setTenants] = React.useState<TenantBillItem[]>([]);

  const [selectedRoomId, setSelectedRoomId] = React.useState("");
  const [selectedTenantId, setSelectedTenantId] = React.useState("");

  const [imageDataUrl, setImageDataUrl] = React.useState("");
  const [utrNumber, setUtrNumber] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedForId, setSubmittedForId] = React.useState<string | null>(
    null
  );
  const [error, setError] = React.useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/payment-proof?list=1", {
          cache: "no-store",
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data?.error || "Please open your personalized PG payment link.");
          return;
        }
        setPgName(data.pgName || "Qweenel PG");
        setUpiId(data.upiId || "");
        setUpiQrDataUrl(data.upiQrDataUrl || "");
        const rawRooms: RoomOption[] = data.rooms || [];
        const roomList: RoomOption[] = Array.from(
          new Map(rawRooms.map((r) => [r.number, r])).values()
        );
        const tenantList: TenantBillItem[] = data.tenants || [];
        setRooms(roomList);
        setTenants(tenantList);
        if (roomList.length > 0) {
          setSelectedRoomId(roomList[0].id);
          const firstTenant = tenantList.find(
            (t) => t.roomId === roomList[0].id
          );
          if (firstTenant) setSelectedTenantId(firstTenant.tenantId);
        }
      } catch {
        if (active) setError("Unable to load PG payment details.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const roomTenants = React.useMemo(
    () => tenants.filter((t) => t.roomId === selectedRoomId),
    [tenants, selectedRoomId]
  );

  const activeTenant = React.useMemo(
    () => roomTenants.find((t) => t.tenantId === selectedTenantId) || null,
    [roomTenants, selectedTenantId]
  );

  const handleRoomChange = (roomId: string) => {
    setSelectedRoomId(roomId);
    const list = tenants.filter((t) => t.roomId === roomId);
    setSelectedTenantId(list[0]?.tenantId || "");
    setError(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageDataUrl(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTenant || !imageDataUrl) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/payment-proof", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenant.tenantId,
          imageDataUrl,
          utrNumber: utrNumber.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to upload screenshot.");
      } else {
        setSubmittedForId(activeTenant.tenantId);
        setImageDataUrl("");
        setUtrNumber("");
      }
    } catch {
      setError("Network error uploading screenshot.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-4 text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading PG payment portal...
      </div>
    );
  }

  const upiLink =
    upiId && activeTenant
      ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(pgName)}&am=${activeTenant.total}&cu=INR`
      : "";

  return (
    <div className="min-h-dvh bg-background px-3 py-5 text-foreground sm:px-4 sm:py-8">
      <div className="mx-auto w-full max-w-[460px] space-y-4">
        <div className="flex items-center justify-between">
          <QwinBotLogo size="sm" />
          <Badge variant="emerald">{pgName}</Badge>
        </div>

        {/* Step 1: Select Room & Name */}
        <Card className="space-y-3.5 p-5">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              Upload Rent Payment Proof
            </h1>
            <p className="text-xs text-muted-foreground">
              Select your room and name to view your bill and upload your UPI
              screenshot.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              Select Room
              <Select
                value={selectedRoomId}
                onChange={(e) => handleRoomChange(e.target.value)}
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.number}
                  </option>
                ))}
              </Select>
            </label>

            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              Select Your Name
              <Select
                value={selectedTenantId}
                onChange={(e) => {
                  setSelectedTenantId(e.target.value);
                  setError(null);
                }}
              >
                {roomTenants.length === 0 ? (
                  <option value="">No tenants in room</option>
                ) : (
                  roomTenants.map((t) => (
                    <option key={t.tenantId} value={t.tenantId}>
                      {t.tenantName} ({t.bedLabel})
                    </option>
                  ))
                )}
              </Select>
            </label>
          </div>

          {activeTenant && (
            <>
              <div className="flex items-center justify-between border-t border-border pt-3">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Total Payable ({activeTenant.tenantName})
                  </p>
                  <p className="font-mono text-2xl font-bold text-[var(--fy-mark)]">
                    ₹{activeTenant.total.toLocaleString("en-IN")}
                  </p>
                </div>
                <Badge
                  variant={
                    activeTenant.billStatus === "paid" ? "emerald" : "amber"
                  }
                >
                  {activeTenant.billStatus === "paid" ? "Paid" : "Pending"}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-muted/50 p-3 text-center text-xs">
                <div>
                  <p className="text-[11px] text-muted-foreground">Rent</p>
                  <p className="mt-0.5 font-mono font-semibold">
                    ₹{activeTenant.rent.toLocaleString("en-IN")}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    Electricity
                  </p>
                  <p className="mt-0.5 font-mono font-semibold">
                    ₹{activeTenant.elec.toLocaleString("en-IN")}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Guests</p>
                  <p className="mt-0.5 font-mono font-semibold">
                    ₹{activeTenant.guest.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            </>
          )}

          {upiQrDataUrl && (
            <div className="flex flex-col items-center rounded-2xl border border-border bg-white p-3 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={upiQrDataUrl}
                alt="PG Owner UPI QR"
                className="h-40 w-40 object-contain"
              />
              <p className="mt-1 text-[11px] font-medium text-slate-600">
                Scan QR with GPay, PhonePe, or Paytm
              </p>
            </div>
          )}

          {upiId && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted/50 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase text-muted-foreground">
                  Owner UPI ID
                </p>
                <p className="truncate font-mono text-xs font-semibold">
                  {upiId}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard?.writeText(upiId);
                    setCopiedUpi(true);
                    setTimeout(() => setCopiedUpi(false), 1800);
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedUpi ? "Copied" : "Copy"}
                </Button>
                {upiLink && (
                  <a
                    href={upiLink}
                    className="fy-primary inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold"
                  >
                    <IndianRupee className="h-3.5 w-3.5" />
                    Pay Now
                  </a>
                )}
              </div>
            </div>
          )}
        </Card>

        {/* Step 2: Upload Screenshot */}
        {activeTenant && (
          <Card className="p-5">
            {activeTenant.billStatus === "paid" ? (
              <div className="flex flex-col items-center gap-2 py-4 text-center">
                <CheckCircle2 className="h-10 w-10 text-[var(--fy-mark)]" />
                <h2 className="text-base font-semibold">
                  Payment Already Verified!
                </h2>
                <p className="text-xs text-muted-foreground">
                  Your PG owner has already marked {activeTenant.tenantName}
                  &apos;s bill as Paid.
                </p>
              </div>
            ) : submittedForId === activeTenant.tenantId ? (
              <div className="flex flex-col items-center gap-2 py-4 text-center">
                <CheckCircle2 className="h-10 w-10 text-[var(--fy-mark)]" />
                <h2 className="text-base font-semibold">
                  Screenshot Uploaded!
                </h2>
                <p className="text-xs text-muted-foreground">
                  Sent for {activeTenant.tenantName} (Room{" "}
                  {activeTenant.roomNumber}). Owner will verify and mark Paid
                  soon.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedForId(null)}
                  className="mt-2 cursor-pointer text-xs font-semibold text-[var(--fy-mark)] hover:underline"
                >
                  Upload another screenshot
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-muted/40 p-5 text-center transition hover:border-[var(--fy-mark)]">
                  {imageDataUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageDataUrl}
                        alt="Selected screenshot"
                        className="max-h-48 rounded-xl object-contain"
                      />
                      <span className="text-xs font-medium text-[var(--fy-mark)]">
                        Tap to change screenshot
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-7 w-7 text-[var(--fy-mark)]" />
                      <span className="text-xs font-semibold">
                        Tap to choose Payment Screenshot
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        PNG, JPG or WebP
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  UTR / Transaction Ref No. (Optional)
                  <Input
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    placeholder="e.g., 432189012345"
                    className="font-mono"
                  />
                </label>

                {error && (
                  <p className="text-xs font-medium text-red-600">{error}</p>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  disabled={!imageDataUrl || submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading Proof...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Submit Payment Proof
                    </>
                  )}
                </Button>
              </form>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
