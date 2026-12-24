"use client";

import * as React from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";

interface RoomItem {
  id: string;
  number: string;
}

interface TenantNoticeItem {
  id: string;
  name: string;
  roomId: string;
  roomNumber: string;
  bedLabel: string;
  depositAmount: number;
  noticeStatus: "active" | "none";
  vacatingDate: string;
}

function getDefaultVacateDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

export default function NoticeFormPage() {
  const [loading, setLoading] = React.useState(true);
  const [pgName, setPgName] = React.useState("Qweenel PG");
  const [rooms, setRooms] = React.useState<RoomItem[]>([]);
  const [tenants, setTenants] = React.useState<TenantNoticeItem[]>([]);

  const [selectedRoomId, setSelectedRoomId] = React.useState("");
  const [selectedTenantId, setSelectedTenantId] = React.useState("");
  const [vacatingDate, setVacatingDate] = React.useState("");
  const [reason, setReason] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [submittedInfo, setSubmittedInfo] = React.useState<{
    tenantName: string;
    roomNumber: string;
    vacatingDate: string;
  } | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setVacatingDate(getDefaultVacateDate());
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/notice", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        setPgName(data.pgName || "Qweenel PG");
        const roomList: RoomItem[] = data.rooms || [];
        const tenantList: TenantNoticeItem[] = data.tenants || [];
        setRooms(roomList);
        setTenants(tenantList);
        if (roomList.length > 0) {
          setSelectedRoomId(roomList[0].id);
          const first = tenantList.find((t) => t.roomId === roomList[0].id);
          if (first) setSelectedTenantId(first.id);
        }
      } catch {
        if (active) setError("Unable to load PG room details.");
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
    () => roomTenants.find((t) => t.id === selectedTenantId) || null,
    [roomTenants, selectedTenantId]
  );

  const noticeDays = React.useMemo(() => {
    if (!vacatingDate) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(vacatingDate);
    target.setHours(0, 0, 0, 0);
    return Math.round((target.getTime() - today.getTime()) / 86400000);
  }, [vacatingDate]);

  const handleRoomChange = (roomId: string) => {
    setSelectedRoomId(roomId);
    const list = tenants.filter((t) => t.roomId === roomId);
    setSelectedTenantId(list[0]?.id || "");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTenant || !vacatingDate) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/notice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenant.id,
          vacatingDate,
          reason: reason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to submit notice.");
      } else {
        setSubmittedInfo({
          tenantName: data.tenantName,
          roomNumber: data.roomNumber,
          vacatingDate: data.vacatingDate,
        });
      }
    } catch {
      setError("Network error submitting notice.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-4 text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading notice form...
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background px-3 py-5 text-foreground sm:px-4 sm:py-8">
      <div className="mx-auto w-full max-w-[460px] space-y-4">
        <div className="flex items-center justify-between">
          <QwinBotLogo size="sm" />
          <Badge variant="emerald">{pgName}</Badge>
        </div>

        <Card className="p-5 sm:p-6">
          {submittedInfo ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <CheckCircle2 className="h-11 w-11 text-[var(--fy-mark)]" />
              <h1 className="text-xl font-semibold">Notice Submitted!</h1>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Thank you, <strong>{submittedInfo.tenantName}</strong> (Room{" "}
                {submittedInfo.roomNumber}). Your vacating date{" "}
                <strong className="font-mono">
                  {submittedInfo.vacatingDate}
                </strong>{" "}
                has been updated for the PG owner.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSubmittedInfo(null)}
              >
                Submit Another Notice
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h1 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                  <CalendarClock className="h-5 w-5 text-[var(--fy-mark)]" />
                  30-Day Leave / Notice Form
                </h1>
                <p className="mt-1 text-xs text-muted-foreground">
                  Select your room, name, and move-out date to notify PG
                  management.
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
                    onChange={(e) => setSelectedTenantId(e.target.value)}
                  >
                    {roomTenants.length === 0 ? (
                      <option value="">No tenants in room</option>
                    ) : (
                      roomTenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.bedLabel})
                        </option>
                      ))
                    )}
                  </Select>
                </label>
              </div>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Move-Out / Vacating Date
                <div className="relative">
                  <Input
                    type="date"
                    value={vacatingDate}
                    onChange={(e) => setVacatingDate(e.target.value)}
                    className="pr-10"
                    required
                  />
                  <CalendarClock className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                </div>
              </label>

              {activeTenant && (
                <div
                  className={`flex items-start gap-2.5 rounded-2xl p-3.5 text-xs ${
                    noticeDays >= 30
                      ? "bg-emerald-500/10 text-[var(--fy-text)]"
                      : "bg-amber-500/12 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  {noticeDays >= 30 ? (
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  )}
                  <div>
                    <p className="font-semibold">
                      {noticeDays >= 30
                        ? `30-Day Notice Met (${noticeDays} days)`
                        : `Short Notice (${Math.max(0, noticeDays)} days)`}
                    </p>
                    <p className="mt-0.5 text-[11px] opacity-90">
                      {noticeDays >= 30
                        ? `Security Deposit (₹${(activeTenant.depositAmount || 0).toLocaleString("en-IN")}) eligible for refund after room inspection.`
                        : "Per PG rules, at least 30 days' prior notice is required for deposit refund."}
                    </p>
                  </div>
                </div>
              )}

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Reason for Leaving (Optional)
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Moving out / Job change"
                />
              </label>

              {error && (
                <p className="text-xs font-medium text-red-600">{error}</p>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={!activeTenant || submitting}
              >
                {submitting ? "Submitting..." : "Submit Leave Notice"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
