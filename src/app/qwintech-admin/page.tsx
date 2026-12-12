"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  Building2,
  ClipboardCheck,
  CreditCard,
  IndianRupee,
  LogOut,
  Search,
  ShieldCheck,
} from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { QwintechFooter } from "@/components/qwintech-footer";
import { AdminPaymentsView } from "@/components/views/admin-payments-view";
import { AdminView } from "@/components/views/admin-view";
import { ApprovalsView } from "@/components/views/approvals-view";
import { BotView } from "@/components/views/bot-view";
import { PlansView } from "@/components/views/plans-view";
import { Badge, Button, Input } from "@/components/ui/primitives";
import type { PgClient, SubStatus } from "@/lib/admin-mock-data";
import type {
  AdminPaymentSettings,
  RazorpayPaymentLog,
  SubscriptionPlan,
  SubscriptionRequest,
} from "@/lib/db";

export default function QwintechAdminPage() {
  const router = useRouter();
  const [checking, setChecking] = React.useState(true);
  const [authenticated, setAuthenticated] = React.useState(false);

  const [tab, setTab] = React.useState<
    "pgs" | "approvals" | "payments" | "plans" | "bot"
  >("pgs");
  const [pgClients, setPgClients] = React.useState<PgClient[]>([]);
  const [plans, setPlans] = React.useState<SubscriptionPlan[]>([]);
  const [subscriptionRequests, setSubscriptionRequests] = React.useState<
    SubscriptionRequest[]
  >([]);
  const [razorpayPayments, setRazorpayPayments] = React.useState<
    RazorpayPaymentLog[]
  >([]);
  const [adminPaymentSettings, setAdminPaymentSettings] =
    React.useState<AdminPaymentSettings>({
      upiId: "9978217711@yespop",
      payeeName: "Qwintech Devs",
      qrDataUrl: "",
    });
  const [searchQuery, setSearchQuery] = React.useState("");

  const loadClients = React.useCallback(async () => {
    try {
      const res = await fetch("/api/store", { cache: "no-store" });
      if (res.ok) {
        const db = await res.json();
        setPgClients(db.pgClients || []);
        if (Array.isArray(db.plans)) setPlans(db.plans);
        if (Array.isArray(db.subscriptionRequests)) {
          setSubscriptionRequests(db.subscriptionRequests);
        }
        if (Array.isArray(db.razorpayPayments)) {
          setRazorpayPayments(db.razorpayPayments);
        }
        if (db.adminPaymentSettings) {
          setAdminPaymentSettings(db.adminPaymentSettings);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin-auth", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data.authenticated) {
          router.replace("/login");
          return;
        }
        setAuthenticated(true);
        await loadClients();
      } catch {
        if (active) router.replace("/login");
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadClients, router]);

  const handleLogout = async () => {
    await fetch("/api/admin-auth", { method: "DELETE" });
    router.replace("/login");
  };

  const handleTogglePgBot = async (id: string) => {
    const res = await fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_pg_bot", id }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.db?.pgClients) setPgClients(data.db.pgClients);
    }
  };

  const handleSetPgStatus = async (id: string, status: SubStatus) => {
    const res = await fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_pg_status", id, status }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.db?.pgClients) setPgClients(data.db.pgClients);
    }
  };

  const handleDeletePg = async (id: string) => {
    const res = await fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_pg", id }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.db?.pgClients) setPgClients(data.db.pgClients);
      if (Array.isArray(data.db?.subscriptionRequests)) {
        setSubscriptionRequests(data.db.subscriptionRequests);
      }
    }
  };

  const handleSavePlans = async (nextPlans: SubscriptionPlan[]) => {
    const res = await fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_plans", plans: nextPlans }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.db?.plans) setPlans(data.db.plans);
    }
  };

  const handleResetPlans = async () => {
    const res = await fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_plans", reset: true }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.db?.plans) setPlans(data.db.plans);
    }
  };

  const handleAddPgClient = async (
    client: Omit<PgClient, "id" | "joinedAt">
  ) => {
    const res = await fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "onboard_pg",
        client,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.db?.pgClients) setPgClients(data.db.pgClients);
    }
  };

  const handleReviewRequest = async (
    requestId: string,
    decision: "approved" | "rejected",
    reviewNote?: string
  ) => {
    const res = await fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review_subscription_request",
        requestId,
        decision,
        reviewNote,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.db?.pgClients) setPgClients(data.db.pgClients);
      if (data.db?.subscriptionRequests) {
        setSubscriptionRequests(data.db.subscriptionRequests);
      }
    }
  };

  const handleSendReminders = async (pgId?: string, force = false) => {
    const res = await fetch("/api/subscription-reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pgId, force }),
    });
    const data = await res.json();
    if (!data.ok) {
      return data.error || "Could not send reminders.";
    }
    await loadClients();
    return data.sentCount > 0
      ? `Sent ${data.sentCount} WhatsApp expiry reminder(s) via ${data.slotUsed} number.`
      : "No expiring PGs needed a reminder right now.";
  };

  const pendingCount = subscriptionRequests.filter(
    (r) => r.status === "pending"
  ).length;

  if (checking || !authenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">
        Verifying admin session...
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background p-2.5 text-foreground sm:p-[14px]">
      <div className="mx-auto flex max-w-[100rem] flex-col gap-3">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-muted px-4 py-3 sm:rounded-[26px]">
          <div className="flex items-center gap-3">
            <QwinBotLogo size="sm" />
            <Badge variant="emerald">
              <ShieldCheck className="mr-1 h-3 w-3" />
              Super Admin
            </Badge>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <div className="grid w-full grid-cols-2 gap-1 rounded-2xl bg-card p-1 shadow-[var(--fy-shadow)] sm:inline-flex sm:w-auto sm:rounded-full">
              <button
                type="button"
                onClick={() => setTab("pgs")}
                className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition-all sm:px-3 sm:text-xs ${
                  tab === "pgs"
                    ? "fy-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Building2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">PGs ({pgClients.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("approvals")}
                className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition-all sm:px-3 sm:text-xs ${
                  tab === "approvals"
                    ? "fy-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  Approvals{pendingCount > 0 ? ` (${pendingCount})` : ""}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab("payments")}
                className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition-all sm:px-3 sm:text-xs ${
                  tab === "payments"
                    ? "fy-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <IndianRupee className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  Payments ({razorpayPayments.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab("plans")}
                className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition-all sm:px-3 sm:text-xs ${
                  tab === "plans"
                    ? "fy-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <CreditCard className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Plans</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("bot")}
                className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold transition-all sm:px-3 sm:text-xs ${
                  tab === "bot"
                    ? "fy-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Bot className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Bot</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {tab === "pgs" && (
                <div className="relative flex-1 sm:flex-none">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search PG or owner..."
                    className="h-9 w-full rounded-full bg-card pl-8 text-xs sm:w-56"
                  />
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </div>
          </div>
        </header>

        <main className="rounded-[22px] bg-muted px-3.5 py-5 sm:rounded-[26px] sm:px-6 sm:py-6">
          {tab === "pgs" && (
            <AdminView
              clients={pgClients}
              onToggleBot={handleTogglePgBot}
              onSetStatus={handleSetPgStatus}
              onDeleteClient={handleDeletePg}
              onAddClient={handleAddPgClient}
              searchQuery={searchQuery}
            />
          )}
          {tab === "approvals" && (
            <ApprovalsView
              requests={subscriptionRequests}
              clients={pgClients}
              paymentSettings={adminPaymentSettings}
              onSavePaymentSettings={async (settings) => {
                const res = await fetch("/api/store", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "update_admin_payment",
                    ...settings,
                  }),
                });
                if (res.ok) {
                  const data = await res.json();
                  if (data.db?.adminPaymentSettings) {
                    setAdminPaymentSettings(data.db.adminPaymentSettings);
                  }
                }
              }}
              onReview={handleReviewRequest}
              onSendReminders={handleSendReminders}
              onSimulateExpiry={async (pgId, mode) => {
                const res = await fetch("/api/store", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "simulate_pg_expiry",
                    pgId,
                    mode,
                  }),
                });
                if (res.ok) {
                  const data = await res.json();
                  if (data.db?.pgClients) setPgClients(data.db.pgClients);
                }
              }}
            />
          )}
          {tab === "payments" && (
            <AdminPaymentsView payments={razorpayPayments} />
          )}
          {tab === "plans" && (
            <PlansView
              plans={plans}
              onSavePlans={handleSavePlans}
              onResetPlans={handleResetPlans}
            />
          )}
          {tab === "bot" && <BotView isAdmin />}
          <QwintechFooter />
        </main>
      </div>
    </div>
  );
}
