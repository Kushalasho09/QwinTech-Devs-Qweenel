"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Send, Smartphone, Users, X } from "lucide-react";
import { Button, Input, Select } from "@/components/ui/primitives";
import { formatIndianPhoneInput, validateIndianMobile } from "@/lib/validators";

interface WaGroup {
  id: string;
  subject: string;
  size: number;
}

export interface WaSimulatePayload {
  mode: "bill" | "menu";
  title: string;
  message: string;
  imageDataUrl?: string;
  imageLabel?: string;
  pollTitle?: string;
  pollOptions?: string[];
  defaultPhone?: string;
}

interface WaSimulateModalProps {
  open: boolean;
  onClose: () => void;
  payload: WaSimulatePayload | null;
}

export function WaSimulateModal({
  open,
  onClose,
  payload,
}: WaSimulateModalProps) {
  const [waStatus, setWaStatus] = React.useState<string>("checking");
  const [groups, setGroups] = React.useState<WaGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = React.useState<string>("");
  const [targetType, setTargetType] = React.useState<"group" | "phone">("group");
  const [testPhone, setTestPhone] = React.useState("+91 ");
  const [sending, setSending] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  React.useEffect(() => {
    if (!open || !payload) return;
    setFeedback(null);
    if (payload.defaultPhone) {
      setTestPhone(formatIndianPhoneInput(payload.defaultPhone));
    }
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/whatsapp", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        setWaStatus(data.status || "disconnected");
        const list: WaGroup[] = data.groups || [];
        setGroups(list);
        if (list.length > 0 && !selectedGroupId) {
          setSelectedGroupId(list[0].id);
        }
        if (list.length === 0) {
          setTargetType("phone");
        }
      } catch {
        if (active) setWaStatus("worker_offline");
      }
    })();
    return () => {
      active = false;
    };
  }, [open, payload, selectedGroupId]);

  if (!open || !payload) return null;

  const handleSendLive = async () => {
    setFeedback(null);
    if (waStatus !== "connected") {
      setFeedback({
        ok: false,
        text: "Link your WhatsApp in More → WhatsApp Bot first to send live.",
      });
      return;
    }

    if (targetType === "group" && !selectedGroupId) {
      setFeedback({ ok: false, text: "Select a WhatsApp group first." });
      return;
    }

    if (targetType === "phone") {
      const err = validateIndianMobile(testPhone, true);
      if (err) {
        setFeedback({ ok: false, text: err });
        return;
      }
    }

    setSending(true);
    try {
      let body: Record<string, unknown>;
      if (payload.mode === "menu" && targetType === "group" && payload.pollOptions?.length) {
        body = {
          action: "send-poll",
          groupId: selectedGroupId,
          introMessage: payload.message,
          title: payload.pollTitle || "Tomorrow's Meal Poll",
          options: payload.pollOptions,
          selectableCount: payload.pollOptions.length,
        };
      } else if (targetType === "group") {
        body = {
          action: "send-group",
          groupId: selectedGroupId,
          message: payload.message,
          imageDataUrl: payload.imageDataUrl,
        };
      } else {
        body = {
          action: "send-dm",
          phone: testPhone,
          message: payload.message,
          imageDataUrl: payload.imageDataUrl,
        };
      }

      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, text: data.error || "Failed to send." });
      } else {
        setFeedback({
          ok: true,
          text:
            targetType === "group"
              ? "Live message sent to your WhatsApp Group!"
              : `Live message sent to ${testPhone}!`,
        });
      }
    } catch {
      setFeedback({ ok: false, text: "WhatsApp worker is unreachable." });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-xs sm:p-4">
      <div className="fy-scroll max-h-[92dvh] w-full max-w-[480px] space-y-4 overflow-y-auto rounded-[24px] bg-card p-5 shadow-[var(--fy-pop)] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-semibold tracking-tight">
              {payload.title}
            </h2>
            <p className="text-xs text-muted-foreground">
              Live WhatsApp Preview &amp; One-Tap Demo Send
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* WhatsApp Chat Bubble Preview */}
        <div className="rounded-2xl bg-[#efeae2] p-3.5 dark:bg-emerald-950/35">
          <div className="max-w-[92%] space-y-2.5 rounded-2xl rounded-tl-sm bg-white p-3.5 text-[12.5px] leading-relaxed text-slate-900 shadow-xs dark:bg-card dark:text-foreground">
            {payload.imageDataUrl && (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-2 text-center dark:border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={payload.imageDataUrl}
                  alt={payload.imageLabel || "WhatsApp Attachment"}
                  className="mx-auto max-h-72 rounded-lg object-contain"
                />
                <p className="mt-1.5 text-[10px] font-medium text-emerald-700">
                  {payload.imageLabel || "Attached: Owner UPI QR Code"}
                </p>
              </div>
            )}

            <pre className="whitespace-pre-wrap font-sans text-[12.5px] leading-relaxed">
              {payload.message}
            </pre>

            {payload.pollOptions && payload.pollOptions.length > 0 && (
              <div className="mt-2 space-y-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/30">
                <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                  📊 {payload.pollTitle || "Interactive Poll"}
                </p>
                {payload.pollOptions.map((opt) => (
                  <div
                    key={opt}
                    className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11.5px] font-medium shadow-2xs dark:bg-card"
                  >
                    <span className="h-3.5 w-3.5 rounded-full border-2 border-emerald-600" />
                    {opt}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Target Selector */}
        <div className="space-y-3 rounded-2xl bg-muted/60 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold">Send Live Demo To</span>
            <div className="inline-flex rounded-full bg-card p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setTargetType("group")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                  targetType === "group"
                    ? "fy-primary"
                    : "text-muted-foreground"
                }`}
              >
                <Users className="h-3 w-3" />
                Group
              </button>
              <button
                type="button"
                onClick={() => setTargetType("phone")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                  targetType === "phone"
                    ? "fy-primary"
                    : "text-muted-foreground"
                }`}
              >
                <Smartphone className="h-3 w-3" />
                Number
              </button>
            </div>
          </div>

          {targetType === "group" ? (
            groups.length > 0 ? (
              <Select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="bg-card text-xs"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.subject} ({g.size} members)
                  </option>
                ))}
              </Select>
            ) : (
              <p className="text-[11.5px] text-muted-foreground">
                {waStatus === "connected"
                  ? "No WhatsApp groups found. Switch to Number or refresh groups in Bot tab."
                  : "WhatsApp not linked yet. Go to More → WhatsApp Bot to scan QR."}
              </p>
            )
          ) : (
            <Input
              type="tel"
              inputMode="tel"
              value={testPhone}
              onChange={(e) => setTestPhone(formatIndianPhoneInput(e.target.value))}
              placeholder="+91 9876543210"
              className="bg-card font-mono text-xs"
            />
          )}

          {feedback && (
            <p
              className={`flex items-center gap-1.5 text-xs font-medium ${
                feedback.ok ? "text-[var(--fy-mark)]" : "text-amber-700"
              }`}
            >
              {feedback.ok && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
              {feedback.text}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={sending}
              onClick={handleSendLive}
            >
              {sending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              {sending ? "Sending..." : "Send Live on WhatsApp"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
