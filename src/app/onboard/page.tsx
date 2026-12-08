"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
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
  const [pgName, setPgName] = React.useState("");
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
  const [copied, setCopied] = React.useState(false);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pgName.trim() || !ownerName.trim() || !phone.trim() || !address.trim()) {
      return;
    }
    const err = validateIndianMobile(phone, true);
    if (err) {
      setPhoneError(err);
      return;
    }

    const tempPass = `QB-${Math.floor(1000 + Math.random() * 9000)}`;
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

    // Persist to server-side database (/api/store) so Admin sees it from any device
    fetch("/api/store", {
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
    }).catch(() => {});

    setCreatedCreds({
      pgName: newPg.name,
      ownerName: newPg.ownerName,
      phone: newPg.ownerPhone,
      tempPass,
    });

    // Automatically send login details from Qweenel's linked extra WhatsApp number
    setWaStatus("sending");
    const welcomeMsg = [
      `Welcome to *Qweenel* (by Qwintech Devs)!`,
      ``,
      `Hi ${newPg.ownerName}, your PG *${newPg.name}* is ready on a 14-Day Free Trial.`,
      ``,
      `*Login URL:* ${window.location.origin}/login`,
      `*WhatsApp Number:* ${newPg.ownerPhone}`,
      `*Temp Passcode:* ${tempPass}`,
      ``,
      `Login karke apna menu aur rooms setup kar sakte hain.`,
    ].join("\n");

    fetch("/api/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send-dm",
        phone: newPg.ownerPhone,
        message: welcomeMsg,
      }),
    })
      .then((res) => {
        setWaStatus(res.ok ? "sent" : "not_linked");
      })
      .catch(() => {
        setWaStatus("not_linked");
      });
  };

  const handleCopy = () => {
    if (!createdCreds) return;
    const text = `Qweenel Login (${createdCreds.pgName})\nURL: ${window.location.origin}/login\nPhone: ${createdCreds.phone}\nTemp Passcode: ${createdCreds.tempPass}`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
                Profile Created
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {createdCreds.pgName} is ready. Share these temporary login
                details with {createdCreds.ownerName}:
              </p>

              <div className="mt-4 space-y-2 rounded-[14px] bg-muted p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">WhatsApp Number</span>
                  <span className="font-mono font-semibold">
                    {createdCreds.phone}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Temp Passcode</span>
                  <span className="font-mono text-sm font-bold text-[var(--fy-text)]">
                    {createdCreds.tempPass}
                  </span>
                </div>
              </div>

              <div
                className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                  waStatus === "sent"
                    ? "bg-[var(--fy-soft)] text-[var(--fy-text)]"
                    : waStatus === "sending"
                      ? "bg-muted text-muted-foreground"
                      : "bg-[var(--fy-amber-bg)] text-[var(--fy-amber)]"
                }`}
              >
                {waStatus === "sending" &&
                  `Sending login details to ${createdCreds.phone} on WhatsApp...`}
                {waStatus === "sent" &&
                  `Login details sent to ${createdCreds.phone} on WhatsApp!`}
                {waStatus === "not_linked" &&
                  "Qweenel sender WhatsApp is not linked yet — copy & share details below."}
              </div>

              <div className="mt-5 flex flex-col gap-2.5">
                <Button variant="outline" onClick={handleCopy}>
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copied Details
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Login Details
                    </>
                  )}
                </Button>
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
                </label>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-muted-foreground">
                      PG Address (OpenStreetMap Free)
                    </label>
                    <button
                      type="button"
                      onClick={handleUseCurrentLocation}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[var(--fy-text)] hover:underline"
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
                      placeholder="Type area, e.g. Navrangpura Ahmedabad"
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

                <Button type="submit" className="w-full">
                  Create PG Profile
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            </>
          )}
        </motion.div>

        <div className="flex items-center justify-between text-[11px] text-[var(--fy-faint)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
            Powered by Qwintech Devs
          </span>
          <span>Free OpenStreetMap Lookup</span>
        </div>
      </div>
    </div>
  );
}
