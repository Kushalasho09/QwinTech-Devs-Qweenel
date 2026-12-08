"use client";

import * as React from "react";
import {
  BellRing,
  CheckCircle2,
  Clock,
  Phone,
  QrCode,
  Send,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from "@/components/ui/primitives";
import type { PgClient } from "@/lib/admin-mock-data";
import type { AdminPaymentSettings, SubscriptionRequest } from "@/lib/db";

interface ApprovalsViewProps {
  requests: SubscriptionRequest[];
  clients: PgClient[];
  paymentSettings?: AdminPaymentSettings;
  onSavePaymentSettings?: (settings: AdminPaymentSettings) => Promise<void>;
  onReview: (
    requestId: string,
    decision: "approved" | "rejected",
    reviewNote?: string
  ) => Promise<void>;
  onSendReminders: (pgId?: string, force?: boolean) => Promise<string>;
  onSimulateExpiry?: (
    pgId: string,
    mode: "trial" | "expiring_1d" | "expired"
  ) => Promise<void>;
}

function getClientDaysLeft(client: PgClient): {
  daysLeft: number;
  formattedDate: string;
} {
  let expiry: Date;
  if (client.planExpiresAt) {
    const parsed = new Date(client.planExpiresAt);
    expiry = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  } else {
    const joined = new Date(client.joinedAt);
    const base = Number.isNaN(joined.getTime()) ? new Date() : joined;
    const days = client.status === "active" ? 30 : 14;
    expiry = new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
  }
  const daysLeft = Math.ceil(
    (expiry.getTime() - Date.now()) / (24 * 60 * 60 * 1000)
  );
  return {
    daysLeft,
    formattedDate: expiry.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
  };
}

export function ApprovalsView({
  requests,
  clients,
  paymentSettings,
  onSavePaymentSettings,
  onReview,
  onSendReminders,
  onSimulateExpiry,
}: ApprovalsViewProps) {
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [reminderBusy, setReminderBusy] = React.useState(false);
  const [reminderStatus, setReminderStatus] = React.useState<string | null>(
    null
  );
  const [previewScreenshot, setPreviewScreenshot] = React.useState<
    string | null
  >(null);
  const [simPgId, setSimPgId] = React.useState<string>(clients[0]?.id || "");
  const [simNote, setSimNote] = React.useState<string | null>(null);

  const [upiId, setUpiId] = React.useState(
    paymentSettings?.upiId || "9978217711@yespop"
  );
  const [payeeName, setPayeeName] = React.useState(
    paymentSettings?.payeeName || "Qwintech Devs"
  );
  const [qrDataUrl, setQrDataUrl] = React.useState(
    paymentSettings?.qrDataUrl || ""
  );
  const [savingPayment, setSavingPayment] = React.useState(false);
  const [paymentSavedMsg, setPaymentSavedMsg] = React.useState<string | null>(
    null
  );

  React.useEffect(() => {
    if (paymentSettings) {
      setUpiId(paymentSettings.upiId || "9978217711@yespop");
      setPayeeName(paymentSettings.payeeName || "Qwintech Devs");
      setQrDataUrl(paymentSettings.qrDataUrl || "");
    }
  }, [paymentSettings]);

  React.useEffect(() => {
    if (!simPgId && clients[0]?.id) {
      setSimPgId(clients[0].id);
    }
  }, [clients, simPgId]);

  const pending = requests.filter((r) => r.status === "pending");
  const history = requests.filter((r) => r.status !== "pending");

  const expiringClients = React.useMemo(() => {
    return clients
      .filter((c) => c.status === "trial" || c.status === "active")
      .map((c) => ({ client: c, ...getClientDaysLeft(c) }))
      .filter((x) => x.daysLeft <= 3)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [clients]);

  const handleDecision = async (
    requestId: string,
    decision: "approved" | "rejected"
  ) => {
    setBusyId(requestId);
    try {
      await onReview(requestId, decision);
    } finally {
      setBusyId(null);
    }
  };

  const handleTriggerReminders = async (pgId?: string, force = false) => {
    setReminderBusy(true);
    setReminderStatus(null);
    try {
      const msg = await onSendReminders(pgId, force);
      setReminderStatus(msg);
    } finally {
      setReminderBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px]">
            Plan Approvals &amp; Reminders
          </h1>
          <p className="mt-1.5 text-[14px] text-muted-foreground sm:text-[15px]">
            Verify manual payments to activate PG plans and send WhatsApp expiry reminders.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={reminderBusy}
          onClick={() => handleTriggerReminders(undefined, false)}
          className="w-full justify-center sm:w-auto"
        >
          <Send className="h-3.5 w-3.5" />
          {reminderBusy ? "Sending..." : "Send Expiry Reminders"}
        </Button>
      </div>

      {reminderStatus && (
        <div className="rounded-2xl border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground">
          {reminderStatus}
        </div>
      )}

      {/* Admin UPI & QR Payment Settings */}
      {onSavePaymentSettings && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <QrCode className="h-4 w-4 text-[var(--fy-mark)]" />
              Admin Payment UPI &amp; QR Code
            </CardTitle>
            <CardDescription>
              PG owners will see this UPI ID and QR code when buying a
              subscription plan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingPayment(true);
                setPaymentSavedMsg(null);
                try {
                  await onSavePaymentSettings({
                    upiId: upiId.trim() || "9978217711@yespop",
                    payeeName: payeeName.trim() || "Qwintech Devs",
                    qrDataUrl,
                  });
                  setPaymentSavedMsg("Admin UPI & QR saved!");
                } finally {
                  setSavingPayment(false);
                }
              }}
              className="grid gap-4 sm:grid-cols-12 sm:items-end"
            >
              <label className="grid gap-1 text-xs font-medium text-muted-foreground sm:col-span-4">
                Payee Name
                <Input
                  value={payeeName}
                  onChange={(e) => setPayeeName(e.target.value)}
                  placeholder="Qwintech Devs"
                />
              </label>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground sm:col-span-4">
                UPI ID
                <Input
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="9978217711@yespop"
                  className="font-mono"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2 sm:col-span-4">
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-muted">
                  <Upload className="h-3.5 w-3.5" />
                  {qrDataUrl ? "Change QR" : "Upload QR"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === "string") {
                          setQrDataUrl(reader.result);
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                    className="hidden"
                  />
                </label>

                <Button type="submit" size="sm" disabled={savingPayment}>
                  {savingPayment ? "Saving..." : "Save UPI & QR"}
                </Button>
              </div>

              {qrDataUrl && (
                <div className="flex items-center gap-3 sm:col-span-12">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt="Admin UPI QR"
                    className="h-24 w-24 rounded-xl border border-border bg-white p-1 object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setQrDataUrl("")}
                    className="cursor-pointer text-xs font-medium text-[var(--fy-rose)] hover:underline"
                  >
                    Remove QR
                  </button>
                </div>
              )}

              {paymentSavedMsg && (
                <p className="text-xs font-medium text-[var(--fy-mark)] sm:col-span-12">
                  {paymentSavedMsg}
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      )}

      {/* Pending Approvals */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold">Pending Approvals</h2>
          <Badge variant={pending.length > 0 ? "amber" : "secondary"}>
            {pending.length}
          </Badge>
        </div>

        {pending.length === 0 ? (
          <Card>
            <CardContent className="flex items-center gap-3 p-5 text-sm text-muted-foreground">
              <CheckCircle2 className="h-5 w-5 text-[var(--fy-mark)]" />
              No pending subscription requests right now.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pending.map((req) => (
              <Card key={req.id} className="ring-1 ring-amber-500/30">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{req.pgName}</CardTitle>
                      <CardDescription className="mt-0.5">
                        {req.ownerName} ·{" "}
                        <span className="font-mono">{req.ownerPhone}</span>
                      </CardDescription>
                    </div>
                    <Badge variant="amber">
                      <Clock className="mr-1 h-3 w-3" />
                      Pending
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl bg-muted/60 px-3.5 py-2.5 text-sm">
                    <div>
                      <p className="font-semibold">
                        {req.planName}
                        {req.pgCount > 1 ? ` (${req.pgCount} PGs)` : ""}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Requested{" "}
                        {new Date(req.requestedAt).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <span className="font-mono text-lg font-bold">
                      ₹{req.amount.toLocaleString("en-IN")}
                    </span>
                  </div>

                  {req.utrOrNote && (
                    <p className="rounded-xl bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                      Ref / Note:{" "}
                      <span className="font-medium text-foreground">
                        {req.utrOrNote}
                      </span>
                    </p>
                  )}

                  {req.screenshotDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewScreenshot(req.screenshotDataUrl || null)
                      }
                      className="block w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-muted/20 p-1 text-left transition-opacity hover:opacity-90"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={req.screenshotDataUrl}
                        alt={`Payment screenshot for ${req.pgName}`}
                        className="h-32 w-full rounded-lg object-cover"
                      />
                      <span className="mt-1 block px-1 text-[11px] font-medium text-[var(--fy-mark)]">
                        Click to zoom payment screenshot
                      </span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === req.id}
                      onClick={() => handleDecision(req.id, "rejected")}
                      className="justify-center text-rose-600 hover:bg-rose-500/10"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId === req.id}
                      onClick={() => handleDecision(req.id, "approved")}
                      className="justify-center"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve &amp; Activate
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Expiring Soon PGs */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold">
            Expiring Soon (≤ 3 Days)
          </h2>
          <Badge variant={expiringClients.length > 0 ? "rose" : "secondary"}>
            {expiringClients.length}
          </Badge>
        </div>

        {expiringClients.length === 0 ? (
          <Card>
            <CardContent className="p-5 text-sm text-muted-foreground">
              All active and trial PG plans have more than 3 days remaining.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {expiringClients.map(({ client, daysLeft, formattedDate }) => (
              <Card key={client.id}>
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <BellRing className="h-4 w-4 shrink-0 text-amber-600" />
                      <p className="truncate text-sm font-semibold">
                        {client.name}
                      </p>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      {client.ownerName} · {client.ownerPhone}
                    </p>
                    <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                      {daysLeft < 0
                        ? `Expired on ${formattedDate}`
                        : daysLeft === 0
                          ? `Expires today (${formattedDate})`
                          : `Expires on ${formattedDate} (${daysLeft}d left)`}
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={reminderBusy}
                    onClick={() => handleTriggerReminders(client.id, true)}
                    className="shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Remind
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* History */}
      {history.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-semibold">Recent History</h2>
          <div className="space-y-2">
            {history.slice(0, 15).map((req) => (
              <Card key={req.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-sm">
                  <div>
                    <span className="font-semibold">{req.pgName}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      · {req.planName} (₹{req.amount.toLocaleString("en-IN")})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {req.reviewedAt
                        ? new Date(req.reviewedAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                          })
                        : ""}
                    </span>
                    <Badge
                      variant={
                        req.status === "approved" ? "emerald" : "rose"
                      }
                    >
                      {req.status === "approved" ? "Approved" : "Rejected"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Simulator for Testing */}
      {onSimulateExpiry && clients.length > 0 && (
        <Card className="border border-dashed border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Simulate Subscription State (Testing)
            </CardTitle>
            <CardDescription className="text-xs">
              Quickly test Free Trial, 1-Day Expiring Reminder, or Expired Buy
              Plan flow for any PG.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Select
              value={simPgId}
              onChange={(e) => setSimPgId(e.target.value)}
              className="sm:w-56"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.status})
                </option>
              ))}
            </Select>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async () => {
                  await onSimulateExpiry(simPgId, "trial");
                  setSimNote("Reset to 14-day Free Trial — Buy Plan enabled!");
                }}
              >
                Reset to Free Trial
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async () => {
                  await onSimulateExpiry(simPgId, "expiring_1d");
                  setSimNote("Set expiry to 1 day left (appears in Expiring Soon).");
                }}
              >
                Expire in 1 Day
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async () => {
                  await onSimulateExpiry(simPgId, "expired");
                  setSimNote("Marked as Expired — owner can now renew & upload screenshot.");
                }}
              >
                Mark Expired
              </Button>
            </div>
            {simNote && (
              <span className="text-xs font-medium text-[var(--fy-mark)]">
                {simNote}
              </span>
            )}
          </CardContent>
        </Card>
      )}

      {/* Zoom Screenshot Modal */}
      {previewScreenshot && (
        <div
          onClick={() => setPreviewScreenshot(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
        >
          <div className="relative max-h-[88dvh] max-w-2xl">
            <button
              type="button"
              onClick={() => setPreviewScreenshot(null)}
              className="absolute -top-3 -right-3 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-card text-foreground shadow-md"
            >
              <X className="h-4 w-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewScreenshot}
              alt="Payment screenshot"
              className="max-h-[82dvh] rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
