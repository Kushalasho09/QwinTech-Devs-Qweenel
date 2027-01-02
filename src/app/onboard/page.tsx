"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  LocateFixed,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { Button, Input } from "@/components/ui/primitives";
import {
  formatIndianPhoneInput,
  validateIndianMobile,
} from "@/lib/validators";

interface OsmSuggestion {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export default function OnboardPage() {
  const router = useRouter();
  const [pgName, setPgName] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [ownerName, setOwnerName] = React.useState("");
  const [phone, setPhone] = React.useState("+91 ");
  const [phoneError, setPhoneError] = React.useState<string | null>(null);
  const [address, setAddress] = React.useState("");
  const [coords, setCoords] = React.useState<{ lat: string; lon: string } | null>(
    null
  );

  const [suggestions, setSuggestions] = React.useState<OsmSuggestion[]>([]);
  const [searchingAddr, setSearchingAddr] = React.useState(false);
  const [locating, setLocating] = React.useState(false);

  const [createdCreds, setCreatedCreds] = React.useState<{
    pgName: string;
    ownerName: string;
    phone: string;
    tempPass: string;
  } | null>(null);
  const [waStatus, setWaStatus] = React.useState<
    "sending" | "sent" | "not_linked"
  >("sending");
  const [waCheckStatus, setWaCheckStatus] = React.useState<
    "idle" | "checking" | "available" | "unavailable" | "offline"
  >("idle");
  const [phoneExists, setPhoneExists] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<string | null>(null);
  const [onboardingTemplate, setOnboardingTemplate] = React.useState<string>("");

  const showDuplicatePhoneAlert = () => {
    const msg = "Number already exists. Please register with a new number.";
    setPhone("+91 ");
    setWaCheckStatus("idle");
    setPhoneExists(false);
    setPhoneError(msg);
    setSnackbar(msg);
    setTimeout(() => setSnackbar(null), 4500);
  };

  React.useEffect(() => {
    fetch("/api/store?public=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((db) => {
        if (db?.onboardingMessageTemplate) {
          setOnboardingTemplate(db.onboardingMessageTemplate);
        }
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    const digits = phone.replace(/\D/g, "").slice(-10);
    if (digits.length < 10 || validateIndianMobile(phone, true)) {
      setWaCheckStatus("idle");
      setPhoneExists(false);
      return;
    }
    setWaCheckStatus("checking");
    const timer = setTimeout(async () => {
      try {
        const [dbRes, waRes] = await Promise.all([
          fetch("/api/store", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "check_pg_phone", phone }),
          }),
          fetch("/api/whatsapp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "check-number", phone }),
          }),
        ]);
        const dbData = await dbRes.json().catch(() => ({}));
        setPhoneExists(Boolean(dbData.exists));

        const data = await waRes.json().catch(() => ({}));
        if (!waRes.ok || data.connected === false) {
          setWaCheckStatus("offline");
        } else if (data.available === true) {
          setWaCheckStatus("available");
        } else {
          setWaCheckStatus("unavailable");
        }
      } catch {
        setWaCheckStatus("offline");
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [phone]);

  // Free OpenStreetMap Nominatim autocomplete (0 API key, 0 cost)
  React.useEffect(() => {
    const q = address.trim();
    if (q.length < 4 || coords) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchingAddr(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=4&q=${encodeURIComponent(q)}`,
          { headers: { Accept: "application/json" } }
        );
        if (res.ok) {
          const data: OsmSuggestion[] = await res.json();
          setSuggestions(data);
        }
      } catch {
        // ignore network errors
      } finally {
        setSearchingAddr(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [address, coords]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lon = pos.coords.longitude.toFixed(6);
        setCoords({ lat, lon });
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
          );
          if (res.ok) {
            const data = await res.json();
            if (data.display_name) {
              setAddress(data.display_name);
            }
          }
        } catch {
          setAddress(`${lat}, ${lon}`);
        } finally {
          setLocating(false);
          setSuggestions([]);
        }
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pgName.trim() || !ownerName.trim() || !phone.trim() || !address.trim()) {
      return;
    }
    const err = validateIndianMobile(phone, true);
    if (err) {
      setPhoneError(err);
      return;
    }
    if (phoneExists) {
      showDuplicatePhoneAlert();
      return;
    }
    if (waCheckStatus === "unavailable") {
      setPhoneError("This number is not available on WhatsApp.");
      return;
    }

    setSubmitting(true);
    const tempPass = String(Math.floor(1000 + Math.random() * 9000));
    const newPg = {
      id: `pg${Date.now()}`,
      name: pgName.trim(),
      area: address.split(",").slice(0, 2).join(",").trim() || address.trim(),
      ownerName: ownerName.trim(),
      ownerPhone: phone.trim(),
      beds: 0,
      plan: "Trial" as const,
      monthlyFee: 0,
      status: "trial" as const,
      botOnline: true,
      groupLinked: "Pending Group Link",
      joinedAt: "Just now",
    };

    try {
      // Persist to server-side database (/api/store) so Admin sees it from any device
      const storeRes = await fetch("/api/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "onboard_pg",
          client: {
            name: newPg.name,
            area: newPg.area,
            ownerName: newPg.ownerName,
            ownerPhone: newPg.ownerPhone,
            passcode: tempPass,
            beds: 0,
            plan: "Trial",
            monthlyFee: 0,
            status: "pending",
            botOnline: false,
            groupLinked: "Pending Group Link",
          },
        }),
      });
      if (storeRes.status === 409) {
        showDuplicatePhoneAlert();
        return;
      }
      if (!storeRes.ok) {
        const errData = await storeRes.json().catch(() => ({}));
        setSnackbar(
          errData?.error || "Could not create PG account. Please try again."
        );
        return;
      }
      const storeData = await storeRes.json().catch(() => ({}));
      const actualPasscode = String(storeData?.client?.passcode || tempPass);
      const createdPgId = String(storeData?.client?.id || "");

      // Automatically send 4-digit login code from Qweenel's linked company WhatsApp number
      const defaultTemplate = [
        `Welcome to *Qweenel*, {{ownerName}}!`,
        ``,
        `Your PG *{{pgName}}* is now registered on a 7-Day Free Trial.`,
        ``,
        `*Login URL:* ${window.location.origin}/login`,
        `*WhatsApp Number:* {{phone}}`,
        `*4-Digit Login Code:* *{{code}}*`,
        ``,
        `Login karke apna PG profile, rooms aur WhatsApp automation setup karein.`,
      ].join("\n");

      const welcomeMsg = (onboardingTemplate || defaultTemplate)
        .replaceAll("{{ownerName}}", newPg.ownerName)
        .replaceAll("{{pgName}}", newPg.name)
        .replaceAll("{{phone}}", newPg.ownerPhone)
        .replaceAll("{{code}}", actualPasscode)
        .replaceAll("{{area}}", newPg.area);

      let waDelivered = false;
      try {
        const waRes = await fetch("/api/whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "send-dm",
            pgId: createdPgId,
            phone: newPg.ownerPhone,
            message: welcomeMsg,
          }),
        });
        const waData = await waRes.json().catch(() => ({}));
        waDelivered = Boolean(
          waRes.ok &&
            waData?.ok !== false &&
            waData?.connected !== false &&
            waData?.queued !== true
        );
      } catch {
        waDelivered = false;
      }

      // Auto-authenticate owner and land directly in dashboard
      const authRes = await fetch("/api/owner-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: newPg.ownerPhone,
          passcode: actualPasscode,
        }),
      });

      if (authRes.ok) {
        router.push("/");
        return;
      }

      setCreatedCreds({
        pgName: newPg.name,
        ownerName: newPg.ownerName,
        phone: newPg.ownerPhone,
        tempPass: actualPasscode,
      });
      setWaStatus(waDelivered ? "sent" : "not_linked");
    } catch {
      setCreatedCreds({
        pgName: newPg.name,
        ownerName: newPg.ownerName,
        phone: newPg.ownerPhone,
        tempPass,
      });
      setWaStatus("not_linked");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background p-2.5 text-foreground sm:p-5">
      <div className="mx-auto flex min-h-[calc(100dvh-20px)] max-w-[460px] flex-col justify-between rounded-[24px] bg-muted p-5 sm:min-h-[calc(100dvh-40px)] sm:rounded-[26px] sm:p-7">
        <div className="flex items-center justify-between">
          <QwinBotLogo size="sm" />
          <span className="rounded-full bg-[var(--fy-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fy-text)]">
            14-Day Free Trial
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="my-6"
        >
          {createdCreds ? (
            <div className="rounded-[20px] bg-card p-6 shadow-[var(--fy-shadow)]">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--fy-soft)] text-[var(--fy-text)]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h1 className="mt-4 text-[24px] font-semibold tracking-[-0.03em]">
                Check Your WhatsApp
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {createdCreds.pgName} is registered! Your 4-digit login code has
                been sent to{" "}
                <span className="font-mono font-semibold text-foreground">
                  {createdCreds.phone}
                </span>{" "}
                on WhatsApp.
              </p>

              <div
                className={`mt-4 rounded-xl px-3.5 py-3 text-xs font-medium ${
                  waStatus === "sent"
                    ? "bg-[var(--fy-soft)] text-[var(--fy-text)]"
                    : waStatus === "sending"
                      ? "bg-muted text-muted-foreground"
                      : "bg-[var(--fy-amber-bg)] text-[var(--fy-amber)]"
                }`}
              >
                {waStatus === "sending" &&
                  `Sending 4-digit login code to ${createdCreds.phone} on WhatsApp...`}
                {waStatus === "sent" &&
                  `4-digit login code delivered to ${createdCreds.phone} on WhatsApp! Use it as your OTP on the login page.`}
                {waStatus === "not_linked" &&
                  `Company WhatsApp sender is currently offline. Your 4-digit login code is ${createdCreds.tempPass} — your welcome message is queued and will auto-send on WhatsApp as soon as the bot comes online.`}
              </div>

              <div className="mt-5 flex flex-col gap-2.5">
                <Link href="/login" className="w-full">
                  <Button className="w-full">
                    Go to Login
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-4">
                <h1 className="text-[26px] font-semibold leading-[1.15] tracking-[-0.03em]">
                  Quick PG Setup
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Takes 30 seconds. Add rooms &amp; menu after login.
                </p>
              </div>

              <form
                onSubmit={handleSubmit}
                className="space-y-4 rounded-[20px] bg-card p-5 shadow-[var(--fy-shadow)]"
              >
                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                  PG / Hostel Name
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={pgName}
                      onChange={(e) => setPgName(e.target.value)}
                      placeholder="e.g., Shyam Sundar PG"
                      className="pl-10"
                      required
                    />
                  </div>
                </label>

                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                  PG Owner Name
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="e.g., Hetul Patel"
                      className="pl-10"
                      required
                    />
                  </div>
                </label>

                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                  Owner Mobile Number (WhatsApp)
                  <div className="relative">
                    <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(formatIndianPhoneInput(e.target.value));
                        setPhoneError(null);
                      }}
                      placeholder="+91 98250 11204"
                      className={`pl-10 font-mono ${phoneError ? "border-red-500" : ""}`}
                      required
                    />
                  </div>
                  {phoneError && (
                    <span className="text-[11px] font-normal text-red-600">
                      {phoneError}
                    </span>
                  )}
                  {!phoneError && phoneExists && (
                    <span className="text-[11px] font-semibold text-red-600">
                      ✕ Number already exists. Please register with a new number.
                    </span>
                  )}
                  {!phoneError && !phoneExists && waCheckStatus === "checking" && (
                    <span className="text-[11px] font-normal text-muted-foreground">
                      Checking WhatsApp availability...
                    </span>
                  )}
                  {!phoneError && !phoneExists && waCheckStatus === "available" && (
                    <span className="text-[11px] font-semibold text-[var(--fy-mark)]">
                      ✓ Available on WhatsApp
                    </span>
                  )}
                  {!phoneError && !phoneExists && waCheckStatus === "unavailable" && (
                    <span className="text-[11px] font-semibold text-red-600">
                      ✕ Not available on WhatsApp
                    </span>
                  )}
                </label>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-medium text-muted-foreground">
                      PG Address
                    </label>
                    <button
                      type="button"
                      onClick={handleUseCurrentLocation}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-[var(--fy-text)] hover:underline"
                    >
                      <LocateFixed className="h-3 w-3" />
                      {locating ? "Detecting..." : "Use GPS"}
                    </button>
                  </div>

                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={address}
                      onChange={(e) => {
                        setCoords(null);
                        setAddress(e.target.value);
                      }}
                      placeholder="e.g. Navrangpura, Ahmedabad"
                      className="pl-10"
                      required
                    />
                  </div>

                  {searchingAddr && (
                    <p className="text-[11px] text-muted-foreground">
                      Searching OpenStreetMap...
                    </p>
                  )}

                  {suggestions.length > 0 && (
                    <ul className="max-h-40 overflow-y-auto rounded-xl border border-border bg-muted p-1 text-xs">
                      {suggestions.map((s) => (
                        <li key={s.place_id}>
                          <button
                            type="button"
                            onClick={() => {
                              setAddress(s.display_name);
                              setCoords({ lat: s.lat, lon: s.lon });
                              setSuggestions([]);
                            }}
                            className="w-full cursor-pointer rounded-lg px-2.5 py-2 text-left text-foreground transition-colors hover:bg-card"
                          >
                            {s.display_name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? "Creating PG Profile..." : "Create PG Profile"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            </>
          )}
        </motion.div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--fy-faint)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
            Powered by Qwintech Devs
          </span>
          <span>Instant PG Setup</span>
        </div>
      </div>

      {snackbar && (
        <div
          role="alert"
          className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-32px)] max-w-[420px] -translate-x-1/2 rounded-2xl border border-red-200 bg-red-600 px-4 py-3 text-center text-xs font-semibold text-white shadow-xl"
        >
          {snackbar}
        </div>
      )}
    </div>
  );
}
