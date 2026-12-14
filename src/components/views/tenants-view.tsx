"use client";

import * as React from "react";
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileDown,
  History,
  Pencil,
  Receipt,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  X,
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
import {
  formatAadharInput,
  formatIndianPhoneInput,
} from "@/lib/validators";
import {
  WaSimulateModal,
  type WaSimulatePayload,
} from "@/components/ui/wa-simulate-modal";
import {
  generateFernlyDepositReceiptPng,
  generateFernlyReceiptPng,
} from "@/lib/receipt-image";
import {
  printPoliceVerificationPdf,
  printTenantRegistrationPdf,
} from "@/lib/tenant-pdf";
import { getTenantMissingFields } from "@/lib/tenant-profile";
import type { PaymentRecord } from "@/lib/db";
import type { Room, Tenant } from "@/lib/mock-data";

interface TenantsViewProps {
  pgName: string;
  rentDueDay: number;
  elecRate: number;
  guestPlateRate: number;
  ownerPhone?: string;
  pgOwnerName?: string;
  pgArea?: string;
  pgOwnerSignature?: string;
  rooms: Room[];
  tenants: Tenant[];
  paymentHistory: PaymentRecord[];
  onUpdateTenant?: (payload: Record<string, unknown>) => Promise<void> | void;
  onUpdatePoliceVerification?: (payload: {
    tenantId: string;
    status: "pending" | "submitted" | "verified";
    referenceNumber?: string;
  }) => Promise<void> | void;
}

export function TenantsView({
  pgName,
  rentDueDay,
  elecRate,
  guestPlateRate,
  ownerPhone,
  pgOwnerName,
  pgArea,
  pgOwnerSignature,
  rooms,
  tenants,
  paymentHistory,
  onUpdateTenant,
  onUpdatePoliceVerification,
}: TenantsViewProps) {
  const [selectedRoomId, setSelectedRoomId] = React.useState<string>(
    () => rooms[0]?.id || "all"
  );
  const [selectedTenantId, setSelectedTenantId] = React.useState<string>(
    () => tenants[0]?.id || ""
  );
  const [policeStatusInput, setPoliceStatusInput] = React.useState<
    "pending" | "submitted" | "verified"
  >("pending");
  const [policeRefInput, setPoliceRefInput] = React.useState("");
  const [savingPolice, setSavingPolice] = React.useState(false);
  const [copiedPolice, setCopiedPolice] = React.useState(false);
  const [historyScope, setHistoryScope] = React.useState<"tenant" | "room">(
    "tenant"
  );
  const [simulatePayload, setSimulatePayload] =
    React.useState<WaSimulatePayload | null>(null);
  const [showDetailsModal, setShowDetailsModal] = React.useState(false);
  const [showEditModal, setShowEditModal] = React.useState(false);
  const [editSaving, setEditSaving] = React.useState(false);
  const [editForm, setEditForm] = React.useState({
    id: "",
    name: "",
    phone: "",
    monthlyRent: "",
    depositAmount: "",
    depositDate: "",
    occupation: "",
    aadhar: "",
    fatherPhone: "",
    emergencyPhone: "",
    address: "",
  });

  const openEditTenant = (t: Tenant) => {
    setEditForm({
      id: t.id,
      name: t.name || "",
      phone: t.phone || "",
      monthlyRent: String(t.monthlyRent || 0),
      depositAmount: String(t.depositAmount || 0),
      depositDate: t.depositDate || "",
      occupation: t.occupation || "",
      aadhar: t.aadhar || "",
      fatherPhone: t.fatherPhone || "",
      emergencyPhone: t.emergencyPhone || "",
      address: t.address || "",
    });
    setShowEditModal(true);
  };
  const [sendingLink, setSendingLink] = React.useState(false);
  const [linkFeedback, setLinkFeedback] = React.useState<string | null>(null);
  const [copiedProfileLink, setCopiedProfileLink] = React.useState(false);

  const activeTenantObj =
    tenants.find((t) => t.id === selectedTenantId) || tenants[0];
  React.useEffect(() => {
    setPoliceStatusInput(
      activeTenantObj?.policeVerificationStatus || "pending"
    );
    setPoliceRefInput(activeTenantObj?.policeVerificationRef || "");
  }, [
    activeTenantObj?.id,
    activeTenantObj?.policeVerificationStatus,
    activeTenantObj?.policeVerificationRef,
  ]);

  const handleSendProfileLink = async (tenant: Tenant) => {
    const url = `${window.location.origin}/complete-profile/${tenant.id}`;
    const missing = getTenantMissingFields(tenant);
    const pendingText =
      missing.length > 0
        ? `Pending details: ${missing.map((m) => m.label).join(", ")}.`
        : "";
    const message = [
      `Hi ${tenant.name},`,
      `Please complete your PG registration profile & digital signature for *${pgName}* using this link:`,
      url,
      pendingText,
    ]
      .filter(Boolean)
      .join("\n\n");

    setSendingLink(true);
    setLinkFeedback(null);
    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send-dm",
          phone: tenant.phone,
          message,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setLinkFeedback(`Profile completion link sent to ${tenant.name} on WhatsApp!`);
      } else {
        navigator.clipboard?.writeText(url);
        setLinkFeedback(
          `${data.error || "WhatsApp offline."} Link copied to clipboard instead.`
        );
      }
    } catch {
      navigator.clipboard?.writeText(url);
      setLinkFeedback("WhatsApp offline — profile link copied to clipboard.");
    } finally {
      setSendingLink(false);
    }
  };

  const roomFilteredTenants = React.useMemo(
    () =>
      selectedRoomId === "all"
        ? tenants
        : tenants.filter((t) => t.roomId === selectedRoomId),
    [tenants, selectedRoomId]
  );

  React.useEffect(() => {
    if (
      roomFilteredTenants.length > 0 &&
      !roomFilteredTenants.some((t) => t.id === selectedTenantId)
    ) {
      setSelectedTenantId(roomFilteredTenants[0].id);
    }
  }, [roomFilteredTenants, selectedTenantId]);

  const activeTenant =
    roomFilteredTenants.find((t) => t.id === selectedTenantId) ||
    roomFilteredTenants[0] ||
    null;

  const activeMissing = React.useMemo(
    () => (activeTenant ? getTenantMissingFields(activeTenant) : []),
    [activeTenant]
  );
  const isProfileComplete = activeTenant ? activeMissing.length === 0 : false;

  const handleRoomChange = (roomId: string) => {
    setSelectedRoomId(roomId);
    const list =
      roomId === "all"
        ? tenants
        : tenants.filter((t) => t.roomId === roomId);
    setSelectedTenantId(list[0]?.id || "");
  };

  const getRoomShare = (roomId: string) => {
    const room = rooms.find((r) => r.id === roomId);
    if (!room) return 0;
    const units = Math.max(0, room.currMeter - room.prevMeter);
    const occupants = Math.max(
      1,
      tenants.filter((t) => t.roomId === roomId).length
    );
    return Math.round((units * elecRate) / occupants);
  };

  const openSimulateDeposit = (t: Tenant) => {
    const depositAmt = t.depositAmount || t.monthlyRent || 0;
    const depositDate =
      t.depositDate ||
      new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    const img = generateFernlyDepositReceiptPng({
      pgName,
      tenantName: t.name,
      roomNumber: t.roomNumber,
      bedLabel: t.bedLabel,
      depositAmount: depositAmt,
      depositDate,
      monthlyRent: t.monthlyRent,
      receiptNo: `DEP-${String(Date.now()).slice(-6)}`,
    });
    setSimulatePayload({
      mode: "bill",
      title: `Simulate Deposit Receipt — ${t.name}`,
      message: `✅ *Security Deposit Receipt — ${pgName}*\n\nHi *${t.name}* 👋, welcome to *${pgName}* (Room ${t.roomNumber})!\n\n💰 *Security Deposit Received:* ₹${depositAmt.toLocaleString("en-IN")}\n📅 *Date:* ${depositDate}\n\nThank you! 🙏`,
      imageDataUrl: img || undefined,
      imageLabel: "Attached: Official Deposit Receipt",
      defaultPhone: t.phone || ownerPhone,
    });
  };

  const openSimulateRent = (t: Tenant) => {
    const elec = getRoomShare(t.roomId);
    const guest = (t.guestPlates || 0) * guestPlateRate;
    const total = t.monthlyRent + elec + guest;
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
    const img = generateFernlyReceiptPng({
      pgName,
      tenantName: t.name,
      roomNumber: t.roomNumber,
      bedLabel: t.bedLabel,
      monthLabel,
      rentAmount: t.monthlyRent,
      elecAmount: elec,
      guestAmount: guest,
      totalAmount: total,
      paidAtDisplay,
      receiptNo: `QB-${String(now.getTime()).slice(-6)}`,
    });
    setSimulatePayload({
      mode: "bill",
      title: `Simulate Rent Receipt — ${t.name}`,
      message: `✅ *Payment Receipt — ${pgName}*\n\nHi *${t.name}*, we have received *₹${total.toLocaleString("en-IN")}* for *${monthLabel}* (Room ${t.roomNumber}).\n\nThank you! 🙏`,
      imageDataUrl: img || undefined,
      imageLabel: "Attached: Official Rent Receipt",
      defaultPhone: t.phone || ownerPhone,
    });
  };

  const filteredHistory = React.useMemo(() => {
    if (!activeTenant) return [];
    if (historyScope === "room") {
      const ids = new Set(roomFilteredTenants.map((t) => t.id));
      return paymentHistory.filter((p) => ids.has(p.tenantId));
    }
    return paymentHistory.filter((p) => p.tenantId === activeTenant.id);
  }, [paymentHistory, activeTenant, historyScope, roomFilteredTenants]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px]">
          Tenants &amp; Receipts
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Pick a Room &amp; Tenant to view payment history and send Deposit or
          Rent receipts.
        </p>
      </div>

      {/* Step 1: Compact Room + Tenant Picker (Zero Long Lists!) */}
      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            1. Select Room
            <Select
              value={selectedRoomId}
              onChange={(e) => handleRoomChange(e.target.value)}
            >
              <option value="all">All Rooms ({rooms.length})</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Room {r.number}
                </option>
              ))}
            </Select>
          </label>

          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            2. Select Tenant ({roomFilteredTenants.length})
            <Select
              value={activeTenant?.id || ""}
              onChange={(e) => setSelectedTenantId(e.target.value)}
            >
              {roomFilteredTenants.length === 0 ? (
                <option value="">No tenants in this room</option>
              ) : (
                roomFilteredTenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (Room {t.roomNumber} · {t.bedLabel})
                  </option>
                ))
              )}
            </Select>
          </label>
        </div>
      </Card>

      {!activeTenant ? (
        <Card className="py-10 text-center text-xs text-muted-foreground">
          No tenants found. Add residents in Rooms &amp; Beds first.
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Selected Tenant Spotlight Card */}
          <Card className="min-w-0 lg:col-span-5">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--fy-soft)] text-[var(--fy-mark)]">
                    <UserRound className="h-5 w-5" />
                  </span>
                  <div>
                    <CardTitle className="text-base">
                      {activeTenant.name}
                    </CardTitle>
                    <p className="font-mono text-xs text-muted-foreground">
                      Room {activeTenant.roomNumber} · {activeTenant.bedLabel}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {isProfileComplete && (
                    <Badge variant="emerald">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Profile Complete
                    </Badge>
                  )}
                  <Badge
                    variant={
                      activeTenant.billStatus === "paid" ? "emerald" : "amber"
                    }
                  >
                    {activeTenant.billStatus === "paid"
                      ? "Rent Paid"
                      : "Rent Due"}
                  </Badge>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {activeTenant.noticeStatus === "active" &&
                activeTenant.vacatingDate && (
                  <div className="flex items-center gap-2 rounded-xl bg-amber-500/12 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-300">
                    <CalendarClock className="h-4 w-4 shrink-0" />
                    Vacating on {activeTenant.vacatingDate}
                  </div>
                )}

              <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-muted/50 p-3.5 text-xs">
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    Monthly Rent
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold">
                    ₹{activeTenant.monthlyRent.toLocaleString("en-IN")}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    Security Deposit
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-[var(--fy-mark)]">
                    {activeTenant.depositAmount
                      ? `₹${activeTenant.depositAmount.toLocaleString("en-IN")}`
                      : "Not set"}
                  </p>
                </div>
                <div className="col-span-2 border-t border-border/60 pt-2">
                  <p className="text-[11px] text-muted-foreground">
                    WhatsApp Contact
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-medium">
                    {activeTenant.phone}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => openSimulateDeposit(activeTenant)}
                  className="w-full justify-center"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
                  Deposit Receipt
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => openSimulateRent(activeTenant)}
                  className="w-full justify-center"
                >
                  <Receipt className="h-3.5 w-3.5" />
                  Rent Receipt
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    printTenantRegistrationPdf(activeTenant, pgName, rentDueDay)
                  }
                  className="w-full justify-center"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Registration PDF
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setLinkFeedback(null);
                    setShowDetailsModal(true);
                  }}
                  className="w-full justify-center"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View Details
                </Button>
                {onUpdateTenant && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openEditTenant(activeTenant)}
                    className="w-full justify-center sm:col-span-2"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Tenant Details
                  </Button>
                )}
              </div>

              {!isProfileComplete && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs">
                  <p className="font-semibold text-foreground">
                    Profile Incomplete ({activeMissing.length} pending)
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Missing: {activeMissing.map((m) => m.label).join(", ")}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={sendingLink}
                      onClick={() => handleSendProfileLink(activeTenant)}
                      className="flex-1 justify-center"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {sendingLink ? "Sending..." : "Send Profile Link"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const url = `${window.location.origin}/complete-profile/${activeTenant.id}`;
                        navigator.clipboard?.writeText(url);
                        setCopiedProfileLink(true);
                        setTimeout(() => setCopiedProfileLink(false), 2000);
                      }}
                    >
                      {copiedProfileLink ? (
                        <Check className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                  {linkFeedback && (
                    <p className="mt-2 text-[11px] font-medium text-[var(--fy-text)]">
                      {linkFeedback}
                    </p>
                  )}
                </div>
              )}

              {/* Police Verification (Bhaduat Nondhni) */}
              <div className="space-y-3 rounded-2xl border border-border/80 bg-muted/40 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                    {activeTenant.policeVerificationStatus === "verified" ? (
                      <ShieldCheck className="h-4 w-4 text-[var(--fy-mark)]" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-amber-600" />
                    )}
                    Police Verification
                  </span>
                  <Badge
                    variant={
                      activeTenant.policeVerificationStatus === "verified"
                        ? "emerald"
                        : activeTenant.policeVerificationStatus === "submitted"
                          ? "secondary"
                          : "amber"
                    }
                  >
                    {activeTenant.policeVerificationStatus === "verified"
                      ? "Verified"
                      : activeTenant.policeVerificationStatus === "submitted"
                        ? "Submitted"
                        : "Pending"}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      printPoliceVerificationPdf(
                        activeTenant,
                        pgName,
                        pgOwnerName,
                        ownerPhone,
                        pgArea,
                        pgOwnerSignature
                      )
                    }
                    className="h-9 justify-center whitespace-nowrap text-xs"
                  >
                    <FileDown className="h-3.5 w-3.5 shrink-0" />
                    Police PDF
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const summary = [
                        `Tenant Name: ${activeTenant.name}`,
                        `Father/Husband: ${activeTenant.fatherName || "-"}`,
                        `DOB: ${activeTenant.dob || "-"} | Gender: ${activeTenant.gender || "-"}`,
                        `Mobile: ${activeTenant.phone}`,
                        `Email: ${activeTenant.email || "-"}`,
                        `Aadhaar: ${activeTenant.aadhar || "Pending"}`,
                        `Address: ${activeTenant.address || "Pending"}`,
                        `Father/Guardian: ${activeTenant.fatherPhone || activeTenant.emergencyPhone || "-"}`,
                        `Occupation: ${activeTenant.occupation || "Student"} (${activeTenant.officeOrCollege || "-"})`,
                        `Stay: ${activeTenant.stayStartDate || "-"} to ${activeTenant.stayEndDate || "-"}`,
                        `PG: ${pgName} (Room ${activeTenant.roomNumber})`,
                        `Owner: ${pgOwnerName || "Owner"} (${ownerPhone || "-"})`,
                      ].join("\n");
                      navigator.clipboard?.writeText(summary);
                      setCopiedPolice(true);
                      setTimeout(() => setCopiedPolice(false), 2000);
                    }}
                    className="h-9 justify-center whitespace-nowrap text-xs"
                  >
                    {copiedPolice ? (
                      <>
                        <Check className="h-3.5 w-3.5 shrink-0 text-[var(--fy-mark)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 shrink-0" />
                        Copy Details
                      </>
                    )}
                  </Button>
                  <a
                    href="https://gujhome.gujarat.gov.in/portal/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    GujHome
                  </a>
                </div>

                {onUpdatePoliceVerification && (
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <Select
                          value={policeStatusInput}
                          onChange={(e) =>
                            setPoliceStatusInput(
                              e.target.value as "pending" | "submitted" | "verified"
                            )
                          }
                          className="h-9 w-full text-xs"
                        >
                          <option value="pending">Pending</option>
                          <option value="submitted">Submitted</option>
                          <option value="verified">Verified</option>
                        </Select>
                      </div>
                      <div className="sm:col-span-7">
                        <Input
                          value={policeRefInput}
                          onChange={(e) => setPoliceRefInput(e.target.value)}
                          placeholder="Portal Ref / Ack No."
                          className="h-9 w-full text-xs"
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={savingPolice}
                      onClick={async () => {
                        setSavingPolice(true);
                        try {
                          await onUpdatePoliceVerification({
                            tenantId: activeTenant.id,
                            status: policeStatusInput,
                            referenceNumber: policeRefInput,
                          });
                        } finally {
                          setSavingPolice(false);
                        }
                      }}
                      className="h-9 w-full justify-center text-xs"
                    >
                      {savingPolice ? "Saving..." : "Save Police Verification"}
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Selected Tenant Payment History */}
          <Card className="min-w-0 lg:col-span-7">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <History className="h-4 w-4 text-[var(--fy-mark)]" />
                  Payment History ({filteredHistory.length})
                </CardTitle>
                <CardDescription>
                  {historyScope === "tenant"
                    ? `Showing payments by ${activeTenant.name}`
                    : `Showing all payments in ${selectedRoomId === "all" ? "PG" : `Room ${activeTenant.roomNumber}`}`}
                </CardDescription>
              </div>

              <div className="inline-flex w-fit rounded-full bg-muted p-1 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setHistoryScope("tenant")}
                  className={`cursor-pointer rounded-full px-3 py-1 transition ${
                    historyScope === "tenant"
                      ? "fy-primary"
                      : "text-muted-foreground"
                  }`}
                >
                  This Tenant
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryScope("room")}
                  className={`cursor-pointer rounded-full px-3 py-1 transition ${
                    historyScope === "room"
                      ? "fy-primary"
                      : "text-muted-foreground"
                  }`}
                >
                  {selectedRoomId === "all" ? "All PG" : "Full Room"}
                </button>
              </div>
            </CardHeader>

            <CardContent>
              {filteredHistory.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  No payment records yet for {activeTenant.name}.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {filteredHistory.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-border bg-card p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">
                            {item.tenantName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Room {item.roomNumber} · {item.monthLabel}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-semibold text-[var(--fy-mark)]">
                          ₹{item.totalAmount.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-[11px]">
                        <span className="font-mono text-muted-foreground">
                          Rent ₹{item.rentAmount.toLocaleString("en-IN")} · Elec
                          ₹{item.elecAmount.toLocaleString("en-IN")}
                        </span>
                        <Badge variant="emerald">{item.paidAtDisplay}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Police Verification (Bhaduat Nondhni) */}
              <div className="space-y-3 rounded-2xl border border-border/80 bg-muted/40 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                    {activeTenant.policeVerificationStatus === "verified" ? (
                      <ShieldCheck className="h-4 w-4 text-[var(--fy-mark)]" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-amber-600" />
                    )}
                    Police Verification
                  </span>
                  <Badge
                    variant={
                      activeTenant.policeVerificationStatus === "verified"
                        ? "emerald"
                        : activeTenant.policeVerificationStatus === "submitted"
                          ? "secondary"
                          : "amber"
                    }
                  >
                    {activeTenant.policeVerificationStatus === "verified"
                      ? "Verified"
                      : activeTenant.policeVerificationStatus === "submitted"
                        ? "Submitted"
                        : "Pending"}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      printPoliceVerificationPdf(
                        activeTenant,
                        pgName,
                        pgOwnerName,
                        ownerPhone,
                        pgArea,
                        pgOwnerSignature
                      )
                    }
                    className="h-9 justify-center whitespace-nowrap text-xs"
                  >
                    <FileDown className="h-3.5 w-3.5 shrink-0" />
                    Police PDF
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const summary = [
                        `Tenant Name: ${activeTenant.name}`,
                        `Father/Husband: ${activeTenant.fatherName || "-"}`,
                        `DOB: ${activeTenant.dob || "-"} | Gender: ${activeTenant.gender || "-"}`,
                        `Mobile: ${activeTenant.phone}`,
                        `Email: ${activeTenant.email || "-"}`,
                        `Aadhaar: ${activeTenant.aadhar || "Pending"}`,
                        `Address: ${activeTenant.address || "Pending"}`,
                        `Father/Guardian: ${activeTenant.fatherPhone || activeTenant.emergencyPhone || "-"}`,
                        `Occupation: ${activeTenant.occupation || "Student"} (${activeTenant.officeOrCollege || "-"})`,
                        `Stay: ${activeTenant.stayStartDate || "-"} to ${activeTenant.stayEndDate || "-"}`,
                        `PG: ${pgName} (Room ${activeTenant.roomNumber})`,
                        `Owner: ${pgOwnerName || "Owner"} (${ownerPhone || "-"})`,
                      ].join("\n");
                      navigator.clipboard?.writeText(summary);
                      setCopiedPolice(true);
                      setTimeout(() => setCopiedPolice(false), 2000);
                    }}
                    className="h-9 justify-center whitespace-nowrap text-xs"
                  >
                    {copiedPolice ? (
                      <>
                        <Check className="h-3.5 w-3.5 shrink-0 text-[var(--fy-mark)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 shrink-0" />
                        Copy Details
                      </>
                    )}
                  </Button>
                  <a
                    href="https://gujhome.gujarat.gov.in/portal/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    GujHome
                  </a>
                </div>

                {onUpdatePoliceVerification && (
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <Select
                          value={policeStatusInput}
                          onChange={(e) =>
                            setPoliceStatusInput(
                              e.target.value as "pending" | "submitted" | "verified"
                            )
                          }
                          className="h-9 w-full text-xs"
                        >
                          <option value="pending">Pending</option>
                          <option value="submitted">Submitted</option>
                          <option value="verified">Verified</option>
                        </Select>
                      </div>
                      <div className="sm:col-span-7">
                        <Input
                          value={policeRefInput}
                          onChange={(e) => setPoliceRefInput(e.target.value)}
                          placeholder="Portal Ref / Ack No."
                          className="h-9 w-full text-xs"
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={savingPolice}
                      onClick={async () => {
                        setSavingPolice(true);
                        try {
                          await onUpdatePoliceVerification({
                            tenantId: activeTenant.id,
                            status: policeStatusInput,
                            referenceNumber: policeRefInput,
                          });
                        } finally {
                          setSavingPolice(false);
                        }
                      }}
                      className="h-9 w-full justify-center text-xs"
                    >
                      {savingPolice ? "Saving..." : "Save Police Verification"}
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tenant Full Details Modal */}
      {showDetailsModal && activeTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]">
          <Card className="max-h-[90dvh] w-full max-w-lg overflow-y-auto shadow-[var(--fy-pop)]">
            <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-lg">{activeTenant.name}</CardTitle>
                  {isProfileComplete && (
                    <Badge variant="emerald">Profile Complete</Badge>
                  )}
                </div>
                <CardDescription>
                  Room {activeTenant.roomNumber} · {activeTenant.bedLabel} ·{" "}
                  <span className="font-mono">{activeTenant.phone}</span>
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => setShowDetailsModal(false)}
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>

            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-muted/50 p-3.5">
                <div>
                  <p className="text-muted-foreground">Monthly Rent</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold">
                    ₹{activeTenant.monthlyRent.toLocaleString("en-IN")}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Security Deposit</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold">
                    {activeTenant.depositAmount
                      ? `₹${activeTenant.depositAmount.toLocaleString("en-IN")}`
                      : "Pending"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Deposit / Joining Date</p>
                  <p className="mt-0.5 font-medium">
                    {activeTenant.depositDate || "Pending"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Occupation / College</p>
                  <p className="mt-0.5 font-medium">
                    {activeTenant.occupation || "Pending"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Aadhar Number</p>
                  <p className="mt-0.5 font-mono font-medium">
                    {activeTenant.aadhar || "Pending"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Father&apos;s Mobile</p>
                  <p className="mt-0.5 font-mono font-medium">
                    {activeTenant.fatherPhone &&
                    activeTenant.fatherPhone.replace(/\D/g, "").length >= 10
                      ? activeTenant.fatherPhone
                      : "Pending"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Emergency Contact</p>
                  <p className="mt-0.5 font-mono font-medium">
                    {activeTenant.emergencyPhone &&
                    activeTenant.emergencyPhone.replace(/\D/g, "").length >=
                      10
                      ? activeTenant.emergencyPhone
                      : "Pending"}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground">Permanent Address</p>
                  <p className="mt-0.5 font-medium">
                    {activeTenant.address || "Pending"}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-muted/40 p-3.5">
                <p className="mb-2 text-muted-foreground">Digital Signature</p>
                {activeTenant.signatureDataUrl ? (
                  <img
                    src={activeTenant.signatureDataUrl}
                    alt={`${activeTenant.name} signature`}
                    className="h-20 rounded-xl border border-border bg-white p-1.5 object-contain"
                  />
                ) : (
                  <p className="font-medium text-amber-600">
                    Signature pending
                  </p>
                )}
              </div>

              {!isProfileComplete && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3">
                  <span className="text-[11px] font-medium text-foreground">
                    {activeMissing.length} field(s) pending completion
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    disabled={sendingLink}
                    onClick={() => handleSendProfileLink(activeTenant)}
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sendingLink ? "Sending..." : "Send Profile Link"}
                  </Button>
                </div>
              )}

              <div className="flex justify-end pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDetailsModal(false)}
                >
                  Close
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Edit Tenant Modal */}
      {showEditModal && onUpdateTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]">
          <Card className="max-h-[90dvh] w-full max-w-lg overflow-y-auto shadow-[var(--fy-pop)]">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-lg">Edit Tenant Details</CardTitle>
                <CardDescription>
                  Update phone number, rent, deposit, or KYC details
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setEditSaving(true);
                  try {
                    await onUpdateTenant({
                      id: editForm.id,
                      name: editForm.name,
                      phone: editForm.phone,
                      monthlyRent: Number(editForm.monthlyRent) || 0,
                      depositAmount: Number(editForm.depositAmount) || 0,
                      depositDate: editForm.depositDate,
                      occupation: editForm.occupation,
                      aadhar: editForm.aadhar,
                      fatherPhone: editForm.fatherPhone,
                      emergencyPhone: editForm.emergencyPhone,
                      address: editForm.address,
                    });
                    setShowEditModal(false);
                  } finally {
                    setEditSaving(false);
                  }
                }}
                className="space-y-3"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Full Name
                    <Input
                      required
                      value={editForm.name}
                      onChange={(e) =>
                        setEditForm({ ...editForm, name: e.target.value })
                      }
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    WhatsApp Phone
                    <Input
                      required
                      value={editForm.phone}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          phone: formatIndianPhoneInput(e.target.value),
                        })
                      }
                      className="font-mono"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Monthly Rent (₹)
                    <Input
                      type="number"
                      min={0}
                      value={editForm.monthlyRent}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          monthlyRent: e.target.value,
                        })
                      }
                      className="font-mono"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Security Deposit (₹)
                    <Input
                      type="number"
                      min={0}
                      value={editForm.depositAmount}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          depositAmount: e.target.value,
                        })
                      }
                      className="font-mono"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Deposit Date
                    <Input
                      type="date"
                      value={editForm.depositDate}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          depositDate: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Occupation
                    <Input
                      value={editForm.occupation}
                      onChange={(e) =>
                        setEditForm({ ...editForm, occupation: e.target.value })
                      }
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Aadhar Number
                    <Input
                      value={editForm.aadhar}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          aadhar: formatAadharInput(e.target.value),
                        })
                      }
                      className="font-mono"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Father&apos;s Mobile
                    <Input
                      value={editForm.fatherPhone}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          fatherPhone: formatIndianPhoneInput(e.target.value),
                        })
                      }
                      className="font-mono"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground sm:col-span-2">
                    Emergency Contact
                    <Input
                      value={editForm.emergencyPhone}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          emergencyPhone: formatIndianPhoneInput(
                            e.target.value
                          ),
                        })
                      }
                      className="font-mono"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground sm:col-span-2">
                    Permanent Address
                    <Input
                      value={editForm.address}
                      onChange={(e) =>
                        setEditForm({ ...editForm, address: e.target.value })
                      }
                    />
                  </label>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowEditModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={editSaving}>
                    {editSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      <WaSimulateModal
        open={Boolean(simulatePayload)}
        onClose={() => setSimulatePayload(null)}
        payload={simulatePayload}
      />
    </div>
  );
}
