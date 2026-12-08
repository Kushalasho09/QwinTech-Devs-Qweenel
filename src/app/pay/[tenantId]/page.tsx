"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  IndianRupee,
  Loader2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { Badge, Button, Card, Input } from "@/components/ui/primitives";

interface BillInfo {
  tenantId: string;
  tenantName: string;
  roomNumber: string;
  bedLabel: string;
  billStatus: "paid" | "sent" | "pending";
  pgName: string;
  upiId: string;
  upiQrDataUrl: string;
  rentDueDay: number;
  rent: number;
  elec: number;
  guest: number;
  total: number;
  existingProof: {
    id: string;
    uploadedAt: string;
    utrNumber?: string;
  } | null;
}

function TenantPayContent() {
  const params = useParams<{ tenantId: string }>();
  const tenantId = params?.tenantId || "";

  const [loading, setLoading] = React.useState(true);
  const [bill, setBill] = React.useState<BillInfo | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [imageDataUrl, setImageDataUrl] = React.useState("");
  const [utrNumber, setUtrNumber] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [copiedUpi, setCopiedUpi] = React.useState(false);

  React.useEffect(() => {
    if (!tenantId) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/payment-proof?tenantId=${encodeURIComponent(tenantId)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Invoice not found.");
        } else {
          setBill(data);
        }
      } catch {
        if (active) setError("Unable to load invoice details.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [tenantId]);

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
    if (!imageDataUrl || !bill) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/payment-proof", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: bill.tenantId,
          imageDataUrl,
          utrNumber: utrNumber.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to upload screenshot.");
      } else {
        setSubmitted(true);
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
        Loading your PG invoice...
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-4 text-center">
        <QwinBotLogo size="sm" />
        <Card className="mt-4 w-full max-w-md p-6">
          <h1 className="text-lg font-semibold">Invoice Not Found</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {error || "This payment link may have expired or is invalid."}
          </p>
        </Card>
      </div>
    );
  }

  const upiLink = bill.upiId
    ? `upi://pay?pa=${encodeURIComponent(bill.upiId)}&pn=${encodeURIComponent(bill.pgName)}&am=${bill.total}&cu=INR`
    : "";

  return (
    <div className="min-h-dvh bg-background px-3 py-5 text-foreground sm:px-4 sm:py-8">
      <div className="mx-auto w-full max-w-[460px] space-y-4">
        <div className="flex items-center justify-between">
          <QwinBotLogo size="sm" />
          <Badge variant={bill.billStatus === "paid" ? "emerald" : "amber"}>
            {bill.billStatus === "paid" ? "Paid" : "Payment Due"}
          </Badge>
        </div>

        {/* Invoice Card */}
        <Card className="space-y-4 p-5">
          <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {bill.pgName}
              </p>
              <h1 className="text-xl font-semibold tracking-tight">
                {bill.tenantName}
              </h1>
              <p className="text-xs text-muted-foreground">
                Room {bill.roomNumber} · {bill.bedLabel}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-muted-foreground">
                Total Payable
              </p>
              <p className="font-mono text-2xl font-bold text-[var(--fy-mark)]">
                ₹{bill.total.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-muted/50 p-3 text-center text-xs">
            <div>
              <p className="text-[11px] text-muted-foreground">Rent</p>
              <p className="mt-0.5 font-mono font-semibold">
                ₹{bill.rent.toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Electricity</p>
              <p className="mt-0.5 font-mono font-semibold">
                ₹{bill.elec.toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Guests</p>
              <p className="mt-0.5 font-mono font-semibold">
                ₹{bill.guest.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {bill.upiQrDataUrl && (
            <div className="flex flex-col items-center rounded-2xl border border-border bg-white p-3 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bill.upiQrDataUrl}
                alt="PG Owner UPI QR"
                className="h-44 w-44 object-contain"
              />
              <p className="mt-1 text-[11px] font-medium text-slate-600">
                Scan QR with GPay, PhonePe, or Paytm
              </p>
            </div>
          )}

          {bill.upiId && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted/50 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase text-muted-foreground">
                  Owner UPI ID
                </p>
                <p className="truncate font-mono text-xs font-semibold">
                  {bill.upiId}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard?.writeText(bill.upiId);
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

        {/* Upload Screenshot Card */}
        <Card className="p-5">
          {bill.billStatus === "paid" ? (
            <div className="flex flex-col items-center gap-2 py-4 text-center">
              <CheckCircle2 className="h-10 w-10 text-[var(--fy-mark)]" />
              <h2 className="text-base font-semibold">
                Payment Already Verified!
              </h2>
              <p className="text-xs text-muted-foreground">
                Your PG owner has marked this month&apos;s bill as Paid.
              </p>
            </div>
          ) : submitted || bill.existingProof ? (
            <div className="flex flex-col items-center gap-2 py-4 text-center">
              <CheckCircle2 className="h-10 w-10 text-[var(--fy-mark)]" />
              <h2 className="text-base font-semibold">
                Payment Screenshot Submitted!
              </h2>
              <p className="text-xs text-muted-foreground">
                Your owner will verify your screenshot and mark your rent Paid
                shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setBill((prev) =>
                    prev ? { ...prev, existingProof: null } : prev
                  );
                }}
                className="mt-2 cursor-pointer text-xs font-semibold text-[var(--fy-mark)] hover:underline"
              >
                Upload a different screenshot
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h2 className="text-base font-semibold">
                  Upload Payment Screenshot
                </h2>
                <p className="text-xs text-muted-foreground">
                  After paying via UPI, upload your screenshot so the PG owner
                  can verify and mark Paid.
                </p>
              </div>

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
      </div>
    </div>
  );
}

export default function TenantPayPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background p-4 text-sm text-muted-foreground">
          Loading your PG invoice...
        </div>
      }
    >
      <TenantPayContent />
    </React.Suspense>
  );
}
