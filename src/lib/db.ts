import fs from "node:fs";
import path from "node:path";
import { QUICK_DISHES, type DayMenu, type MealType, type Room, type Tenant } from "@/lib/mock-data";
import type { PgClient } from "@/lib/admin-mock-data";

export interface MealScheduleConfig {
  enabled: boolean;
  time: string;
}

export interface PaymentRecord {
  id: string;
  pgId?: string;
  tenantId: string;
  tenantName: string;
  roomNumber: string;
  monthLabel: string;
  rentAmount: number;
  elecAmount: number;
  guestAmount: number;
  totalAmount: number;
  paidAtDisplay: string;
}

export interface ChefMember {
  id: string;
  pgId?: string;
  name: string;
  phone: string;
  role: "All Meals" | "Breakfast" | "Lunch" | "Dinner";
  active: boolean;
}

export interface StaffMember {
  id: string;
  pgId?: string;
  name: string;
  phone: string;
  role:
    | "Cleaning"
    | "Plumbing"
    | "Electrical"
    | "Maintenance"
    | "Security"
    | "All Tasks";
  active: boolean;
}

export interface PaymentProof {
  id: string;
  pgId?: string;
  tenantId: string;
  tenantName: string;
  roomNumber: string;
  amount: number;
  utrNumber?: string;
  fileName: string;
  uploadedAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  tagline: string;
  priceMonthly: number;
  billingNote: string;
  badge?: string;
  highlighted?: boolean;
  features: string[];
}

export interface SubscriptionRequest {
  id: string;
  pgId: string;
  pgName: string;
  ownerName: string;
  ownerPhone: string;
  planId: string;
  planName: string;
  pgCount: number;
  amount: number;
  utrOrNote?: string;
  screenshotDataUrl?: string;
  screenshotFileName?: string;
  newPgPayload?: {
    name: string;
    area: string;
    beds: number;
  };
  status: "pending" | "approved" | "rejected";
  requestedAt: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface ComplaintRecord {
  id: string;
  pgId: string;
  pgName: string;
  tenantName: string;
  tenantPhone: string;
  roomNumber: string;
  category: string;
  description: string;
  photoDataUrl?: string;
  status: "open" | "in_progress" | "resolved";
  createdAt: string;
  resolvedAt?: string;
  assignedStaffId?: string;
  assignedStaffName?: string;
  assignedStaffPhone?: string;
  assignedNote?: string;
  assignedAt?: string;
  staffPhotoDataUrl?: string;
  staffRemarks?: string;
  staffCompletedAt?: string;
}

export interface AdminPaymentSettings {
  upiId: string;
  payeeName: string;
  qrDataUrl?: string;
}

export interface RazorpayPaymentLog {
  id: string;
  orderId: string;
  paymentId: string;
  amount: number;
  currency: string;
  mode: "test" | "live";
  status: "paid" | "failed";
  pgId?: string;
  pgName?: string;
  ownerName?: string;
  ownerPhone?: string;
  planId?: string;
  planName?: string;
  createdAt: string;
}

export interface QwinBotDb {
  pgClients: PgClient[];
  rooms: Room[];
  tenants: Tenant[];
  weeklyMenu: DayMenu[];
  pgMenus?: Record<string, DayMenu[]>;
  quickDishes: Record<MealType, string[]>;
  mealTimings: Record<MealType, MealScheduleConfig>;
  paymentHistory: PaymentRecord[];
  paymentProofs: PaymentProof[];
  plans: SubscriptionPlan[];
  subscriptionRequests: SubscriptionRequest[];
  adminPaymentSettings: AdminPaymentSettings;
  razorpayPayments?: RazorpayPaymentLog[];
  complaints: ComplaintRecord[];
  chefs: ChefMember[];
  staff: StaffMember[];
  chefAutoSend: boolean;
  chefCutoffTime: string;
  chefMessageTemplate: string;
  onboardingMessageTemplate?: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "qwinbot-db.json");

const EMPTY_MENU: DayMenu[] = [
  { day: "Monday", breakfast: "", lunch: "", dinner: "" },
  { day: "Tuesday", breakfast: "", lunch: "", dinner: "" },
  { day: "Wednesday", breakfast: "", lunch: "", dinner: "" },
  { day: "Thursday", breakfast: "", lunch: "", dinner: "" },
  { day: "Friday", breakfast: "", lunch: "", dinner: "" },
  { day: "Saturday", breakfast: "", lunch: "", dinner: "" },
  { day: "Sunday", breakfast: "", lunch: "", dinner: "" },
];

const DEFAULT_TIMINGS: Record<MealType, MealScheduleConfig> = {
  Breakfast: { enabled: true, time: "07:00" },
  Lunch: { enabled: true, time: "10:30" },
  Dinner: { enabled: true, time: "16:00" },
};

export const DEFAULT_PLANS: SubscriptionPlan[] = [
  {
    id: "starter",
    name: "Starter",
    tagline: "1 PG Building · Up to 20 Beds",
    priceMonthly: 699,
    billingNote: "per month · 7-day free trial (1 PG max)",
    badge: "Max 20 Beds",
    highlighted: false,
    features: [
      "1 PG Building · Strictly up to 20 Beds",
      "Daily WhatsApp Meal Polls & Cutoffs",
      "Chef Kitchen Headcount Auto-Send",
      "Dynamic Rent & Electricity Meter Split",
      "Tenant Payment Proof (/pay) & Digital KYC PDF",
      "Auto Deposit, Paid Receipts & 30-Day Notice",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "Unlimited Beds · Full PG Automation",
    priceMonthly: 999,
    billingNote: "per month · Add extra PGs at ₹649/PG",
    badge: "Most Popular",
    highlighted: true,
    features: [
      "Everything in Starter + Unlimited Beds",
      "Multi-PG Ready (Unlock Extra PGs at ₹649/PG)",
      "Staff & Complaint Photo Proof Automation",
      "PG Expense Tracker, Net Profit & Excel Export",
      "Auto WhatsApp Rent Reminders & Late Fee",
      "Dedicated PG Bot (Dual WhatsApp) & CSV Import",
    ],
  },
  {
    id: "multi-pg",
    name: "Multi-PG Bundle",
    tagline: "2+ PG Buildings · Pro + Extra Savings",
    priceMonthly: 649,
    billingNote: "per extra PG / month (Requires Pro Plan)",
    badge: "Extra Savings",
    highlighted: false,
    features: [
      "Add Additional PGs at ₹649/mo (Save ₹350/PG)",
      "Unlimited Beds Across Every PG Building",
      "All Pro Features Unlocked on All Properties",
      "Unified Owner Switcher for 2–10+ PGs",
      "Centralized Tenant, Staff & Complaint Ledger",
      "Priority WhatsApp & Onboarding Support",
    ],
  },
];

export const DEFAULT_ADMIN_PAYMENT: AdminPaymentSettings = {
  upiId: "9978217711@yespop",
  payeeName: "Qwintech Devs",
  qrDataUrl: "",
};

export const DEFAULT_ONBOARDING_MESSAGE_TEMPLATE = `Welcome to *Qweenel*, {{ownerName}}!

Your PG *{{pgName}}* is now registered on a 14-Day Free Trial.

*Login URL:* https://qweenel.in/login
*WhatsApp Number:* {{phone}}
*4-Digit Login Code:* *{{code}}*

Login karke apna PG profile, rooms aur WhatsApp automation setup karein.`;

const INITIAL_EMPTY_DB: QwinBotDb = {
  pgClients: [],
  rooms: [],
  tenants: [],
  weeklyMenu: EMPTY_MENU,
  quickDishes: structuredClone(QUICK_DISHES),
  mealTimings: structuredClone(DEFAULT_TIMINGS),
  paymentHistory: [],
  paymentProofs: [],
  plans: structuredClone(DEFAULT_PLANS),
  subscriptionRequests: [],
  adminPaymentSettings: structuredClone(DEFAULT_ADMIN_PAYMENT),
  razorpayPayments: [],
  complaints: [],
  chefs: [],
  staff: [],
  chefAutoSend: true,
  chefCutoffTime: "18:00",
  chefMessageTemplate: "",
  onboardingMessageTemplate: DEFAULT_ONBOARDING_MESSAGE_TEMPLATE,
};

export function readDb(): QwinBotDb {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(INITIAL_EMPTY_DB, null, 2));
      return structuredClone(INITIAL_EMPTY_DB);
    }
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<QwinBotDb>;
    const nowMs = Date.now();
    let promoted = false;
    const pgClients = (Array.isArray(parsed.pgClients) ? parsed.pgClients : []).map(
      (c) => {
        if (c.scheduledPlan && new Date(c.scheduledPlan.startsAt).getTime() <= nowMs) {
          promoted = true;
          const sp = c.scheduledPlan;
          return {
            ...c,
            status: "active" as const,
            botOnline: true,
            planId: sp.planId,
            plan: sp.planLabel,
            monthlyFee: sp.monthlyFee,
            planStartedAt: sp.startsAt,
            planExpiresAt: sp.expiresAt,
            scheduledPlan: undefined,
            expiryReminderSentFor: undefined,
          };
        }
        return c;
      }
    );
    const result: QwinBotDb = {
      pgClients,
      rooms: Array.isArray(parsed.rooms) ? parsed.rooms : [],
      tenants: Array.isArray(parsed.tenants) ? parsed.tenants : [],
      weeklyMenu:
        Array.isArray(parsed.weeklyMenu) && parsed.weeklyMenu.length === 7
          ? parsed.weeklyMenu
          : EMPTY_MENU,
      pgMenus:
        parsed.pgMenus && typeof parsed.pgMenus === "object"
          ? parsed.pgMenus
          : {},
      quickDishes: parsed.quickDishes ?? structuredClone(QUICK_DISHES),
      mealTimings: parsed.mealTimings ?? structuredClone(DEFAULT_TIMINGS),
      paymentHistory: Array.isArray(parsed.paymentHistory)
        ? parsed.paymentHistory
        : [],
      paymentProofs: Array.isArray(parsed.paymentProofs)
        ? parsed.paymentProofs
        : [],
      plans:
        Array.isArray(parsed.plans) && parsed.plans.length > 0
          ? parsed.plans
          : structuredClone(DEFAULT_PLANS),
      subscriptionRequests: Array.isArray(parsed.subscriptionRequests)
        ? parsed.subscriptionRequests
        : [],
      razorpayPayments: Array.isArray(parsed.razorpayPayments)
        ? parsed.razorpayPayments
        : [],
      adminPaymentSettings: parsed.adminPaymentSettings?.upiId
        ? {
            upiId: parsed.adminPaymentSettings.upiId,
            payeeName:
              parsed.adminPaymentSettings.payeeName || "Qwintech Devs",
            qrDataUrl: parsed.adminPaymentSettings.qrDataUrl || "",
          }
        : structuredClone(DEFAULT_ADMIN_PAYMENT),
      complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
      chefs: Array.isArray(parsed.chefs) ? parsed.chefs : [],
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
      chefAutoSend:
        typeof parsed.chefAutoSend === "boolean" ? parsed.chefAutoSend : true,
      chefCutoffTime:
        typeof parsed.chefCutoffTime === "string" && parsed.chefCutoffTime
          ? parsed.chefCutoffTime
          : "18:00",
      chefMessageTemplate:
        typeof parsed.chefMessageTemplate === "string"
          ? parsed.chefMessageTemplate
          : "",
      onboardingMessageTemplate:
        typeof parsed.onboardingMessageTemplate === "string" &&
        parsed.onboardingMessageTemplate.trim()
          ? parsed.onboardingMessageTemplate
          : DEFAULT_ONBOARDING_MESSAGE_TEMPLATE,
    };
    if (promoted) {
      fs.writeFileSync(DB_PATH, JSON.stringify(result, null, 2));
    }
    return result;
  } catch {
    return structuredClone(INITIAL_EMPTY_DB);
  }
}

export function writeDb(db: QwinBotDb): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}
