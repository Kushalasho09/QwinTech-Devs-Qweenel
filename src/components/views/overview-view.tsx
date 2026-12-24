"use client";

import * as React from "react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  BellRing,
  Check,
  CheckCircle2,
  ChevronUp,
  Clock,
  MessageSquare,
  Plus,
  Send,
  Utensils,
  XCircle,
} from "lucide-react";
import {
  Card,
  CardTitle,
  Badge,
  Button,
} from "@/components/ui/primitives";
import type {
  MealResponseStatus,
  MealType,
  Room,
  Tenant,
} from "@/lib/mock-data";

interface OverviewViewProps {
  tenants: Tenant[];
  rooms: Room[];
  todayMenu: { breakfast: string; lunch: string; dinner: string };
  onSimulateResponse: (
    tenantId: string,
    meal: MealType,
    status: MealResponseStatus,
    addGuest?: boolean
  ) => void;
  onNavigate: (tab: "menu" | "rooms" | "billing" | "bot") => void;
}

const WEEKLY_MEAL_BARS = [
  { d: "S", label: "Sun", v: 0, kind: "plan" as const },
  { d: "M", label: "Mon", v: 0, kind: "mid" as const },
  { d: "T", label: "Tue", v: 0, kind: "light" as const },
  { d: "W", label: "Wed", v: 0, kind: "dark" as const },
  { d: "T", label: "Thu", v: 0, kind: "plan" as const },
  { d: "F", label: "Fri", v: 0, kind: "plan" as const },
  { d: "S", label: "Sat", v: 0, kind: "plan" as const },
];

export function OverviewView({
  tenants,
  rooms,
  todayMenu,
  onSimulateResponse,
  onNavigate,
}: OverviewViewProps) {
  const [activeMeal, setActiveMeal] = React.useState<MealType>("Dinner");
  const [selectedBar, setSelectedBar] = React.useState(2);
  const [summarySent, setSummarySent] = React.useState(false);

  const totalBeds = rooms.reduce((acc, r) => acc + r.totalBeds, 0);
  const occupiedBeds = tenants.length;
  const vacantBeds = Math.max(0, totalBeds - occupiedBeds);

  const getMealKey = (meal: MealType) =>
    meal.toLowerCase() as "breakfast" | "lunch" | "dinner";

  const mealKey = getMealKey(activeMeal);
  const eatingCount = tenants.filter((t) => t[mealKey] === "eating").length;
  const skipCount = tenants.filter((t) => t[mealKey] === "skip").length;
  const pendingCount = tenants.filter((t) => t[mealKey] === "pending").length;
  const guestCount =
    activeMeal === "Dinner"
      ? tenants.reduce((acc, t) => acc + t.guestPlates, 0)
      : 0;
  const totalPlatesToCook = eatingCount + guestCount;

  const pendingDues = tenants
    .filter((t) => t.billStatus !== "paid")
    .reduce((acc, t) => acc + t.monthlyRent, 0);

  const responsePct =
    tenants.length > 0
      ? Math.round(((tenants.length - pendingCount) / tenants.length) * 100)
      : 0;

  const sampleTenant =
    tenants.find((t) => t[mealKey] === "pending") ?? tenants[0] ?? null;

  const handleSendSummary = () => {
    setSummarySent(true);
    setTimeout(() => setSummarySent(false), 3000);
  };

  const kpis = [
    {
      title: `Plates (${activeMeal})`,
      value: totalPlatesToCook,
      trend: skipCount > 0 ? `${skipCount}` : undefined,
      note: `${eatingCount} regular + ${guestCount} guest`,
      hero: true,
      target: "menu" as const,
    },
    {
      title: "Occupied Beds",
      value: occupiedBeds,
      trend: totalBeds > 0 ? `${vacantBeds}` : undefined,
      note: `${vacantBeds} vacant across ${rooms.length} rooms`,
      hero: false,
      target: "rooms" as const,
    },
    {
      title: "Pending Dues",
      value:
        pendingDues >= 1000
          ? `₹${(pendingDues / 1000).toFixed(1)}k`
          : `₹${pendingDues}`,
      trend:
        tenants.filter((t) => t.billStatus !== "paid").length > 0
          ? `${tenants.filter((t) => t.billStatus !== "paid").length}`
          : undefined,
      note: "Awaiting 1-on-1 UPI payment",
      hero: false,
      target: "billing" as const,
    },
    {
      title: "Poll Response",
      value: `${responsePct}%`,
      note:
        tenants.length === 0
          ? "No tenants added yet"
          : `${pendingCount} tenants pending tap`,
      hero: false,
      target: "bot" as const,
    },
  ];

  const liveBarPct = tenants.length > 0 ? responsePct : 0;

  return (
    <div className="space-y-5">
      {/* Header + Pill CTAs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div>
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[36px]">
            Dashboard
          </h1>
          <p className="mt-1.5 hidden text-[15px] text-muted-foreground sm:block">
            Everything your PG kitchen, rooms, and WhatsApp bot are doing today.
          </p>
        </div>

        {/* Mobile-only compact 2x2 quick shortcuts */}
        <div className="grid grid-cols-2 gap-2 sm:hidden">
          <Button
            size="sm"
            onClick={() => onNavigate("rooms")}
            className="h-9 justify-center text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Room
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onNavigate("bot")}
            className="h-9 justify-center text-xs"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
            Meal Poll
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onNavigate("billing")}
            className="h-9 justify-center text-xs"
          >
            <BellRing className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
            Rent Alert
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onNavigate("menu")}
            className="h-9 justify-center text-xs"
          >
            <Utensils className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
            Edit Menu
          </Button>
        </div>

        {/* Desktop CTAs (untouched) */}
        <div className="hidden flex-wrap gap-2.5 sm:flex">
          <Button onClick={() => onNavigate("rooms")}>
            <Plus className="h-4 w-4" />
            Add Room / Tenant
          </Button>
          <Button variant="outline" onClick={() => onNavigate("menu")}>
            Edit Menu
          </Button>
        </div>
      </div>

      {/* 4-Card Fernly KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4">
        {kpis.map((k, idx) => (
          <motion.article
            key={k.title}
            whileHover={{ y: -4, transition: { duration: 0.35 } }}
            className={`relative flex min-h-[124px] flex-col rounded-[20px] p-4 shadow-[var(--fy-shadow)] sm:min-h-[156px] sm:p-5 ${
              k.hero ? "fy-hero col-span-2 sm:col-span-1" : "bg-card"
            } ${idx === 3 ? "col-span-2 sm:col-span-1" : ""}`}
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-[14px] font-medium tracking-[-0.015em] sm:text-[15.5px]">
                {k.title}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate(k.target)}
                aria-label={`Open ${k.title}`}
                className={`grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full transition-transform duration-300 hover:rotate-45 sm:h-9 sm:w-9 ${
                  k.hero
                    ? "bg-[#f1f8f3] text-[var(--fy-950)] hover:bg-[var(--fy-400)]"
                    : "shadow-[inset_0_0_0_1.5px_currentColor] hover:bg-foreground hover:text-card"
                }`}
              >
                <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
            </div>
            <p className="mt-auto pt-2 text-[32px] font-semibold leading-none tracking-[-0.04em] sm:pt-3 sm:text-[42px]">
              {k.value}
            </p>
            <p
              className={`mt-2 flex items-center gap-2 text-xs ${
                k.hero
                  ? "text-[#b9e6cb]"
                  : k.trend
                    ? "text-muted-foreground"
                    : "text-[var(--fy-text)]"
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

      {/* Main Bento Row */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Weekly Meal Analytics */}
        <Card className="flex flex-col lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Weekly Meal Attendance</CardTitle>
            <Badge variant="emerald">
              {WEEKLY_MEAL_BARS[selectedBar].label} ·{" "}
              {selectedBar === 1 ? liveBarPct : WEEKLY_MEAL_BARS[selectedBar].v}%
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Updates automatically as tenants vote on daily WhatsApp polls.
          </p>

          <ol className="mt-6 grid min-h-[180px] flex-1 grid-cols-7 gap-2.5">
            {WEEKLY_MEAL_BARS.map((bar, i) => {
              const isSel = selectedBar === i;
              const pct = i === 1 ? Math.max(18, liveBarPct) : 22;
              return (
                <li
                  key={bar.label}
                  className="grid grid-rows-[1fr_auto] gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedBar(i)}
                    onMouseEnter={() => setSelectedBar(i)}
                    style={{ height: `${pct}%` }}
                    className="relative min-h-10 w-full cursor-pointer self-end overflow-hidden rounded-full transition-transform hover:brightness-105"
                    aria-label={`${bar.label}: ${i === 1 ? liveBarPct : bar.v}%`}
                  >
                    <span
                      className={`absolute inset-0 rounded-[inherit] ${
                        i === 1 && liveBarPct > 0
                          ? "bg-[var(--fy-700)]"
                          : "fy-hatch"
                      }`}
                    />
                  </button>
                  <span
                    className={`text-center text-xs ${
                      isSel
                        ? "font-semibold text-foreground"
                        : "text-[var(--fy-faint)]"
                    }`}
                  >
                    {bar.d}
                  </span>
                </li>
              );
            })}
          </ol>
        </Card>

        {/* Middle: Live Kitchen Menu & Meal Switcher */}
        <Card className="flex flex-col justify-between lg:col-span-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Meal Cutoff</CardTitle>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                <Clock className="h-3 w-3" /> 6:00 PM
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 rounded-full bg-muted p-1">
              {(["Breakfast", "Lunch", "Dinner"] as MealType[]).map((meal) => (
                <button
                  key={meal}
                  type="button"
                  onClick={() => setActiveMeal(meal)}
                  className={`h-8 cursor-pointer rounded-full text-[11.5px] font-semibold transition-all ${
                    activeMeal === meal
                      ? "fy-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {meal}
                </button>
              ))}
            </div>

            <p className="mt-4 text-[17px] font-semibold leading-snug tracking-[-0.02em] text-[var(--fy-text)]">
              {todayMenu[mealKey] || "No menu set yet"}
            </p>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {eatingCount} eating · {skipCount} skipped · {guestCount} guest
            </p>
          </div>

          <Button
            className="mt-5 w-full"
            onClick={() => onNavigate("bot")}
          >
            <MessageSquare className="h-4 w-4" />
            Post Poll in WhatsApp Bot
          </Button>
        </Card>

        {/* Right: Swirl WhatsApp Group Poll Simulator */}
        <div className="fy-swirl flex flex-col justify-between rounded-[20px] p-5 shadow-[var(--fy-shadow)] lg:col-span-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[17px] font-semibold tracking-[-0.02em]">
                WhatsApp Group Poll
              </h2>
              <p className="text-xs text-[#b9d4c3]">
                {sampleTenant
                  ? `Simulate ${sampleTenant.name}'s tap`
                  : "Add tenants to test poll votes"}
              </p>
            </div>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#eef6f1]">
              Live
            </span>
          </div>

          <div className="my-4 space-y-2.5 rounded-[16px] bg-white/10 p-3.5 backdrop-blur-xs">
            <p className="text-xs font-semibold text-[#eef6f1]">
              Tomorrow Menu ({activeMeal})
            </p>
            <div className="space-y-1.5 text-xs text-[#b9d4c3]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#eef6f1]">
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-[#eef6f1] text-[#071a10]">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                  Eating
                </span>
                <span className="font-mono">{eatingCount}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#eef6f1] transition-all"
                  style={{
                    width: `${
                      tenants.length > 0
                        ? Math.round((eatingCount / tenants.length) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={!sampleTenant}
              onClick={() =>
                sampleTenant &&
                onSimulateResponse(sampleTenant.id, activeMeal, "eating")
              }
              className="flex h-9 cursor-pointer items-center justify-center gap-1 rounded-full bg-[#eef6f1] text-xs font-semibold text-[#071a10] transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Eating
            </button>
            <button
              type="button"
              disabled={!sampleTenant}
              onClick={() =>
                sampleTenant &&
                onSimulateResponse(sampleTenant.id, activeMeal, "skip")
              }
              className="flex h-9 cursor-pointer items-center justify-center gap-1 rounded-full bg-white/15 text-xs font-semibold text-[#eef6f1] transition-colors hover:bg-white/25 disabled:opacity-40"
            >
              <XCircle className="h-3.5 w-3.5" />
              Skip
            </button>
            <button
              type="button"
              disabled={!sampleTenant}
              onClick={() =>
                sampleTenant &&
                onSimulateResponse(sampleTenant.id, activeMeal, "eating", true)
              }
              className="flex h-9 cursor-pointer items-center justify-center gap-1 rounded-full bg-white/15 text-xs font-semibold text-[#eef6f1] transition-colors hover:bg-white/25 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Guest
            </button>
          </div>
        </div>
      </div>

      {/* Tenant Activity Table (Desktop/Tablet only) */}
      <Card className="hidden sm:block">
        <CardTitle>Recent Tenant Responses ({activeMeal})</CardTitle>
        {tenants.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No tenants yet. Add your first room &amp; tenant to see live meal
              responses here.
            </p>
            <Button
              size="sm"
              className="mt-3"
              onClick={() => onNavigate("rooms")}
            >
              <Send className="h-3.5 w-3.5" />
              Go to Rooms &amp; Beds
            </Button>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="pb-2.5 pr-3 font-medium">Tenant</th>
                  <th className="px-3 pb-2.5 font-medium">Room</th>
                  <th className="px-3 pb-2.5 font-medium">WhatsApp</th>
                  <th className="px-3 pb-2.5 font-medium">Status</th>
                  <th className="px-3 pb-2.5 font-medium">Guest</th>
                  <th className="pl-3 pb-2.5 text-right font-medium">Last Reply</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {tenants.map((tenant) => {
                  const status = tenant[mealKey];
                  return (
                    <tr key={tenant.id} className="hover:bg-muted/60">
                      <td className="py-3 font-medium text-foreground">
                        {tenant.name}
                      </td>
                      <td className="py-3 font-mono text-xs text-muted-foreground">
                        {tenant.roomNumber} · {tenant.bedLabel}
                      </td>
                      <td className="py-3 font-mono text-xs text-muted-foreground">
                        {tenant.phone}
                      </td>
                      <td className="py-3">
                        {status === "eating" && (
                          <Badge variant="emerald">Eating</Badge>
                        )}
                        {status === "skip" && (
                          <Badge variant="rose">Skipped</Badge>
                        )}
                        {status === "pending" && (
                          <Badge variant="amber">Pending</Badge>
                        )}
                      </td>
                      <td className="py-3 font-mono text-xs">
                        {tenant.guestPlates > 0
                          ? `+${tenant.guestPlates}`
                          : "—"}
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-muted-foreground">
                        {tenant.lastReplyAt}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
