"use client";

import * as React from "react";
import QRCode from "qrcode";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowUpRight,
  Ban,
  Check,
  CheckCircle2,
  ChevronUp,
  Pause,
  Play,
  Plus,
  QrCode,
  Trash2,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardTitle,
  Input,
  Switch,
} from "@/components/ui/primitives";
import type { PgClient, PlanTier, SubStatus } from "@/lib/admin-mock-data";
import {
  formatIndianPhoneInput,
  validateIndianMobile,
} from "@/lib/validators";

interface AdminViewProps {
  clients: PgClient[];
  onToggleBot: (id: string) => void;
  onSetStatus: (id: string, status: SubStatus) => void;
  onDeleteClient: (id: string) => void;
  onAddClient: (client: Omit<PgClient, "id" | "joinedAt">) => void;
  searchQuery: string;
}

export function AdminView({
  clients,
  onToggleBot,
  onSetStatus,
  onDeleteClient,
  onAddClient,
  searchQuery,
}: AdminViewProps) {
  const [showAddModal, setShowAddModal] = React.useState(false);
  const [showQrModal, setShowQrModal] = React.useState(false);
  const [onboardQr, setOnboardQr] = React.useState<string | null>(null);
  const [onboardUrl, setOnboardUrl] = React.useState("/onboard");

  React.useEffect(() => {
    if (!showQrModal) return;
    const url = `${window.location.origin}/onboard`;
    setOnboardUrl(url);
    QRCode.toDataURL(url, {
      width: 280,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    }).then(setOnboardQr);
  }, [showQrModal]);
  const [pgName, setPgName] = React.useState("");
  const [area, setArea] = React.useState("Navrangpura, Ahmedabad");
  const [ownerName, setOwnerName] = React.useState("");
  const [ownerPhone, setOwnerPhone] = React.useState("+91 ");
  const [phoneError, setPhoneError] = React.useState<string | null>(null);
  const [beds, setBeds] = React.useState("40");
  const [plan, setPlan] = React.useState<PlanTier>("Trial");

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? clients.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.area.toLowerCase().includes(q) ||
          c.ownerName.toLowerCase().includes(q)
      )
    : clients;

  const totalMrr = clients
    .filter((c) => c.status === "active")
    .reduce((acc, c) => acc + c.monthlyFee, 0);
  const totalBeds = clients.reduce((acc, c) => acc + c.beds, 0);
  const onlineBots = clients.filter((c) => c.botOnline).length;
  const trialCount = clients.filter((c) => c.status === "trial").length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pgName.trim() || !ownerName.trim()) return;
    const phoneErr = validateIndianMobile(ownerPhone, true);
    if (phoneErr) {
      setPhoneError(phoneErr);
      return;
    }
    const fee =
      plan === "Pro ₹999"
        ? 999
        : plan === "Starter ₹699"
          ? 699
          : plan === "Multi-PG ₹599/PG"
            ? 599
            : plan === "Starter ₹499"
              ? 499
              : 0;
    onAddClient({
      name: pgName.trim(),
      area: area.trim() || "Ahmedabad",
      ownerName: ownerName.trim(),
      ownerPhone: ownerPhone.trim(),
      beds: Number(beds) || 30,
      plan,
      monthlyFee: fee,
      status: plan === "Trial" ? "trial" : "active",
      botOnline: true,
      groupLinked: `${pgName.trim()} Group`,
    });
    setPgName("");
    setOwnerName("");
    setOwnerPhone("+91 ");
    setShowAddModal(false);
  };

  const kpis = [
    {
      title: "Monthly Revenue (MRR)",
      value: `₹${totalMrr.toLocaleString("en-IN")}`,
      trend: `${clients.filter((c) => c.status === "active").length}`,
      note: "Active paying PGs",
      hero: true,
    },
    {
      title: "Onboarded PGs",
      value: clients.length,
      trend: `${trialCount}`,
      note: `${trialCount} on 14-day free trial`,
      hero: false,
    },
    {
      title: "Total Managed Beds",
      value: totalBeds,
      note: "Across Ahmedabad & Gujarat",
      hero: false,
    },
    {
      title: "Active WhatsApp Bots",
      value: `${onlineBots}/${clients.length}`,
      note: "1-click pause switch enabled",
      hero: false,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[36px]">
            Qwintech Control
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            Manage all PG clients, ₹499/₹999 subscriptions, and live bot switches.
          </p>
        </div>
        <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap">
          <Button
            variant="outline"
            onClick={() => setShowQrModal(true)}
            className="w-full justify-center sm:w-auto"
          >
            <QrCode className="h-4 w-4" />
            Show Onboarding QR
          </Button>
          <Button
            onClick={() => setShowAddModal(true)}
            className="w-full justify-center sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Onboard New PG
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4">
        {kpis.map((k) => (
          <motion.article
            key={k.title}
            whileHover={{ y: -4, transition: { duration: 0.35 } }}
            className={`relative flex min-h-[156px] flex-col rounded-[20px] p-5 shadow-[var(--fy-shadow)] ${
              k.hero ? "fy-hero" : "bg-card"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-[15.5px] font-medium tracking-[-0.015em]">
                {k.title}
              </h2>
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                  k.hero
                    ? "bg-[#f1f8f3] text-[var(--fy-950)]"
                    : "shadow-[inset_0_0_0_1.5px_currentColor]"
                }`}
              >
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-auto pt-3 text-[40px] font-semibold leading-none tracking-[-0.04em]">
              {k.value}
            </p>
            <p
              className={`mt-2 flex items-center gap-2 text-xs ${
                k.hero ? "text-[#b9e6cb]" : "text-muted-foreground"
              }`}
            >
              {k.trend && (
                <span className="inline-flex items-center gap-0.5 rounded-[5px] px-1 text-[10.5px] leading-4 shadow-[inset_0_0_0_1px_currentColor]">
                  {k.trend}
                  <ChevronUp className="h-2.5 w-2.5" strokeWidth={2.5} />
                </span>
              )}
              {k.note}
            </p>
          </motion.article>
        ))}
      </div>

      {/* PG Clients — Mobile Cards + Desktop Table */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Onboarded PG Clients ({filtered.length})</CardTitle>
          <Badge variant="emerald">Super Admin Mode</Badge>
        </div>

        {/* Mobile Card List (< lg) */}
        <div className="mt-4 space-y-3 lg:hidden">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No PG clients found.
            </p>
          ) : (
            filtered.map((client) => (
              <div
                key={client.id}
                className="space-y-3 rounded-2xl border border-border bg-card p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {client.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {client.area}
                    </p>
                  </div>
                  {client.status === "active" && (
                    <Badge variant="emerald">Active</Badge>
                  )}
                  {client.status === "trial" && (
                    <Badge variant="amber">14d Trial</Badge>
                  )}
                  {client.status === "pending" && (
                    <Badge variant="amber">Pending</Badge>
                  )}
                  {client.status === "paused" && (
                    <Badge variant="rose">Paused</Badge>
                  )}
                  {client.status === "rejected" && (
                    <Badge variant="rose">Rejected</Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/50 px-3 py-2 text-xs">
                  <div>
                    <p className="font-medium text-foreground">
                      {client.ownerName}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {client.ownerPhone}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--fy-mark)]">
                      Code: {client.passcode || "QB-1234"}
                    </span>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {client.beds} beds · {client.plan}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(client.status === "pending" ||
                      client.status === "rejected") && (
                      <Button
                        size="sm"
                        onClick={() => onSetStatus(client.id, "active")}
                        className="h-8 px-3 text-xs"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </Button>
                    )}
                    {client.status === "pending" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onSetStatus(client.id, "rejected")}
                        className="h-8 px-3 text-xs text-red-600"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    )}
                    {(client.status === "active" ||
                      client.status === "trial") && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onSetStatus(client.id, "paused")}
                        className="h-8 px-3 text-xs text-amber-700"
                      >
                        <Pause className="h-3.5 w-3.5" />
                        Pause / Lock
                      </Button>
                    )}
                    {client.status === "paused" && (
                      <Button
                        size="sm"
                        onClick={() => onSetStatus(client.id, "active")}
                        className="h-8 px-3 text-xs"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Resume
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete "${client.name}" permanently? This will remove all rooms, tenants, and requests for this PG.`
                          )
                        ) {
                          onDeleteClient(client.id);
                        }
                      }}
                      className="h-8 px-2.5 text-xs text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>

                  <Switch
                    checked={client.botOnline}
                    onCheckedChange={() => onToggleBot(client.id)}
                    label={`Toggle bot for ${client.name}`}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table (lg+) */}
        <div className="mt-4 hidden overflow-x-auto lg:block">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="pb-2.5 font-medium">PG Property</th>
                <th className="pb-2.5 font-medium">Owner &amp; Code</th>
                <th className="pb-2.5 text-right font-medium">Beds</th>
                <th className="pb-2.5 font-medium">Plan</th>
                <th className="pb-2.5 font-medium">Status</th>
                <th className="pb-2.5 font-medium">Access Control</th>
                <th className="pb-2.5 text-right font-medium">Bot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((client) => (
                <tr key={client.id} className="hover:bg-muted/60">
                  <td className="py-3 pr-3">
                    <p className="font-medium text-foreground">{client.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {client.area}
                    </p>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="text-sm text-foreground">
                      {client.ownerName}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {client.ownerPhone}
                    </p>
                    <p className="mt-0.5 inline-block rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--fy-mark)]">
                      Code: {client.passcode || "QB-1234"}
                    </p>
                  </td>
                  <td className="py-3 pr-3 text-right font-mono text-xs tabular-nums">
                    {client.beds}
                  </td>
                  <td className="py-3 pr-3">
                    <Badge variant="secondary">{client.plan}</Badge>
                  </td>
                  <td className="py-3 pr-3">
                    {client.status === "active" && (
                      <Badge variant="emerald">Active</Badge>
                    )}
                    {client.status === "trial" && (
                      <Badge variant="amber">14d Trial</Badge>
                    )}
                    {client.status === "pending" && (
                      <Badge variant="amber">Pending</Badge>
                    )}
                    {client.status === "paused" && (
                      <Badge variant="rose">Paused</Badge>
                    )}
                    {client.status === "rejected" && (
                      <Badge variant="rose">Rejected</Badge>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(client.status === "pending" ||
                        client.status === "rejected") && (
                        <Button
                          size="sm"
                          onClick={() => onSetStatus(client.id, "active")}
                          className="h-7 px-2.5 text-[11px]"
                        >
                          <Check className="h-3 w-3" />
                          Approve
                        </Button>
                      )}
                      {client.status === "pending" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onSetStatus(client.id, "rejected")}
                          className="h-7 px-2.5 text-[11px] text-red-600"
                        >
                          <Ban className="h-3 w-3" />
                          Reject
                        </Button>
                      )}
                      {(client.status === "active" ||
                        client.status === "trial") && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onSetStatus(client.id, "paused")}
                          className="h-7 px-2.5 text-[11px] text-amber-700"
                        >
                          <Pause className="h-3 w-3" />
                          Pause
                        </Button>
                      )}
                      {client.status === "paused" && (
                        <Button
                          size="sm"
                          onClick={() => onSetStatus(client.id, "active")}
                          className="h-7 px-2.5 text-[11px]"
                        >
                          <Play className="h-3 w-3" />
                          Resume
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Delete "${client.name}" permanently? This will remove all rooms, tenants, and requests for this PG.`
                            )
                          ) {
                            onDeleteClient(client.id);
                          }
                        }}
                        className="h-7 px-2 text-[11px] text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </Button>
                    </div>
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Switch
                        checked={client.botOnline}
                        onCheckedChange={() => onToggleBot(client.id)}
                        label={`Toggle bot for ${client.name}`}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Default Onboarding QR Modal */}
      <AnimatePresence>
        {showQrModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              className="w-full max-w-[360px] space-y-4 rounded-[22px] bg-card p-6 text-center shadow-[var(--fy-pop)]"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-semibold tracking-[-0.02em]">
                  Default Onboarding QR
                </h2>
                <button
                  type="button"
                  onClick={() => setShowQrModal(false)}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Show this QR to any PG owner to create their profile in 30 seconds.
              </p>
              {onboardQr && (
                <div className="flex justify-center rounded-[16px] bg-muted p-4">
                  <img
                    src={onboardQr}
                    alt="Qweenel PG Onboarding QR"
                    className="h-56 w-56 rounded-xl bg-white p-2"
                  />
                </div>
              )}
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {onboardUrl}
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => window.open("/onboard", "_blank")}
              >
                Open /onboard Form
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Onboard PG Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
          >
            <motion.form
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              onSubmit={handleCreate}
              className="w-full max-w-[420px] space-y-4 rounded-[22px] bg-card p-6 shadow-[var(--fy-pop)]"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
                  Onboard New PG
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                PG Name
                <Input
                  value={pgName}
                  onChange={(e) => setPgName(e.target.value)}
                  placeholder="e.g., Shyam Sundar PG"
                  required
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Owner Name
                  <Input
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Hetul Patel"
                    required
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Total Beds
                  <Input
                    type="number"
                    value={beds}
                    onChange={(e) => setBeds(e.target.value)}
                    required
                  />
                </label>
              </div>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Owner WhatsApp
                <Input
                  type="tel"
                  inputMode="tel"
                  value={ownerPhone}
                  onChange={(e) => {
                    setOwnerPhone(formatIndianPhoneInput(e.target.value));
                    setPhoneError(null);
                  }}
                  placeholder="+91 9876543210"
                  className={`font-mono ${phoneError ? "border-red-500" : ""}`}
                  required
                />
                {phoneError && (
                  <span className="text-[11px] font-normal text-red-600">
                    {phoneError}
                  </span>
                )}
              </label>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Area / Location
                <Input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Select Plan
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      "Trial",
                      "Starter ₹699",
                      "Pro ₹999",
                      "Multi-PG ₹599/PG",
                    ] as PlanTier[]
                  ).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlan(p)}
                      className={`h-9 cursor-pointer rounded-full px-2 text-xs font-semibold transition-all ${
                        plan === p
                          ? "fy-primary"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  <CheckCircle2 className="h-4 w-4" />
                  Create PG Account
                </Button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
