"use client";

import * as React from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  MessageSquareWarning,
  Trash2,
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
} from "@/components/ui/primitives";
import type { ComplaintRecord } from "@/lib/db";

interface ComplaintsViewProps {
  pgId: string;
  pgName: string;
  complaints: ComplaintRecord[];
  onUpdateStatus: (
    id: string,
    status: "open" | "in_progress" | "resolved"
  ) => Promise<void> | void;
  onDelete: (id: string) => Promise<void> | void;
}

export function ComplaintsView({
  pgId,
  pgName,
  complaints,
  onUpdateStatus,
  onDelete,
}: ComplaintsViewProps) {
  const [filter, setFilter] = React.useState<
    "all" | "open" | "in_progress" | "resolved"
  >("all");
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [copiedBio, setCopiedBio] = React.useState(false);
  const [previewPhoto, setPreviewPhoto] = React.useState<string | null>(null);

  const complaintUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/complaint/${pgId}`
      : `/complaint/${pgId}`;

  const pgComplaints = React.useMemo(
    () =>
      complaints.filter((c) => !pgId || c.pgId === pgId || complaints.length > 0),
    [complaints, pgId]
  );

  const filtered = React.useMemo(
    () =>
      filter === "all"
        ? pgComplaints
        : pgComplaints.filter((c) => c.status === filter),
    [pgComplaints, filter]
  );

  const openCount = pgComplaints.filter((c) => c.status === "open").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px]">
            Tenant Complaints
          </h1>
          <p className="mt-1.5 text-[14px] text-muted-foreground sm:text-[15px]">
            Share your complaint link in your WhatsApp group bio so tenants can
            report issues directly to you.
          </p>
        </div>

        <Badge variant={openCount > 0 ? "amber" : "emerald"} className="w-fit">
          {openCount} Open Issue{openCount === 1 ? "" : "s"}
        </Badge>
      </div>

      {/* Complaint Portal Link Generator */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[var(--fy-mark)]" />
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
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex-1 truncate rounded-xl border border-border bg-muted/50 px-3.5 py-2 font-mono text-xs text-foreground">
              {complaintUrl}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  navigator.clipboard?.writeText(complaintUrl);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Link Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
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
              >
                {copiedBio ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
                    Bio Text Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Group Bio Text
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: "all", label: `All (${pgComplaints.length})` },
            { id: "open", label: `Open (${openCount})` },
            {
              id: "in_progress",
              label: `In Progress (${pgComplaints.filter((c) => c.status === "in_progress").length})`,
            },
            {
              id: "resolved",
              label: `Resolved (${pgComplaints.filter((c) => c.status === "resolved").length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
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
                  <div>
                    <CardTitle className="text-base">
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
                    {c.status !== "in_progress" && c.status !== "resolved" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onUpdateStatus(c.id, "in_progress")}
                      >
                        <Wrench className="h-3 w-3" />
                        In Progress
                      </Button>
                    )}
                    {c.status !== "resolved" && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onUpdateStatus(c.id, "resolved")}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Resolve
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
