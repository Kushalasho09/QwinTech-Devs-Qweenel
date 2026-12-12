"use client";

import * as React from "react";
import { CheckCircle2, CreditCard, FlaskConical, IndianRupee, Search } from "lucide-react";
import { Badge, Card, CardContent, Input } from "@/components/ui/primitives";
import type { RazorpayPaymentLog } from "@/lib/db";

interface AdminPaymentsViewProps {
  payments: RazorpayPaymentLog[];
}

export function AdminPaymentsView({ payments }: AdminPaymentsViewProps) {
  const [filter, setFilter] = React.useState<"all" | "test" | "live">("all");
  const [query, setQuery] = React.useState("");

  const liveTotal = payments
    .filter((p) => p.mode === "live" && p.status === "paid")
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const testTotal = payments
    .filter((p) => p.mode === "test" && p.status === "paid")
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const testCount = payments.filter((p) => p.mode === "test").length;
  const liveCount = payments.filter((p) => p.mode === "live").length;

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return payments.filter((p) => {
      if (filter !== "all" && p.mode !== filter) return false;
      if (!q) return true;
      return (
        (p.pgName || "").toLowerCase().includes(q) ||
        (p.ownerName || "").toLowerCase().includes(q) ||
        (p.ownerPhone || "").toLowerCase().includes(q) ||
        (p.planName || "").toLowerCase().includes(q) ||
        p.paymentId.toLowerCase().includes(q) ||
        p.orderId.toLowerCase().includes(q)
      );
    });
  }, [payments, filter, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            Razorpay Payments
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Track every checkout transaction — test payments are tagged{" "}
            <span className="font-semibold text-[var(--fy-amber)]">TEST</span>{" "}
            and production payments are tagged{" "}
            <span className="font-semibold text-[var(--fy-mark)]">LIVE</span>.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search PG, payment ID..."
            className="h-9 rounded-full bg-card pl-8 text-xs"
          />
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Live Collected
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-foreground">
                ₹{liveTotal.toLocaleString("en-IN")}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {liveCount} live transaction{liveCount === 1 ? "" : "s"}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--fy-mark-bg)] text-[var(--fy-mark)]">
              <IndianRupee className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Test Payments
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-foreground">
                ₹{testTotal.toLocaleString("en-IN")}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {testCount} test transaction{testCount === 1 ? "" : "s"}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--fy-amber-bg)] text-[var(--fy-amber)]">
              <FlaskConical className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total Verified
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-foreground">
                {payments.length}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Signature-verified orders
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-foreground">
              <CreditCard className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "all", label: `All (${payments.length})` },
            { id: "test", label: `Test (${testCount})` },
            { id: "live", label: `Live (${liveCount})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`inline-flex h-8 cursor-pointer items-center rounded-full px-3.5 text-xs font-semibold transition-all ${
              filter === item.id
                ? "fy-primary"
                : "bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Payments List */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <CreditCard className="mx-auto h-7 w-7 text-muted-foreground" />
            <p className="mt-2 text-sm font-semibold text-foreground">
              No Razorpay payments yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Complete a test or live Razorpay checkout in the PG Owner
              Subscription tab and it will appear here automatically.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((p) => (
            <Card key={p.id}>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {p.pgName || "PG Subscription"}
                    </span>
                    {p.mode === "test" ? (
                      <Badge variant="amber">TEST</Badge>
                    ) : (
                      <Badge variant="emerald">LIVE</Badge>
                    )}
                    <Badge variant="emerald">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Paid
                    </Badge>
                    {p.planName && (
                      <span className="text-xs font-medium text-muted-foreground">
                        · {p.planName}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {p.ownerName && (
                      <span>
                        Owner: <strong className="text-foreground">{p.ownerName}</strong>
                        {p.ownerPhone ? ` (${p.ownerPhone})` : ""}
                      </span>
                    )}
                    <span className="font-mono text-[11px]">
                      Pay ID: {p.paymentId}
                    </span>
                    <span className="font-mono text-[11px]">
                      Order: {p.orderId}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
                  <span className="font-mono text-lg font-bold text-foreground">
                    ₹{(p.amount || 0).toLocaleString("en-IN")}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(p.createdAt).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
