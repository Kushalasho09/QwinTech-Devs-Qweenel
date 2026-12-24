"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertTriangle, Check, CheckCircle2, ChevronDown, History, Image as ImageIcon, Receipt, Send, X, Zap } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Input,
  Select,
} from "@/components/ui/primitives";
import { SlideToConfirm } from "@/components/ui/slide-to-confirm";
import { generateFernlyReceiptPng } from "@/lib/receipt-image";
import type { Room, Tenant } from "@/lib/mock-data";
import type { PaymentProof, PaymentRecord } from "@/lib/db";

interface BillingViewProps {
  rooms: Room[];
  tenants: Tenant[];
  paymentHistory: PaymentRecord[];
  paymentProofs: PaymentProof[];
  pgId?: string;
  pgName?: string;
  rentDueDay?: number;
  lateFeeEnabled?: boolean;
  lateFeePerDay?: number;
  lateFeeGraceDays?: number;
  rentReminderEnabled?: boolean;
  elecRate: number;
  guestPlateRate: number;
  upiId?: string;
  upiQrDataUrl?: string;
  billMessageTemplate?: string;
  ownerPhone?: string;
  onUpdateMeter: (roomId: string, prevMeter: number, currMeter: number) => void;
  onSendBill: (tenantId: string) => void;
  onSendRoomBills: (roomId: string) => void;
  onSendAllBills: () => void;
  onTogglePaid: (tenantId: string) => void;
  onReviewProof: (proofId: string, decision: "approve" | "reject") => Promise<void> | void;
}

export function BillingView({
  pgId,
  rooms,
  tenants,
  paymentHistory,
  paymentProofs,
  rentDueDay = 8,
  lateFeeEnabled = true,
  lateFeePerDay = 100,
  lateFeeGraceDays = 0,
  pgName = "Qweenel PG",
  elecRate,
  guestPlateRate,
  upiId,
  onUpdateMeter,
  onSendBill,
  onSendRoomBills,
  onSendAllBills,
  onTogglePaid,
  onReviewProof,
}: BillingViewProps) {
  const [subTab, setSubTab] = React.useState<"current" | "proofs" | "history">(
    "current"
  );
  const [reviewingId, setReviewingId] = React.useState<string | null>(null);
  const [historyRoomFilter, setHistoryRoomFilter] = React.useState("all");
  const [historyTenantFilter, setHistoryTenantFilter] = React.useState("all");
  const [bulkSent, setBulkSent] = React.useState(false);
  const [sendingReminders, setSendingReminders] = React.useState(false);
  const [reminderFeedback, setReminderFeedback] = React.useState<string | null>(
    null
  );
  const [roomSentId, setRoomSentId] = React.useState<string | null>(null);
  const [showMeterSplit, setShowMeterSplit] = React.useState(false);
  const [undoConfirmTenant, setUndoConfirmTenant] =
    React.useState<Tenant | null>(null);

  const handleDownloadReceipt = (
    tenant: Tenant,
    elecShare: number,
    guestCost: number,
    total: number
  ) => {
    const now = new Date();
    const monthLabel = now.toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
    });
    const paidAtDisplay = now.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const dataUrl = generateFernlyReceiptPng({
      pgName,
      tenantName: tenant.name,
      roomNumber: tenant.roomNumber,
      bedLabel: tenant.bedLabel,
      monthLabel,
      rentAmount: tenant.monthlyRent,
      elecAmount: elecShare,
      guestAmount: guestCost,
      totalAmount: total,
      paidAtDisplay,
      receiptNo: `QB-${String(now.getTime()).slice(-6)}`,
    });
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `Qweenel-Receipt-${tenant.name.replace(/\s+/g, "-")}.png`;
    link.click();
  };

  const [expandedRoomIds, setExpandedRoomIds] = React.useState<Set<string>>(
    () => new Set()
  );
  const [ledgerFilter, setLedgerFilter] = React.useState<"all" | "pending">(
    "all"
  );

  const toggleRoom = (roomId: string) => {
    setExpandedRoomIds((prev) => {
      const next = new Set(prev);
      if (next.has(roomId)) next.delete(roomId);
      else next.add(roomId);
      return next;
    });
  };

  const getRoomShare = (roomId: string) => {
    const room = rooms.find((r) => r.id === roomId);
    if (!room) return 0;
    const units = Math.max(0, room.currMeter - room.prevMeter);
    const totalElec = units * elecRate;
    const occupants = Math.max(
      1,
      tenants.filter((t) => t.roomId === roomId).length
    );
    return Math.round(totalElec / occupants);
  };

  const handleBulkSend = () => {
    onSendAllBills();
    setBulkSent(true);
    setTimeout(() => setBulkSent(false), 3000);
  };

  const handleRoomSend = (roomId: string) => {
    onSendRoomBills(roomId);
    setRoomSentId(roomId);
    setTimeout(() => setRoomSentId(null), 2500);
  };

  const allRoomsWithTenants = rooms.filter((r) =>
    tenants.some((t) => t.roomId === r.id)
  );
  const pendingRoomsCount = allRoomsWithTenants.filter((r) =>
    tenants.some((t) => t.roomId === r.id && t.billStatus !== "paid")
  ).length;
  const roomsWithTenants = allRoomsWithTenants
    .filter((r) => {
      if (ledgerFilter === "pending") {
        return tenants.some((t) => t.roomId === r.id && t.billStatus !== "paid");
      }
      return true;
    })
    .sort((a, b) => {
      const aPending = tenants.filter(
        (t) => t.roomId === a.id && t.billStatus !== "paid"
      ).length;
      const bPending = tenants.filter(
        (t) => t.roomId === b.id && t.billStatus !== "paid"
      ).length;
      if ((aPending > 0) !== (bPending > 0)) return aPending > 0 ? -1 : 1;
      return bPending - aPending;
    });

  const historyRoomTenants =
    historyRoomFilter === "all"
      ? tenants
      : tenants.filter((t) => t.roomId === historyRoomFilter);

  const filteredHistory =
    historyTenantFilter !== "all"
      ? paymentHistory.filter((p) => p.tenantId === historyTenantFilter)
      : historyRoomFilter !== "all"
        ? paymentHistory.filter((p) =>
            historyRoomTenants.some((t) => t.id === p.tenantId)
          )
        : paymentHistory;

  const totalCollected = filteredHistory.reduce(
    (sum, p) => sum + p.totalAmount,
    0
  );

  const todayDayOfMonth = new Date().getDate();
  const unpaidTenants = tenants.filter((t) => t.billStatus !== "paid");
  const paidTenants = tenants.filter((t) => t.billStatus === "paid");
  const getTenantLateFee = (t: Tenant) => {
    if (t.billStatus === "paid" || !lateFeeEnabled) return 0;
    const thresholdDay = rentDueDay + lateFeeGraceDays;
    return todayDayOfMonth > thresholdDay
      ? (todayDayOfMonth - thresholdDay) * lateFeePerDay
      : 0;
  };
  const getTenantTotal = (t: Tenant) =>
    t.monthlyRent +
    getRoomShare(t.roomId) +
    t.guestPlates * guestPlateRate +
    getTenantLateFee(t);
  const totalPendingAmount = unpaidTenants.reduce(
    (sum, t) => sum + getTenantTotal(t),
    0
  );
  const totalPaidAmount = paidTenants.reduce(
    (sum, t) => sum + getTenantTotal(t),
    0
  );
  const isOverdueEscalation =
    todayDayOfMonth >= rentDueDay + 3 && unpaidTenants.length > 0;
  const showReminderBanner =
    todayDayOfMonth >= rentDueDay && unpaidTenants.length > 0;

  const handleSendReminders = async () => {
    setSendingReminders(true);
    setReminderFeedback(null);
    try {
      const res = await fetch("/api/rent-reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: window.location.origin,
          force: true,
          ...(pgId ? { pgId } : {}),
        }),
      });
      const data = await res.json();
      setReminderFeedback(
        data.ok
          ? `Sent ${data.sentCount} rent reminder(s)${data.lateFeeApplied ? " with late fee" : ""} on WhatsApp!`
          : data.error || "Failed to send reminders."
      );
    } finally {
      setSendingReminders(false);
    }
  };

  return (
    <div className="space-y-4">
      {showReminderBanner && (
        <div
          className={`flex items-center justify-between gap-2.5 rounded-[18px] border px-3.5 py-2.5 text-xs ${
            isOverdueEscalation
              ? "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400"
              : "border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-300"
          }`}
        >
          <div className="flex items-center gap-2 truncate">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span className="truncate font-medium">
              {isOverdueEscalation ? "Overdue" : "Due"} ({rentDueDay}th) ·{" "}
              {unpaidTenants.length} unpaid
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={sendingReminders}
            className="shrink-0"
            onClick={handleSendReminders}
          >
            {sendingReminders ? "Sending..." : "Remind"}
          </Button>
        </div>
      )}
      {reminderFeedback && (
        <div className="rounded-2xl border border-border bg-card px-4 py-2.5 text-xs font-medium text-[var(--fy-text)]">
          {reminderFeedback}
        </div>
      )}
      {/* Top Sub-Tab Switcher: Current vs Proofs vs History */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid w-full grid-cols-3 gap-1 rounded-full bg-card p-1 shadow-[var(--fy-shadow)] sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => setSubTab("current")}
            className={`cursor-pointer truncate rounded-full px-2 py-1.5 text-center text-[11px] font-semibold transition-all sm:px-3.5 sm:text-xs ${
              subTab === "current"
                ? "fy-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Current
          </button>
          <button
            type="button"
            onClick={() => setSubTab("proofs")}
            className={`relative inline-flex cursor-pointer items-center justify-center gap-1 truncate rounded-full px-2 py-1.5 text-[11px] font-semibold transition-all sm:px-3.5 sm:text-xs ${
              subTab === "proofs"
                ? "fy-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ImageIcon className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
            <span>Proofs ({paymentProofs.length})</span>
            {paymentProofs.length > 0 && subTab !== "proofs" && (
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab("history")}
            className={`inline-flex cursor-pointer items-center justify-center gap-1 truncate rounded-full px-2 py-1.5 text-[11px] font-semibold transition-all sm:px-3.5 sm:text-xs ${
              subTab === "history"
                ? "fy-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <History className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
            <span>History ({paymentHistory.length})</span>
          </button>
        </div>

        {subTab === "history" && (
          <Badge variant="emerald" className="w-fit">
            Collected: ₹{totalCollected.toLocaleString("en-IN")}
          </Badge>
        )}
      </div>

      {subTab === "proofs" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
              Payment Proofs ({paymentProofs.length})
            </CardTitle>
            <CardDescription>
              Review tenant UPI screenshots. Verified images auto-delete to save
              storage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {paymentProofs.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No pending payment screenshots right now. When a tenant uploads
                proof via their bill link, it will appear here.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {paymentProofs.map((proof) => {
                  const busy = reviewingId === proof.id;
                  return (
                    <div
                      key={proof.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-3.5"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold">
                              {proof.tenantName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Room {proof.roomNumber} · {proof.uploadedAt}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-semibold text-[var(--fy-mark)]">
                            ₹{proof.amount.toLocaleString("en-IN")}
                          </span>
                        </div>

                        {proof.utrNumber && (
                          <p className="rounded-lg bg-muted/60 px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
                            UTR: {proof.utrNumber}
                          </p>
                        )}

                        <a
                          href={`/api/payment-proof?file=${encodeURIComponent(proof.fileName)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="block overflow-hidden rounded-xl border border-border bg-muted/30"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/api/payment-proof?file=${encodeURIComponent(proof.fileName)}`}
                            alt={`Payment proof from ${proof.tenantName}`}
                            className="h-48 w-full object-contain"
                          />
                        </a>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={async () => {
                            setReviewingId(proof.id);
                            await onReviewProof(proof.id, "reject");
                            setReviewingId(null);
                          }}
                        >
                          <X className="h-3.5 w-3.5 text-red-500" />
                          Reject
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={busy}
                          onClick={async () => {
                            setReviewingId(proof.id);
                            await onReviewProof(proof.id, "approve");
                            setReviewingId(null);
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Mark Paid
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ) : subTab === "history" ? (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Rent &amp; Electricity Payment History</CardTitle>
              <CardDescription>
                Exact date and timestamp of every tenant payment
              </CardDescription>
            </div>
            <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto">
              <Select
                value={historyRoomFilter}
                onChange={(e) => {
                  setHistoryRoomFilter(e.target.value);
                  setHistoryTenantFilter("all");
                }}
                className="sm:w-36"
              >
                <option value="all">All Rooms</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.number}
                  </option>
                ))}
              </Select>
              <Select
                value={historyTenantFilter}
                onChange={(e) => setHistoryTenantFilter(e.target.value)}
                className="sm:w-44"
              >
                <option value="all">
                  {historyRoomFilter === "all" ? "All Tenants" : "All in Room"}
                </option>
                {historyRoomTenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.bedLabel})
                  </option>
                ))}
              </Select>
            </div>
          </CardHeader>

          <CardContent>
            {filteredHistory.length === 0 ? (
              <div className="py-10 text-center">
                <History className="mx-auto h-9 w-9 text-muted-foreground" />
                <p className="mt-2.5 text-sm font-semibold text-foreground">
                  No payments recorded yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  When you click &ldquo;Mark Paid&rdquo; in Current Month, the
                  exact date &amp; amount will be logged here.
                </p>
              </div>
            ) : (
              <>
                {/* Mobile Stacked History Cards */}
                <div className="space-y-2.5 md:hidden">
                  {filteredHistory.map((item) => (
                    <div
                      key={item.id}
                      className="space-y-2.5 rounded-2xl border border-border bg-muted/35 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground">
                          {item.tenantName}
                        </p>
                        <span className="font-mono text-sm font-semibold text-[var(--fy-text)]">
                          ₹{item.totalAmount.toLocaleString("en-IN")}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">
                          Room {item.roomNumber} · {item.monthLabel}
                        </span>
                        <Badge
                          variant="emerald"
                          className="shrink-0 whitespace-nowrap text-[11px]"
                        >
                          {item.paidAtDisplay}
                        </Badge>
                      </div>

                      <div className="rounded-xl bg-card px-3 py-2 font-mono text-[11px] text-muted-foreground">
                        Rent ₹{item.rentAmount.toLocaleString("en-IN")} · Elec ₹
                        {item.elecAmount.toLocaleString("en-IN")}
                        {item.guestAmount > 0
                          ? ` · Guest ₹${item.guestAmount.toLocaleString("en-IN")}`
                          : ""}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Aligned History Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs text-muted-foreground">
                        <th className="pb-2.5 pr-3 font-medium">Tenant</th>
                        <th className="px-3 pb-2.5 font-medium">Room</th>
                        <th className="px-3 pb-2.5 font-medium">Month</th>
                        <th className="px-3 pb-2.5 text-right font-medium">
                          Rent
                        </th>
                        <th className="px-3 pb-2.5 text-right font-medium">
                          Electricity
                        </th>
                        <th className="px-3 pb-2.5 text-right font-medium">
                          Total Paid
                        </th>
                        <th className="pl-3 pb-2.5 text-right font-medium">
                          Paid Date &amp; Time
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredHistory.map((item) => (
                        <tr key={item.id} className="hover:bg-muted/40">
                          <td className="py-3 pr-3 font-medium text-foreground">
                            {item.tenantName}
                          </td>
                          <td className="px-3 py-3 font-mono text-xs text-muted-foreground">
                            {item.roomNumber}
                          </td>
                          <td className="px-3 py-3 text-xs text-muted-foreground">
                            {item.monthLabel}
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs tabular-nums">
                            ₹{item.rentAmount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs tabular-nums">
                            ₹{item.elecAmount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs font-semibold text-[var(--fy-text)] tabular-nums">
                            ₹{item.totalAmount.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <Badge
                              variant="emerald"
                              className="whitespace-nowrap"
                            >
                              {item.paidAtDisplay}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Top Financial Snapshot */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                setLedgerFilter((prev) =>
                  prev === "pending" ? "all" : "pending"
                )
              }
              className={`cursor-pointer rounded-[18px] border bg-card px-4 py-3 text-left shadow-[var(--fy-shadow)] transition-all ${
                ledgerFilter === "pending"
                  ? "border-amber-500/50 ring-1 ring-amber-500/30"
                  : "border-border/70 hover:border-border"
              }`}
            >
              <p className="text-[11px] font-medium text-muted-foreground">
                Pending ({unpaidTenants.length})
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
                ₹{totalPendingAmount.toLocaleString("en-IN")}
              </p>
            </button>
            <div className="rounded-[18px] border border-border/70 bg-card px-4 py-3 shadow-[var(--fy-shadow)]">
              <p className="text-[11px] font-medium text-muted-foreground">
                Collected ({paidTenants.length})
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-[var(--fy-mark)]">
                ₹{totalPaidAmount.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {/* Collapsible Room Electricity Meter Inputs */}
      <Card className="overflow-hidden p-0">
        <button
          type="button"
          onClick={() => setShowMeterSplit((prev) => !prev)}
          aria-expanded={showMeterSplit}
          className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3.5 text-left transition-colors hover:bg-muted/30"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 shrink-0 text-amber-500" />
              <span className="text-sm font-semibold text-foreground">
                Electricity Meter Split
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              ₹{elecRate}/unit{upiId ? ` · ${upiId}` : ""} · Tap to update readings
            </p>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
              showMeterSplit ? "rotate-180" : ""
            }`}
          />
        </button>

        {showMeterSplit && (
        <CardContent className="border-t border-border/70 p-4 sm:p-5">
          {rooms.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Add rooms first in Rooms &amp; Beds to calculate electricity meter
              splits.
            </p>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {rooms.map((room) => {
                const roomTenants = tenants.filter((t) => t.roomId === room.id);
                const units = Math.max(0, room.currMeter - room.prevMeter);
                const totalBill = units * elecRate;
                const occupants = Math.max(1, roomTenants.length);
                const perPerson = Math.round(totalBill / occupants);
                const isSent = roomSentId === room.id;

                return (
                  <div
                    key={room.id}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-muted/35 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          Room {room.number}
                        </span>
                        <span className="font-mono text-xs font-medium text-[var(--fy-text)]">
                          {units} units · ₹{totalBill.toLocaleString("en-IN")}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                            Prev Reading
                          </label>
                          <Input
                            type="number"
                            value={room.prevMeter}
                            onChange={(e) =>
                              onUpdateMeter(
                                room.id,
                                Number(e.target.value) || 0,
                                room.currMeter
                              )
                            }
                            className="h-9 bg-card font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                            Curr Reading
                          </label>
                          <Input
                            type="number"
                            value={room.currMeter}
                            onChange={(e) =>
                              onUpdateMeter(
                                room.id,
                                room.prevMeter,
                                Number(e.target.value) || 0
                              )
                            }
                            className="h-9 bg-card font-mono text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-3.5 space-y-3 border-t border-border pt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-foreground">
                          ₹{perPerson.toLocaleString("en-IN")}/head
                        </span>
                        <span className="text-muted-foreground">
                          {roomTenants.length} tenant
                          {roomTenants.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant={isSent ? "secondary" : "primary"}
                        disabled={roomTenants.length === 0}
                        onClick={() => handleRoomSend(room.id)}
                        className="h-9 w-full text-xs"
                      >
                        {isSent ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Sent to Tenants
                          </>
                        ) : (
                          <>
                            <Send className="h-3.5 w-3.5" />
                            Send to Tenants
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
        )}
      </Card>

      {/* Tenant Monthly Invoices — Collapsible Room Dropdown Cards */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
          <div className="min-w-0">
            <CardTitle>Monthly Rent Ledger</CardTitle>
            <CardDescription className="mt-0.5 truncate">
              Guest meals ₹{guestPlateRate}/plate
            </CardDescription>
          </div>
          {unpaidTenants.length === 0 ? (
            <Badge variant="emerald" className="shrink-0">
              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
              All Paid
            </Badge>
          ) : (
            <Badge variant="amber" className="shrink-0">
              {unpaidTenants.length} Pending
            </Badge>
          )}
        </CardHeader>

        <CardContent className="space-y-3.5">
          {unpaidTenants.length > 0 && (
            <SlideToConfirm
              tone="emerald"
              label={`Slide to Send All Bills (${unpaidTenants.length})`}
              busyLabel="Sending Bills"
              doneLabel="Bills Sent on WhatsApp"
              resetAfter={2500}
              icon={<Send className="size-5" strokeWidth={2.2} />}
              onConfirm={handleBulkSend}
            />
          )}
          {tenants.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No tenants yet. Add tenants in Rooms &amp; Beds to generate
              monthly invoices.
            </p>
          ) : (
            <>
              {/* Quick Filter Pill */}
              <div className="inline-flex rounded-full bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setLedgerFilter("all")}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    ledgerFilter === "all"
                      ? "fy-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All ({allRoomsWithTenants.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLedgerFilter("pending")}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    ledgerFilter === "pending"
                      ? "fy-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Pending ({pendingRoomsCount})
                </button>
              </div>

              {roomsWithTenants.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  All rooms are paid up!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {roomsWithTenants.map((room) => {
                    const roomTenants = tenants.filter(
                      (t) => t.roomId === room.id
                    );
                    const elecShare = getRoomShare(room.id);
                    const unpaidInRoom = roomTenants.filter(
                      (t) => t.billStatus !== "paid"
                    );
                    const pendingCount = unpaidInRoom.length;
                    const roomPendingAmount = unpaidInRoom.reduce(
                      (sum, t) => sum + getTenantTotal(t),
                      0
                    );
                    const roomTotal = roomTenants.reduce(
                      (sum, t) => sum + getTenantTotal(t),
                      0
                    );
                    const displayAmount =
                      pendingCount > 0 ? roomPendingAmount : roomTotal;
                    const isExpanded = expandedRoomIds.has(room.id);

                    return (
                      <div
                        key={room.id}
                        className="overflow-hidden rounded-2xl border border-border bg-muted/30"
                      >
                        {/* Clickable Room Dropdown Header */}
                        <button
                          type="button"
                          onClick={() => toggleRoom(room.id)}
                          aria-expanded={isExpanded}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/60"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="text-sm font-semibold text-foreground">
                              Room {room.number}
                            </span>
                            {pendingCount > 0 ? (
                              <Badge variant="amber">
                                {pendingCount} Pending
                              </Badge>
                            ) : (
                              <Badge variant="emerald">All Paid</Badge>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-2.5">
                            <span className="font-mono text-xs font-semibold text-foreground">
                              ₹{displayAmount.toLocaleString("en-IN")}
                            </span>
                            <ChevronDown
                              className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />
                          </div>
                        </button>

                        {/* Expandable Student List */}
                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.22 }}
                              className="overflow-hidden border-t border-border bg-card/60"
                            >
                              <div className="divide-y divide-border p-3">
                                {roomTenants.map((tenant) => {
                                  const guestCost =
                                    tenant.guestPlates * guestPlateRate;
                                  const lateFee = getTenantLateFee(tenant);
                                  const total =
                                    tenant.monthlyRent +
                                    elecShare +
                                    guestCost +
                                    lateFee;

                                  return (
                                    <div
                                      key={tenant.id}
                                      className="flex flex-col gap-3 py-3.5 first:pt-1.5 last:pb-1.5 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between gap-2 sm:justify-start">
                                          <div className="flex items-center gap-2">
                                            <p className="text-sm font-semibold text-foreground">
                                              {tenant.name}
                                            </p>
                                            {tenant.billStatus === "paid" ? (
                                              <Badge variant="emerald">
                                                Paid
                                              </Badge>
                                            ) : tenant.billStatus === "sent" ? (
                                              <Badge variant="default">
                                                UPI Sent
                                              </Badge>
                                            ) : (
                                              <Badge variant="amber">
                                                Pending
                                              </Badge>
                                            )}
                                          </div>
                                          <span className="font-mono text-sm font-semibold text-[var(--fy-text)] sm:hidden">
                                            ₹{total.toLocaleString("en-IN")}
                                          </span>
                                        </div>
                                        <p className="font-mono text-[11px] text-muted-foreground">
                                          {tenant.phone}
                                        </p>
                                        <p className="font-mono text-[11px] text-muted-foreground">
                                          Rent ₹
                                          {tenant.monthlyRent.toLocaleString(
                                            "en-IN"
                                          )}{" "}
                                          · Elec ₹
                                          {elecShare.toLocaleString("en-IN")}
                                          {guestCost > 0
                                            ? ` · Guest ₹${guestCost}`
                                            : ""}
                                          {lateFee > 0
                                            ? ` · Late ₹${lateFee.toLocaleString("en-IN")}`
                                            : ""}
                                        </p>
                                      </div>

                                      <div className="flex items-center gap-2 sm:justify-end">
                                        <span className="mr-2 hidden font-mono text-sm font-semibold text-[var(--fy-text)] sm:inline">
                                          ₹{total.toLocaleString("en-IN")}
                                        </span>

                                        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                                          {tenant.billStatus === "paid" ? (
                                            <>
                                              <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                  setUndoConfirmTenant(tenant)
                                                }
                                                className="h-9 w-full px-3 text-xs sm:h-8 sm:w-auto"
                                              >
                                                Undo
                                              </Button>
                                              <Button
                                                size="sm"
                                                onClick={() =>
                                                  handleDownloadReceipt(
                                                    tenant,
                                                    elecShare,
                                                    guestCost,
                                                    total
                                                  )
                                                }
                                                className="h-9 w-full px-3 text-xs sm:h-8 sm:w-auto"
                                              >
                                                <Receipt className="h-3.5 w-3.5" />
                                                Rent Receipt
                                              </Button>
                                            </>
                                          ) : (
                                            <>
                                              <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                  onTogglePaid(tenant.id)
                                                }
                                                className="h-9 w-full px-3 text-xs sm:h-8 sm:w-auto"
                                              >
                                                Mark Paid
                                              </Button>
                                              <Button
                                                size="sm"
                                                onClick={() =>
                                                  onSendBill(tenant.id)
                                                }
                                                className="h-9 w-full px-3 text-xs sm:h-8 sm:w-auto"
                                              >
                                                <Send className="h-3 w-3" />
                                                {tenant.billStatus === "sent"
                                                  ? "Resend"
                                                  : "Send UPI"}
                                              </Button>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
        </>
      )}

      {/* Undo Paid Confirmation Modal */}
      <AnimatePresence>
        {undoConfirmTenant && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              className="w-full max-w-sm rounded-[22px] bg-card p-5 shadow-[var(--fy-pop)]"
            >
              <h3 className="text-base font-semibold text-foreground">
                Mark as Unpaid?
              </h3>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Are you sure you want to undo the paid status for{" "}
                <span className="font-semibold text-foreground">
                  {undoConfirmTenant.name}
                </span>{" "}
                (Room {undoConfirmTenant.roomNumber})?
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setUndoConfirmTenant(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onTogglePaid(undoConfirmTenant.id);
                    setUndoConfirmTenant(null);
                  }}
                >
                  Yes, Undo
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
