export function formatIndianPhoneInput(raw: string): string {
  const trimmed = raw.trimStart();
  const hasPlus91 = trimmed.startsWith("+91");
  let digits = raw.replace(/\D/g, "");
  if (hasPlus91 || (digits.length > 10 && digits.startsWith("91"))) {
    digits = digits.slice(2);
  }
  digits = digits.slice(0, 10);
  return digits ? `+91 ${digits}` : "+91 ";
}

export function extractIndian10Digits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 12 && digits.startsWith("91")) {
    return digits.slice(2, 12);
  }
  return digits.slice(-10);
}

export function validateIndianMobile(
  phone: string,
  required = true
): string | null {
  const digits = phone.replace(/\D/g, "");
  const local =
    digits.startsWith("91") && digits.length > 10
      ? digits.slice(2)
      : digits;

  if (!local) {
    return required ? "Mobile number is required (10 digits)." : null;
  }
  if (local.length !== 10 || !/^[6-9]\d{9}$/.test(local)) {
    return "Enter a valid 10-digit mobile number (starts with 6–9).";
  }
  return null;
}

export function formatAadharInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 12);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

export function validateAadhar(
  aadhar: string,
  required = false
): string | null {
  const digits = aadhar.replace(/\D/g, "");
  if (!digits) {
    return required ? "12-digit Aadhar number is required." : null;
  }
  if (digits.length !== 12) {
    return "Aadhar number must be exactly 12 digits.";
  }
  if (/^(\d)\1{11}$/.test(digits)) {
    return "Enter a valid 12-digit Aadhar number.";
  }
  return null;
}
