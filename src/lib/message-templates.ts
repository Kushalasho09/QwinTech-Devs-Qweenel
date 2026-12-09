export const DEFAULT_BILL_TEMPLATE = `Hi *{{name}}* 👋,

Your monthly PG bill for *{{month}}* (*Room {{room}}*) is ready:

🛏️ Bed Rent: *₹{{rent}}*
⚡ Electricity: *₹{{elec}}*
🍽️ Guest Meals: *₹{{guest}}*
━━━━━━━━━━━━━━━
💰 *Total Payable: ₹{{total}}*

📲 *Pay via UPI:* {{upiId}}
🔗 {{upiLink}}

📸 *Upload Payment Screenshot:* {{proofLink}}

Please pay by the *{{dueDay}}th* of this month. Thank you! 🙏`;

export const DEFAULT_MENU_INTRO_TEMPLATE = `🍽️ *{{pgName}} — Tomorrow's Meal Poll*
📅 *{{day}}* · ⏰ Cutoff: *{{cutoff}}*

☀️ *Breakfast:* {{breakfast}}
🍛 *Lunch:* {{lunch}}
🌙 *Dinner:* {{dinner}}

👇 _Tap your meals in the poll below so we cook fresh & avoid food waste!_`;

export interface BillTemplateVars {
  name: string;
  room: string;
  month: string;
  rent: number;
  elec: number;
  guest: number;
  lateFee?: number;
  total: number;
  upiId: string;
  upiLink: string;
  proofLink?: string;
  dueDay: number;
}

export function renderBillMessage(
  template: string | undefined,
  vars: BillTemplateVars
): string {
  const tpl = (template || "").trim() || DEFAULT_BILL_TEMPLATE;
  const lateFee = Number(vars.lateFee) || 0;
  let rendered = tpl
    .replace(/\{\{name\}\}/g, vars.name)
    .replace(/\{\{room\}\}/g, vars.room)
    .replace(/\{\{month\}\}/g, vars.month)
    .replace(/\{\{rent\}\}/g, vars.rent.toLocaleString("en-IN"))
    .replace(/\{\{elec\}\}/g, vars.elec.toLocaleString("en-IN"))
    .replace(/\{\{guest\}\}/g, vars.guest.toLocaleString("en-IN"))
    .replace(/\{\{lateFee\}\}/g, lateFee.toLocaleString("en-IN"))
    .replace(/\{\{total\}\}/g, vars.total.toLocaleString("en-IN"))
    .replace(/\{\{upiId\}\}/g, vars.upiId)
    .replace(/\{\{upiLink\}\}/g, vars.upiLink)
    .replace(/\{\{proofLink\}\}/g, vars.proofLink || "")
    .replace(/\{\{dueDay\}\}/g, String(vars.dueDay));

  if (lateFee > 0 && !tpl.includes("{{lateFee}}")) {
    rendered += `\n\n⚠️ *Late Fee (Past Due Threshold): ₹${lateFee.toLocaleString("en-IN")}* (Included in Total)`;
  }

  if (vars.proofLink && !tpl.includes("{{proofLink}}")) {
    rendered += `\n\n📸 *Upload Payment Screenshot:* ${vars.proofLink}`;
  }
  return rendered;
}

export interface MenuPollVars {
  pgName: string;
  day: string;
  cutoff: string;
  breakfast: string;
  lunch: string;
  dinner: string;
}

export function renderMenuIntro(
  template: string | undefined,
  vars: MenuPollVars
): string {
  const tpl = (template || "").trim() || DEFAULT_MENU_INTRO_TEMPLATE;
  return tpl
    .replace(/\{\{pgName\}\}/g, vars.pgName)
    .replace(/\{\{day\}\}/g, vars.day)
    .replace(/\{\{cutoff\}\}/g, vars.cutoff)
    .replace(/\{\{breakfast\}\}/g, vars.breakfast || "Not set")
    .replace(/\{\{lunch\}\}/g, vars.lunch || "Not set")
    .replace(/\{\{dinner\}\}/g, vars.dinner || "Not set");
}

export const DEFAULT_CHEF_TEMPLATE = `👨‍🍳 *{{pgName}} — Kitchen Headcount ({{day}})*
⏰ Poll Closed at *{{cutoff}}*

☀️ *Breakfast:* {{breakfastCount}} plates ({{breakfastMenu}})
🍛 *Lunch:* {{lunchCount}} plates ({{lunchMenu}})
🌙 *Dinner:* {{dinnerCount}} plates ({{dinnerMenu}})
👥 *Extra Guest Plates:* {{guestCount}}

📊 *Total Active Residents:* {{totalTenants}}
Please prepare meals accordingly. Thank you! 🙏`;

export interface ChefSummaryVars {
  pgName: string;
  day: string;
  cutoff: string;
  breakfastCount: number;
  lunchCount: number;
  dinnerCount: number;
  guestCount: number;
  totalTenants: number;
  breakfastMenu: string;
  lunchMenu: string;
  dinnerMenu: string;
}

export function renderChefMessage(
  template: string | undefined,
  vars: ChefSummaryVars
): string {
  const tpl = (template || "").trim() || DEFAULT_CHEF_TEMPLATE;
  return tpl
    .replace(/\{\{pgName\}\}/g, vars.pgName)
    .replace(/\{\{day\}\}/g, vars.day)
    .replace(/\{\{cutoff\}\}/g, vars.cutoff)
    .replace(/\{\{breakfastCount\}\}/g, String(vars.breakfastCount))
    .replace(/\{\{lunchCount\}\}/g, String(vars.lunchCount))
    .replace(/\{\{dinnerCount\}\}/g, String(vars.dinnerCount))
    .replace(/\{\{guestCount\}\}/g, String(vars.guestCount))
    .replace(/\{\{totalTenants\}\}/g, String(vars.totalTenants))
    .replace(/\{\{breakfastMenu\}\}/g, vars.breakfastMenu || "Not set")
    .replace(/\{\{lunchMenu\}\}/g, vars.lunchMenu || "Not set")
    .replace(/\{\{dinnerMenu\}\}/g, vars.dinnerMenu || "Not set");
}
