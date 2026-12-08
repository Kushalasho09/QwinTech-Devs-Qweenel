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
  name: string;
  phone: string;
  role: "All Meals" | "Breakfast" | "Lunch" | "Dinner";
  active: boolean;
}

export interface StaffMember {
  id: string;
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

export interface QwinBotDb {
  pgClients: PgClient[];
  rooms: Room[];
  tenants: Tenant[];
  weeklyMenu: DayMenu[];
  quickDishes: Record<MealType, string[]>;
  mealTimings: Record<MealType, MealScheduleConfig>;
  paymentHistory: PaymentRecord[];
  paymentProofs: PaymentProof[];
  plans: SubscriptionPlan[];
  subscriptionRequests: SubscriptionRequest[];
  adminPaymentSettings: AdminPaymentSettings;
  complaints: ComplaintRecord[];
  chefs: ChefMember[];
  staff: StaffMember[];
  chefAutoSend: boolean;
  chefCutoffTime: string;
  chefMessageTemplate: string;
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
    tagline: "1 PG Building · Core Automation",
    priceMonthly: 699,
    billingNote: "per PG / month · 14-day free trial",
    badge: "Best for 1 PG",
    highlighted: false,
    features: [
      "Daily WhatsApp Meal Polls & Cutoffs",
      "Chef Kitchen Headcount Auto-Send",
      "Dynamic Rent & Electricity Meter Split",
      "Tenant Payment Proof Upload Portal (/pay)",
      "Digital KYC PDF + 30-Day Notice Form (/notice)",
      "Auto Deposit & Paid Rent Receipt Images",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "1 PG Building · Full Profit & Scale",
    priceMonthly: 999,
    billingNote: "per PG / month · Complete control",
    badge: "Most Popular",
    highlighted: true,
    features: [
      "Everything in Starter Plan Included",
      "PG Expense & Net Profit Analytics",
      "Auto Razorpay UPI Links & Instant Paid",
      "Dual WhatsApp Devices + Active Sender Switch",
      "Manager / Warden Sub-Login Permissions",
      "Monthly Excel & CA Tax Export",
    ],
  },
  {
    id: "multi-pg",
    name: "Multi-PG Bundle",
    tagline: "2+ PG Buildings · Pro + Extra Savings",
    priceMonthly: 599,
    billingNote: "per extra PG / month (Save ₹100+/PG)",
    badge: "Extra Savings",
    highlighted: false,
    features: [
      "All Pro Plan Features Across Every Building",
      "Save ₹100/mo on Every Additional PG",
      "Unified Owner Switcher for 2–10+ PGs",
      "Centralized Tenant, Deposit & Proof Ledger",
      "Cross-PG Occupancy & Kitchen Comparison",
      "Priority WhatsApp & Onboarding Support",
    ],
  },
];

export const DEFAULT_ADMIN_PAYMENT: AdminPaymentSettings = {
  upiId: "9978217711@yespop",
  payeeName: "Qwintech Devs",
  qrDataUrl: "",
};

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
  complaints: [],
  chefs: [],
  staff: [],
  chefAutoSend: true,
  chefCutoffTime: "18:00",
  chefMessageTemplate: "",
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
    return {
      pgClients: Array.isArray(parsed.pgClients) ? parsed.pgClients : [],
      rooms: Array.isArray(parsed.rooms) ? parsed.rooms : [],
      tenants: Array.isArray(parsed.tenants) ? parsed.tenants : [],
      weeklyMenu:
        Array.isArray(parsed.weeklyMenu) && parsed.weeklyMenu.length === 7
          ? parsed.weeklyMenu
          : EMPTY_MENU,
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
    };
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
