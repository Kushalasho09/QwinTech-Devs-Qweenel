"use client";

import * as React from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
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
  formatIndianPhoneInput,
  validateIndianMobile,
} from "@/lib/validators";

interface WaGroup {
  id: string;
  subject: string;
  size: number;
}

type SlotKey = "owner" | "dedicated";
type SlotStatus =
  | "disconnected"
  | "connecting"
  | "qr"
  | "connected"
  | "worker_offline";

interface WaSlotState {
  status: SlotStatus;
  qrDataUrl: string | null;
  pairingCode?: string | null;
  user: { id: string; name: string } | null;
  groups: WaGroup[];
  lastError: string | null;
}

interface ActivityLogItem {
  id: string;
  action: string;
  detail: string;
  slot?: string;
  at: string;
}

interface WaStatusResponse {
  scope?: string;
  activeSender?: SlotKey;
  slots?: {
    owner: WaSlotState;
    dedicated: WaSlotState;
  };
  activityLog?: ActivityLogItem[];
  status: SlotStatus;
  qrDataUrl: string | null;
  pairingCode?: string | null;
  user: { id: string; name: string } | null;
  groups: WaGroup[];
  lastError: string | null;
}

const EMPTY_SLOT: WaSlotState = {
  status: "disconnected",
  qrDataUrl: null,
  pairingCode: null,
  user: null,
  groups: [],
  lastError: null,
};

export function BotView({
  pgId,
  ownerPhone,
  isStarterPlan = false,
  isAdmin = false,
}: {
  pgId?: string;
  ownerPhone?: string;
  isStarterPlan?: boolean;
  isAdmin?: boolean;
}) {
  const scope = isAdmin ? "admin" : pgId || "";
  const [pairingPhones, setPairingPhones] = React.useState<
    Record<SlotKey, string>
  >({
    owner: ownerPhone || "+91 ",
    dedicated: "+91 ",
  });
  const [copiedCode, setCopiedCode] = React.useState<SlotKey | null>(null);
  const [onboardingTemplate, setOnboardingTemplate] = React.useState("");
  const [savingTemplate, setSavingTemplate] = React.useState(false);
  const [templateSaved, setTemplateSaved] = React.useState(false);

  React.useEffect(() => {
    if (!isAdmin) return;
    fetch("/api/store", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((db) => {
        if (typeof db?.onboardingMessageTemplate === "string") {
          setOnboardingTemplate(db.onboardingMessageTemplate);
        }
      })
      .catch(() => {});
  }, [isAdmin]);

  const handleSaveOnboardingTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTemplate(true);
    setTemplateSaved(false);
    try {
      const res = await fetch("/api/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_onboarding_template",
          template: onboardingTemplate,
        }),
      });
      if (res.ok) {
        setTemplateSaved(true);
        setTimeout(() => setTemplateSaved(false), 3000);
      }
    } finally {
      setSavingTemplate(false);
    }
  };
  const [wa, setWa] = React.useState<WaStatusResponse>({
    activeSender: "owner",
    slots: { owner: EMPTY_SLOT, dedicated: EMPTY_SLOT },
    status: "disconnected",
    qrDataUrl: null,
    user: null,
    groups: [],
    lastError: null,
  });
  const [selectedGroupId, setSelectedGroupId] = React.useState("");
  const [pollTitle, setPollTitle] = React.useState(
    "Tomorrow Meal Poll · Cutoff 6 PM"
  );
  const [pollOptionsText, setPollOptionsText] = React.useState(
    "Breakfast (Poha + Chai)\nLunch (Dal + Rice + Roti + Sabji)\nDinner (Bhakhari + Sabji)\nSkip Meals Tomorrow"
  );
  const [sendingPoll, setSendingPoll] = React.useState(false);
  const [pollFeedback, setPollFeedback] = React.useState<string | null>(null);

  const [dmPhone, setDmPhone] = React.useState("+91 ");
  const [dmText, setDmText] = React.useState(
    "Namaste! Your monthly PG rent & electricity invoice is ready."
  );
  const [sendingDm, setSendingDm] = React.useState(false);
  const [dmFeedback, setDmFeedback] = React.useState<string | null>(null);

  const fetchStatus = React.useCallback(async () => {
    try {
      const qs = scope ? `?scope=${encodeURIComponent(scope)}` : "";
      const res = await fetch(`/api/whatsapp${qs}`, { cache: "no-store" });
      const data: WaStatusResponse = await res.json();
      setWa(data);
      if (data.groups?.length && !selectedGroupId) {
        setSelectedGroupId(data.groups[0].id);
      }
    } catch {
      setWa((prev) => ({ ...prev, status: "worker_offline" }));
    }
  }, [selectedGroupId, scope]);

  React.useEffect(() => {
    fetchStatus();
    const timer = setInterval(fetchStatus, 2500);
    return () => clearInterval(timer);
  }, [fetchStatus]);

  const callAction = async (
    action: string,
    payload: Record<string, unknown> = {}
  ) => {
    const res = await fetch("/api/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        ...(scope ? { scope } : {}),
        ...payload,
      }),
    });
    const data = await res.json().catch(() => ({}));
    await fetchStatus();
    return { ok: res.ok, data };
  };

  const activeSender: SlotKey = wa.activeSender || "owner";
  const ownerSlot = wa.slots?.owner || EMPTY_SLOT;
  const dedicatedSlot = wa.slots?.dedicated || EMPTY_SLOT;
  const activeSlot = activeSender === "owner" ? ownerSlot : dedicatedSlot;
  const anyConnected =
    ownerSlot.status === "connected" || dedicatedSlot.status === "connected";
  const activeGroups = activeSlot.groups?.length
    ? activeSlot.groups
    : wa.groups || [];

  const handleSendPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingPoll(true);
    setPollFeedback(null);
    const options = pollOptionsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const { ok, data } = await callAction("send-poll", {
      groupId: selectedGroupId,
      title: pollTitle,
      options,
      selectableCount: options.length,
      slot: activeSender,
    });
    setSendingPoll(false);
    setPollFeedback(
      ok
        ? `Poll posted from ${activeSender === "owner" ? "Owner WhatsApp" : "Dedicated Bot"}!`
        : data?.error || "Failed to send poll."
    );
  };

  const handleSendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateIndianMobile(dmPhone, true);
    if (err) {
      setDmFeedback(err);
      return;
    }
    setSendingDm(true);
    setDmFeedback(null);
    const { ok, data } = await callAction("send-dm", {
      phone: dmPhone,
      message: dmText,
      slot: activeSender,
    });
    setSendingDm(false);
    setDmFeedback(
      ok
        ? `WhatsApp DM sent from ${activeSender === "owner" ? "Owner WhatsApp" : "Dedicated Bot"}!`
        : data?.error || "Failed to send DM."
    );
  };

  const renderSlotCard = (
    slotKey: SlotKey,
    title: string,
    subtitle: string,
    slot: WaSlotState
  ) => {
    const isActiveSender = activeSender === slotKey;
    const scannedDigits = (slot.user?.id?.split(":")[0] || "")
      .replace(/\D/g, "")
      .slice(-10);
    const ownerDigits = (ownerPhone || "").replace(/\D/g, "").slice(-10);
    const isOwnerMatch = Boolean(ownerDigits) && scannedDigits === ownerDigits;

    return (
      <Card
        className={`min-w-0 ${isActiveSender && slot.status === "connected" ? "ring-2 ring-[var(--fy-mark)]/40" : ""}`}
      >
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Smartphone className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
              {title}
            </CardTitle>
            <div className="flex flex-wrap items-center gap-1.5">
              {isActiveSender && slot.status === "connected" && (
                <Badge variant="emerald">Active Sender</Badge>
              )}
              {slot.status === "connected" && !isActiveSender && (
                <Badge variant="secondary">Connected</Badge>
              )}
              {slot.status === "qr" && <Badge variant="amber">Scan QR</Badge>}
              {(slot.status === "disconnected" ||
                slot.status === "connecting") && (
                <Badge variant="secondary">{slot.status}</Badge>
              )}
            </div>
          </div>
          <CardDescription>{subtitle}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {slot.status === "connected" ? (
            <div className="space-y-3">
              <div className="rounded-[16px] bg-[var(--fy-soft)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--fy-text)]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {slot.user?.name || "WhatsApp Linked"}
                    </span>
                  </div>
                  {isOwnerMatch ? (
                    <Badge variant="emerald">Verified Owner</Badge>
                  ) : (
                    <Badge variant="amber">
                      {slotKey === "owner" ? "Owner Slot" : "Dedicated Bot"}
                    </Badge>
                  )}
                </div>
                <p className="mt-1.5 font-mono text-xs text-muted-foreground">
                  +91 {scannedDigits || "Linked"} · {slot.groups.length} groups
                  synced
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {!isActiveSender && (
                  <Button
                    size="sm"
                    onClick={() =>
                      callAction("set-active-sender", { slot: slotKey })
                    }
                  >
                    Use as Active Sender
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => callAction("refresh-groups", { slot: slotKey })}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh Groups
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => callAction("disconnect", { slot: slotKey })}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Unlink
                </Button>
              </div>
            </div>
          ) : slot.pairingCode ? (
            <div className="flex flex-col items-center gap-3 rounded-[16px] bg-muted p-4 text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                8-Digit WhatsApp Link Code
              </span>
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-card px-5 py-3 shadow-xs">
                <span className="font-mono text-2xl font-bold tracking-[0.2em] text-[var(--fy-text)]">
                  {slot.pairingCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(
                      slot.pairingCode?.replace(/-/g, "") || ""
                    );
                    setCopiedCode(slotKey);
                    setTimeout(() => setCopiedCode(null), 2000);
                  }}
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  title="Copy code"
                >
                  {copiedCode === slotKey ? (
                    <Check className="h-4 w-4 text-[var(--fy-mark)]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="max-w-[34ch] text-xs leading-relaxed text-muted-foreground">
                On this same phone: Open <strong>WhatsApp → Linked Devices → Link a Device → Link with phone number instead</strong> and enter this code.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => callAction("disconnect", { slot: slotKey })}
              >
                Cancel / Switch to QR
              </Button>
            </div>
          ) : slot.status === "qr" && slot.qrDataUrl ? (
            <div className="flex flex-col items-center gap-3 rounded-[16px] bg-muted p-4 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slot.qrDataUrl}
                alt={`Scan ${title} QR Code`}
                className="h-52 w-52 rounded-xl bg-white p-2 shadow-xs"
              />
              <p className="text-xs text-muted-foreground">
                Open WhatsApp → Settings → Linked Devices → Link a Device
              </p>
              <div className="w-full border-t border-border/60 pt-3">
                <p className="mb-2 text-[11px] font-medium text-muted-foreground">
                  Using a single phone? Link with 8-digit code instead:
                </p>
                <div className="flex gap-2">
                  <Input
                    type="tel"
                    value={pairingPhones[slotKey]}
                    onChange={(e) =>
                      setPairingPhones((prev) => ({
                        ...prev,
                        [slotKey]: formatIndianPhoneInput(e.target.value),
                      }))
                    }
                    placeholder="+91 9825011204"
                    className="h-8 font-mono text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      callAction("request-pairing-code", {
                        slot: slotKey,
                        phone: pairingPhones[slotKey],
                      })
                    }
                    className="h-8 shrink-0 text-xs"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Get Code
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] bg-muted p-5 text-center">
              {slot.status === "connecting" ? (
                <>
                  <Loader2 className="h-7 w-7 animate-spin text-[var(--fy-mark)]" />
                  <p className="text-xs text-muted-foreground">
                    Connecting {title} (Send-Only mode)...
                  </p>
                </>
              ) : (
                <>
                  <QrCode className="h-9 w-9 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">
                    {wa.status === "worker_offline"
                      ? "WhatsApp worker (port 3001) is offline. Click below to retry."
                      : `Link ${title} via QR scan or 8-digit pairing code (for single phone).`}
                  </p>
                  <Button
                    size="sm"
                    onClick={() => callAction("connect", { slot: slotKey })}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    {wa.status === "worker_offline"
                      ? `Reconnect & Generate QR`
                      : `Generate ${title} QR`}
                  </Button>
                  <div className="w-full border-t border-border/60 pt-3">
                    <p className="mb-2 text-[11px] font-medium text-muted-foreground">
                      Same phone? Link with 8-Digit Pairing Code:
                    </p>
                    <div className="flex gap-2">
                      <Input
                        type="tel"
                        value={pairingPhones[slotKey]}
                        onChange={(e) =>
                          setPairingPhones((prev) => ({
                            ...prev,
                            [slotKey]: formatIndianPhoneInput(e.target.value),
                          }))
                        }
                        placeholder="+91 9825011204"
                        className="h-8 font-mono text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          callAction("request-pairing-code", {
                            slot: slotKey,
                            phone: pairingPhones[slotKey],
                          })
                        }
                        className="h-8 shrink-0 text-xs"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Get Code
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {slot.lastError && (
            <p className="text-xs text-amber-700">{slot.lastError}</p>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px]">
            WhatsApp Bot
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            Link both your Owner WhatsApp and a Dedicated PG Bot — switch
            which number sends messages anytime.
          </p>
        </div>

        {/* Active Sender Switcher (Pro) */}
        {!isStarterPlan && (
          <div className="inline-flex w-full shrink-0 items-center justify-between gap-2 rounded-full bg-card p-1 shadow-[var(--fy-shadow)] sm:w-auto">
          <span className="shrink-0 whitespace-nowrap pl-3 text-[11px] font-semibold text-muted-foreground">
            Send From:
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() =>
                callAction("set-active-sender", { slot: "owner" })
              }
              className={`h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-all ${
                activeSender === "owner"
                  ? "fy-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Owner
            </button>
            <button
              type="button"
              onClick={() =>
                callAction("set-active-sender", { slot: "dedicated" })
              }
              className={`h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-all ${
                activeSender === "dedicated"
                  ? "fy-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Dedicated Bot
            </button>
          </div>
        </div>
        )}
      </div>

      {/* Zero-Chat-Access Privacy Shield */}
      <div className="grid gap-2.5 rounded-[20px] border border-emerald-500/20 bg-emerald-500/5 p-3.5 sm:grid-cols-3 sm:gap-3 sm:p-4">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-[var(--fy-mark)]">
            <Lock className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground">
              Zero Personal Chat Access
            </p>
            <p className="text-[11px] leading-snug text-muted-foreground">
              Personal DMs are never read, synced, or visible to admin.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-[var(--fy-mark)]">
            <ShieldCheck className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground">
              Send-Only Automation
            </p>
            <p className="text-[11px] leading-snug text-muted-foreground">
              Only fetches your PG group names &amp; sends triggered bills/polls.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-[var(--fy-mark)]">
            <Trash2 className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground">
              1-Click Session Wipe
            </p>
            <p className="text-[11px] leading-snug text-muted-foreground">
              Clicking Unlink deletes all WhatsApp session keys immediately.
            </p>
          </div>
        </div>
      </div>

      {/* Dual Device Cards: Owner WhatsApp + Dedicated PG Bot */}
      <div
        className={`grid gap-5 ${isStarterPlan ? "" : "lg:grid-cols-2"}`}
      >
        {renderSlotCard(
          "owner",
          "Owner WhatsApp",
          `Primary account (${ownerPhone || "Owner Mobile"})`,
          ownerSlot
        )}
        {!isStarterPlan &&
          renderSlotCard(
            "dedicated",
            "Dedicated PG Bot",
            "Extra reception / manager WhatsApp number",
            dedicatedSlot
          )}
      </div>

      {/* Post Live Meal Poll to Group */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[var(--fy-mark)]" />
            Post Live Meal Poll to PG Group
          </CardTitle>
          <CardDescription>
            Currently sending from{" "}
            <span className="font-semibold text-foreground">
              {activeSender === "owner" ? "Owner WhatsApp" : "Dedicated PG Bot"}
            </span>
            .
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSendPoll} className="space-y-4">
            <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
              Select PG WhatsApp Group
              <Select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                disabled={activeSlot.status !== "connected"}
              >
                {activeGroups.length === 0 ? (
                  <option value="">
                    {activeSlot.status === "connected"
                      ? "No groups found — click Refresh Groups"
                      : "Link active sender first to load groups"}
                  </option>
                ) : (
                  activeGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.subject} ({g.size} members)
                    </option>
                  ))
                )}
              </Select>
            </label>

            <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
              Poll Question
              <Input
                value={pollTitle}
                onChange={(e) => setPollTitle(e.target.value)}
                required
              />
            </label>

            <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
              Poll Options (one per line)
              <textarea
                rows={4}
                value={pollOptionsText}
                onChange={(e) => setPollOptionsText(e.target.value)}
                className="w-full rounded-[14px] border border-border bg-muted/50 px-3.5 py-2.5 text-xs text-foreground outline-none focus:border-[var(--fy-700)]"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-[var(--fy-text)]">
                {pollFeedback || ""}
              </span>
              <Button
                type="submit"
                disabled={
                  !anyConnected || !selectedGroupId || sendingPoll
                }
              >
                <Send className="h-3.5 w-3.5" />
                {sendingPoll ? "Posting..." : "Post Poll on WhatsApp"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Test Direct 1-on-1 DM */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[var(--fy-mark)]" />
            Test 1-on-1 Rent / UPI WhatsApp DM
          </CardTitle>
          <CardDescription>
            Send a direct personal WhatsApp message from your selected active
            sender
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSendDm}
            className="grid gap-3 sm:grid-cols-12 sm:items-end"
          >
            <label className="grid gap-1.5 text-xs font-medium text-muted-foreground sm:col-span-4">
              Receiver WhatsApp Number
              <Input
                type="tel"
                inputMode="tel"
                value={dmPhone}
                onChange={(e) => setDmPhone(formatIndianPhoneInput(e.target.value))}
                placeholder="+91 9825011204"
                className="font-mono"
                required
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-muted-foreground sm:col-span-6">
              Message (Gujarati / Hindi / English)
              <Input
                value={dmText}
                onChange={(e) => setDmText(e.target.value)}
                required
              />
            </label>
            <div className="sm:col-span-2">
              <Button
                type="submit"
                className="w-full"
                disabled={!anyConnected || sendingDm}
              >
                <Send className="h-3.5 w-3.5" />
                {sendingDm ? "Sending..." : "Send DM"}
              </Button>
            </div>
          </form>
          {dmFeedback && (
            <p className="mt-2.5 text-xs font-medium text-[var(--fy-text)]">
              {dmFeedback}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Live Bot Activity Log (Transparency & Privacy Audit) */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--fy-mark)]" />
              Live Bot Activity Log
            </CardTitle>
            <Badge variant="emerald">History Sync OFF · Send-Only</Badge>
          </div>
          <CardDescription>
            Every automated action performed by this isolated WhatsApp session is
            logged here in real time. Personal DMs are never read or stored.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!wa.activityLog || wa.activityLog.length === 0 ? (
            <p className="rounded-xl bg-muted/60 px-3.5 py-3 text-xs text-muted-foreground">
              No bot actions yet in this session. Connect via QR or 8-digit
              pairing code to see live audit logs here.
            </p>
          ) : (
            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {wa.activityLog.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-1 rounded-xl border border-border/60 bg-muted/40 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-foreground">
                      {item.action}
                    </span>
                    <span className="mx-1.5 text-muted-foreground">·</span>
                    <span className="text-muted-foreground">{item.detail}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {new Date(item.at).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[var(--fy-mark)]" />
              New PG Onboarding Message Template
            </CardTitle>
            <CardDescription>
              Sent automatically from your connected WhatsApp number when a new
              PG owner registers. Placeholders:{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                {"{{ownerName}}"}
              </code>
              ,{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                {"{{pgName}}"}
              </code>
              ,{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                {"{{code}}"}
              </code>
              ,{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                {"{{phone}}"}
              </code>
              ,{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                {"{{area}}"}
              </code>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveOnboardingTemplate} className="space-y-3">
              <textarea
                rows={6}
                value={onboardingTemplate}
                onChange={(e) => setOnboardingTemplate(e.target.value)}
                placeholder="Welcome to *Qweenel*, {{ownerName}}! Your 4-digit code is *{{code}}*."
                className="w-full rounded-xl border border-input bg-card p-3 text-xs leading-relaxed text-foreground outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="flex items-center gap-3">
                <Button type="submit" disabled={savingTemplate}>
                  {savingTemplate ? "Saving..." : "Save Onboarding Template"}
                </Button>
                {templateSaved && (
                  <span className="text-xs font-semibold text-[var(--fy-text)]">
                    ✓ Template saved!
                  </span>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
