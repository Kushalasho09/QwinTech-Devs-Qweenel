export interface ReceiptImageData {
  pgName: string;
  tenantName: string;
  roomNumber: string;
  bedLabel?: string;
  monthLabel: string;
  rentAmount: number;
  elecAmount: number;
  guestAmount: number;
  totalAmount: number;
  paidAtDisplay: string;
  receiptNo?: string;
}

export interface DepositReceiptData {
  pgName: string;
  tenantName: string;
  roomNumber: string;
  bedLabel?: string;
  depositAmount: number;
  depositDate: string;
  monthlyRent: number;
  receiptNo?: string;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawReceiptShell(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  badgeText: string,
  pgName: string,
  subtitle: string
) {
  // Soft Fernly outer background
  ctx.fillStyle = "#e9ebe9";
  ctx.fillRect(0, 0, W, H);

  // Crisp outer white sheet
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 28, 28, W - 56, H - 56, 32);
  ctx.fill();
  ctx.strokeStyle = "#dce3de";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Emerald Hero Banner
  const PAD = 56;
  const INNER_W = W - PAD * 2;
  const grad = ctx.createLinearGradient(PAD, 56, W - PAD, 232);
  grad.addColorStop(0, "#059669");
  grad.addColorStop(1, "#047857");
  ctx.fillStyle = grad;
  roundRect(ctx, PAD, 56, INNER_W, 176, 22);
  ctx.fill();

  // Subtle decorative circles inside banner
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, PAD, 56, INNER_W, 176, 22);
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.beginPath();
  ctx.arc(W - 80, 90, 96, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(W - 140, 210, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Left: Status Pill
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  const pillW = ctx.measureText(badgeText).width + 44;
  ctx.font = "700 14px -apple-system, BlinkMacSystemFont, sans-serif";
  const measuredW = Math.max(175, ctx.measureText(badgeText).width + 42);
  void pillW;
  roundRect(ctx, 84, 82, measuredW, 32, 16);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(badgeText, 102, 103);

  // Right: Qweenel Verified label
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "600 13px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("VERIFIED DIGITAL RECEIPT", W - 84, 103);

  // PG Name & Subtitle
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 32px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(pgName.toUpperCase().slice(0, 28), 84, 162);

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "500 16px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(subtitle, 84, 194);
}

function drawMetaGrid(
  ctx: CanvasRenderingContext2D,
  W: number,
  leftLabel: string,
  leftMain: string,
  leftPill: string,
  rightLabel: string,
  rightMain: string,
  rightSub: string
) {
  const LEFT_X = 64;
  const RIGHT_X = W - 64;

  // Labels
  ctx.textAlign = "left";
  ctx.fillStyle = "#6b7280";
  ctx.font = "600 13px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(leftLabel, LEFT_X, 276);

  ctx.textAlign = "right";
  ctx.fillText(rightLabel, RIGHT_X, 276);

  // Main values
  ctx.textAlign = "left";
  ctx.fillStyle = "#111827";
  ctx.font = "700 24px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(leftMain, LEFT_X, 308);

  ctx.textAlign = "right";
  ctx.fillStyle = "#111827";
  ctx.font = "600 17px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(rightMain, RIGHT_X, 306);

  // Bottom row: Pill on left, Ref on right
  ctx.textAlign = "left";
  ctx.font = "600 14px -apple-system, BlinkMacSystemFont, sans-serif";
  const pillW = ctx.measureText(leftPill).width + 32;
  ctx.fillStyle = "#e6f7f0";
  roundRect(ctx, LEFT_X, 324, pillW, 32, 16);
  ctx.fill();
  ctx.fillStyle = "#047857";
  ctx.fillText(leftPill, LEFT_X + 16, 345);

  if (rightSub) {
    ctx.textAlign = "right";
    ctx.fillStyle = "#6b7280";
    ctx.font = "500 14px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText(rightSub, RIGHT_X, 345);
  }
}

export function generateFernlyReceiptPng(data: ReceiptImageData): string {
  if (typeof document === "undefined") return "";
  const W = 820;
  const H = 960;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  drawReceiptShell(
    ctx,
    W,
    H,
    "✓  PAID RECEIPT",
    data.pgName,
    `Monthly Rent & Electricity Statement · ${data.monthLabel}`
  );

  drawMetaGrid(
    ctx,
    W,
    "RESIDENT",
    data.tenantName,
    `Room ${data.roomNumber}${data.bedLabel ? ` · ${data.bedLabel}` : ""}`,
    "PAYMENT DATE & TIME",
    data.paidAtDisplay,
    data.receiptNo ? `Receipt #${data.receiptNo}` : ""
  );

  // Breakdown Card
  const PAD = 56;
  ctx.fillStyle = "#f5f6f5";
  roundRect(ctx, PAD, 388, W - PAD * 2, 296, 22);
  ctx.fill();
  ctx.strokeStyle = "#e5ebe7";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const rows: [string, number][] = [
    ["Monthly Bed Rent", data.rentAmount],
    ["Electricity Meter Split", data.elecAmount],
    ["Extra Guest Meals", data.guestAmount],
  ];

  let y = 444;
  rows.forEach(([label, amt], idx) => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#4b5563";
    ctx.font = "500 18px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(label, 88, y);

    ctx.textAlign = "right";
    ctx.fillStyle = "#111827";
    ctx.font = "600 19px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText(`₹${amt.toLocaleString("en-IN")}`, W - 88, y);

    if (idx < rows.length - 1) {
      ctx.strokeStyle = "#e5ebe7";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(88, y + 22);
      ctx.lineTo(W - 88, y + 22);
      ctx.stroke();
    }
    y += 58;
  });

  // Bold Divider
  ctx.strokeStyle = "#cbd5cf";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(88, 606);
  ctx.lineTo(W - 88, 606);
  ctx.stroke();

  // Total Paid Row
  ctx.textAlign = "left";
  ctx.fillStyle = "#111827";
  ctx.font = "700 22px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Total Amount Paid", 88, 654);

  ctx.textAlign = "right";
  ctx.fillStyle = "#059669";
  ctx.font = "700 32px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(`₹${data.totalAmount.toLocaleString("en-IN")}`, W - 88, 656);

  // Verified Note Card
  ctx.fillStyle = "#e6f7f0";
  roundRect(ctx, PAD, 714, W - PAD * 2, 102, 18);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#047857";
  ctx.font = "700 17px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("✓  Payment Verified & Recorded", 88, 754);
  ctx.fillStyle = "#065f46";
  ctx.font = "500 14.5px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(
    "Thank you for your timely payment. Keep this digital receipt for your records.",
    88,
    784
  );

  // Footer
  ctx.textAlign = "left";
  ctx.fillStyle = "#9ca3af";
  ctx.font = "500 13.5px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Qweenel PG OS · Qwintech Devs", PAD, 874);
  ctx.textAlign = "right";
  ctx.fillText("Status: PAID IN FULL", W - PAD, 874);

  return canvas.toDataURL("image/png");
}

export function generateFernlyDepositReceiptPng(
  data: DepositReceiptData
): string {
  if (typeof document === "undefined") return "";
  const W = 820;
  const H = 880;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  drawReceiptShell(
    ctx,
    W,
    H,
    "✓  DEPOSIT RECEIPT",
    data.pgName,
    "Official Refundable Security Deposit Confirmation"
  );

  drawMetaGrid(
    ctx,
    W,
    "RESIDENT",
    data.tenantName,
    `Room ${data.roomNumber}${data.bedLabel ? ` · ${data.bedLabel}` : ""}`,
    "DEPOSIT PAID DATE",
    data.depositDate || "On Registration",
    data.receiptNo ? `Receipt #${data.receiptNo}` : ""
  );

  // Deposit Breakdown Card
  const PAD = 56;
  ctx.fillStyle = "#f5f6f5";
  roundRect(ctx, PAD, 388, W - PAD * 2, 198, 22);
  ctx.fill();
  ctx.strokeStyle = "#e5ebe7";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#4b5563";
  ctx.font = "500 18px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Agreed Monthly Bed Rent", 88, 444);

  ctx.textAlign = "right";
  ctx.fillStyle = "#111827";
  ctx.font = "600 19px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(`₹${data.monthlyRent.toLocaleString("en-IN")}/mo`, W - 88, 444);

  ctx.strokeStyle = "#cbd5cf";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(88, 480);
  ctx.lineTo(W - 88, 480);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#111827";
  ctx.font = "700 22px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Security Deposit Received", 88, 540);

  ctx.textAlign = "right";
  ctx.fillStyle = "#059669";
  ctx.font = "700 34px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(`₹${data.depositAmount.toLocaleString("en-IN")}`, W - 88, 542);

  // Refund Policy Card
  ctx.fillStyle = "#e6f7f0";
  roundRect(ctx, PAD, 616, W - PAD * 2, 122, 18);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#047857";
  ctx.font = "700 17px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Deposit Refund Policy (30-Day Notice)", 88, 656);
  ctx.fillStyle = "#065f46";
  ctx.font = "500 14.5px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(
    "• Refundable after room inspection upon 30 days' prior leave notice.",
    88,
    686
  );
  ctx.fillText(
    "• Security deposit cannot be adjusted against last month's rent.",
    88,
    712
  );

  // Footer
  ctx.textAlign = "left";
  ctx.fillStyle = "#9ca3af";
  ctx.font = "500 13.5px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Qweenel PG OS · Qwintech Devs", PAD, 796);
  ctx.textAlign = "right";
  ctx.fillText("Status: DEPOSIT CONFIRMED", W - PAD, 796);

  return canvas.toDataURL("image/png");
}
