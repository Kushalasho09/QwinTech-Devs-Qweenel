"use client";

import * as React from "react";
import {
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  IndianRupee,
  Link2,
  Lock,
  MessageSquare,
  Phone,
  Play,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  Utensils,
  Zap,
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
import { AddressAutocomplete } from "@/components/ui/address-autocomplete";
import { SignaturePad } from "@/components/ui/signature-pad";
import {
  WaSimulateModal,
  type WaSimulatePayload,
} from "@/components/ui/wa-simulate-modal";
import {
  DEFAULT_BILL_TEMPLATE,
  DEFAULT_MENU_INTRO_TEMPLATE,
  renderBillMessage,
  renderMenuIntro,
} from "@/lib/message-templates";
import type { PgClient, PgProfileDetails } from "@/lib/admin-mock-data";

interface ProfileViewProps {
  pg: PgClient | undefined;
  isLocked: boolean;
  isStarterPlan?: boolean;
  onSaveProfile: (data: {
    id: string;
    name: string;
    area: string;
    ownerName: string;
    beds: number;
    profile: PgProfileDetails;
  }) => Promise<void>;
}

export function ProfileView({
  pg,
  isLocked,
  isStarterPlan = false,
  onSaveProfile,
}: ProfileViewProps) {
  const [name, setName] = React.useState(pg?.name || "");
  const [area, setArea] = React.useState(pg?.area || "");
  const [ownerName, setOwnerName] = React.useState(pg?.ownerName || "");
  const [beds, setBeds] = React.useState(String(pg?.beds || 30));

  const [pgType, setPgType] = React.useState<PgProfileDetails["pgType"]>(
    pg?.profile?.pgType || "Boys PG"
  );
  const [upiId, setUpiId] = React.useState(pg?.profile?.upiId || "");
  const [upiQrDataUrl, setUpiQrDataUrl] = React.useState(
    pg?.profile?.upiQrDataUrl || ""
  );
  const [elecRate, setElecRate] = React.useState(
    String(pg?.profile?.elecRate ?? 8)
  );
  const [rentDueDay, setRentDueDay] = React.useState(
    String(pg?.profile?.rentDueDay ?? 5)
  );
  const [guestPlateRate, setGuestPlateRate] = React.useState(
    String(pg?.profile?.guestPlateRate ?? 80)
  );
  const [dinnerCutoff, setDinnerCutoff] = React.useState(
    pg?.profile?.dinnerCutoff || "18:00"
  );
  const [cookPhone, setCookPhone] = React.useState(
    pg?.profile?.cookPhone || ""
  );
  const [lateFeePerDay, setLateFeePerDay] = React.useState(
    String(pg?.profile?.lateFeePerDay ?? 100)
  );
  const [lateFeeGraceDays, setLateFeeGraceDays] = React.useState(
    String(pg?.profile?.lateFeeGraceDays ?? 0)
  );
  const [rentReminderEnabled, setRentReminderEnabled] = React.useState(
    pg?.profile?.rentReminderEnabled !== false
  );
  const [lateFeeEnabled, setLateFeeEnabled] = React.useState(
    pg?.profile?.lateFeeEnabled !== false
  );
  const [mealPollsEnabled, setMealPollsEnabled] = React.useState(
    pg?.profile?.mealPollsEnabled !== false
  );
  const [chefAutoSendEnabled, setChefAutoSendEnabled] = React.useState(
    pg?.profile?.chefAutoSendEnabled !== false
  );
  const [complaintAlertsEnabled, setComplaintAlertsEnabled] = React.useState(
    pg?.profile?.complaintAlertsEnabled !== false
  );
  const [expiryReminderEnabled, setExpiryReminderEnabled] = React.useState(
    pg?.profile?.expiryReminderEnabled !== false
  );
  const [ownerSignatureDataUrl, setOwnerSignatureDataUrl] = React.useState(
    pg?.profile?.ownerSignatureDataUrl || ""
  );
  const [billMessageTemplate, setBillMessageTemplate] = React.useState(
    pg?.profile?.billMessageTemplate || DEFAULT_BILL_TEMPLATE
  );
  const [menuMessageTemplate, setMenuMessageTemplate] = React.useState(
    pg?.profile?.menuMessageTemplate || DEFAULT_MENU_INTRO_TEMPLATE
  );
  const [simulatePayload, setSimulatePayload] =
    React.useState<WaSimulatePayload | null>(null);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [openSections, setOpenSections] = React.useState<
    Record<string, boolean>
  >(() => ({
    links: false,
    property: isLocked,
    billing: isLocked,
    automation: false,
    templates: false,
    signature: false,
  }));

  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://qweenel.in";
  const complaintLink = pg ? `${origin}/complaint/${pg.id}` : `${origin}/complaint`;
  const noticeLink = `${origin}/notice`;
  const payLink = `${origin}/pay`;
  const groupBioText = `🏠 *${name || pg?.name || "PG"} — Official Resident Links*\n\n🔧 *Complaints / Maintenance:* ${complaintLink}\n💳 *Rent Payment & Proof:* ${payLink}\n📝 *1-Month Notice / Vacating:* ${noticeLink}`;

  const [saving, setSaving] = React.useState(false);
  const [savedMsg, setSavedMsg] = React.useState(false);

  React.useEffect(() => {
    if (!pg) return;
    setName(pg.name);
    setArea(pg.area);
    setOwnerName(pg.ownerName);
    setBeds(String(pg.beds || 30));
    if (pg.profile) {
      setPgType(pg.profile.pgType);
      setUpiId(pg.profile.upiId);
      setUpiQrDataUrl(pg.profile.upiQrDataUrl || "");
      setElecRate(String(pg.profile.elecRate));
      setRentDueDay(String(pg.profile.rentDueDay));
      setGuestPlateRate(String(pg.profile.guestPlateRate));
      setDinnerCutoff(pg.profile.dinnerCutoff);
      setCookPhone(pg.profile.cookPhone);
      setLateFeePerDay(String(pg.profile.lateFeePerDay ?? 100));
      setLateFeeGraceDays(String(pg.profile.lateFeeGraceDays ?? 0));
      setRentReminderEnabled(pg.profile.rentReminderEnabled !== false);
      setLateFeeEnabled(pg.profile.lateFeeEnabled !== false);
      setMealPollsEnabled(pg.profile.mealPollsEnabled !== false);
      setChefAutoSendEnabled(pg.profile.chefAutoSendEnabled !== false);
      setComplaintAlertsEnabled(pg.profile.complaintAlertsEnabled !== false);
      setExpiryReminderEnabled(pg.profile.expiryReminderEnabled !== false);
      setBillMessageTemplate(
        pg.profile.billMessageTemplate || DEFAULT_BILL_TEMPLATE
      );
      setMenuMessageTemplate(
        pg.profile.menuMessageTemplate || DEFAULT_MENU_INTRO_TEMPLATE
      );
      setOwnerSignatureDataUrl(pg.profile.ownerSignatureDataUrl || "");
    }
  }, [pg]);

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setUpiQrDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pg) return;
    setSaving(true);
    setSavedMsg(false);
    await onSaveProfile({
      id: pg.id,
      name,
      area,
      ownerName,
      beds: Number(beds) || 30,
      profile: {
        pgType,
        upiId: upiId.trim(),
        upiQrDataUrl,
        elecRate: Number(elecRate) || 8,
        rentDueDay: Number(rentDueDay) || 5,
        guestPlateRate: Number(guestPlateRate) || 80,
        dinnerCutoff,
        cookPhone: cookPhone.trim(),
        lateFeePerDay: Math.max(0, Number(lateFeePerDay) || 0),
        lateFeeGraceDays: Math.max(0, Number(lateFeeGraceDays) || 0),
        rentReminderEnabled,
        lateFeeEnabled,
        mealPollsEnabled,
        chefAutoSendEnabled,
        complaintAlertsEnabled,
        expiryReminderEnabled,
        billMessageTemplate: billMessageTemplate.trim() || DEFAULT_BILL_TEMPLATE,
        menuMessageTemplate:
          menuMessageTemplate.trim() || DEFAULT_MENU_INTRO_TEMPLATE,
        ownerSignatureDataUrl,
      },
    });
    setSaving(false);
    setSavedMsg(true);
  };

  if (!pg) {
    return (
      <Card className="py-12 text-center">
        <Building2 className="mx-auto h-10 w-10 text-muted-foreground" />
        <h2 className="mt-3 text-base font-semibold">No PG Profile Found</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Create a PG profile first via <span className="font-mono">/onboard</span> or Admin → Onboard New PG.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px]">
              PG Profile
            </h1>
            {isLocked ? (
              <Badge variant="amber">
                <Lock className="h-3 w-3" />
                Setup Required
              </Badge>
            ) : (
              <Badge variant="emerald">
                <CheckCircle2 className="h-3 w-3" />
                Verified &amp; Unlocked
              </Badge>
            )}
          </div>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            {isLocked
              ? "Complete your PG billing & mess settings below to unlock Dashboard, Menu, Rooms, and WhatsApp Bot."
              : "Manage your PG identity, UPI payment ID, electricity rate, and meal cutoff timings."}
          </p>
        </div>
      </div>

      {isLocked && (
        <div className="flex items-center gap-3 rounded-[20px] bg-[var(--fy-amber-bg)] px-5 py-3.5 text-xs font-medium text-[var(--fy-amber)]">
          <Lock className="h-4 w-4 shrink-0" />
          All other tabs are locked until you complete and save your PG Profile (UPI ID, Electricity Rate &amp; Meal Cutoff).
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* 1. PG Quick Links & WhatsApp Group Bio (Collapsible) */}
        {pg && (
          <Card className="overflow-hidden p-0">
            <button
              type="button"
              onClick={() => toggleSection("links")}
              aria-expanded={openSections.links}
              className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3.5 text-left transition-colors hover:bg-muted/30"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Link2 className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
                  <span className="text-sm font-semibold text-foreground">
                    PG Links &amp; Group Bio
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  Complaint, Notice &amp; Rent Pay links + ready WhatsApp bio
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                  openSections.links ? "rotate-180" : ""
                }`}
              />
            </button>

            {openSections.links && (
              <CardContent className="space-y-3 border-t border-border/70 p-4 sm:p-5">
                {[
                  { id: "complaint", label: "Complaint Portal", url: complaintLink },
                  { id: "pay", label: "Rent Pay & Proof", url: payLink },
                  { id: "notice", label: "Notice / Vacating", url: noticeLink },
                ].map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-muted/40 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">
                        {item.label}
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        {item.url}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => copyText(item.id, item.url)}
                      className="h-8 shrink-0 px-3 text-xs"
                    >
                      {copiedKey === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                ))}

                <Button
                  type="button"
                  size="sm"
                  onClick={() => copyText("bio", groupBioText)}
                  className="w-full justify-center"
                >
                  {copiedKey === "bio" ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Group Bio Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy All Links for WhatsApp Group Bio
                    </>
                  )}
                </Button>
              </CardContent>
            )}
          </Card>
        )}

        {/* 2. Property Details (Collapsible) */}
        <Card className="overflow-hidden p-0">
          <button
            type="button"
            onClick={() => toggleSection("property")}
            aria-expanded={openSections.property}
            className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3.5 text-left transition-colors hover:bg-muted/30"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
                <span className="text-sm font-semibold text-foreground">
                  Property Details
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {name || "PG Name"} · {area || "Area"}
              </p>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                openSections.property ? "rotate-180" : ""
              }`}
            />
          </button>
          {openSections.property && (
          <CardContent className="space-y-4 border-t border-border/70 p-4 sm:p-5">
            <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
              PG / Hostel Name
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                Owner Name
                <Input
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  required
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                PG Category
                <Select
                  value={pgType}
                  onChange={(e) =>
                    setPgType(e.target.value as PgProfileDetails["pgType"])
                  }
                >
                  <option value="Boys PG">Boys PG</option>
                  <option value="Girls PG">Girls PG</option>
                  <option value="Co-Living">Co-Living</option>
                </Select>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                Registered WhatsApp
                <Input
                  value={pg.ownerPhone}
                  readOnly
                  className="bg-muted/60 font-mono text-muted-foreground"
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                Total Bed Capacity
                <Input
                  type="number"
                  min={1}
                  value={beds}
                  onChange={(e) => setBeds(e.target.value)}
                  required
                />
              </label>
            </div>

            <AddressAutocomplete
              label="Full Area / Address"
              value={area}
              onChange={setArea}
              required
            />
          </CardContent>
          )}
        </Card>

        {/* 3. Billing & Mess Automation Settings (Collapsible) */}
        <Card className="overflow-hidden p-0">
          <button
            type="button"
            onClick={() => toggleSection("billing")}
            aria-expanded={openSections.billing}
            className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3.5 text-left transition-colors hover:bg-muted/30"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
                <span className="text-sm font-semibold text-foreground">
                  UPI Billing &amp; Mess Automation
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {upiId || "UPI ID not set"} · ₹{elecRate || 0}/unit · Cutoff {dinnerCutoff}
              </p>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                openSections.billing ? "rotate-180" : ""
              }`}
            />
          </button>
          {openSections.billing && (
          <div className="border-t border-border/70">
            <CardContent className="space-y-4 p-4 sm:p-5">
              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                Owner UPI ID (for Tenant Rent Links)
                <Input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g., shyam.pg@okicici"
                  className="font-mono"
                  required
                />
              </label>

              {/* Upload Owner UPI QR Code */}
              <div className="space-y-2">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <QrCode className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
                  Payment UPI QR Image (Optional)
                </span>
                {upiQrDataUrl ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/50 p-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={upiQrDataUrl}
                        alt="Owner UPI QR"
                        className="h-14 w-14 rounded-lg bg-white object-contain p-1"
                      />
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          UPI QR Uploaded
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Ready for tenant rent reminders
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUpiQrDataUrl("")}
                      aria-label="Remove QR"
                      className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-[var(--fy-rose)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 px-4 py-3 text-xs font-medium text-muted-foreground transition-colors hover:border-[var(--fy-600)] hover:text-foreground">
                    <Upload className="h-4 w-4 text-[var(--fy-mark)]" />
                    Upload PhonePe / GPay / Paytm QR Image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleQrUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Zap className="h-3 w-3 text-amber-500" />
                    Electricity Rate (₹ / Unit)
                  </span>
                  <Input
                    type="number"
                    min={1}
                    value={elecRate}
                    onChange={(e) => setElecRate(e.target.value)}
                    required
                  />
                </label>

                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                  Monthly Rent Due Date (Day)
                  <Input
                    type="number"
                    min={1}
                    max={28}
                    value={rentDueDay}
                    onChange={(e) => setRentDueDay(e.target.value)}
                    required
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Dinner Cutoff Time
                  </span>
                  <Input
                    type="time"
                    value={dinnerCutoff}
                    onChange={(e) => setDinnerCutoff(e.target.value)}
                    required
                  />
                </label>

                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Utensils className="h-3 w-3" />
                    Extra Guest Plate (₹)
                  </span>
                  <Input
                    type="number"
                    min={0}
                    value={guestPlateRate}
                    onChange={(e) => setGuestPlateRate(e.target.value)}
                    required
                  />
                </label>
              </div>

              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  Cook / Kitchen Head WhatsApp (Optional)
                </span>
                <Input
                  type="tel"
                  value={cookPhone}
                  onChange={(e) => setCookPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="font-mono"
                />
              </label>

              {!isStarterPlan && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                      Late Fee per Day (₹)
                      <Input
                        type="number"
                        min={0}
                        value={lateFeePerDay}
                        onChange={(e) => setLateFeePerDay(e.target.value)}
                        className="font-mono"
                      />
                    </label>

                    <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                      Grace Days After Due Date
                      <Input
                        type="number"
                        min={0}
                        max={15}
                        value={lateFeeGraceDays}
                        onChange={(e) => setLateFeeGraceDays(e.target.value)}
                        className="font-mono"
                      />
                    </label>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Late fee threshold: Day{" "}
                    <span className="font-mono font-semibold text-foreground">
                      {Math.min(
                        31,
                        (Number(rentDueDay) || 5) +
                          (Number(lateFeeGraceDays) || 0)
                      )}
                    </span>{" "}
                    of the month. Unpaid reminders after this date
                    automatically include ₹{Number(lateFeePerDay) || 0}/day late
                    fee.
                  </p>
                </>
              )}
            </CardContent>
          </div>
          )}
        </Card>

        {/* 4. Automation & Service On/Off Controls (Collapsible) */}
        <Card className="min-w-0 overflow-hidden p-0">
          <button
            type="button"
            onClick={() => toggleSection("automation")}
            aria-expanded={openSections.automation}
            className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3.5 text-left transition-colors hover:bg-muted/30"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
                <span className="text-sm font-semibold text-foreground">
                  Automation &amp; Service Controls
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                Turn WhatsApp &amp; billing automations on or off
              </p>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                openSections.automation ? "rotate-180" : ""
              }`}
            />
          </button>

          {openSections.automation && (
          <CardContent className="grid gap-3 border-t border-border/70 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
            {[
              {
                label: "Daily WhatsApp Meal Polls",
                desc: "Send Breakfast / Lunch / Dinner polls to PG group",
                checked: mealPollsEnabled,
                onChange: setMealPollsEnabled,
              },
              {
                label: "Auto-Send Chef Headcount",
                desc: "Automatically send kitchen plate count at cutoff",
                checked: chefAutoSendEnabled,
                onChange: setChefAutoSendEnabled,
              },
              ...(isStarterPlan
                ? []
                : [
                    {
                      label: "Auto WhatsApp Rent Reminders",
                      desc: "Send rent due reminders to unpaid tenants",
                      checked: rentReminderEnabled,
                      onChange: setRentReminderEnabled,
                    },
                    {
                      label: "Auto Late Fee Calculation",
                      desc: "Add per-day late fee after threshold date",
                      checked: lateFeeEnabled,
                      onChange: setLateFeeEnabled,
                    },
                    {
                      label: "Complaint & Staff WhatsApp",
                      desc: "Notify tenant & staff on In Progress / Resolved",
                      checked: complaintAlertsEnabled,
                      onChange: setComplaintAlertsEnabled,
                    },
                  ]),
              {
                label: "Subscription Expiry Alerts",
                desc: "Receive plan renewal reminders before expiry",
                checked: expiryReminderEnabled,
                onChange: setExpiryReminderEnabled,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/35 p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {item.desc}
                  </p>
                </div>
                <Switch
                  checked={item.checked}
                  onCheckedChange={item.onChange}
                />
              </div>
            ))}
          </CardContent>
          )}
        </Card>

        {/* 5. WhatsApp Message Customization (Collapsible) */}
        <Card className="min-w-0 overflow-hidden p-0">
          <button
            type="button"
            onClick={() => toggleSection("templates")}
            aria-expanded={openSections.templates}
            className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3.5 text-left transition-colors hover:bg-muted/30"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
                <span className="text-sm font-semibold text-foreground">
                  WhatsApp Message Templates
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                Customize rent bill &amp; menu poll messages
              </p>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                openSections.templates ? "rotate-180" : ""
              }`}
            />
          </button>

          {openSections.templates && (
          <div className="border-t border-border/70 p-4 sm:p-5">
          <CardHeader className="px-0 pt-0">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <CardDescription>
                  Customize rent/electricity &amp; menu messages.
                </CardDescription>
              </div>
              <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:shrink-0 sm:flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full justify-center sm:w-auto"
                  onClick={() => {
                    const msg = renderMenuIntro(menuMessageTemplate, {
                      pgName: name || "Your PG",
                      day: "Tomorrow",
                      cutoff: dinnerCutoff || "18:00",
                      breakfast: "Poha · Chai",
                      lunch: "Paneer Bhurji · Roti · Dal · Rice",
                      dinner: "Dal Tadka · Jeera Rice · Bhakhari",
                    });
                    setSimulatePayload({
                      mode: "menu",
                      title: "Simulate Menu Poll",
                      message: msg,
                      pollTitle: `${name || "PG"} · Tomorrow's Meals`,
                      pollOptions: [
                        "☀️ Breakfast — Poha · Chai",
                        "🍛 Lunch — Paneer Bhurji · Roti",
                        "🌙 Dinner — Dal Tadka · Rice",
                        "❌ Skipping All Meals",
                      ],
                      defaultPhone: pg.ownerPhone,
                    });
                  }}
                >
                  <Play className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
                  Simulate Menu Poll
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="w-full justify-center sm:w-auto"
                  onClick={() => {
                    const sampleTotal = 9000 + (Number(elecRate) || 8) * 120;
                    const upi = upiId.trim() || "owner@upi";
                    const upiLink = `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(name || "PG")}&am=${sampleTotal}&cu=INR`;
                    const origin =
                      typeof window !== "undefined"
                        ? window.location.origin
                        : "";
                    const msg = renderBillMessage(billMessageTemplate, {
                      name: "Rahul",
                      room: "A1",
                      month: new Date().toLocaleDateString("en-IN", {
                        month: "long",
                        year: "numeric",
                      }),
                      rent: 9000,
                      elec: (Number(elecRate) || 8) * 120,
                      guest: Number(guestPlateRate) || 80,
                      total: sampleTotal + (Number(guestPlateRate) || 80),
                      upiId: upi,
                      upiLink,
                      proofLink: `${origin}/pay`,
                      dueDay: Number(rentDueDay) || 8,
                    });
                    setSimulatePayload({
                      mode: "bill",
                      title: "Simulate Rent & Electricity Bill",
                      message: msg,
                      imageDataUrl: upiQrDataUrl || undefined,
                      defaultPhone: pg.ownerPhone,
                    });
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  Simulate Rent &amp; Bill
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Rent &amp; Electricity Bill Message
                </span>
                <button
                  type="button"
                  onClick={() => setBillMessageTemplate(DEFAULT_BILL_TEMPLATE)}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
              <textarea
                rows={7}
                value={billMessageTemplate}
                onChange={(e) => setBillMessageTemplate(e.target.value)}
                className="w-full rounded-2xl border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed text-foreground outline-none focus:border-[var(--fy-mark)]"
              />
              <p className="text-[11px] text-muted-foreground">
                Variables:{" "}
                <span className="font-mono">
                  {"{{name}} {{room}} {{rent}} {{elec}} {{guest}} {{total}} {{upiId}} {{upiLink}} {{proofLink}} {{dueDay}}"}
                </span>
                . Your uploaded QR code attaches automatically!
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Daily Menu Poll Intro Message
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setMenuMessageTemplate(DEFAULT_MENU_INTRO_TEMPLATE)
                  }
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
              <textarea
                rows={7}
                value={menuMessageTemplate}
                onChange={(e) => setMenuMessageTemplate(e.target.value)}
                className="w-full rounded-2xl border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed text-foreground outline-none focus:border-[var(--fy-mark)]"
              />
              <p className="text-[11px] text-muted-foreground">
                Variables:{" "}
                <span className="font-mono">
                  {"{{pgName}} {{day}} {{cutoff}} {{breakfast}} {{lunch}} {{dinner}}"}
                </span>
              </p>
            </div>
          </CardContent>
          </div>
          )}
        </Card>

        {/* 6. PG Owner Digital Signature (Collapsible) */}
        <Card className="overflow-hidden p-0">
          <button
            type="button"
            onClick={() => toggleSection("signature")}
            aria-expanded={openSections.signature}
            className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3.5 text-left transition-colors hover:bg-muted/30"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
                <span className="text-sm font-semibold text-foreground">
                  Owner Digital Signature
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {ownerSignatureDataUrl
                  ? "Signature saved for Police & Rent PDFs"
                  : "Used on Police Verification & receipts"}
              </p>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                openSections.signature ? "rotate-180" : ""
              }`}
            />
          </button>

          {openSections.signature && (
          <CardContent className="space-y-3 border-t border-border/70 p-4 sm:p-5">
            <SignaturePad
              label="Owner Digital Signature"
              value={ownerSignatureDataUrl}
              onChange={setOwnerSignatureDataUrl}
            />
          </CardContent>
          )}
        </Card>

        {/* Unified Save Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-border/70 bg-card px-4 py-3.5 shadow-[var(--fy-shadow)]">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-[var(--fy-mark)]" />
            {savedMsg
              ? "Profile saved & all tabs unlocked!"
              : isLocked
                ? "Save to unlock all tabs"
                : "Changes apply after saving"}
          </span>
          <Button type="submit" disabled={saving} className="w-full sm:w-auto">
            {saving
              ? "Saving..."
              : isLocked
                ? "Save & Unlock Dashboard"
                : "Update PG Profile"}
          </Button>
        </div>
      </form>

      <WaSimulateModal
        open={Boolean(simulatePayload)}
        onClose={() => setSimulatePayload(null)}
        payload={simulatePayload}
      />
    </div>
  );
}
