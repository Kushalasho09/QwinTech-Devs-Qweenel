"use client";

import * as React from "react";
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Play,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  Users,
  Wrench,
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
  Switch,
} from "@/components/ui/primitives";
import {
  WaSimulateModal,
  type WaSimulatePayload,
} from "@/components/ui/wa-simulate-modal";
import {
  DEFAULT_CHEF_TEMPLATE,
  renderChefMessage,
} from "@/lib/message-templates";
import {
  formatIndianPhoneInput,
  validateIndianMobile,
} from "@/lib/validators";
import type { ChefMember, StaffMember } from "@/lib/db";
import type { DayMenu, Tenant } from "@/lib/mock-data";

interface ChefViewProps {
  pgName: string;
  ownerPhone?: string;
  tenants: Tenant[];
  todayMenu: Pick<DayMenu, "breakfast" | "lunch" | "dinner">;
  chefs: ChefMember[];
  staff?: StaffMember[];
  isStarterPlan?: boolean;
  chefAutoSend: boolean;
  chefCutoffTime: string;
  chefMessageTemplate: string;
  onAddChef: (chef: {
    name: string;
    phone: string;
    role: ChefMember["role"];
  }) => void;
  onToggleChef: (id: string) => void;
  onDeleteChef: (id: string) => void;
  onAddStaff?: (member: {
    name: string;
    phone: string;
    role: StaffMember["role"];
  }) => void;
  onToggleStaff?: (id: string) => void;
  onDeleteStaff?: (id: string) => void;
  onSaveChefSettings: (settings: {
    chefAutoSend: boolean;
    chefCutoffTime: string;
    chefMessageTemplate: string;
  }) => void;
}

export function ChefView({
  pgName,
  ownerPhone,
  tenants,
  todayMenu,
  chefs,
  staff = [],
  isStarterPlan = false,
  chefAutoSend,
  chefCutoffTime,
  chefMessageTemplate,
  onAddChef,
  onToggleChef,
  onDeleteChef,
  onAddStaff,
  onToggleStaff,
  onDeleteStaff,
  onSaveChefSettings,
}: ChefViewProps) {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("+91 ");
  const [role, setRole] = React.useState<ChefMember["role"]>("All Meals");
  const [phoneError, setPhoneError] = React.useState<string | null>(null);

  const [staffName, setStaffName] = React.useState("");
  const [staffPhone, setStaffPhone] = React.useState("+91 ");
  const [staffRole, setStaffRole] =
    React.useState<StaffMember["role"]>("Cleaning");
  const [staffPhoneError, setStaffPhoneError] = React.useState<string | null>(
    null
  );

  const [autoSend, setAutoSend] = React.useState(chefAutoSend);
  const [cutoffTime, setCutoffTime] = React.useState(chefCutoffTime || "18:00");
  const [template, setTemplate] = React.useState(
    chefMessageTemplate || DEFAULT_CHEF_TEMPLATE
  );
  const [savedNotice, setSavedNotice] = React.useState(false);

  const [sendingAll, setSendingAll] = React.useState(false);
  const [sendFeedback, setSendFeedback] = React.useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [simulatePayload, setSimulatePayload] =
    React.useState<WaSimulatePayload | null>(null);

  React.useEffect(() => {
    setAutoSend(chefAutoSend);
    setCutoffTime(chefCutoffTime || "18:00");
    setTemplate(chefMessageTemplate || DEFAULT_CHEF_TEMPLATE);
  }, [chefAutoSend, chefCutoffTime, chefMessageTemplate]);

  const breakfastCount = tenants.filter((t) => t.breakfast === "eating").length;
  const lunchCount = tenants.filter((t) => t.lunch === "eating").length;
  const dinnerCount = tenants.filter((t) => t.dinner === "eating").length;
  const guestCount = tenants.reduce((acc, t) => acc + (t.guestPlates || 0), 0);

  const activeChefs = chefs.filter((c) => c.active);

  const buildRenderedMessage = () =>
    renderChefMessage(template, {
      pgName,
      day: new Date().toLocaleDateString("en-IN", { weekday: "long" }),
      cutoff: cutoffTime || "18:00",
      breakfastCount,
      lunchCount,
      dinnerCount,
      guestCount,
      totalTenants: tenants.length,
      breakfastMenu: todayMenu.breakfast,
      lunchMenu: todayMenu.lunch,
      dinnerMenu: todayMenu.dinner,
    });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const err = validateIndianMobile(phone, true);
    if (err) {
      setPhoneError(err);
      return;
    }
    onAddChef({ name: name.trim(), phone: phone.trim(), role });
    setName("");
    setPhone("+91 ");
    setRole("All Meals");
    setPhoneError(null);
  };

  const handleSaveSettings = () => {
    onSaveChefSettings({
      chefAutoSend: autoSend,
      chefCutoffTime: cutoffTime || "18:00",
      chefMessageTemplate: template.trim() || DEFAULT_CHEF_TEMPLATE,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleSendToAllChefs = async () => {
    setSendFeedback(null);
    if (activeChefs.length === 0) {
      setSendFeedback({
        ok: false,
        text: "Add at least one active chef first.",
      });
      return;
    }
    setSendingAll(true);
    const message = buildRenderedMessage();
    let successCount = 0;
    let lastErr = "";

    for (const chef of activeChefs) {
      try {
        const res = await fetch("/api/whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "send-dm",
            phone: chef.phone,
            message,
          }),
        });
        const data = await res.json();
        if (res.ok) successCount += 1;
        else lastErr = data?.error || "Failed";
      } catch {
        lastErr = "WhatsApp worker offline.";
      }
    }

    setSendingAll(false);
    if (successCount > 0) {
      setSendFeedback({
        ok: true,
        text: `Kitchen headcount sent to ${successCount}/${activeChefs.length} active chef(s)!`,
      });
    } else {
      setSendFeedback({
        ok: false,
        text: lastErr || "Link WhatsApp in More → WhatsApp Bot first.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px]">
            Chef &amp; Kitchen
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            Auto-send daily meal &amp; guest counts to all chefs when poll
            cutoff closes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:flex sm:shrink-0 sm:flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full justify-center sm:w-auto"
            onClick={() =>
              setSimulatePayload({
                mode: "bill",
                title: "Simulate Chef Kitchen Message",
                message: buildRenderedMessage(),
                defaultPhone: activeChefs[0]?.phone || ownerPhone,
              })
            }
          >
            <Play className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
            Simulate Chef Msg
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={sendingAll || activeChefs.length === 0}
            onClick={handleSendToAllChefs}
            className="w-full justify-center sm:w-auto"
          >
            <Send className="h-3.5 w-3.5" />
            {sendingAll
              ? "Sending..."
              : `Send to All Chefs (${activeChefs.length})`}
          </Button>
        </div>
      </div>

      {sendFeedback && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-medium ${
            sendFeedback.ok
              ? "bg-emerald-500/10 text-[var(--fy-mark)]"
              : "bg-amber-500/10 text-amber-700"
          }`}
        >
          {sendFeedback.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          {sendFeedback.text}
        </div>
      )}

      {/* Live Meal Headcount Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-muted-foreground">Breakfast</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {breakfastCount}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {todayMenu.breakfast || "Menu not set"}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-muted-foreground">Lunch</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {lunchCount}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {todayMenu.lunch || "Menu not set"}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-muted-foreground">Dinner</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {dinnerCount}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {todayMenu.dinner || "Menu not set"}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Extra Guests
          </p>
          <p className="mt-1 text-2xl font-semibold text-[var(--fy-mark)] tabular-nums">
            {guestCount}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Of {tenants.length} residents
          </p>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Chef Roster */}
        <Card className="min-w-0 lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ChefHat className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
              PG Chefs ({chefs.length})
            </CardTitle>
            <CardDescription>
              All active chefs receive the headcount from your selected WhatsApp
              sender.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <form
              onSubmit={handleAdd}
              className="space-y-3 rounded-2xl bg-muted/50 p-3.5"
            >
              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Chef Name
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Ramesh Bhai"
                    className="bg-card"
                    required
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Meal Shift
                  <Select
                    value={role}
                    onChange={(e) =>
                      setRole(e.target.value as ChefMember["role"])
                    }
                    className="bg-card"
                  >
                    <option value="All Meals">All Meals</option>
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Dinner">Dinner</option>
                  </Select>
                </label>
              </div>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Chef WhatsApp Number
                <Input
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(formatIndianPhoneInput(e.target.value));
                    setPhoneError(null);
                  }}
                  placeholder="+91 9876543210"
                  className={`bg-card font-mono ${phoneError ? "border-red-500" : ""}`}
                  required
                />
                {phoneError && (
                  <span className="text-[11px] font-normal text-red-600">
                    {phoneError}
                  </span>
                )}
              </label>

              <Button type="submit" size="sm" className="w-full">
                <Plus className="h-3.5 w-3.5" />
                Add Chef
              </Button>
            </form>

            {chefs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
                <Users className="mx-auto mb-1.5 h-6 w-6 opacity-50" />
                No chefs added yet. Add your kitchen staff above.
              </div>
            ) : (
              <div className="space-y-2.5">
                {chefs.map((chef) => (
                  <div
                    key={chef.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold">
                          {chef.name}
                        </p>
                        <Badge variant="secondary">{chef.role}</Badge>
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                        {chef.phone}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={chef.active}
                        onCheckedChange={() => onToggleChef(chef.id)}
                      />
                      <button
                        type="button"
                        onClick={() => onDeleteChef(chef.id)}
                        aria-label={`Remove ${chef.name}`}
                        className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground transition hover:bg-red-500/10 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right: Auto-Send & Custom Chef Message */}
        <Card className="min-w-0 lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
              Auto-Send Schedule &amp; Chef Message
            </CardTitle>
            <CardDescription>
              Edit the exact kitchen summary sent automatically after poll
              cutoff.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/50 p-3.5">
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Auto-Send After Poll Cutoff
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Automatically sends counts to all active chefs at cutoff time
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Input
                  type="time"
                  value={cutoffTime}
                  onChange={(e) => setCutoffTime(e.target.value)}
                  className="h-9 w-32 bg-card font-mono text-xs"
                />
                <Switch
                  checked={autoSend}
                  onCheckedChange={setAutoSend}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Chef WhatsApp Message Template
                </span>
                <button
                  type="button"
                  onClick={() => setTemplate(DEFAULT_CHEF_TEMPLATE)}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
              <textarea
                rows={8}
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                className="w-full rounded-2xl border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed text-foreground outline-none focus:border-[var(--fy-mark)]"
              />
              <p className="text-[11px] text-muted-foreground">
                Variables:{" "}
                <span className="font-mono">
                  {"{{pgName}} {{day}} {{cutoff}} {{breakfastCount}} {{lunchCount}} {{dinnerCount}} {{guestCount}} {{breakfastMenu}} {{lunchMenu}} {{dinnerMenu}}"}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs font-medium text-[var(--fy-mark)]">
                {savedNotice ? "Chef settings & template saved!" : ""}
              </span>
              <Button type="button" size="sm" onClick={handleSaveSettings}>
                Save Chef Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* PG Staff Directory (Cleaning, Plumbing, Electrical, Maintenance) - Pro */}
      {onAddStaff && !isStarterPlan && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Wrench className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
              PG Staff (Cleaning &amp; Maintenance) ({staff.length})
            </CardTitle>
            <CardDescription>
              Add cleaning, plumbing, electrical, or maintenance staff to assign
              tenant complaints directly via WhatsApp.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleanName = staffName.trim();
                const err = validateIndianMobile(staffPhone, true);
                if (!cleanName || err) {
                  setStaffPhoneError(err || "Enter staff name.");
                  return;
                }
                setStaffPhoneError(null);
                onAddStaff({
                  name: cleanName,
                  phone: staffPhone.trim(),
                  role: staffRole,
                });
                setStaffName("");
                setStaffPhone("+91 ");
              }}
              className="grid gap-3 rounded-2xl bg-muted/50 p-3.5 sm:grid-cols-12"
            >
              <Input
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Staff name (e.g. Suresh)"
                className="bg-card sm:col-span-4"
              />
              <Input
                required
                value={staffPhone}
                onChange={(e) =>
                  setStaffPhone(formatIndianPhoneInput(e.target.value))
                }
                placeholder="+91 98765 43210"
                className="bg-card font-mono sm:col-span-4"
              />
              <Select
                value={staffRole}
                onChange={(e) =>
                  setStaffRole(e.target.value as StaffMember["role"])
                }
                className="bg-card sm:col-span-2"
              >
                <option value="Cleaning">Cleaning</option>
                <option value="Plumbing">Plumbing</option>
                <option value="Electrical">Electrical</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Security">Security</option>
                <option value="All Tasks">All Tasks</option>
              </Select>
              <Button type="submit" size="sm" className="w-full sm:col-span-2">
                <Plus className="h-3.5 w-3.5" />
                Add Staff
              </Button>
              {staffPhoneError && (
                <p className="text-xs text-[var(--fy-rose)] sm:col-span-12">
                  {staffPhoneError}
                </p>
              )}
            </form>

            {staff.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                No staff added yet. Add cleaning or maintenance staff above.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {staff.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold">
                          {m.name}
                        </p>
                        <Badge variant="secondary">{m.role}</Badge>
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                        {m.phone}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {onToggleStaff && (
                        <Switch
                          checked={m.active}
                          onCheckedChange={() => onToggleStaff(m.id)}
                        />
                      )}
                      {onDeleteStaff && (
                        <button
                          type="button"
                          onClick={() => onDeleteStaff(m.id)}
                          className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-[var(--fy-rose)]"
                          title="Remove staff"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <WaSimulateModal
        open={Boolean(simulatePayload)}
        onClose={() => setSimulatePayload(null)}
        payload={simulatePayload}
      />
    </div>
  );
}
