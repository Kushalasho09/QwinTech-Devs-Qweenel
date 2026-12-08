"use client";

import * as React from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  Sparkles,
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
} from "@/components/ui/primitives";
import type { PgClient } from "@/lib/admin-mock-data";
import type { SubscriptionPlan, SubscriptionRequest } from "@/lib/db";

interface OwnerSubscriptionViewProps {
  pg?: PgClient;
  plans: SubscriptionPlan[];
  requests: SubscriptionRequest[];
  onRequestPlan: (payload: {
    pgId: string;
    planId: string;
    pgCount: number;
    utrOrNote: string;
  }) => Promise<void>;
}

function getExpiryInfo(pg?: PgClient) {
  if (!pg) {
    return {
      expiryDate: null as Date | null,
      daysLeft: 14,
      isExpired: false,
      formattedDate: "—",
    };
  }
  let expiry: Date;
  if (pg.planExpiresAt) {
    const parsed = new Date(pg.planExpiresAt);
    expiry = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  } else {
    const joined = new Date(pg.joinedAt);
    const base = Number.isNaN(joined.getTime()) ? new Date() : joined;
    const days = pg.status === "active" ? 30 : 14;
    expiry = new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
  }
  const daysLeft = Math.ceil(
    (expiry.getTime() - Date.now()) / (24 * 60 * 60 * 1000)
  );
  return {
    expiryDate: expiry,
    daysLeft,
    isExpired: daysLeft < 0,
    formattedDate: expiry.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
  };
}

export function OwnerSubscriptionView({
  pg,
  plans,
  requests,
  onRequestPlan,
}: OwnerSubscriptionViewProps) {
  const [selectedPlan, setSelectedPlan] =
    React.useState<SubscriptionPlan | null>(null);
  const [pgCount, setPgCount] = React.useState(2);
  const [utrOrNote, setUtrOrNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const myRequests = React.useMemo(
    () => (pg ? requests.filter((r) => r.pgId === pg.id) : []),
    [pg, requests]
  );
  const pendingReq = myRequests.find((r) => r.status === "pending");
  const latestRejected =
    !pendingReq && myRequests[0]?.status === "rejected" ? myRequests[0] : null;

  const { daysLeft, isExpired, formattedDate } = getExpiryInfo(pg);
  const hasActivePaidPlan = Boolean(pg && pg.status === "active" && !isExpired);
  const isButtonsDisabled = Boolean(hasActivePaidPlan || pendingReq || !pg);

  const openBuyModal = (plan: SubscriptionPlan) => {
    if (isButtonsDisabled) return;
    setSelectedPlan(plan);
    setPgCount(plan.id === "multi-pg" ? 2 : 1);
    setUtrOrNote("");
  };

  const handleConfirmPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pg || !selectedPlan) return;
    setSubmitting(true);
    try {
      await onRequestPlan({
        pgId: pg.id,
        planId: selectedPlan.id,
        pgCount: selectedPlan.id === "multi-pg" ? Math.max(2, pgCount) : 1,
        utrOrNote: utrOrNote.trim(),
      });
      setSelectedPlan(null);
    } finally {
      setSubmitting(false);
    }
  };

  const statusLabel = pendingReq
    ? "Approval Pending"
    : hasActivePaidPlan
      ? "Active Plan"
      : isExpired
        ? "Plan Expired"
        : "Free Trial";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px]">
            Subscription &amp; Plans
          </h1>
          <p className="mt-1.5 text-[14px] text-muted-foreground sm:text-[15px]">
            View your current plan validity or upgrade manually with admin approval.
          </p>
        </div>

        <Badge
          variant={
            hasActivePaidPlan
              ? "emerald"
              : pendingReq
                ? "amber"
                : isExpired
                  ? "rose"
                  : "emerald"
          }
          className="w-fit"
        >
          {statusLabel}
        </Badge>
      </div>

      {/* Current Plan & Expiry Banner */}
      <Card className="overflow-hidden">
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3.5">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--fy-soft)] text-[var(--fy-text)]">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-semibold">
                  {pg?.plan || "14-Day Free Trial"}
                </span>
                {pg?.monthlyFee ? (
                  <span className="font-mono text-xs text-muted-foreground">
                    · ₹{pg.monthlyFee.toLocaleString("en-IN")}/mo
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                {isExpired
                  ? `Expired on ${formattedDate}. Please buy a plan to continue WhatsApp automation.`
                  : daysLeft === 0
                    ? `Expires today (${formattedDate}). Please renew to avoid interruption.`
                    : `Valid until ${formattedDate} · ${daysLeft} day${daysLeft === 1 ? "" : "s"} remaining`}
              </p>
            </div>
          </div>

          {hasActivePaidPlan && (
            <div className="flex items-center gap-2 rounded-full bg-[var(--fy-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fy-text)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Active · Other plans locked until expiry
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending Request Notice */}
      {pendingReq && (
        <Card className="border border-amber-500/30 bg-amber-500/5">
          <CardContent className="flex items-start gap-3 p-4">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="text-sm">
              <p className="font-semibold text-foreground">
                Payment Verification Pending — {pendingReq.planName} (₹
                {pendingReq.amount.toLocaleString("en-IN")}/mo)
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Our team is verifying your manual payment
                {pendingReq.utrOrNote ? ` (${pendingReq.utrOrNote})` : ""}. Once
                approved by admin, your plan will activate automatically.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rejected Request Notice */}
      {latestRejected && (
        <Card className="border border-rose-500/30 bg-rose-500/5">
          <CardContent className="flex items-start gap-3 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div className="text-sm">
              <p className="font-semibold text-foreground">
                Previous request for {latestRejected.planName} was not approved
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {latestRejected.reviewNote ||
                  "Payment could not be verified. Please check and submit again."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Plans Grid */}
      <div className="grid gap-5 lg:grid-cols-3">
        {plans.map((plan) => {
          const isCurrentActive =
            hasActivePaidPlan &&
            (pg?.planId === plan.id ||
              pg?.plan?.toLowerCase().includes(plan.name.toLowerCase()));
          const isPendingThis = pendingReq?.planId === plan.id;

          return (
            <Card
              key={plan.id}
              className={`flex min-w-0 flex-col justify-between transition-all ${
                plan.highlighted
                  ? "ring-2 ring-[var(--fy-mark)] shadow-[var(--fy-pop)]"
                  : ""
              }`}
            >
              <div>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-xl">{plan.name}</CardTitle>
                        {plan.badge && (
                          <Badge
                            variant={plan.highlighted ? "emerald" : "secondary"}
                          >
                            {plan.highlighted && (
                              <Sparkles className="mr-1 h-3 w-3" />
                            )}
                            {plan.badge}
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="mt-1">
                        {plan.tagline}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="rounded-2xl bg-muted/60 px-4 py-3">
                    <div className="flex items-baseline gap-1">
                      <span className="font-mono text-[32px] font-bold tracking-tight">
                        ₹{plan.priceMonthly}
                      </span>
                      <span className="text-xs text-muted-foreground">/mo</span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {plan.billingNote}
                    </p>
                  </div>

                  <ul className="space-y-2.5">
                    {plan.features.map((feat, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-[13px] leading-snug"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </div>

              <div className="px-5 pb-5 pt-2">
                <Button
                  type="button"
                  variant={plan.highlighted && !isButtonsDisabled ? "primary" : "outline"}
                  disabled={isButtonsDisabled}
                  onClick={() => openBuyModal(plan)}
                  className="w-full justify-center"
                >
                  {isCurrentActive ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Current Active Plan
                    </>
                  ) : isPendingThis ? (
                    <>
                      <Clock className="h-4 w-4" />
                      Approval Pending
                    </>
                  ) : isButtonsDisabled ? (
                    <>
                      <Lock className="h-4 w-4" />
                      {pendingReq ? "Approval Pending" : "Plan Active"}
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4" />
                      Buy Plan
                    </>
                  )}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Manual Buy Plan Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-md shadow-[var(--fy-pop)]">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-lg">
                  Buy {selectedPlan.name} Plan
                </CardTitle>
                <CardDescription>
                  Manual payment verification by Qwintech Admin
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleConfirmPurchase} className="space-y-4">
                {selectedPlan.id === "multi-pg" && (
                  <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                    Number of PG Buildings
                    <Input
                      type="number"
                      min={2}
                      max={50}
                      value={pgCount}
                      onChange={(e) =>
                        setPgCount(Math.max(2, Number(e.target.value) || 2))
                      }
                      className="font-mono"
                    />
                  </label>
                )}

                <div className="rounded-2xl bg-muted/60 p-3.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Total Payable</span>
                    <span className="font-mono text-lg font-bold text-foreground">
                      ₹
                      {(
                        selectedPlan.priceMonthly *
                        (selectedPlan.id === "multi-pg" ? Math.max(2, pgCount) : 1)
                      ).toLocaleString("en-IN")}
                      /mo
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Pay manually via UPI / Bank Transfer to{" "}
                    <span className="font-semibold text-foreground">
                      Qwintech Devs (+91 9978217711)
                    </span>{" "}
                    and submit below. Admin will verify and activate your plan.
                  </p>
                </div>

                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                  UTR / Transaction Reference or Note (Optional)
                  <Input
                    value={utrOrNote}
                    onChange={(e) => setUtrOrNote(e.target.value)}
                    placeholder="e.g. UPI Ref 412983746123 / Paid via GPay"
                  />
                </label>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedPlan(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? "Submitting..." : "Submit for Approval"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
