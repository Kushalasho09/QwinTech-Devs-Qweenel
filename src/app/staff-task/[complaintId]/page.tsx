"use client";

import * as React from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Upload,
  Wrench,
} from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { QwintechFooter } from "@/components/qwintech-footer";
import { Badge, Button, Card } from "@/components/ui/primitives";
import type { ComplaintRecord } from "@/lib/db";

function StaffTaskContent() {
  const params = useParams<{ complaintId: string }>();
  const searchParams = useSearchParams();
  const complaintId = params?.complaintId || "";
  const taskToken = searchParams.get("token") || "";

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [complaint, setComplaint] = React.useState<ComplaintRecord | null>(
    null
  );

  const [staffPhotoDataUrl, setStaffPhotoDataUrl] = React.useState("");
  const [photoName, setPhotoName] = React.useState("");
  const [staffRemarks, setStaffRemarks] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  React.useEffect(() => {
    if (!complaintId) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/staff-task/${encodeURIComponent(complaintId)}${taskToken ? `?token=${encodeURIComponent(taskToken)}` : ""}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Task link is invalid.");
        } else {
          setComplaint(data.complaint);
          if (data.complaint?.staffRemarks) {
            setStaffRemarks(data.complaint.staffRemarks);
          }
          if (data.complaint?.staffPhotoDataUrl) {
            setStaffPhotoDataUrl(data.complaint.staffPhotoDataUrl);
          }
        }
      } catch {
        if (active) setError("Could not load task details.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [complaintId]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setStaffPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffPhotoDataUrl && !staffRemarks.trim()) {
      setError("Please upload a completion photo or write remarks.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/staff-task/${encodeURIComponent(complaintId)}${taskToken ? `?token=${encodeURIComponent(taskToken)}` : ""}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            staffPhotoDataUrl,
            staffRemarks: staffRemarks.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit task proof.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Network error while submitting task proof.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading assigned task...
        </div>
      </div>
    );
  }

  if (error && !complaint) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md text-center">
          <AlertCircle className="mx-auto h-9 w-9 text-[var(--fy-rose)]" />
          <h1 className="mt-3 text-lg font-semibold">Task Unavailable</h1>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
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
            Work Proof Submitted!
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your completion photo and remarks have been sent to the PG owner.
            You can close this page now.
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
          <Badge variant="emerald">
            {complaint?.pgName} · Room {complaint?.roomNumber}
          </Badge>
        </div>

        <Card className="p-5 sm:p-7">
          <div className="flex items-start gap-3 border-b border-border/60 pb-4">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--fy-soft)] text-[var(--fy-mark)]">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Staff Task Completion Form
              </h1>
              <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                {complaint?.assignedStaffName
                  ? `Assigned to ${complaint.assignedStaffName}`
                  : "Assigned Staff"}{" "}
                · {complaint?.category}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3 rounded-2xl bg-muted/50 p-3.5 text-xs">
            <p className="font-semibold text-foreground">
              Issue Details (Room {complaint?.roomNumber}):
            </p>
            <p className="text-sm text-foreground">{complaint?.description}</p>
            {complaint?.assignedNote && (
              <p className="rounded-xl bg-amber-500/10 px-3 py-2 font-medium text-amber-800 dark:text-amber-300">
                Owner Note: {complaint.assignedNote}
              </p>
            )}
            {complaint?.photoDataUrl && (
              <div className="overflow-hidden rounded-xl border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={complaint.photoDataUrl}
                  alt="Reported issue"
                  className="max-h-48 w-full object-cover"
                />
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[var(--fy-rose-bg)] px-4 py-3 text-xs font-medium text-[var(--fy-rose)]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <label className="block cursor-pointer rounded-2xl border border-dashed border-border bg-muted/30 p-4 text-center transition-colors hover:bg-muted/50">
              <Upload className="mx-auto h-5 w-5 text-muted-foreground" />
              <p className="mt-1.5 text-xs font-semibold text-foreground">
                {photoName || "Upload Completion Photo (After Cleaning / Fix)"}
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>

            {staffPhotoDataUrl && (
              <div className="overflow-hidden rounded-xl border border-border bg-muted/20 p-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={staffPhotoDataUrl}
                  alt="Completion proof preview"
                  className="max-h-44 w-full rounded-lg object-contain"
                />
              </div>
            )}

            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              Staff Remarks
              <textarea
                rows={3}
                value={staffRemarks}
                onChange={(e) => setStaffRemarks(e.target.value)}
                placeholder="e.g. Room and bathroom cleaned properly..."
                className="w-full rounded-2xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-[var(--fy-mark)]"
              />
            </label>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full justify-center"
            >
              {submitting ? "Submitting Proof..." : "Submit Completion Proof"}
            </Button>
          </form>
        </Card>

        <QwintechFooter />
      </div>
    </div>
  );
}

export default function StaffTaskPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background p-6 text-sm text-muted-foreground">
          Loading task...
        </div>
      }
    >
      <StaffTaskContent />
    </React.Suspense>
  );
}
