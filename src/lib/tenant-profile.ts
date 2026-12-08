import type { Tenant } from "@/lib/mock-data";

export interface MissingFieldItem {
  key:
    | "address"
    | "aadhar"
    | "fatherPhone"
    | "emergencyPhone"
    | "occupation"
    | "depositAmount"
    | "depositDate"
    | "signatureDataUrl";
  label: string;
}

function hasPhone(val?: string): boolean {
  const digits = String(val || "").replace(/\D/g, "");
  return digits.length >= 10;
}

export function getTenantMissingFields(t: Partial<Tenant>): MissingFieldItem[] {
  const missing: MissingFieldItem[] = [];
  if (!String(t.address || "").trim()) {
    missing.push({ key: "address", label: "Permanent Address" });
  }
  if (!String(t.aadhar || "").trim()) {
    missing.push({ key: "aadhar", label: "Aadhar Number" });
  }
  if (!hasPhone(t.fatherPhone)) {
    missing.push({ key: "fatherPhone", label: "Father's Mobile" });
  }
  if (!hasPhone(t.emergencyPhone)) {
    missing.push({ key: "emergencyPhone", label: "Emergency Contact" });
  }
  if (!String(t.occupation || "").trim()) {
    missing.push({ key: "occupation", label: "Occupation / College" });
  }
  if (!(Number(t.depositAmount) > 0)) {
    missing.push({ key: "depositAmount", label: "Security Deposit" });
  }
  if (!String(t.depositDate || "").trim()) {
    missing.push({ key: "depositDate", label: "Deposit / Joining Date" });
  }
  if (!String(t.signatureDataUrl || "").trim()) {
    missing.push({ key: "signatureDataUrl", label: "Digital Signature" });
  }
  return missing;
}

export function isTenantProfileComplete(t: Partial<Tenant>): boolean {
  return getTenantMissingFields(t).length === 0;
}
