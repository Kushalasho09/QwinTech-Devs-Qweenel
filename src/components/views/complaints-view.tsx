"use client";

import * as React from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  MessageSquareWarning,
  Send,
  Trash2,
  UserCheck,
  Wrench,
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
  Select,
} from "@/components/ui/primitives";
import type { ComplaintRecord, StaffMember } from "@/lib/db";

interface ComplaintsViewProps {
  pgId: string;
  pgName: string;
  complaints: ComplaintRecord[];
  staff: StaffMember[];
  isStarterPlan?: boolean;
  onUpdateStatus: (
    id: string,
    status: "open" | "in_progress" | "resolved",
    assignment?: {
      assignedStaffId?: string;
      assignedStaffName?: string;
      assignedStaffPhone?: string;
      assignedNote?: string;
    }
  ) => Promise<void> | void;
  onDelete: (id: string) => Promise<void> | void;
}

export function ComplaintsView({
  pgId,
  pgName,
  complaints,
  staff,
  isStarterPlan = false,
  onUpdateStatus,
  onDelete,
}: ComplaintsViewProps) {
  const [filter, setFilter] = React.useState<
    "all" | "open" | "in_progress" | "staff_responses" | "resolved"
  >("all");
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [copiedBio, setCopiedBio] = React.useState(false);
  const [previewPhoto, setPreviewPhoto] = React.useState<string | null>(null);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  // Assign Staff modal state
  const [assignTarget, setAssignTarget] =
    React.useState<ComplaintRecord | null>(null);
  const [selectedStaffId, setSelectedStaffId] = React.useState("");
  const [assignNote, setAssignNote] = React.useState(
    "Please resolve/clean this today itself and upload completion photo + remarks on the link below."
  );
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const activeStaff = React.useMemo(
    () => staff.filter((s) => s.active),
    [staff]
  );

  const complaintUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/complaint/${pgId}`
      : `/complaint/${pgId}`;

  const pgComplaints = React.useMemo(
    () =>
      complaints.filter(
        (c) => !pgId || c.pgId === pgId || complaints.length > 0
      ),
    [complaints, pgId]
  );

  const staffResponsesCount = pgComplaints.filter(
    (c) => Boolean(c.staffCompletedAt)
  ).length;

  const filtered = React.useMemo(() => {
    if (filter === "all") return pgComplaints;
    if (filter === "staff_responses") {
      return pgComplaints.filter((c) => Boolean(c.staffCompletedAt));
    }
    return pgComplaints.filter((c) => c.status === filter);
  }, [pgComplaints, filter]);

  const openCount = pgComplaints.filter((c) => c.status === "open").length;
  const inProgressCount = pgComplaints.filter(
    (c) => c.status === "in_progress"
  ).length;
  const resolvedCount = pgComplaints.filter(
    (c) => c.status === "resolved"
  ).length;

  const openAssignModal = (c: ComplaintRecord) => {
    setAssignTarget(c);
    setSelectedStaffId(activeStaff[0]?.id || "");
    setAssignNote(
      "Please resolve/clean this today itself and upload completion photo + remarks on the link below."
    );
  };

  const sendWaDm = async (
    phone: string,
    message: string,
    imageDataUrl?: string
  ) => {
    if (!phone || phone.replace(/\D/g, "").length < 10) return false;
    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send-dm",
          phone,
          message,
          imageDataUrl,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  };

  const handleConfirmInProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget) return;
    setBusyId(assignTarget.id);
    setToastMsg(null);

    const chosenStaff = activeStaff.find((s) => s.id === selectedStaffId);

    await onUpdateStatus(assignTarget.id, "in_progress", {
      assignedStaffId: chosenStaff?.id || "",
      assignedStaffName: chosenStaff?.name || "",
      assignedStaffPhone: chosenStaff?.phone || "",
      assignedNote: assignNote.trim(),
    });

    // 1. Notify Tenant that complaint is In Progress
    let tenantNotified = false;
    if (assignTarget.tenantPhone) {
      const tenantMsg = [
        `Hi ${assignTarget.tenantName},`,
        `Your complaint (*${assignTarget.category}* · Room ${assignTarget.roomNumber}) at *${pgName}* is now *In Progress* and will be resolved shortly.`,
      ].join("\n\n");
      tenantNotified = await sendWaDm(assignTarget.tenantPhone, tenantMsg);
    }

    // 2. Notify Assigned Staff with original photo + task form link
    let staffNotified = false;
    if (chosenStaff) {
      const taskUrl = `${window.location.origin}/staff-task/${assignTarget.id}`;
      const staffMsg = [
        `*New Task Assigned — ${pgName}*`,
        `Room: *${assignTarget.roomNumber}* | Category: ${assignTarget.category}`,
        `Issue: ${assignTarget.description}`,
        assignNote.trim() ? `Note: ${assignNote.trim()}` : "",
        `Upload completion photo & remarks here:\n${taskUrl}`,
      ]
        .filter(Boolean)
        .join("\n\n");

      staffNotified = await sendWaDm(
        chosenStaff.phone,
        staffMsg,
        assignTarget.photoDataUrl
      );
    }

    setToastMsg(
      [
        "Marked In Progress.",
        tenantNotified ? "Tenant notified on WhatsApp." : "",
        chosenStaff
          ? staffNotified
            ? `Task sent to ${chosenStaff.name} on WhatsApp.`
            : `Assigned to ${chosenStaff.name} (WhatsApp offline).`
          : "",
      ]
        .filter(Boolean)
        .join(" ")
    );
    setBusyId(null);
    setAssignTarget(null);
  };

  const handleResolveComplaint = async (c: ComplaintRecord) => {
    setBusyId(c.id);
    setToastMsg(null);
    await onUpdateStatus(c.id, "resolved");

    let tenantNotified = false;
    if (c.tenantPhone) {
      const msg = [
        `Hi ${c.tenantName},`,
        `Your complaint (*${c.category}* · Room ${c.roomNumber}) at *${pgName}* is now *Resolved*!`,
        c.staffRemarks ? `Update: ${c.staffRemarks}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");
      tenantNotified = await sendWaDm(
        c.tenantPhone,
        msg,
        c.staffPhotoDataUrl || undefined
      );
    }

    setToastMsg(
      tenantNotified
        ? "Complaint resolved & completion update sent to tenant on WhatsApp!"
        : "Complaint marked as Resolved."
    );
    setBusyId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px]">
            Tenant Complaints
          </h1>
          <p className="mt-1.5 text-[14px] text-muted-foreground sm:text-[15px]">
            Share your complaint link, assign staff, review completion photos,
            and notify tenants on WhatsApp.
          </p>
        </div>

        <Badge
          variant={openCount > 0 ? "amber" : "emerald"}
          className="w-fit whitespace-nowrap"
        >
          {openCount} Open Issue{openCount === 1 ? "" : "s"}
        </Badge>
      </div>

      {toastMsg && (
        <div className="rounded-2xl border border-border bg-card px-4 py-2.5 text-xs font-medium text-[var(--fy-text)]">
          {toastMsg}
        </div>
      )}

      {/* Complaint Portal Link Generator */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
            <CardTitle className="text-base">
              Complaint Link for {pgName}
            </CardTitle>
          </div>
          <CardDescription>
            Paste this link in your PG WhatsApp Group description/bio or send it
            to any tenant.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 truncate rounded-xl border border-border bg-muted/50 px-3.5 py-2 font-mono text-xs text-foreground">
              {complaintUrl}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  navigator.clipboard?.writeText(complaintUrl);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
                className="w-full justify-center sm:w-auto"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    Copy Link
                  </>
                )}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  const text = `Facing any issue in ${pgName}? Submit your complaint here:\n${complaintUrl}`;
                  navigator.clipboard?.writeText(text);
                  setCopiedBio(true);
                  setTimeout(() => setCopiedBio(false), 2000);
                }}
                className="w-full justify-center sm:w-auto"
              >
                {copiedBio ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--fy-mark)]" />
                    Bio Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    Copy Bio Text
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filter Pills — Clean Mobile 2-col Grid, Desktop Inline */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {(
          [
            { id: "all", label: `All (${pgComplaints.length})` },
            { id: "open", label: `Open (${openCount})` },
            ...(isStarterPlan
              ? []
              : [
                  {
                    id: "in_progress" as const,
                    label: `In Progress (${inProgressCount})`,
                  },
                  {
                    id: "staff_responses" as const,
                    label: `Staff Responses (${staffResponsesCount})`,
                  },
                ]),
            { id: "resolved", label: `Resolved (${resolvedCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-center text-xs font-semibold transition-all ${
              filter === tab.id
                ? "fy-primary"
                : "bg-card text-muted-foreground shadow-[var(--fy-shadow)] hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Complaints List */}
      {filtered.length === 0 ? (
        <Card className="py-12 text-center">
          <MessageSquareWarning className="mx-auto h-9 w-9 text-muted-foreground" />
          <p className="mt-3 text-sm font-semibold">No complaints here</p>
          <p className="mt-1 text-xs text-muted-foreground">
            When tenants submit an issue via your link, it will appear here
            instantly.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="truncate text-base">
                      {c.tenantName} · Room {c.roomNumber}
                    </CardTitle>
                    <CardDescription className="mt-0.5">
                      {c.category}
                      {c.tenantPhone ? ` · ${c.tenantPhone}` : ""}
                    </CardDescription>
                  </div>
                  <Badge
                    variant={
                      c.status === "resolved"
                        ? "emerald"
                        : c.status === "in_progress"
                          ? "amber"
                          : "rose"
                    }
                    className="shrink-0 whitespace-nowrap"
                  >
                    {c.status === "resolved"
                      ? "Resolved"
                      : c.status === "in_progress"
                        ? "In Progress"
                        : "Open"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <p className="rounded-xl bg-muted/50 p-3 text-sm leading-relaxed text-foreground">
                  {c.description}
                </p>

                {c.photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setPreviewPhoto(c.photoDataUrl || null)}
                    className="block cursor-pointer overflow-hidden rounded-xl border border-border"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={c.photoDataUrl}
                      alt="Complaint attachment"
                      className="h-28 w-full object-cover"
                    />
                  </button>
                )}

                {c.assignedStaffName && (
                  <div className="flex items-center gap-2 rounded-xl bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-[var(--fy-mark)]" />
                    <span>
                      Assigned to{" "}
                      <span className="font-semibold text-foreground">
                        {c.assignedStaffName}
                      </span>
                    </span>
                  </div>
                )}

                {/* Staff Response Proof */}
                {c.staffCompletedAt && (
                  <div className="space-y-2 rounded-2xl border border-[var(--fy-mark)]/30 bg-[var(--fy-soft)]/50 p-3 text-xs">
                    <p className="font-semibold text-[var(--fy-text)]">
                      Staff Response Submitted
                    </p>
                    {c.staffRemarks && (
                      <p className="text-foreground">{c.staffRemarks}</p>
                    )}
                    {c.staffPhotoDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewPhoto(c.staffPhotoDataUrl || null)
                        }
                        className="block cursor-pointer overflow-hidden rounded-xl border border-border"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={c.staffPhotoDataUrl}
                          alt="Staff completion proof"
                          className="h-28 w-full object-cover"
                        />
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(c.createdAt).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {c.status === "open" && !isStarterPlan && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === c.id}
                        onClick={() => openAssignModal(c)}
                      >
                        <Wrench className="h-3 w-3" />
                        In Progress
                      </Button>
                    )}
                    {c.status !== "resolved" && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === c.id}
                        onClick={() => handleResolveComplaint(c)}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {busyId === c.id ? "Sending..." : "Completed"}
                      </Button>
                    )}
                    {c.status === "resolved" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onUpdateStatus(c.id, "open")}
                      >
                        <Clock className="h-3 w-3" />
                        Reopen
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDelete(c.id)}
                      className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-[var(--fy-rose)]"
                      title="Delete complaint"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Assign Staff & Mark In Progress Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-md shadow-[var(--fy-pop)]">
            <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-lg">
                  Mark In Progress &amp; Assign Staff
                </CardTitle>
                <CardDescription>
                  Notifies {assignTarget.tenantName} (Room{" "}
                  {assignTarget.roomNumber}) on WhatsApp and sends task link +
                  photo to staff.
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleConfirmInProgress} className="space-y-3.5">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Assign to Staff (from Chef &amp; Staff)
                  <Select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                  >
                    <option value="">
                      {activeStaff.length === 0
                        ? "No active staff added (notify tenant only)"
                        : "Skip staff assignment (notify tenant only)"}
                    </option>
                    {activeStaff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role}) · {s.phone}
                      </option>
                    ))}
                  </Select>
                </label>

                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Instruction / Note for Staff
                  <textarea
                    rows={3}
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                    className="w-full rounded-2xl border border-border bg-card px-3.5 py-2 text-sm text-foreground outline-none focus:border-[var(--fy-mark)]"
                  />
                </label>

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAssignTarget(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={busyId === assignTarget.id}>
                    <Send className="h-3.5 w-3.5" />
                    {busyId === assignTarget.id
                      ? "Sending..."
                      : "Confirm & Notify"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Photo Preview Modal */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
        >
          <div className="relative max-h-[85dvh] max-w-2xl">
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              className="absolute -top-3 -right-3 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-card text-foreground shadow-md"
            >
              <X className="h-4 w-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewPhoto}
              alt="Complaint photo"
              className="max-h-[80dvh] rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
