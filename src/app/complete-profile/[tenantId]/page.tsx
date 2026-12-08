"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { QwintechFooter } from "@/components/qwintech-footer";
import { AddressAutocomplete } from "@/components/ui/address-autocomplete";
import { SignaturePad } from "@/components/ui/signature-pad";
import { Badge, Button, Card, Input } from "@/components/ui/primitives";
import {
  formatAadharInput,
  formatIndianPhoneInput,
  validateAadhar,
  validateIndianMobile,
} from "@/lib/validators";
import type { MissingFieldItem } from "@/lib/tenant-profile";

function CompleteProfileContent() {
  const params = useParams<{ tenantId: string }>();
  const tenantId = params?.tenantId || "";

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [pgName, setPgName] = React.useState("");
  const [roomLabel, setRoomLabel] = React.useState("");
  const [missingFields, setMissingFields] = React.useState<MissingFieldItem[]>(
    []
  );

  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("+91 ");
  const [address, setAddress] = React.useState("");
  const [aadhar, setAadhar] = React.useState("");
  const [fatherPhone, setFatherPhone] = React.useState("+91 ");
  const [emergencyPhone, setEmergencyPhone] = React.useState("+91 ");
  const [occupation, setOccupation] = React.useState("");
  const [depositAmount, setDepositAmount] = React.useState("");
  const [depositDate, setDepositDate] = React.useState("");
  const [signatureDataUrl, setSignatureDataUrl] = React.useState("");

  const [formErrors, setFormErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    if (!tenantId) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/tenant-profile/${encodeURIComponent(tenantId)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Profile link is invalid or expired.");
        } else {
          setPgName(data.pgName || "Qweenel PG");
          const t = data.tenant;
          setRoomLabel(`Room ${t.roomNumber} · ${t.bedLabel}`);
          setName(t.name || "");
          setPhone(t.phone ? formatIndianPhoneInput(t.phone) : "+91 ");
          setAddress(t.address || "");
          setAadhar(t.aadhar ? formatAadharInput(t.aadhar) : "");
          setFatherPhone(
            t.fatherPhone ? formatIndianPhoneInput(t.fatherPhone) : "+91 "
          );
          setEmergencyPhone(
            t.emergencyPhone
              ? formatIndianPhoneInput(t.emergencyPhone)
              : "+91 "
          );
          setOccupation(t.occupation || "");
          setDepositAmount(t.depositAmount ? String(t.depositAmount) : "");
          setDepositDate(t.depositDate || "");
          setSignatureDataUrl(t.signatureDataUrl || "");
          setMissingFields(
            Array.isArray(data.missingFields) ? data.missingFields : []
          );
        }
      } catch {
        if (active) setError("Could not load your profile details.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [tenantId]);

  const isMissing = (key: MissingFieldItem["key"]) =>
    missingFields.some((m) => m.key === key);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const phoneErr = validateIndianMobile(phone, true);
    const fatherErr = validateIndianMobile(fatherPhone, false);
    const emergencyErr = validateIndianMobile(emergencyPhone, false);
    const aadharErr = validateAadhar(aadhar, false);

    if (phoneErr) errs.phone = phoneErr;
    if (fatherErr) errs.fatherPhone = fatherErr;
    if (emergencyErr) errs.emergencyPhone = emergencyErr;
    if (aadharErr) errs.aadhar = aadharErr;

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setFormErrors({});
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/tenant-profile/${encodeURIComponent(tenantId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            phone,
            address,
            aadhar,
            fatherPhone,
            emergencyPhone,
            occupation,
            depositAmount: Number(depositAmount) || 0,
            depositDate,
            signatureDataUrl,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save profile.");
        return;
      }
      setMissingFields(
        Array.isArray(data.missingFields) ? data.missingFields : []
      );
      setSaved(true);
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading your PG profile...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md text-center">
          <AlertCircle className="mx-auto h-9 w-9 text-[var(--fy-rose)]" />
          <h1 className="mt-3 text-lg font-semibold">Profile Unavailable</h1>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        </Card>
      </div>
    );
  }

  if (saved) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-6 text-foreground">
        <Card className="w-full max-w-md p-6 text-center sm:p-8">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--fy-soft)] text-[var(--fy-mark)]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold tracking-tight">
            Thanks for completing your profile!
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You can close this page now.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background px-3 py-6 text-foreground sm:px-6 sm:py-10">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <QwinBotLogo size="sm" />
          <Badge variant="emerald">{roomLabel}</Badge>
        </div>

        <Card className="p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/60 pb-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Complete Your PG Profile
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {pgName} · Please fill your pending KYC details and digital
                signature below.
              </p>
            </div>
            {missingFields.length === 0 ? (
              <Badge variant="emerald">
                <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                Profile Complete
              </Badge>
            ) : (
              <Badge variant="amber">
                {missingFields.length} Pending
              </Badge>
            )}
          </div>

          {missingFields.length > 0 && (
            <div className="mt-4 rounded-2xl bg-[var(--fy-amber-bg)] px-4 py-3 text-xs text-[var(--fy-amber)]">
              <span className="font-semibold">Pending details: </span>
              {missingFields.map((m) => m.label).join(", ")}
            </div>
          )}

          {saved && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[var(--fy-soft)] px-4 py-3 text-xs font-medium text-[var(--fy-text)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {missingFields.length === 0
                ? "Thank you! Your PG profile & signature are now 100% complete."
                : "Details saved! Please complete any remaining pending fields above."}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Full Name
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Mobile Number (WhatsApp)
                <Input
                  required
                  value={phone}
                  onChange={(e) =>
                    setPhone(formatIndianPhoneInput(e.target.value))
                  }
                  className="font-mono"
                />
                {formErrors.phone && (
                  <span className="text-[11px] text-[var(--fy-rose)]">
                    {formErrors.phone}
                  </span>
                )}
              </label>
            </div>

            <div className="grid gap-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Permanent Address
                </span>
                {isMissing("address") && (
                  <Badge variant="amber" className="text-[10px]">
                    Pending
                  </Badge>
                )}
              </div>
              <AddressAutocomplete
                value={address}
                onChange={setAddress}
                placeholder="House no, street, city, state"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                <span className="flex items-center justify-between">
                  Aadhar Number
                  {isMissing("aadhar") && (
                    <Badge variant="amber" className="text-[10px]">
                      Pending
                    </Badge>
                  )}
                </span>
                <Input
                  value={aadhar}
                  onChange={(e) =>
                    setAadhar(formatAadharInput(e.target.value))
                  }
                  placeholder="XXXX XXXX XXXX"
                  className="font-mono"
                />
                {formErrors.aadhar && (
                  <span className="text-[11px] text-[var(--fy-rose)]">
                    {formErrors.aadhar}
                  </span>
                )}
              </label>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                <span className="flex items-center justify-between">
                  Occupation / College
                  {isMissing("occupation") && (
                    <Badge variant="amber" className="text-[10px]">
                      Pending
                    </Badge>
                  )}
                </span>
                <Input
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="e.g. Software Engineer / Student"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                <span className="flex items-center justify-between">
                  Father&apos;s Mobile
                  {isMissing("fatherPhone") && (
                    <Badge variant="amber" className="text-[10px]">
                      Pending
                    </Badge>
                  )}
                </span>
                <Input
                  value={fatherPhone}
                  onChange={(e) =>
                    setFatherPhone(formatIndianPhoneInput(e.target.value))
                  }
                  className="font-mono"
                />
                {formErrors.fatherPhone && (
                  <span className="text-[11px] text-[var(--fy-rose)]">
                    {formErrors.fatherPhone}
                  </span>
                )}
              </label>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                <span className="flex items-center justify-between">
                  Emergency Contact
                  {isMissing("emergencyPhone") && (
                    <Badge variant="amber" className="text-[10px]">
                      Pending
                    </Badge>
                  )}
                </span>
                <Input
                  value={emergencyPhone}
                  onChange={(e) =>
                    setEmergencyPhone(formatIndianPhoneInput(e.target.value))
                  }
                  className="font-mono"
                />
                {formErrors.emergencyPhone && (
                  <span className="text-[11px] text-[var(--fy-rose)]">
                    {formErrors.emergencyPhone}
                  </span>
                )}
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                <span className="flex items-center justify-between">
                  Security Deposit (₹)
                  {isMissing("depositAmount") && (
                    <Badge variant="amber" className="text-[10px]">
                      Pending
                    </Badge>
                  )}
                </span>
                <Input
                  type="number"
                  min={0}
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="e.g. 15000"
                  className="font-mono"
                />
              </label>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                <span className="flex items-center justify-between">
                  Deposit / Joining Date
                  {isMissing("depositDate") && (
                    <Badge variant="amber" className="text-[10px]">
                      Pending
                    </Badge>
                  )}
                </span>
                <Input
                  type="date"
                  value={depositDate}
                  onChange={(e) => setDepositDate(e.target.value)}
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Tenant Digital Signature
                </span>
                {isMissing("signatureDataUrl") && (
                  <Badge variant="amber" className="text-[10px]">
                    Pending
                  </Badge>
                )}
              </div>
              <SignaturePad
                value={signatureDataUrl}
                onChange={setSignatureDataUrl}
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full justify-center">
              {submitting ? "Saving Profile..." : "Save & Complete Profile"}
            </Button>
          </form>
        </Card>

        <QwintechFooter />
      </div>
    </div>
  );
}

export default function CompleteProfilePage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background p-6 text-sm text-muted-foreground">
          Loading profile form...
        </div>
      }
    >
      <CompleteProfileContent />
    </React.Suspense>
  );
}
