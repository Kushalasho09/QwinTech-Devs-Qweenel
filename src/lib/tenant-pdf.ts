import type { Tenant } from "@/lib/mock-data";

const PG_RULES = [
  "All residents must behave politely and respectfully with other residents, staff, and the management.",
  "Any kind of fighting, bad language, or rude behavior will lead to immediate removal from the PG.",
  "Keep your room and common areas clean and tidy at all times.",
  "Do not write on walls, stick posters, or decorate without the manager's permission.",
  "Always turn off lights, fans, and other electrical items when not in use.",
  "Friends or guests are not allowed to stay overnight in the PG.",
  "Meals will be served only at the fixed meal times.",
  "Do not waste food. Take only as much as you can eat.",
  "The PG is not responsible for any loss of personal items, electronics, or money.",
  "Strangers or outsiders are not allowed to enter the PG.",
  "Each resident is responsible for the safety of their own belongings.",
  "Rent must be paid on time every month.",
  "The deposit or advance will be refunded only after room inspection and after completing the notice period.",
  "You must give at least 30 days' notice before leaving the PG.",
  "If you leave without notice, your deposit will be forfeited.",
  "Drinking alcohol, smoking, drugs, or any illegal activity is strictly not allowed.",
  "Any kind of gambling, fighting, or irresponsible behavior will result in immediate expulsion.",
  "The management has the right to change rules or take action against anyone who breaks them.",
  "No one is allowed to enter the kitchen without permission.",
  "Do not disturb others at night. If you keep the light on late, please be considerate of your roommates.",
];

function escapeHtml(val: string | number | undefined): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatRuleItem(rule: string, idx: number, rentDueDay: number): string {
  const num = String(idx + 1).padStart(2, "0");
  const text =
    idx === 11
      ? `Rent must be paid by the ${rentDueDay}th of every month.`
      : rule;
  return `
    <div class="rule-item">
      <span class="rule-num">${num}</span>
      <span class="rule-text">${escapeHtml(text)}</span>
    </div>
  `;
}

function safeImageSrc(raw?: string): string | null {
  const trimmed = String(raw || "").trim();
  if (!trimmed || !/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
    return null;
  }
  return escapeHtml(trimmed);
}

export function printTenantRegistrationPdf(
  tenant: Tenant,
  pgName: string,
  rentDueDay = 8
) {
  const win = window.open("", "_blank", "width=920,height=1050");
  if (!win) return;

  const safeTenantSig = safeImageSrc(tenant.signatureDataUrl);
  const sigImg = safeTenantSig
    ? `<img src="${safeTenantSig}" alt="Tenant Signature" class="sig-img" />`
    : `<span class="sig-empty">Signature pending</span>`;

  const rulesPage1 = PG_RULES.slice(0, 12)
    .map((rule, idx) => formatRuleItem(rule, idx, rentDueDay))
    .join("");

  const rulesPage2 = PG_RULES.slice(12)
    .map((rule, idx) => formatRuleItem(rule, idx + 12, rentDueDay))
    .join("");

  const formattedDeposit = tenant.depositAmount
    ? `₹${Number(tenant.depositAmount).toLocaleString("en-IN")}`
    : "₹0";

  const formattedRent = `₹${Number(tenant.monthlyRent || 0).toLocaleString("en-IN")}`;
  const todayLabel = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(pgName)} - Tenant Registration (${escapeHtml(tenant.name)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --emerald: #059669;
      --emerald-deep: #047857;
      --emerald-soft: #e6f7f0;
      --emerald-border: #a7f3d0;
      --bg-canvas: #f5f6f5;
      --bg-card: #ffffff;
      --border: #e2e6e3;
      --ink: #111827;
      --muted: #6b7280;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    @page {
      size: A4;
      margin: 11mm;
    }
    body {
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      color: var(--ink);
      background: var(--bg-canvas);
      margin: 0;
      padding: 0;
      font-size: 11.5px;
      line-height: 1.45;
    }
    .mono {
      font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--emerald);
      color: #fff;
      padding: 12px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 4px 14px rgba(5, 150, 105, 0.18);
    }
    .toolbar-title {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 13px;
    }
    .toolbar-pill {
      background: rgba(255, 255, 255, 0.18);
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
    }
    .print-btn {
      background: #ffffff;
      color: var(--emerald-deep);
      border: none;
      padding: 8px 18px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 12.5px;
      cursor: pointer;
      font-family: inherit;
    }
    .sheet {
      max-width: 790px;
      margin: 16px auto;
      padding: 0 12px 24px;
    }
    .page-break {
      page-break-before: always;
      break-before: page;
    }
    .hero-card {
      background: linear-gradient(135deg, #059669 0%, #047857 100%);
      color: #ffffff;
      border-radius: 18px;
      padding: 18px 22px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 12px;
    }
    .hero-kicker {
      display: inline-block;
      background: rgba(255, 255, 255, 0.16);
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      margin-bottom: 6px;
    }
    .hero-title {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.02em;
      text-transform: uppercase;
    }
    .hero-sub {
      margin: 2px 0 0;
      font-size: 12px;
      opacity: 0.9;
    }
    .hero-right {
      text-align: right;
      flex-shrink: 0;
    }
    .room-badge {
      display: inline-block;
      background: #ffffff;
      color: var(--emerald-deep);
      padding: 5px 12px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 11.5px;
      margin-bottom: 5px;
    }
    .hero-date {
      font-size: 10.5px;
      opacity: 0.85;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-bottom: 12px;
    }
    .kpi-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 11px 14px;
    }
    .kpi-label {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      margin-bottom: 3px;
    }
    .kpi-val {
      font-size: 15px;
      font-weight: 700;
      color: var(--ink);
    }
    .kpi-sub {
      font-size: 10.5px;
      color: var(--emerald-deep);
      font-weight: 500;
      margin-top: 2px;
    }
    .card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 14px 16px;
      margin-bottom: 12px;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--border);
    }
    .card-title {
      margin: 0;
      font-size: 12.5px;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: var(--ink);
    }
    .pill-soft {
      background: var(--emerald-soft);
      color: var(--emerald-deep);
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 600;
    }
    .kyc-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px 16px;
    }
    .kyc-field {
      background: var(--bg-canvas);
      border-radius: 10px;
      padding: 8px 11px;
    }
    .kyc-field.full {
      grid-column: span 2;
    }
    .kyc-label {
      font-size: 10px;
      font-weight: 600;
      color: var(--muted);
      margin-bottom: 2px;
    }
    .kyc-value {
      font-size: 12px;
      font-weight: 600;
      color: var(--ink);
      word-break: break-word;
    }
    .rules-list {
      display: grid;
      grid-template-columns: 1fr;
      gap: 6px;
    }
    .rule-item {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      font-size: 10.8px;
      line-height: 1.4;
      color: #1f2937;
    }
    .rule-num {
      flex-shrink: 0;
      width: 20px;
      height: 20px;
      border-radius: 999px;
      background: var(--emerald-soft);
      color: var(--emerald-deep);
      font-weight: 700;
      font-size: 9.5px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-top: 1px;
    }
    .policy-card {
      background: var(--emerald-soft);
      border: 1px solid var(--emerald-border);
      border-radius: 16px;
      padding: 14px 16px;
      margin-bottom: 14px;
    }
    .policy-card h3 {
      margin: 0 0 6px;
      font-size: 12.5px;
      font-weight: 700;
      color: var(--emerald-deep);
    }
    .policy-card p {
      margin: 0 0 8px;
      font-size: 11px;
      color: #064e3b;
    }
    .policy-card ul {
      margin: 0;
      padding-left: 18px;
      font-size: 11px;
      color: #065f46;
    }
    .policy-card li {
      margin-bottom: 3px;
    }
    .sig-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 16px 18px;
    }
    .declaration {
      font-size: 10.8px;
      color: var(--muted);
      margin: 0 0 14px;
      padding-bottom: 10px;
      border-bottom: 1px dashed var(--border);
    }
    .sig-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
      align-items: end;
    }
    .sig-box {
      background: var(--bg-canvas);
      border: 1px dashed #cbd5e1;
      border-radius: 12px;
      min-height: 76px;
      padding: 10px 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .sig-img {
      max-height: 58px;
      max-width: 100%;
      object-fit: contain;
    }
    .sig-empty {
      color: #9ca3af;
      font-size: 11px;
      font-style: italic;
    }
    .sig-caption {
      margin-top: 6px;
      font-size: 10.5px;
      font-weight: 600;
      color: var(--muted);
      display: flex;
      justify-content: space-between;
    }
    .footer-note {
      margin-top: 12px;
      text-align: center;
      font-size: 10px;
      color: #9ca3af;
    }
    @media print {
      body {
        background: #ffffff;
      }
      .toolbar {
        display: none;
      }
      .sheet {
        max-width: 100%;
        margin: 0;
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div class="toolbar-title">
      <strong>${escapeHtml(pgName)}</strong>
      <span class="toolbar-pill">Fernly Registration PDF</span>
    </div>
    <button class="print-btn" onclick="window.print()">Download / Print PDF</button>
  </div>

  <div class="sheet">
    <!-- PAGE 1 -->
    <div class="hero-card">
      <div>
        <span class="hero-kicker">Tenant Registration &amp; KYC Agreement</span>
        <h1 class="hero-title">${escapeHtml(pgName)}</h1>
        <p class="hero-sub">Official Resident Record &amp; Rules Acceptance</p>
      </div>
      <div class="hero-right">
        <div class="room-badge">Room ${escapeHtml(tenant.roomNumber)} · ${escapeHtml(tenant.bedLabel)}</div>
        <div class="hero-date">Generated: ${escapeHtml(todayLabel)}</div>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Monthly Bed Rent</div>
        <div class="kpi-val mono">${formattedRent}</div>
        <div class="kpi-sub">Due by ${rentDueDay}th of month</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Security Deposit</div>
        <div class="kpi-val mono">${formattedDeposit}</div>
        <div class="kpi-sub">${tenant.depositDate ? `Paid on ${escapeHtml(tenant.depositDate)}` : "Date not recorded"}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Aadhar Card No.</div>
        <div class="kpi-val mono" style="font-size:13.5px;">${escapeHtml(tenant.aadhar || "Pending")}</div>
        <div class="kpi-sub">${tenant.aadhar ? "12-digit KYC ID" : "Update in profile"}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Resident &amp; Emergency KYC Details</h2>
        <span class="pill-soft">${tenant.signatureDataUrl ? "Digitally Signed" : "Signature Pending"}</span>
      </div>
      <div class="kyc-grid">
        <div class="kyc-field">
          <div class="kyc-label">Tenant Full Name</div>
          <div class="kyc-value">${escapeHtml(tenant.name)}</div>
        </div>
        <div class="kyc-field">
          <div class="kyc-label">Contact No. (WhatsApp)</div>
          <div class="kyc-value mono">${escapeHtml(tenant.phone)}</div>
        </div>
        <div class="kyc-field">
          <div class="kyc-label">Father&apos;s Contact No.</div>
          <div class="kyc-value mono">${escapeHtml(tenant.fatherPhone || "—")}</div>
        </div>
        <div class="kyc-field">
          <div class="kyc-label">Emergency Contact No.</div>
          <div class="kyc-value mono">${escapeHtml(tenant.emergencyPhone || "—")}</div>
        </div>
        <div class="kyc-field full">
          <div class="kyc-label">Occupation / College Details</div>
          <div class="kyc-value">${escapeHtml(tenant.occupation || "—")}</div>
        </div>
        <div class="kyc-field full">
          <div class="kyc-label">Permanent Address</div>
          <div class="kyc-value">${escapeHtml(tenant.address || "—")}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">PG Rules &amp; Regulations (1–12)</h2>
        <span class="pill-soft">Page 1 of 2</span>
      </div>
      <div class="rules-list">${rulesPage1}</div>
    </div>

    <!-- PAGE 2 -->
    <div class="page-break"></div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">${escapeHtml(pgName)} · Rules &amp; Regulations (13–20)</h2>
        <span class="pill-soft">Page 2 of 2</span>
      </div>
      <div class="rules-list">${rulesPage2}</div>
    </div>

    <div class="policy-card">
      <h3>Deposit Refund Policy</h3>
      <p>
        If you plan to leave the PG, you must inform the management at least <strong>30 days in advance</strong>.
        If you fail to provide a 30-day prior notice, <strong>your security deposit will not be refunded</strong>.
      </p>
      <ul>
        <li>The rent for the 30-day notice period must be paid as usual.</li>
        <li>The security deposit <strong>cannot be adjusted against the last month&apos;s rent</strong>.</li>
        <li>Your security deposit will be refunded after room inspection upon vacating the PG, subject to terms and conditions.</li>
      </ul>
    </div>

    <div class="sig-card">
      <p class="declaration">
        I, <strong>${escapeHtml(tenant.name)}</strong>, hereby declare that the KYC information provided above is true and accurate,
        and I agree to abide by all 20 PG Rules &amp; Regulations and the Deposit Refund Policy of <strong>${escapeHtml(pgName)}</strong>.
      </p>
      <div class="sig-grid">
        <div>
          <div class="sig-box" style="justify-content:flex-start;align-items:flex-end;">
            <span style="font-weight:600;font-size:13px;">${escapeHtml(tenant.name)}</span>
          </div>
          <div class="sig-caption">
            <span>Tenant Name</span>
            <span>Room ${escapeHtml(tenant.roomNumber)}</span>
          </div>
        </div>
        <div>
          <div class="sig-box">${sigImg}</div>
          <div class="sig-caption">
            <span>Tenant Digital Signature</span>
            <span>${escapeHtml(todayLabel)}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="footer-note">
      Generated digitally by Qweenel PG OS · ${escapeHtml(pgName)}
    </div>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function printPoliceVerificationPdf(
  tenant: Tenant,
  pgName: string,
  pgOwnerName?: string,
  pgOwnerPhone?: string,
  pgArea?: string,
  pgOwnerSignature?: string
) {
  const win = window.open("", "_blank", "width=880,height=980");
  if (!win) {
    alert("Please allow pop-ups to download the Police Verification PDF.");
    return;
  }

  const todayLabel = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const safeSig = safeImageSrc(tenant.signatureDataUrl);
  const sigImg = safeSig
    ? `<img src="${safeSig}" alt="Tenant Signature" style="max-height:70px;max-width:220px;object-fit:contain;" />`
    : `<span style="color:#6c756f;font-style:italic;font-size:12px;">Not signed yet</span>`;

  const safeOwnerSig = safeImageSrc(pgOwnerSignature);
  const ownerSigImg = safeOwnerSig
    ? `<img src="${safeOwnerSig}" alt="Owner Signature" style="max-height:70px;max-width:220px;object-fit:contain;" />`
    : `<span style="color:#6c756f;font-style:italic;font-size:11px;">Add signature in PG Profile</span>`;

  const safePassport = safeImageSrc(tenant.photoDataUrl);
  const passportHtml = safePassport
    ? `<img src="${safePassport}" alt="Tenant Photo" style="width:78px;height:94px;object-fit:cover;border-radius:8px;border:1.5px solid #059669;" />`
    : `<div style="width:78px;height:94px;border-radius:8px;border:1px dashed #b9c4bd;display:flex;align-items:center;justify-content:center;font-size:10px;color:#6c756f;text-align:center;padding:4px;">Passport Photo</div>`;

  const safeAadhar = safeImageSrc(tenant.aadharPhotoDataUrl);
  const aadharPhotoHtml = safeAadhar
    ? `<div class="section"><div class="section-title">3. Attached Identity Document (Aadhaar / ID)</div><div style="border:1px solid #e3e7e4;border-radius:10px;padding:10px;background:#fafbfa;text-align:center;"><img src="${safeAadhar}" alt="Aadhaar Photo" style="max-height:200px;max-width:100%;object-fit:contain;border-radius:6px;" /></div></div>`
    : "";

  const statusLabel =
    tenant.policeVerificationStatus === "verified"
      ? "VERIFIED"
      : tenant.policeVerificationStatus === "submitted"
        ? "SUBMITTED"
        : "PENDING SUBMISSION";

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(tenant.name)} - Police Verification Form</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #131a15;
      background: #ffffff;
      padding: 24px;
      line-height: 1.4;
    }
    .page { max-width: 780px; margin: 0 auto; border: 1.5px solid #d1e7da; border-radius: 14px; padding: 22px 26px; }
    .header { display: flex; justify-content: space-between; align-items: center; gap: 16px; border-bottom: 2px solid #059669; padding-bottom: 14px; margin-bottom: 16px; }
    .title { font-size: 17px; font-weight: 800; letter-spacing: -0.02em; color: #131a15; }
    .subtitle { font-size: 11.5px; color: #4f5952; margin-top: 3px; }
    .badge { display: inline-block; margin-top: 6px; font-size: 10.5px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
    .section { margin-bottom: 15px; }
    .section-title { font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #059669; margin-bottom: 7px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
    .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px 12px; }
    .field { border: 1px solid #e3e7e4; border-radius: 8px; padding: 7px 10px; background: #fafbfa; }
    .label { font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.04em; color: #646d67; font-weight: 600; }
    .val { font-size: 12.5px; font-weight: 600; color: #131a15; margin-top: 2px; word-break: break-word; }
    .sig-row { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 12px; }
    .sig-box { border: 1px dashed #b9c4bd; border-radius: 10px; height: 82px; display: flex; align-items: center; justify-content: center; background: #fcfdfc; }
    .sig-caption { font-size: 10.5px; color: #4f5952; margin-top: 5px; display: flex; justify-content: space-between; }
    .actions { display: flex; gap: 10px; justify-content: flex-end; margin-bottom: 14px; }
    .btn { background: #059669; color: #fff; border: none; padding: 9px 16px; border-radius: 999px; font-size: 12px; font-weight: 700; cursor: pointer; }
    .footer { margin-top: 16px; padding-top: 10px; border-top: 1px solid #e3e7e4; font-size: 10.5px; color: #646d67; display: flex; justify-content: space-between; }
    @media print {
      body { padding: 0; }
      .actions { display: none; }
      .page { border: none; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="actions">
    <button class="btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="page">
    <div class="header">
      <div>
        <div class="title">TENANT POLICE VERIFICATION / INTIMATION FORM</div>
        <div class="subtitle">Bhaduat Nondhni · Gujarat Police Citizen Portal (gujhome.gujarat.gov.in)</div>
        <div class="badge">${escapeHtml(statusLabel)}</div>
      </div>
      ${passportHtml}
    </div>

    <div class="section">
      <div class="section-title">1. Property / PG Owner Details</div>
      <div class="grid">
        <div class="field"><div class="label">PG / Hostel Name</div><div class="val">${escapeHtml(pgName)}</div></div>
        <div class="field"><div class="label">Owner Name</div><div class="val">${escapeHtml(pgOwnerName || "PG Owner")}</div></div>
        <div class="field"><div class="label">Owner Mobile</div><div class="val">${escapeHtml(pgOwnerPhone || "—")}</div></div>
        <div class="field"><div class="label">Property Address / Area</div><div class="val">${escapeHtml(pgArea || "Gujarat, India")}</div></div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">2. Tenant Registration Details</div>
      <div class="grid-3">
        <div class="field"><div class="label">Tenant Full Name</div><div class="val">${escapeHtml(tenant.name)}</div></div>
        <div class="field"><div class="label">Father / Husband Name</div><div class="val">${escapeHtml(tenant.fatherName || "—")}</div></div>
        <div class="field"><div class="label">Date of Birth</div><div class="val">${escapeHtml(tenant.dob || "—")}</div></div>
        <div class="field"><div class="label">Gender</div><div class="val">${escapeHtml(tenant.gender || "—")}</div></div>
        <div class="field"><div class="label">Occupation</div><div class="val">${escapeHtml(tenant.occupation || "Student")}</div></div>
        <div class="field"><div class="label">College / Office Name</div><div class="val">${escapeHtml(tenant.officeOrCollege || "—")}</div></div>
        <div class="field"><div class="label">Mobile Number</div><div class="val">${escapeHtml(tenant.phone)}</div></div>
        <div class="field"><div class="label">Email ID</div><div class="val">${escapeHtml(tenant.email || "—")}</div></div>
        <div class="field"><div class="label">Aadhaar Number</div><div class="val">${escapeHtml(tenant.aadhar || "Pending")}</div></div>
        <div class="field"><div class="label">Father / Guardian Contact</div><div class="val">${escapeHtml(tenant.fatherPhone || tenant.emergencyPhone || "—")}</div></div>
        <div class="field"><div class="label">Stay Start Date</div><div class="val">${escapeHtml(tenant.stayStartDate || tenant.depositDate || "—")}</div></div>
        <div class="field"><div class="label">Stay End Date</div><div class="val">${escapeHtml(tenant.stayEndDate || "—")}</div></div>
        <div class="field" style="grid-column: span 2;"><div class="label">Permanent Address</div><div class="val">${escapeHtml(tenant.address || "Pending")}</div></div>
        <div class="field"><div class="label">Room &amp; Portal Ref No.</div><div class="val">Room ${escapeHtml(tenant.roomNumber)} · ${escapeHtml(tenant.policeVerificationRef || "Pending")}</div></div>
      </div>
    </div>

    ${aadharPhotoHtml}

    <div class="section">
      <div class="section-title">${aadharPhotoHtml ? "4" : "3"}. Declarations &amp; Digital Signatures</div>
      <p style="font-size:11px;color:#4f5952;">
        I hereby declare that the above information and identity details provided for PG stay and police verification are true and correct to the best of my knowledge.
      </p>
      <div class="sig-row">
        <div>
          <div class="sig-box">${sigImg}</div>
          <div class="sig-caption"><span>Tenant Signature</span><span>${escapeHtml(tenant.name)}</span></div>
        </div>
        <div>
          <div class="sig-box">${ownerSigImg}</div>
          <div class="sig-caption"><span>PG Owner Signature</span><span>${escapeHtml(pgOwnerName || "Owner")} · ${escapeHtml(todayLabel)}</span></div>
        </div>
      </div>
    </div>

    <div class="footer">
      <span>Generated by Qweenel PG OS</span>
      <span>Official Gujarat Portal: gujhome.gujarat.gov.in/portal</span>
    </div>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}
