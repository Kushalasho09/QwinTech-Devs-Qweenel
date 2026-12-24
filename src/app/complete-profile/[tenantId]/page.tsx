"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { QwintechFooter } from "@/components/qwintech-footer";
import { AddressAutocomplete } from "@/components/ui/address-autocomplete";
import { SignaturePad } from "@/components/ui/signature-pad";
import {
  Badge,
  Button,
  Card,
  Input,
  Select,
} from "@/components/ui/primitives";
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
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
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
  const [fatherName, setFatherName] = React.useState("");
  const [dob, setDob] = React.useState("");
  const [gender, setGender] = React.useState("Male");
  const [email, setEmail] = React.useState("");
  const [officeOrCollege, setOfficeOrCollege] = React.useState("");
  const [stayStartDate, setStayStartDate] = React.useState("");
  const [stayEndDate, setStayEndDate] = React.useState("");
  const [photoDataUrl, setPhotoDataUrl] = React.useState("");
  const [aadharPhotoDataUrl, setAadharPhotoDataUrl] = React.useState("");

  const compressImage = (file: File, setter: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setter(canvas.toDataURL("image/jpeg", 0.78));
        }
      };
      if (typeof reader.result === "string") img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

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
          setLoadError(data.error || "Profile link is invalid or expired.");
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
          setFatherName(t.fatherName || "");
          setDob(t.dob || "");
          setGender(t.gender || "Male");
          setEmail(t.email || "");
          setOfficeOrCollege(t.officeOrCollege || "");
          setStayStartDate(t.stayStartDate || "");
          setStayEndDate(t.stayEndDate || "");
          setPhotoDataUrl(t.photoDataUrl || "");
          setAadharPhotoDataUrl(t.aadharPhotoDataUrl || "");
          setMissingFields(
            Array.isArray(data.missingFields) ? data.missingFields : []
          );
        }
      } catch {
        if (active) setLoadError("Could not load your profile details.");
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
    setSubmitError(null);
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
            fatherName,
            dob,
            gender,
            email,
            officeOrCollege,
            stayStartDate,
            stayEndDate,
            photoDataUrl,
            aadharPhotoDataUrl,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Failed to save profile.");
        return;
      }
      setMissingFields(
        Array.isArray(data.missingFields) ? data.missingFields : []
      );
      setSaved(true);
    } catch {
      setSubmitError("Network error while saving profile.");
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

  if (loadError) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md text-center">
          <AlertCircle className="mx-auto h-9 w-9 text-[var(--fy-rose)]" />
          <h1 className="mt-3 text-lg font-semibold">Profile Unavailable</h1>
          <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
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

          {submitError && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[var(--fy-rose-bg)] px-4 py-3 text-xs font-medium text-[var(--fy-rose)]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {submitError}
            </div>
          )}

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

            {/* Police Verification (GujHome) Fields */}
            <div className="space-y-3 rounded-2xl border border-border bg-muted/30 p-3.5">
              <p className="text-xs font-semibold text-foreground">
                Police Verification Details (Bhaduat Nondhni)
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Father&apos;s / Husband&apos;s Name
                  <Input
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="e.g. Rajeshbhai Patel"
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Date of Birth
                  <Input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Gender
                  <Select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </Select>
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Email ID
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@email.com"
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground sm:col-span-2">
                  College / Office Name
                  <Input
                    value={officeOrCollege}
                    onChange={(e) => setOfficeOrCollege(e.target.value)}
                    placeholder="e.g. Nirma University / TCS"
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Stay Start Date
                  <Input
                    type="date"
                    value={stayStartDate}
                    onChange={(e) => setStayStartDate(e.target.value)}
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Stay End Date
                  <Input
                    type="date"
                    value={stayEndDate}
                    onChange={(e) => setStayEndDate(e.target.value)}
                  />
                </label>
              </div>

              {/* Passport Photo & Aadhaar Photo (Camera or Upload) */}
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-dashed border-border bg-card p-3 text-center">
                  <p className="text-[11px] font-semibold text-foreground">
                    Passport-Size Photo
                  </p>
                  {photoDataUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={photoDataUrl}
                      alt="Passport photo"
                      className="mx-auto h-24 w-24 rounded-lg object-cover"
                    />
                  )}
                  <div className="flex flex-wrap justify-center gap-1.5">
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--fy-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fy-text)]">
                      <Camera className="h-3 w-3" />
                      Camera
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) compressImage(f, setPhotoDataUrl);
                        }}
                      />
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-foreground">
                      <Upload className="h-3 w-3" />
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) compressImage(f, setPhotoDataUrl);
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-dashed border-border bg-card p-3 text-center">
                  <p className="text-[11px] font-semibold text-foreground">
                    Aadhaar / ID Photo
                  </p>
                  {aadharPhotoDataUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={aadharPhotoDataUrl}
                      alt="Aadhaar photo"
                      className="mx-auto h-24 w-full rounded-lg object-contain"
                    />
                  )}
                  <div className="flex flex-wrap justify-center gap-1.5">
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--fy-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fy-text)]">
                      <Camera className="h-3 w-3" />
                      Camera
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) compressImage(f, setAadharPhotoDataUrl);
                        }}
                      />
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-foreground">
                      <Upload className="h-3 w-3" />
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) compressImage(f, setAadharPhotoDataUrl);
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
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
