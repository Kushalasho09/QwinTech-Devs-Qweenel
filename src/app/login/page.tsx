"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  MessageSquare,
  Phone,
} from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { QwintechFooter } from "@/components/qwintech-footer";
import { Button, Input } from "@/components/ui/primitives";
import {
  formatIndianPhoneInput,
  validateIndianMobile,
} from "@/lib/validators";

const E_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = React.useState("+91 ");
  const [phoneError, setPhoneError] = React.useState<string | null>(null);
  const [otpOrPass, setOtpOrPass] = React.useState("");
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [showPasscode, setShowPasscode] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setPhoneError(null);

    const err = validateIndianMobile(phone, true);
    if (err) {
      setPhoneError(err);
      return;
    }

    setLoading(true);
    try {
      // Check Admin login first (404 means not admin phone, proceed to PG Owner auth)
      const adminRes = await fetch("/api/admin-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phone.trim(),
          passcode: otpOrPass.trim(),
        }),
      });
      if (adminRes.ok) {
        sessionStorage.setItem("qwinbot_splash_shown", "1");
        router.push("/qwintech-admin");
        return;
      }
      if (adminRes.status === 429) {
        const adminData = await adminRes.json();
        setAuthError(adminData.error || "Too many login attempts. Try again later.");
        setLoading(false);
        return;
      }

      const res = await fetch("/api/owner-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phone.trim(),
          passcode: otpOrPass.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthError(
          data.error || "Invalid WhatsApp number or PG passcode."
        );
        setLoading(false);
        return;
      }
      sessionStorage.removeItem("qwinbot_splash_shown");
      try {
        localStorage.setItem(
          "qwinbot_logged_in_phone",
          data.ownerPhone || phone.trim()
        );
      } catch {
        // ignore
      }
      router.push("/");
    } catch {
      setAuthError("Network error verifying your login.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background p-2.5 text-foreground sm:p-[14px]">
      <div className="mx-auto grid min-h-[calc(100dvh-20px)] max-w-[100rem] gap-[14px] sm:min-h-[calc(100dvh-28px)] lg:grid-cols-12">
        {/* Left Floating Panel: PG Owner Auth */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: E_OUT }}
          className="flex flex-col justify-between rounded-[22px] bg-muted p-5 sm:rounded-[26px] sm:p-8 lg:col-span-5"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between">
            <QwinBotLogo size="md" />
          </div>

          {/* Center Card */}
          <div className="mx-auto my-8 w-full max-w-[390px]">
            <div className="mb-5">
              <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px]">
                Welcome back
              </h1>
              <p className="mt-1.5 text-[15px] text-muted-foreground">
                Your PG meals, rooms, and WhatsApp polls in one calm place.
              </p>
            </div>

            <div className="rounded-[20px] bg-card p-5 shadow-[var(--fy-shadow)] sm:p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <label className="grid gap-1.5 text-[13.5px] font-medium text-muted-foreground">
                  Mobile Number (WhatsApp)
                  <div className="relative">
                    <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(formatIndianPhoneInput(e.target.value));
                        setPhoneError(null);
                        setAuthError(null);
                      }}
                      placeholder="+91 98250 11204"
                      className={`pl-10 font-mono text-sm ${phoneError || authError ? "border-red-500" : ""}`}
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
                  <label className="text-[13.5px] font-medium text-muted-foreground">
                    Passcode
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type={showPasscode ? "text" : "password"}
                      value={otpOrPass}
                      onChange={(e) => {
                        setOtpOrPass(e.target.value);
                        setAuthError(null);
                      }}
                      placeholder="Enter passcode"
                      className="pr-10 pl-10 font-mono text-sm tracking-widest placeholder:tracking-normal"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasscode((prev) => !prev)}
                      aria-label={
                        showPasscode ? "Hide passcode" : "Show passcode"
                      }
                      className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                    >
                      {showPasscode ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {authError && (
                    <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600">
                      {authError}
                    </p>
                  )}
                </div>

                <Button type="submit" className="mt-2 w-full" disabled={loading}>
                  {loading ? "Signing in..." : "Continue to Dashboard"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>

          {/* Footer */}
          <QwintechFooter compact />
        </motion.div>

        {/* Right Floating Swirl Panel (Desktop Showcase — Fernly Swirl Style) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: E_OUT, delay: 0.08 }}
          className="fy-swirl hidden flex-col justify-between rounded-[26px] p-8 lg:col-span-7 lg:flex xl:p-10"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-semibold text-[#eef6f1]">
              <MessageSquare className="h-3.5 w-3.5" />
              Zero App Downloads for Tenants
            </span>
          </div>

          {/* Center Preview Card */}
          <div className="mx-auto w-full max-w-[480px] space-y-4">
            <div className="rounded-[20px] bg-white/10 p-5 backdrop-blur-xs">
              <div className="flex items-center justify-between pb-3">
                <div>
                  <p className="text-[17px] font-semibold tracking-[-0.02em] text-[#eef6f1]">
                    Tomorrow Menu Poll
                  </p>
                  <p className="text-xs text-[#b9d4c3]">
                    Auto-posted in PG WhatsApp Group at 1:20 PM
                  </p>
                </div>
                <span className="rounded-full bg-[#eef6f1] px-2.5 py-1 text-[11px] font-semibold text-[#071a10]">
                  Live
                </span>
              </div>

              <div className="mt-2 space-y-3">
                {[
                  { label: "Bhakhari · Tea / Coffee", votes: 22, pct: "72%" },
                  { label: "Chana · Roti · Dal · Rice", votes: 26, pct: "86%" },
                  { label: "Ringan Bharathu · Rotla", votes: 23, pct: "76%" },
                ].map((opt) => (
                  <div key={opt.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-[#eef6f1]">
                        <span className="grid h-4 w-4 place-items-center rounded-full bg-[#eef6f1] text-[#071a10]">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                        {opt.label}
                      </span>
                      <span className="font-mono text-xs text-[#b9d4c3]">
                        {opt.votes} votes
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full bg-[#eef6f1]"
                        style={{ width: opt.pct }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="rounded-[20px] bg-white/10 p-4 backdrop-blur-xs">
                <p className="text-xs text-[#b9d4c3]">Food Waste Saved</p>
                <p className="mt-1 text-[28px] font-semibold leading-none tracking-[-0.03em] text-[#eef6f1]">
                  ₹18,400
                </p>
                <p className="mt-1.5 text-xs text-[#b9d4c3]">
                  230+ plates saved this month
                </p>
              </div>
              <div className="rounded-[20px] bg-white/10 p-4 backdrop-blur-xs">
                <p className="text-xs text-[#b9d4c3]">1-on-1 UPI Rent</p>
                <p className="mt-1 text-[28px] font-semibold leading-none tracking-[-0.03em] text-[#eef6f1]">
                  94%
                </p>
                <p className="mt-1.5 text-xs text-[#b9d4c3]">
                  Auto-split meter + rent
                </p>
              </div>
            </div>
          </div>

        </motion.div>
      </div>
    </div>
  );
}
