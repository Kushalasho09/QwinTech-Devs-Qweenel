"use client";

import * as React from "react";
import {
  AlertCircle,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Lock,
  Plus,
  Sparkles,
  Upload,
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
import { SlideToConfirm } from "@/components/ui/slide-to-confirm";
import type { PgClient } from "@/lib/admin-mock-data";
import type {
  AdminPaymentSettings,
  SubscriptionPlan,
  SubscriptionRequest,
} from "@/lib/db";

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    handler: (response: RazorpayFailureResponse) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

interface OwnerSubscriptionViewProps {
  pg?: PgClient;
  ownerPgs?: PgClient[];
  isStarterPlan?: boolean;
  plans: SubscriptionPlan[];
  requests: SubscriptionRequest[];
  adminPaymentSettings?: AdminPaymentSettings;
  onRequestPlan: (payload: {
    pgId: string;
    planId: string;
    pgCount: number;
    utrOrNote: string;
    screenshotDataUrl: string;
    screenshotFileName: string;
    newPgPayload?: {
      name: string;
      area: string;
      beds: number;
    };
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
    const days = pg.status === "active" ? 30 : 7;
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
  ownerPgs,
  isStarterPlan = false,
  plans,
  requests,
  adminPaymentSettings,
  onRequestPlan,
}: OwnerSubscriptionViewProps) {
  const pgList = React.useMemo(
    () => (ownerPgs && ownerPgs.length > 0 ? ownerPgs : pg ? [pg] : []),
    [ownerPgs, pg]
  );

  const [showModal, setShowModal] = React.useState(false);
  const [selectedPgId, setSelectedPgId] = React.useState(pg?.id || "");
  const [selectedPlanId, setSelectedPlanId] = React.useState(
    plans[0]?.id || "starter"
  );
  const [pgCount, setPgCount] = React.useState(2);
  const [utrOrNote, setUtrOrNote] = React.useState("");
  const [screenshotDataUrl, setScreenshotDataUrl] = React.useState("");
  const [screenshotFileName, setScreenshotFileName] = React.useState("");
  const [formError, setFormError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [copiedUpi, setCopiedUpi] = React.useState(false);

  const [showAddPgModal, setShowAddPgModal] = React.useState(false);
  const [newPgName, setNewPgName] = React.useState("");
  const [newPgArea, setNewPgArea] = React.useState("");
  const [newPgBeds, setNewPgBeds] = React.useState("30");
  const [newPgShot, setNewPgShot] = React.useState("");
  const [newPgShotName, setNewPgShotName] = React.useState("");
  const [newPgUtr, setNewPgUtr] = React.useState("");
  const [newPgError, setNewPgError] = React.useState("");
  const [addingPg, setAddingPg] = React.useState(false);

  const upiId = adminPaymentSettings?.upiId || "9978217711@yespop";
  const payeeName = adminPaymentSettings?.payeeName || "Qwintech Devs";
  const adminQr = adminPaymentSettings?.qrDataUrl || "";

  const myRequests = React.useMemo(
    () => (pg ? requests.filter((r) => r.pgId === pg.id && !r.newPgPayload) : []),
    [pg, requests]
  );
  const pendingReq = myRequests.find((r) => r.status === "pending");
  const latestRejected =
    !pendingReq && myRequests[0]?.status === "rejected" ? myRequests[0] : null;

  const { daysLeft, isExpired, formattedDate } = getExpiryInfo(pg);
  const isTrialPlan =
    !pg || pg.status === "trial" || pg.plan === "Trial" || pg.monthlyFee === 0;
  const hasActivePaidPlan = Boolean(
    pg && pg.status === "active" && !isTrialPlan && !isExpired
  );
  const scheduledPlan = pg?.scheduledPlan;
  const isButtonsDisabled = Boolean(
    hasActivePaidPlan || pendingReq || scheduledPlan || !pg
  );

  const selectedPlan =
    plans.find((p) => p.id === selectedPlanId) || plans[0] || null;
  const multiPgPlanPrice =
    plans.find((p) => p.id === "multi-pg")?.priceMonthly ?? 649;
  const canAddExtraPg = Boolean(hasActivePaidPlan && !isStarterPlan && pg);

  const openBuyModal = (plan: SubscriptionPlan) => {
    if (isButtonsDisabled) return;
    setSelectedPgId(pg?.id || pgList[0]?.id || "");
    setSelectedPlanId(plan.id);
    setPgCount(plan.id === "multi-pg" ? Math.max(2, pgList.length) : 1);
    setUtrOrNote("");
    setScreenshotDataUrl("");
    setScreenshotFileName("");
    setFormError("");
    setShowModal(true);
  };

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError("");
    setScreenshotFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setScreenshotDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPgId || !selectedPlan) return;
    if (!screenshotDataUrl) {
      setFormError("Please upload your payment screenshot before submitting.");
      return;
    }
    setSubmitting(true);
    setFormError("");
    try {
      await onRequestPlan({
        pgId: selectedPgId,
        planId: selectedPlan.id,
        pgCount: selectedPlan.id === "multi-pg" ? Math.max(2, pgCount) : 1,
        utrOrNote: utrOrNote.trim(),
        screenshotDataUrl,
        screenshotFileName,
      });
      setShowModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const [razorpayLoading, setRazorpayLoading] = React.useState(false);
  const [paymentOutcome, setPaymentOutcome] = React.useState<{
    status: "success" | "cancelled" | "failed";
    title: string;
    message: string;
    planName?: string;
    amount?: number;
    paymentId?: string;
  } | null>(null);

  const handleRazorpayCheckout = async () => {
    if (!selectedPgId || !selectedPlan) return;
    const publicKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    if (!publicKey) {
      setFormError("Razorpay public key is not configured.");
      return;
    }
    if (!window.Razorpay) {
      setFormError(
        "Razorpay checkout is still loading. Please try again in a moment."
      );
      return;
    }

    const effectivePgCount =
      selectedPlan.id === "multi-pg" ? Math.max(2, pgCount) : 1;
    const targetPg = pgList.find((c) => c.id === selectedPgId);

    setRazorpayLoading(true);
    setFormError("");
    try {
      const orderRes = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pgId: selectedPgId,
          planId: selectedPlan.id,
          pgCount: effectivePgCount,
          receipt: `sub_${selectedPgId}_${Date.now()}`.slice(0, 40),
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.order_id) {
        setFormError(
          orderData.error || "Unable to initiate Razorpay order. Please retry."
        );
        setRazorpayLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: publicKey,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Qweenel",
        description: `${selectedPlan.name} (${effectivePgCount} PG)`,
        image: "https://qweenel.in/api/pwa-icon?size=192",
        order_id: orderData.order_id,
        prefill: {
          name: targetPg?.ownerName || "",
          contact: targetPg?.ownerPhone || "",
        },
        theme: {
          color: "#059669",
        },
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                amount: selectedPlan.priceMonthly * effectivePgCount,
                currency: "INR",
                pgId: selectedPgId,
                pgName: targetPg?.name || "",
                ownerName: targetPg?.ownerName || "",
                ownerPhone: targetPg?.ownerPhone || "",
                planId: selectedPlan.id,
                planName: selectedPlan.name,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.verified) {
              setRazorpayLoading(false);
              setShowModal(false);
              setPaymentOutcome({
                status: "failed",
                title: "Verification Failed",
                message:
                  verifyData.error ||
                  "Payment signature verification failed. Please contact support.",
                planName: selectedPlan.name,
                amount: selectedPlan.priceMonthly * effectivePgCount,
              });
              return;
            }

            await onRequestPlan({
              pgId: selectedPgId,
              planId: selectedPlan.id,
              pgCount: effectivePgCount,
              utrOrNote: `Razorpay Verified · ${response.razorpay_payment_id}`,
              screenshotDataUrl: "",
              screenshotFileName: "razorpay-verified",
            });
            setShowModal(false);
            setPaymentOutcome({
              status: "success",
              title: "Payment Successful",
              message: `${selectedPlan.name} is now active on ${targetPg?.name || "your PG"}.`,
              planName: selectedPlan.name,
              amount: selectedPlan.priceMonthly * effectivePgCount,
              paymentId: response.razorpay_payment_id,
            });
          } catch {
            setShowModal(false);
            setPaymentOutcome({
              status: "failed",
              title: "Payment Verification Failed",
              message:
                "We could not verify your payment right now. If money was debited, please contact support.",
              planName: selectedPlan.name,
              amount: selectedPlan.priceMonthly * effectivePgCount,
            });
          } finally {
            setRazorpayLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            setRazorpayLoading(false);
            setShowModal(false);
            setPaymentOutcome({
              status: "cancelled",
              title: "Payment Not Completed",
              message:
                "You exited before completing the payment. No amount was deducted — you can retry anytime.",
              planName: selectedPlan.name,
              amount: selectedPlan.priceMonthly * effectivePgCount,
            });
          },
        },
      });

      rzp.on("payment.failed", (failure: RazorpayFailureResponse) => {
        setRazorpayLoading(false);
        setShowModal(false);
        setPaymentOutcome({
          status: "failed",
          title: "Payment Failed",
          message:
            failure.error?.description ||
            "Payment could not be completed. Please try another payment method.",
          planName: selectedPlan.name,
          amount: selectedPlan.priceMonthly * effectivePgCount,
        });
      });

      rzp.open();
    } catch {
      setFormError("Network error while starting Razorpay checkout.");
      setRazorpayLoading(false);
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px]">
            Subscription &amp; Plans
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground sm:text-[15px]">
            Manage your plan validity, add a PG, or upgrade anytime.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!canAddExtraPg}
          onClick={() => {
            setNewPgName("");
            setNewPgArea("");
            setNewPgBeds("30");
            setNewPgShot("");
            setNewPgShotName("");
            setNewPgUtr("");
            setNewPgError("");
            setShowAddPgModal(true);
          }}
          className="w-fit shrink-0"
        >
          {isStarterPlan || !hasActivePaidPlan ? (
            <>
              <Lock className="h-3.5 w-3.5" />
              Add PG (Pro Only)
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              Add New PG (₹{multiPgPlanPrice}/mo)
            </>
          )}
        </Button>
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
                  {pg?.plan === "Trial" ? "7-Day Free Trial" : pg?.plan || "7-Day Free Trial"}
                </span>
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
                >
                  {statusLabel}
                </Badge>
                {pg?.monthlyFee ? (
                  <span className="font-mono text-xs text-muted-foreground">
                    · ₹{pg.monthlyFee.toLocaleString("en-IN")}/mo
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                {isExpired
                  ? `Expired on ${formattedDate}. Please buy a plan and upload payment proof to continue.`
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

      {/* Scheduled Plan After Trial Banner */}
      {scheduledPlan && (
        <Card className="border border-[var(--fy-mark)]/30 bg-[var(--fy-soft)]/50">
          <CardContent className="flex items-start gap-3 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--fy-mark)]" />
            <div className="text-sm">
              <p className="font-semibold text-foreground">
                {scheduledPlan.planLabel} Approved &amp; Scheduled
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Once your 7-day free trial ends on{" "}
                <span className="font-semibold text-foreground">
                  {new Date(scheduledPlan.startsAt).toLocaleDateString(
                    "en-IN",
                    { day: "2-digit", month: "short", year: "numeric" }
                  )}
                </span>
                , we will automatically start your{" "}
                <span className="font-semibold text-foreground">
                  {scheduledPlan.planName}
                </span>{" "}
                plan. Until then, enjoy all features!
              </p>
            </div>
          </CardContent>
        </Card>
      )}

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
                Your payment screenshot
                {pendingReq.utrOrNote ? ` & ref (${pendingReq.utrOrNote})` : ""}{" "}
                is under review by Admin. Once approved, your plan will activate
                immediately.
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
                  "Payment could not be verified. Please upload a clear payment screenshot and submit again."}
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
          const isScheduledThis = scheduledPlan?.planId === plan.id;
          const isPendingThis = pendingReq?.planId === plan.id;

          return (
            <Card
              key={plan.id}
              className={`flex min-w-0 flex-col justify-between transition-all ${
                plan.highlighted
                  ? "order-first ring-2 ring-[var(--fy-mark)] shadow-[var(--fy-pop)] md:order-none"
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
                      <span className="text-xs text-muted-foreground">
                        {plan.isTrial && plan.durationDays
                          ? `/${plan.durationDays} days`
                          : "/mo"}
                      </span>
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
                  variant={
                    plan.highlighted && !isButtonsDisabled
                      ? "primary"
                      : "outline"
                  }
                  disabled={isButtonsDisabled}
                  onClick={() => openBuyModal(plan)}
                  className="w-full justify-center"
                >
                  {isCurrentActive ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Current Active Plan
                    </>
                  ) : isScheduledThis ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Scheduled After Trial
                    </>
                  ) : isPendingThis ? (
                    <>
                      <Clock className="h-4 w-4" />
                      Approval Pending
                    </>
                  ) : isButtonsDisabled ? (
                    <>
                      <Lock className="h-4 w-4" />
                      {pendingReq
                        ? "Approval Pending"
                        : scheduledPlan
                          ? "Plan Scheduled"
                          : "Plan Active"}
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

      {/* Add New PG Modal (Multi-PG ₹649/mo) */}
      {showAddPgModal && pg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-[2px] sm:p-4">
          <Card className="max-h-[92dvh] w-full max-w-lg overflow-y-auto p-5 shadow-[var(--fy-pop)] sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3.5">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-[var(--fy-mark)]" />
                <div>
                  <h2 className="text-lg font-semibold leading-tight text-foreground">
                    Add New PG Building
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Extra PG at ₹{multiPgPlanPrice}/mo · Pro features &amp; Unlimited beds
                    included
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPgModal(false)}
                className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newPgName.trim() || !newPgArea.trim()) {
                  setNewPgError("Please enter new PG name and area.");
                  return;
                }
                if (!newPgShot) {
                  setNewPgError(
                    `Please upload ₹${multiPgPlanPrice} payment screenshot.`
                  );
                  return;
                }
                setAddingPg(true);
                setNewPgError("");
                try {
                  await onRequestPlan({
                    pgId: pg.id,
                    planId: "multi-pg",
                    pgCount: 1,
                    utrOrNote: newPgUtr.trim(),
                    screenshotDataUrl: newPgShot,
                    screenshotFileName: newPgShotName,
                    newPgPayload: {
                      name: newPgName.trim(),
                      area: newPgArea.trim(),
                      beds: Math.max(1, Number(newPgBeds) || 30),
                    },
                  });
                  setShowAddPgModal(false);
                } finally {
                  setAddingPg(false);
                }
              }}
              className="mt-4 space-y-3.5"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  New PG Name
                  <Input
                    required
                    value={newPgName}
                    onChange={(e) => setNewPgName(e.target.value)}
                    placeholder="e.g. Sunrise Boys PG"
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Area / Location
                  <Input
                    required
                    value={newPgArea}
                    onChange={(e) => setNewPgArea(e.target.value)}
                    placeholder="e.g. Navrangpura"
                  />
                </label>
              </div>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Total Beds
                <Input
                  type="number"
                  min={1}
                  value={newPgBeds}
                  onChange={(e) => setNewPgBeds(e.target.value)}
                  className="font-mono"
                />
              </label>

              <div className="space-y-2.5 rounded-2xl bg-muted/60 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Extra PG Fee
                  </span>
                  <span className="font-mono text-lg font-bold text-foreground">
                    ₹{multiPgPlanPrice}/mo
                  </span>
                </div>
                {adminQr && (
                  <div className="flex justify-center rounded-xl bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={adminQr}
                      alt="UPI QR"
                      className="h-36 w-36 object-contain"
                    />
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  UPI ID:{" "}
                  <span className="font-mono font-semibold text-foreground">
                    {upiId}
                  </span>
                </p>
              </div>

              <label className="block cursor-pointer rounded-2xl border border-dashed border-border bg-muted/30 p-3.5 text-center transition-colors hover:bg-muted/50">
                <Upload className="mx-auto h-5 w-5 text-muted-foreground" />
                <p className="mt-1 text-xs font-semibold text-foreground">
                  {newPgShotName || "Upload ₹649 Payment Screenshot (Required)"}
                </p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setNewPgShotName(file.name);
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === "string") {
                        setNewPgShot(reader.result);
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="hidden"
                />
              </label>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                UTR / Reference (Optional)
                <Input
                  value={newPgUtr}
                  onChange={(e) => setNewPgUtr(e.target.value)}
                  placeholder="e.g. UPI Ref 4129..."
                />
              </label>

              {newPgError && (
                <p className="rounded-xl bg-[var(--fy-rose-bg)] px-3 py-2 text-xs font-medium text-[var(--fy-rose)]">
                  {newPgError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddPgModal(false)}
                  className="w-full justify-center"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={addingPg}
                  className="w-full justify-center"
                >
                  {addingPg ? "Submitting..." : "Submit for Approval"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Manual Buy Plan + PG Select + Screenshot Upload Modal */}
      {showModal && selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-[2px] sm:p-4">
          <Card className="max-h-[92dvh] w-full max-w-lg overflow-y-auto p-5 shadow-[var(--fy-pop)] sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3.5">
              <div>
                <h2 className="text-lg font-semibold leading-tight text-foreground">
                  Submit Plan Payment Proof
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Select your PG &amp; plan, pay via UPI/QR, and upload your
                  screenshot.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPurchase} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Select Your PG
                  <Select
                    value={selectedPgId}
                    onChange={(e) => setSelectedPgId(e.target.value)}
                    required
                  >
                    {pgList.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.area || item.ownerPhone})
                      </option>
                    ))}
                  </Select>
                </label>

                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Select Plan
                  <Select
                    value={selectedPlanId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedPlanId(nextId);
                      if (nextId === "multi-pg") {
                        setPgCount((c) => Math.max(2, c));
                      }
                    }}
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ₹{p.priceMonthly}
                        {p.isTrial && p.durationDays
                          ? ` (${p.durationDays} days)`
                          : "/mo"}
                      </option>
                    ))}
                  </Select>
                </label>
              </div>

              {selectedPlan.id === "multi-pg" && (
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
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

              {/* Instant Razorpay Checkout */}
              <div className="space-y-2">
                <SlideToConfirm
                  tone="emerald"
                  label={
                    razorpayLoading
                      ? "Opening Razorpay..."
                      : `Slide to Pay ₹${(
                          selectedPlan.priceMonthly *
                          (selectedPlan.id === "multi-pg"
                            ? Math.max(2, pgCount)
                            : 1)
                        ).toLocaleString("en-IN")}`
                  }
                  busyLabel="Opening Razorpay"
                  doneLabel="Checkout Ready"
                  resetAfter={1600}
                  icon={<CreditCard className="size-5" strokeWidth={2.2} />}
                  onConfirm={handleRazorpayCheckout}
                  disabled={razorpayLoading || submitting}
                />
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <div className="h-px flex-1 bg-border" />
                  <span>or pay via UPI &amp; upload screenshot</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
              </div>

              {/* Total Payable + Admin UPI ID + Uploaded QR */}
              <div className="space-y-3 rounded-2xl bg-muted/60 p-4">
                <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      Total Payable
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Pay to {payeeName}
                    </p>
                  </div>
                  <span className="font-mono text-xl font-bold text-foreground">
                    ₹
                    {(
                      selectedPlan.priceMonthly *
                      (selectedPlan.id === "multi-pg"
                        ? Math.max(2, pgCount)
                        : 1)
                    ).toLocaleString("en-IN")}
                    <span className="text-xs font-normal text-muted-foreground">
                      {selectedPlan.isTrial && selectedPlan.durationDays
                        ? `/${selectedPlan.durationDays} days`
                        : "/mo"}
                    </span>
                  </span>
                </div>

                {adminQr && (
                  <div className="flex flex-col items-center rounded-xl bg-white p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={adminQr}
                      alt="Qwintech UPI QR Code"
                      className="h-44 w-44 object-contain"
                    />
                    <span className="mt-1 text-[11px] font-medium text-slate-600">
                      Scan with GPay, PhonePe, Paytm, or any UPI app
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      UPI ID
                    </p>
                    <p className="truncate font-mono text-xs font-semibold text-foreground">
                      {upiId}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard?.writeText(upiId);
                      setCopiedUpi(true);
                      setTimeout(() => setCopiedUpi(false), 2000);
                    }}
                    className="h-8 shrink-0 px-3 text-xs"
                  >
                    {copiedUpi ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy UPI
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <label className="block cursor-pointer rounded-2xl border border-dashed border-border bg-muted/30 p-4 text-center transition-colors hover:bg-muted/50">
                <Upload className="mx-auto h-5 w-5 text-muted-foreground" />
                <p className="mt-1.5 text-xs font-semibold text-foreground">
                  {screenshotFileName || "Upload Payment Screenshot (Required)"}
                </p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleScreenshotChange}
                  className="hidden"
                />
              </label>

              {screenshotDataUrl && (
                <div className="overflow-hidden rounded-xl border border-border bg-muted/20 p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={screenshotDataUrl}
                    alt="Payment screenshot preview"
                    className="max-h-36 w-full rounded-lg object-contain"
                  />
                </div>
              )}

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                UTR / Transaction Reference (Optional)
                <Input
                  value={utrOrNote}
                  onChange={(e) => setUtrOrNote(e.target.value)}
                  placeholder="e.g. UPI Ref 412983746123"
                />
              </label>

              {formError && (
                <p className="rounded-xl bg-[var(--fy-rose-bg)] px-3 py-2 text-xs font-medium text-[var(--fy-rose)]">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  className="w-full justify-center"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full justify-center"
                >
                  {submitting ? "Submitting..." : "Submit for Approval"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Payment Outcome Dialog (Success / Cancelled / Failed) */}
      {paymentOutcome && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-sm rounded-[24px] border border-border/80 bg-card p-6 text-center shadow-[var(--fy-pop)]">
            <div
              className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl ${
                paymentOutcome.status === "success"
                  ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                  : paymentOutcome.status === "cancelled"
                    ? "bg-amber-500/12 text-amber-600 dark:text-amber-400"
                    : "bg-red-500/12 text-red-600 dark:text-red-400"
              }`}
            >
              {paymentOutcome.status === "success" ? (
                <CheckCircle2 className="h-7 w-7" />
              ) : paymentOutcome.status === "cancelled" ? (
                <Clock className="h-7 w-7" />
              ) : (
                <AlertCircle className="h-7 w-7" />
              )}
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="flex justify-center">
                <Badge
                  variant={
                    paymentOutcome.status === "success"
                      ? "emerald"
                      : paymentOutcome.status === "cancelled"
                        ? "amber"
                        : "rose"
                  }
                >
                  {paymentOutcome.status === "success"
                    ? "Completed"
                    : paymentOutcome.status === "cancelled"
                      ? "Cancelled"
                      : "Failed"}
                </Badge>
              </div>
              <h3 className="pt-1 text-lg font-semibold tracking-tight text-foreground">
                {paymentOutcome.title}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {paymentOutcome.message}
              </p>
            </div>

            {(paymentOutcome.planName || paymentOutcome.amount !== undefined) && (
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-border/70 bg-muted/50 px-4 py-3 text-left text-xs">
                <div>
                  <p className="text-[11px] text-muted-foreground">Plan</p>
                  <p className="font-semibold text-foreground">
                    {paymentOutcome.planName}
                  </p>
                </div>
                {paymentOutcome.amount !== undefined && (
                  <div className="text-right">
                    <p className="text-[11px] text-muted-foreground">Amount</p>
                    <p className="font-mono text-sm font-bold text-foreground">
                      ₹{paymentOutcome.amount.toLocaleString("en-IN")}
                    </p>
                  </div>
                )}
              </div>
            )}

            {paymentOutcome.paymentId && (
              <p className="mt-2.5 font-mono text-[11px] text-muted-foreground">
                Ref: {paymentOutcome.paymentId}
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              {paymentOutcome.status !== "success" ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPaymentOutcome(null)}
                    className="w-full justify-center"
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setPaymentOutcome(null);
                      setShowModal(true);
                    }}
                    className="w-full justify-center"
                  >
                    Retry Payment
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  onClick={() => setPaymentOutcome(null)}
                  className="w-full justify-center"
                >
                  Done
                </Button>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
