"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertTriangle, Check, CheckCircle2, ChevronDown, History, Image as ImageIcon, Play, Receipt, Send, X, Zap } from "lucide-react";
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
import {
  WaSimulateModal,
  type WaSimulatePayload,
} from "@/components/ui/wa-simulate-modal";
import { renderBillMessage } from "@/lib/message-templates";
import { generateFernlyReceiptPng } from "@/lib/receipt-image";
import type { Room, Tenant } from "@/lib/mock-data";
import type { PaymentProof, PaymentRecord } from "@/lib/db";

interface BillingViewProps {
  rooms: Room[];
  tenants: Tenant[];
  paymentHistory: PaymentRecord[];
  paymentProofs: PaymentProof[];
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
  rooms,
  tenants,
  paymentHistory,
  paymentProofs,
  pgName = "Qweenel PG",
  rentDueDay = 8,
  lateFeeEnabled = true,
  lateFeePerDay = 100,
  lateFeeGraceDays = 0,
  rentReminderEnabled = true,
  elecRate,
  guestPlateRate,
  upiId,
  upiQrDataUrl,
  billMessageTemplate,
  ownerPhone,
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

  const todayDate = new Date().getDate();
  const thresholdDay = rentDueDay + lateFeeGraceDays;
  const currentLateFee =
    lateFeeEnabled && todayDate > thresholdDay
      ? (todayDate - thresholdDay) * lateFeePerDay
      : 0;
  const [simulatePayload, setSimulatePayload] =
    React.useState<WaSimulatePayload | null>(null);
  const [expandedRoomIds, setExpandedRoomIds] = React.useState<Set<string>>(
    () => new Set(rooms[0] ? [rooms[0].id] : [])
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

  const roomsWithTenants = rooms.filter((r) => {
    const rTenants = tenants.filter((t) => t.roomId === r.id);
    if (rTenants.length === 0) return false;
    if (ledgerFilter === "pending") {
      return rTenants.some((t) => t.billStatus !== "paid");
    }
    return true;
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
  const isOverdueEscalation =
    todayDayOfMonth >= rentDueDay + 3 && unpaidTenants.length > 0;
  const isInReminderWindow =
    todayDayOfMonth >= rentDueDay &&
    todayDayOfMonth < rentDueDay + 3 &&
    unpaidTenants.length > 0;

  return (
    <div className="space-y-6">
      {isOverdueEscalation && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-[20px] border border-red-500/25 bg-red-500/10 p-4 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold text-red-700 dark:text-red-400">
                Payment Not Received After 3 Reminder Days (Due {rentDueDay}th)
              </p>
              <p className="mt-0.5 text-muted-foreground">
                {unpaidTenants.length} tenant(s) still unpaid:{" "}
                {unpaidTenants.map((t) => `${t.name} (Room ${t.roomNumber})`).join(", ")}
              </p>
            </div>
          </div>
        </div>
      )}

      {isInReminderWindow && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[20px] border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              <strong>
                Auto Rent Reminder{" "}
                {rentReminderEnabled ? "Active" : "Paused"} (Due {rentDueDay}
                th):
              </strong>{" "}
              {unpaidTenants.length} unpaid tenant(s)
              {currentLateFee > 0
                ? ` · Late Fee ₹${currentLateFee.toLocaleString("en-IN")} active`
                : ""}
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={sendingReminders}
            onClick={async () => {
              setSendingReminders(true);
              setReminderFeedback(null);
              try {
                const res = await fetch("/api/rent-reminders", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    origin: window.location.origin,
                    force: true,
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
            }}
          >
            {sendingReminders ? "Sending..." : "Send Due Reminders"}
          </Button>
        </div>
      )}
      {reminderFeedback && (
        <div className="rounded-2xl border border-border bg-card px-4 py-2.5 text-xs font-medium text-[var(--fy-text)]">
          {reminderFeedback}
        </div>
      )}
      {/* Top Sub-Tab Switcher: Current Month vs Payment Proofs vs Payment History */}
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
            className={`inline-flex cursor-pointer items-center justify-center gap-1 truncate rounded-full px-2 py-1.5 text-[11px] font-semibold transition-all sm:px-3.5 sm:text-xs ${
              subTab === "proofs"
                ? "fy-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ImageIcon className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
            <span>Proofs ({paymentProofs.length})</span>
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
              <ImageIcon className="h-4 w-4 text-[var(--fy-mark)]" />
              Uploaded Payment Screenshots ({paymentProofs.length})
            </CardTitle>
            <CardDescription>
              Verify tenant UPI screenshots and mark Paid — images are deleted
              from server automatically after verification to save storage.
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
          {/* Room Electricity Meter Inputs */}
      <Card>
        <CardHeader className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-4 w-4 shrink-0 text-amber-500" />
              Electricity Meter Split
            </CardTitle>
            <CardDescription className="mt-1">
              Enter previous &amp; current meter readings to auto-calculate and
              send to roommates
            </CardDescription>
          </div>
          <Badge variant="emerald" className="w-fit shrink-0">
            Rate: ₹{elecRate}/unit{upiId ? ` · ${upiId}` : ""}
          </Badge>
        </CardHeader>

        <CardContent>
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
      </Card>

      {/* Tenant Monthly Invoices — Collapsible Room Dropdown Cards */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Monthly Rent &amp; UPI Invoice Ledger</CardTitle>
            <CardDescription>
              Tap any room to expand tenants · Guest meals ₹{guestPlateRate}
              /plate
            </CardDescription>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const sample =
                  tenants.find((t) => t.billStatus !== "paid") || tenants[0];
                const elec = sample ? getRoomShare(sample.roomId) : elecRate * 100;
                const guest = sample ? sample.guestPlates * guestPlateRate : 0;
                const rent = sample ? sample.monthlyRent : 8500;
                const total = rent + elec + guest;
                const upi = upiId || "owner@upi";
                const upiLink = `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(pgName)}&am=${total}&cu=INR`;
                const origin =
                  typeof window !== "undefined" ? window.location.origin : "";
                const proofLink = `${origin}/pay`;
                const msg = renderBillMessage(billMessageTemplate, {
                  name: sample?.name || "Tenant",
                  room: sample?.roomNumber || "A1",
                  month: new Date().toLocaleDateString("en-IN", {
                    month: "long",
                    year: "numeric",
                  }),
                  rent,
                  elec,
                  guest,
                  total,
                  upiId: upi,
                  upiLink,
                  proofLink,
                  dueDay: rentDueDay,
                });
                setSimulatePayload({
                  mode: "bill",
                  title: "Simulate Rent & Electricity Bill",
                  message: msg,
                  imageDataUrl: upiQrDataUrl || undefined,
                  defaultPhone: sample?.phone || ownerPhone,
                });
              }}
              className="flex-1 sm:flex-none"
            >
              <Play className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
              Simulate Bill
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const sample =
                  tenants.find((t) => t.billStatus === "paid") || tenants[0];
                const elec = sample ? getRoomShare(sample.roomId) : elecRate * 100;
                const guest = sample ? sample.guestPlates * guestPlateRate : 0;
                const rent = sample ? sample.monthlyRent : 8500;
                const total = rent + elec + guest;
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
                const receiptImg = generateFernlyReceiptPng({
                  pgName,
                  tenantName: sample?.name || "Rahul",
                  roomNumber: sample?.roomNumber || "A1",
                  bedLabel: sample?.bedLabel || "Bed A",
                  monthLabel,
                  rentAmount: rent,
                  elecAmount: elec,
                  guestAmount: guest,
                  totalAmount: total,
                  paidAtDisplay,
                  receiptNo: `QB-${String(now.getTime()).slice(-6)}`,
                });
                setSimulatePayload({
                  mode: "bill",
                  title: "Simulate Fernly Paid Receipt",
                  message: `✅ *Payment Receipt — ${pgName}*\n\nHi *${sample?.name || "Rahul"}*, we have received *₹${total.toLocaleString("en-IN")}* for *${monthLabel}* (Room ${sample?.roomNumber || "A1"}).\n\nThank you! 🙏`,
                  imageDataUrl: receiptImg || undefined,
                  imageLabel: "Attached: Official Rent Receipt",
                  defaultPhone: sample?.phone || ownerPhone,
                });
              }}
              className="flex-1 sm:flex-none"
            >
              <Receipt className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
              Simulate Receipt
            </Button>
            <Button
              size="sm"
              onClick={handleBulkSend}
              disabled={tenants.length === 0}
              className="flex-1 sm:flex-none"
            >
              {bulkSent ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Sent Pending Bills
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Send All Pending on WhatsApp
                </>
              )}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3.5">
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
                  All Rooms ({rooms.filter((r) => tenants.some((t) => t.roomId === r.id)).length})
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
                  Has Pending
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
                    const pendingCount = roomTenants.filter(
                      (t) => t.billStatus !== "paid"
                    ).length;
                    const roomTotal = roomTenants.reduce(
                      (sum, t) =>
                        sum +
                        t.monthlyRent +
                        elecShare +
                        t.guestPlates * guestPlateRate,
                      0
                    );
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
                              ₹{roomTotal.toLocaleString("en-IN")}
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
                                  const total =
                                    tenant.monthlyRent + elecShare + guestCost;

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
                                        </p>
                                      </div>

                                      <div className="flex items-center gap-2 sm:justify-end">
                                        <span className="mr-2 hidden font-mono text-sm font-semibold text-[var(--fy-text)] sm:inline">
                                          ₹{total.toLocaleString("en-IN")}
                                        </span>

                                        <div
                                          className={`grid w-full gap-2 sm:flex sm:w-auto ${
                                            tenant.billStatus !== "paid"
                                              ? "grid-cols-2"
                                              : "grid-cols-1"
                                          }`}
                                        >
                                          <Button
                                            size="sm"
                                            variant={
                                              tenant.billStatus === "paid"
                                                ? "secondary"
                                                : "outline"
                                            }
                                            onClick={() =>
                                              onTogglePaid(tenant.id)
                                            }
                                            className="h-9 w-full px-3 text-xs sm:h-8 sm:w-auto"
                                          >
                                            {tenant.billStatus === "paid"
                                              ? "Undo Paid"
                                              : "Mark Paid"}
                                          </Button>
                                          {tenant.billStatus !== "paid" && (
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

      <WaSimulateModal
        open={Boolean(simulatePayload)}
        onClose={() => setSimulatePayload(null)}
        payload={simulatePayload}
      />
    </div>
  );
}
