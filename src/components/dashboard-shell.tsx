"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  BedDouble,
  Bot,
  CalendarDays,
  ChefHat,
  ChevronDown,
  CreditCard,
  Ellipsis,
  Flag,
  Headphones,
  IndianRupee,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquareWarning,
  Moon,
  Phone,
  Search,
  Sun,
  UserRound,
  Users,
  X,
} from "lucide-react";
import {
  QUICK_DISHES,
  type DayMenu,
  type MealResponseStatus,
  type MealType,
  type Room,
  type Tenant,
} from "@/lib/mock-data";
import type { MealScheduleConfig } from "@/components/views/menu-view";
import type { PgClient, PgProfileDetails } from "@/lib/admin-mock-data";
import type {
  AdminPaymentSettings,
  ChefMember,
  ComplaintRecord,
  PaymentProof,
  PaymentRecord,
  StaffMember,
  SubscriptionPlan,
  SubscriptionRequest,
} from "@/lib/db";
import { renderBillMessage, renderChefMessage } from "@/lib/message-templates";
import {
  generateFernlyDepositReceiptPng,
  generateFernlyReceiptPng,
} from "@/lib/receipt-image";
import { OverviewView } from "@/components/views/overview-view";
import { MenuView } from "@/components/views/menu-view";
import { ChefView } from "@/components/views/chef-view";
import { TenantsView } from "@/components/views/tenants-view";
import {
  RoomsView,
  type CsvImportRow,
  type TenantFormPayload,
} from "@/components/views/rooms-view";
import { BillingView } from "@/components/views/billing-view";
import { BotView } from "@/components/views/bot-view";
import { ProfileView } from "@/components/views/profile-view";
import { OwnerSubscriptionView } from "@/components/views/owner-subscription-view";
import { ComplaintsView } from "@/components/views/complaints-view";
import { QwinBotLogo } from "@/components/qwinbot-logo";
import { PwaInstallPrompt } from "@/components/pwa-install-prompt";
import { QwintechFooter } from "@/components/qwintech-footer";
import {
  ExpandingIconTabs,
  type ExpandingTabItem,
} from "@/components/ui/microkit-expanding-icon-tabs";

type OwnerTabId =
  | "overview"
  | "menu"
  | "chef"
  | "rooms"
  | "tenants"
  | "billing"
  | "complaints"
  | "bot"
  | "subscription"
  | "profile"
  | "contact";

const EMPTY_MENU: DayMenu[] = [
  { day: "Monday", breakfast: "", lunch: "", dinner: "" },
  { day: "Tuesday", breakfast: "", lunch: "", dinner: "" },
  { day: "Wednesday", breakfast: "", lunch: "", dinner: "" },
  { day: "Thursday", breakfast: "", lunch: "", dinner: "" },
  { day: "Friday", breakfast: "", lunch: "", dinner: "" },
  { day: "Saturday", breakfast: "", lunch: "", dinner: "" },
  { day: "Sunday", breakfast: "", lunch: "", dinner: "" },
];

const OWNER_NAV_GROUPS: {
  label: string;
  items: {
    id: OwnerTabId;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}[] = [
  {
    label: "Menu",
    items: [
      {
        id: "overview",
        label: "Dashboard",
        shortLabel: "Home",
        icon: LayoutDashboard,
      },
      {
        id: "menu",
        label: "Weekly Menu",
        shortLabel: "Menu",
        icon: CalendarDays,
      },
      {
        id: "chef",
        label: "Chef & Staff",
        shortLabel: "Staff",
        icon: ChefHat,
      },
      { id: "rooms", label: "Rooms & Beds", shortLabel: "Rooms", icon: BedDouble },
      { id: "tenants", label: "Tenants", shortLabel: "Tenants", icon: Users },
      {
        id: "billing",
        label: "Rent & Meter",
        shortLabel: "Billing",
        icon: IndianRupee,
      },
      {
        id: "complaints",
        label: "Complaints",
        shortLabel: "Issues",
        icon: MessageSquareWarning,
      },
    ],
  },
  {
    label: "Automation",
    items: [
      { id: "bot", label: "WhatsApp Bot", shortLabel: "Bot", icon: Bot },
      {
        id: "subscription",
        label: "Subscription",
        shortLabel: "Plans",
        icon: CreditCard,
      },
      {
        id: "profile",
        label: "PG Profile",
        shortLabel: "Profile",
        icon: UserRound,
      },
    ],
  },
];

export function DashboardShell() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = React.useState(false);
  const [ownerTab, setOwnerTab] = React.useState<OwnerTabId>("overview");
  const [moreSheetOpen, setMoreSheetOpen] = React.useState(false);
  const [darkMode, setDarkMode] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");

  const [tenants, setTenants] = React.useState<Tenant[]>([]);
  const [rooms, setRooms] = React.useState<Room[]>([]);
  const [weeklyMenu, setWeeklyMenu] = React.useState<DayMenu[]>(EMPTY_MENU);
  const [pgMenus, setPgMenus] = React.useState<Record<string, DayMenu[]>>({});
  const [selectedPgId, setSelectedPgId] = React.useState<string>("");
  const [quickDishes, setQuickDishes] =
    React.useState<Record<MealType, string[]>>(QUICK_DISHES);
  const [mealTimings, setMealTimings] = React.useState<
    Record<MealType, MealScheduleConfig>
  >({
    Breakfast: { enabled: true, time: "07:00" },
    Lunch: { enabled: true, time: "10:30" },
    Dinner: { enabled: true, time: "16:00" },
  });
  const [pgClients, setPgClients] = React.useState<PgClient[]>([]);
  const [paymentHistory, setPaymentHistory] = React.useState<PaymentRecord[]>(
    []
  );
  const [paymentProofs, setPaymentProofs] = React.useState<PaymentProof[]>([]);
  const [plans, setPlans] = React.useState<SubscriptionPlan[]>([]);
  const [subscriptionRequests, setSubscriptionRequests] = React.useState<
    SubscriptionRequest[]
  >([]);
  const [adminPaymentSettings, setAdminPaymentSettings] =
    React.useState<AdminPaymentSettings>({
      upiId: "9978217711@yespop",
      payeeName: "Qwintech Devs",
      qrDataUrl: "",
    });
  const [complaints, setComplaints] = React.useState<ComplaintRecord[]>([]);
  const [chefs, setChefs] = React.useState<ChefMember[]>([]);
  const [staff, setStaff] = React.useState<StaffMember[]>([]);
  const [chefAutoSend, setChefAutoSend] = React.useState(true);
  const [chefCutoffTime, setChefCutoffTime] = React.useState("18:00");
  const [chefMessageTemplate, setChefMessageTemplate] = React.useState("");

  const applyDb = React.useCallback(
    (db: {
      pgClients?: PgClient[];
      rooms?: Room[];
      tenants?: Tenant[];
      weeklyMenu?: DayMenu[];
      pgMenus?: Record<string, DayMenu[]>;
      quickDishes?: Record<MealType, string[]>;
      mealTimings?: Record<MealType, MealScheduleConfig>;
      paymentHistory?: PaymentRecord[];
      paymentProofs?: PaymentProof[];
      plans?: SubscriptionPlan[];
      subscriptionRequests?: SubscriptionRequest[];
      adminPaymentSettings?: AdminPaymentSettings;
      complaints?: ComplaintRecord[];
      chefs?: ChefMember[];
      staff?: StaffMember[];
      chefAutoSend?: boolean;
      chefCutoffTime?: string;
      chefMessageTemplate?: string;
    }) => {
      if (Array.isArray(db.pgClients)) setPgClients(db.pgClients);
      if (Array.isArray(db.rooms)) setRooms(db.rooms);
      if (Array.isArray(db.tenants)) setTenants(db.tenants);
      if (Array.isArray(db.weeklyMenu) && db.weeklyMenu.length === 7) {
        setWeeklyMenu(db.weeklyMenu);
      }
      if (db.pgMenus && typeof db.pgMenus === "object") {
        setPgMenus(db.pgMenus);
      }
      if (db.quickDishes) setQuickDishes(db.quickDishes);
      if (db.mealTimings) setMealTimings(db.mealTimings);
      if (Array.isArray(db.paymentHistory)) {
        setPaymentHistory(db.paymentHistory);
      }
      if (Array.isArray(db.paymentProofs)) {
        setPaymentProofs(db.paymentProofs);
      }
      if (Array.isArray(db.plans)) setPlans(db.plans);
      if (Array.isArray(db.subscriptionRequests)) {
        setSubscriptionRequests(db.subscriptionRequests);
      }
      if (db.adminPaymentSettings) {
        setAdminPaymentSettings(db.adminPaymentSettings);
      }
      if (Array.isArray(db.complaints)) {
        setComplaints(db.complaints);
      }
      if (Array.isArray(db.chefs)) setChefs(db.chefs);
      if (Array.isArray(db.staff)) setStaff(db.staff);
      if (typeof db.chefAutoSend === "boolean") setChefAutoSend(db.chefAutoSend);
      if (typeof db.chefCutoffTime === "string" && db.chefCutoffTime) {
        setChefCutoffTime(db.chefCutoffTime);
      }
      if (typeof db.chefMessageTemplate === "string") {
        setChefMessageTemplate(db.chefMessageTemplate);
      }
    },
    []
  );

  const lastMutatedAtRef = React.useRef(0);
  const debounceTimersRef = React.useRef<
    Record<string, ReturnType<typeof setTimeout>>
  >({});

  React.useEffect(() => {
    const syncStore = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      if (Date.now() - lastMutatedAtRef.current < 2500) return;
      const startedAt = Date.now();
      fetch("/api/store", { cache: "no-store" })
        .then((res) => res.json())
        .then((db) => {
          if (lastMutatedAtRef.current > startedAt) return;
          applyDb(db);
        })
        .catch(() => {});
    };

    syncStore();
    const timer = setInterval(syncStore, 4000);
    window.addEventListener("focus", syncStore);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", syncStore);
    };
  }, [applyDb]);

  const mutateStore = async (
    action: string,
    payload: Record<string, unknown> = {}
  ) => {
    lastMutatedAtRef.current = Date.now();
    try {
      const res = await fetch("/api/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json();
      if (data?.db) applyDb(data.db);
    } catch {
      // ignore transient errors
    }
  };

  const debouncedMutateStore = (
    key: string,
    action: string,
    payload: Record<string, unknown>
  ) => {
    lastMutatedAtRef.current = Date.now();
    if (debounceTimersRef.current[key]) {
      clearTimeout(debounceTimersRef.current[key]);
    }
    debounceTimersRef.current[key] = setTimeout(() => {
      mutateStore(action, payload);
    }, 500);
  };

  React.useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [darkMode]);

  const handleSimulateResponse = (
    tenantId: string,
    meal: MealType,
    status: MealResponseStatus,
    addGuest = false
  ) => {
    mutateStore("simulate_response", { tenantId, meal, status, addGuest });
  };

  const handleUpdateMenu = (day: string, meal: MealType, value: string) => {
    const mealKey = meal.toLowerCase() as "breakfast" | "lunch" | "dinner";
    if (matchedPg?.id) {
      setPgMenus((prev) => {
        const base =
          prev[matchedPg.id]?.length === 7
            ? prev[matchedPg.id]
            : weeklyMenu;
        return {
          ...prev,
          [matchedPg.id]: base.map((m) =>
            m.day === day ? { ...m, [mealKey]: value } : m
          ),
        };
      });
    }
    setWeeklyMenu((prev) =>
      prev.map((m) => (m.day === day ? { ...m, [mealKey]: value } : m))
    );
    debouncedMutateStore(`menu_${day}_${meal}`, "update_menu", {
      pgId: matchedPg?.id,
      day,
      meal,
      value,
    });
  };

  const handleAddQuickDish = (meal: MealType, dish: string) => {
    mutateStore("add_quick_dish", { meal, dish });
  };

  const handleRemoveQuickDish = (meal: MealType, dish: string) => {
    mutateStore("remove_quick_dish", { meal, dish });
  };

  const handleUpdateMealTiming = (
    meal: MealType,
    enabled: boolean,
    time: string
  ) => {
    setMealTimings((prev) => ({ ...prev, [meal]: { enabled, time } }));
    mutateStore("update_meal_timing", { meal, enabled, time });
  };

  const handleAddRoom = (room: {
    number: string;
    floor: string;
    type: "AC" | "Non-AC";
    totalBeds: number;
    rentPerBed: number;
    prevMeter: number;
  }) => {
    mutateStore("add_room", { ...room, pgId: matchedPg?.id });
  };

  const handleEditRoom = (room: {
    id: string;
    number: string;
    floor: string;
    type: "AC" | "Non-AC";
    totalBeds: number;
    rentPerBed: number;
  }) => {
    mutateStore("edit_room", room);
  };

  const handleAddTenant = (tenant: TenantFormPayload) => {
    mutateStore("add_tenant", { ...tenant, pgId: matchedPg?.id });
    if (tenant.depositAmount && tenant.depositAmount > 0) {
      const room = rooms.find((r) => r.id === tenant.roomId);
      const depositDate =
        tenant.depositDate ||
        new Date().toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
      const depositImg = generateFernlyDepositReceiptPng({
        pgName: activePgName,
        tenantName: tenant.name,
        roomNumber: room?.number || "",
        depositAmount: tenant.depositAmount,
        depositDate,
        monthlyRent: room?.rentPerBed || 0,
        receiptNo: `DEP-${String(Date.now()).slice(-6)}`,
      });
      fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send-dm",
          phone: tenant.phone,
          message: `✅ *Security Deposit Receipt — ${activePgName}*\n\nHi *${tenant.name}* 👋, welcome to *${activePgName}* (Room ${room?.number || ""})!\n\n💰 *Security Deposit Received:* ₹${tenant.depositAmount.toLocaleString("en-IN")}\n📅 *Date:* ${depositDate}\n\nThank you! 🙏`,
          imageDataUrl: depositImg || undefined,
        }),
      }).catch(() => {});
    }
  };

  const handleUpdateTenant = (tenant: TenantFormPayload) => {
    mutateStore("update_tenant", { ...tenant });
  };

  const handleRemoveTenant = (tenantId: string) => {
    mutateStore("remove_tenant", { tenantId });
  };

  const handleUpdateMeter = (
    roomId: string,
    prevMeter: number,
    currMeter: number
  ) => {
    setRooms((prev) =>
      prev.map((r) =>
        r.id === roomId ? { ...r, prevMeter, currMeter } : r
      )
    );
    debouncedMutateStore(`meter_${roomId}`, "update_meter", {
      roomId,
      prevMeter,
      currMeter,
    });
  };

  const sendLiveWhatsAppBill = (tenantId: string) => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;
    const room = rooms.find((r) => r.id === tenant.roomId);
    const elecRate = matchedPg?.profile?.elecRate ?? 8;
    const guestRate = matchedPg?.profile?.guestPlateRate ?? 80;
    const units = room ? Math.max(0, room.currMeter - room.prevMeter) : 0;
    const occupants = Math.max(
      1,
      tenants.filter((t) => t.roomId === tenant.roomId).length
    );
    const elec = Math.round((units * elecRate) / occupants);
    const guest = tenant.guestPlates * guestRate;
    const dueDay = matchedPg?.profile?.rentDueDay ?? 8;
    const graceDays = matchedPg?.profile?.lateFeeGraceDays ?? 0;
    const thresholdDay = dueDay + graceDays;
    const todayDate = new Date().getDate();
    const lateFeeEnabled = matchedPg?.profile?.lateFeeEnabled !== false;
    const lateFeePerDay = matchedPg?.profile?.lateFeePerDay ?? 100;
    const lateFee =
      tenant.billStatus !== "paid" &&
      lateFeeEnabled &&
      todayDate > thresholdDay
        ? (todayDate - thresholdDay) * lateFeePerDay
        : 0;
    const total = tenant.monthlyRent + elec + guest + lateFee;
    const upiId = matchedPg?.profile?.upiId || "owner@upi";
    const upiLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(activePgName)}&am=${total}&cu=INR`;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const proofLink = `${origin}/pay/${tenant.id}`;
    const message = renderBillMessage(matchedPg?.profile?.billMessageTemplate, {
      name: tenant.name,
      room: tenant.roomNumber,
      month: new Date().toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      }),
      rent: tenant.monthlyRent,
      elec,
      guest,
      lateFee,
      total,
      upiId,
      upiLink,
      proofLink,
      dueDay,
    });
    fetch("/api/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send-dm",
        phone: tenant.phone,
        message,
        imageDataUrl: matchedPg?.profile?.upiQrDataUrl || undefined,
      }),
    }).catch(() => {});
  };

  const handleSendBill = (tenantId: string) => {
    mutateStore("send_bill", { tenantId });
    sendLiveWhatsAppBill(tenantId);
  };

  const handleSendRoomBills = (roomId: string) => {
    const roomTenants = tenants.filter((t) => t.roomId === roomId);
    roomTenants.forEach((t) => {
      mutateStore("send_bill", { tenantId: t.id });
      sendLiveWhatsAppBill(t.id);
    });
  };

  const sendLiveReceipt = (tenantId: string) => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;
    const room = rooms.find((r) => r.id === tenant.roomId);
    const elecRate = matchedPg?.profile?.elecRate ?? 8;
    const guestRate = matchedPg?.profile?.guestPlateRate ?? 80;
    const units = room ? Math.max(0, room.currMeter - room.prevMeter) : 0;
    const occupants = Math.max(
      1,
      tenants.filter((t) => t.roomId === tenant.roomId).length
    );
    const elecAmount = Math.round((units * elecRate) / occupants);
    const guestAmount = tenant.guestPlates * guestRate;
    const dueDay = matchedPg?.profile?.rentDueDay ?? 8;
    const graceDays = matchedPg?.profile?.lateFeeGraceDays ?? 0;
    const thresholdDay = dueDay + graceDays;
    const todayDate = new Date().getDate();
    const lateFeeEnabled = matchedPg?.profile?.lateFeeEnabled !== false;
    const lateFeePerDay = matchedPg?.profile?.lateFeePerDay ?? 100;
    const lateFee =
      lateFeeEnabled && todayDate > thresholdDay
        ? (todayDate - thresholdDay) * lateFeePerDay
        : 0;
    const totalAmount = tenant.monthlyRent + elecAmount + guestAmount + lateFee;
    const now = new Date();
    const monthLabel = now.toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
    });
    const paidAtDisplay = now.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const receiptImg = generateFernlyReceiptPng({
      pgName: activePgName,
      tenantName: tenant.name,
      roomNumber: tenant.roomNumber,
      bedLabel: tenant.bedLabel,
      monthLabel,
      rentAmount: tenant.monthlyRent,
      elecAmount,
      guestAmount,
      totalAmount,
      paidAtDisplay,
      receiptNo: `QB-${String(now.getTime()).slice(-6)}`,
    });
    fetch("/api/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send-dm",
        phone: tenant.phone,
        message: `✅ *Payment Receipt — ${activePgName}*\n\nHi *${tenant.name}*, we have received *₹${totalAmount.toLocaleString("en-IN")}* for *${monthLabel}* (Room ${tenant.roomNumber}).\n\nThank you! 🙏`,
        imageDataUrl: receiptImg || undefined,
      }),
    }).catch(() => {});
  };

  const handleTogglePaid = (tenantId: string) => {
    const target = tenants.find((t) => t.id === tenantId);
    mutateStore("mark_paid", {
      tenantId,
      elecRate: matchedPg?.profile?.elecRate ?? 8,
      guestPlateRate: matchedPg?.profile?.guestPlateRate ?? 80,
    });
    if (target && target.billStatus !== "paid") {
      sendLiveReceipt(tenantId);
    }
  };

  const handleSendAllBills = () => {
    mutateStore("send_all_bills", { pgId: matchedPg?.id });
    for (const t of pgTenants) {
      if (t.billStatus !== "paid") {
        sendLiveWhatsAppBill(t.id);
      }
    }
  };

  const handleAddChef = (chef: {
    name: string;
    phone: string;
    role: ChefMember["role"];
  }) => {
    mutateStore("add_chef", { ...chef, pgId: matchedPg?.id });
  };

  const handleToggleChef = (id: string) => {
    mutateStore("toggle_chef", { id });
  };

  const handleDeleteChef = (id: string) => {
    mutateStore("delete_chef", { id });
  };

  const handleSaveChefSettings = (settings: {
    chefAutoSend: boolean;
    chefCutoffTime: string;
    chefMessageTemplate: string;
  }) => {
    mutateStore("update_chef_settings", settings);
  };

  const handleReviewProof = async (
    proofId: string,
    decision: "approve" | "reject"
  ) => {
    const targetProof = paymentProofs.find((p) => p.id === proofId);
    const res = await fetch("/api/payment-proof", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proofId, decision }),
    });
    if (res.ok) {
      const data = await res.json();
      setPaymentProofs((prev) => prev.filter((p) => p.id !== proofId));
      if (decision === "approve") {
        const tenantId = data.tenantId || targetProof?.tenantId;
        if (tenantId) {
          setTenants((prev) =>
            prev.map((t) =>
              t.id === tenantId ? { ...t, billStatus: "paid" } : t
            )
          );
        }
        if (data.paymentRecord) {
          setPaymentHistory((prev) => [data.paymentRecord, ...prev]);
        }
      }
      if (decision === "approve" && targetProof) {
        sendLiveReceipt(targetProof.tenantId);
      }
    }
  };

  const [loggedInPhone, setLoggedInPhone] = React.useState("");
  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/owner-auth", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data.authenticated) {
          router.replace("/welcome");
          return;
        }
        setLoggedInPhone(data.phone || "");
        try {
          localStorage.setItem("qwinbot_logged_in_phone", data.phone || "");
        } catch {
          // ignore
        }
        setAuthChecked(true);
      } catch {
        if (active) router.replace("/welcome");
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  const normalizedPhone = loggedInPhone.replace(/\D/g, "").slice(-10);
  const ownerPgs = React.useMemo(() => {
    if (!normalizedPhone) return pgClients;
    const matches = pgClients.filter(
      (c) => c.ownerPhone.replace(/\D/g, "").slice(-10) === normalizedPhone
    );
    return matches.length > 0 ? matches : pgClients;
  }, [pgClients, normalizedPhone]);

  const matchedPg =
    ownerPgs.find((c) => c.id === selectedPgId) || ownerPgs[0];

  const [waWelcomeAckIds, setWaWelcomeAckIds] = React.useState<string[]>([]);
  React.useEffect(() => {
    if (!matchedPg?.id) return;
    try {
      if (localStorage.getItem(`qwinbot_wa_welcome_ack_${matchedPg.id}`)) {
        setWaWelcomeAckIds((prev) =>
          prev.includes(matchedPg.id) ? prev : [...prev, matchedPg.id]
        );
      }
    } catch {
      // ignore
    }
  }, [matchedPg?.id]);

  const showWaWelcomeDeliveredBanner = Boolean(
    matchedPg?.welcomeWaDelivered &&
      matchedPg?.welcomeWaDeliveredAt &&
      !waWelcomeAckIds.includes(matchedPg.id)
  );

  const primaryPgId = pgClients[0]?.id;
  const belongsToActivePg = React.useCallback(
    (itemPgId?: string) => {
      if (!matchedPg) return true;
      if (!itemPgId) return matchedPg.id === primaryPgId;
      return itemPgId === matchedPg.id;
    },
    [matchedPg, primaryPgId]
  );

  const pgRooms = React.useMemo(
    () => rooms.filter((r) => belongsToActivePg(r.pgId)),
    [rooms, belongsToActivePg]
  );
  const pgTenants = React.useMemo(
    () => tenants.filter((t) => belongsToActivePg(t.pgId)),
    [tenants, belongsToActivePg]
  );
  const pgChefs = React.useMemo(
    () => chefs.filter((c) => belongsToActivePg(c.pgId)),
    [chefs, belongsToActivePg]
  );
  const pgStaff = React.useMemo(
    () => staff.filter((s) => belongsToActivePg(s.pgId)),
    [staff, belongsToActivePg]
  );
  const pgComplaints = React.useMemo(
    () => complaints.filter((c) => belongsToActivePg(c.pgId)),
    [complaints, belongsToActivePg]
  );
  const pgPaymentHistory = React.useMemo(
    () => paymentHistory.filter((p) => belongsToActivePg(p.pgId)),
    [paymentHistory, belongsToActivePg]
  );
  const pgPaymentProofs = React.useMemo(
    () => paymentProofs.filter((p) => belongsToActivePg(p.pgId)),
    [paymentProofs, belongsToActivePg]
  );
  const activeWeeklyMenu = React.useMemo(() => {
    if (matchedPg && pgMenus[matchedPg.id]?.length === 7) {
      return pgMenus[matchedPg.id];
    }
    return weeklyMenu;
  }, [matchedPg, pgMenus, weeklyMenu]);

  const q = searchQuery.trim().toLowerCase();
  const filteredTenants = q
    ? pgTenants.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.roomNumber.toLowerCase().includes(q) ||
          t.phone.toLowerCase().includes(q)
      )
    : pgTenants;

  const [todayDayName, setTodayDayName] = React.useState("");
  React.useEffect(() => {
    setTodayDayName(
      new Date().toLocaleDateString("en-US", { weekday: "long" })
    );
  }, []);
  const todayMenuDay =
    (todayDayName
      ? activeWeeklyMenu.find(
          (d) => d.day.toLowerCase() === todayDayName.toLowerCase()
        )
      : undefined) || activeWeeklyMenu[0];
  const todayMenu = {
    breakfast: todayMenuDay?.breakfast || "",
    lunch: todayMenuDay?.lunch || "",
    dinner: todayMenuDay?.dinner || "",
  };

  const pendingRentCount = pgTenants.filter((t) => t.billStatus !== "paid").length;

  const activePgName = matchedPg?.name || "No PG Linked Yet";
  const activePgArea = matchedPg?.area || "Onboard via /onboard";
  const isProfileLocked = Boolean(matchedPg && !matchedPg.profileCompleted);
  const isStarterPlan = Boolean(
    matchedPg &&
      matchedPg.status === "active" &&
      (matchedPg.planId === "starter" ||
        matchedPg.plan?.toLowerCase().includes("starter"))
  );

  React.useEffect(() => {
    if (isProfileLocked && ownerTab !== "profile") {
      setOwnerTab("profile");
    }
  }, [isProfileLocked, ownerTab]);

  // Auto-send rent reminders for 3 days starting on owner's rentDueDay
  React.useEffect(() => {
    if (!matchedPg || matchedPg.status === "paused") return;
    if (matchedPg.profile?.rentReminderEnabled === false) return;
    const dueDay = matchedPg.profile?.rentDueDay ?? 8;
    const now = new Date();
    const day = now.getDate();
    if (day < dueDay || day >= dueDay + 3) return;

    const unpaid = pgTenants.filter((t) => t.billStatus !== "paid");
    if (unpaid.length === 0) return;

    const todayKey = `qwinbot_rent_rem_${matchedPg.id}_${now.toISOString().slice(0, 10)}`;
    try {
      if (localStorage.getItem(todayKey)) return;
      localStorage.setItem(todayKey, "1");
    } catch {
      // ignore
    }

    unpaid.forEach((t) => {
      sendLiveWhatsAppBill(t.id);
    });
  }, [matchedPg, pgTenants]);

  // Auto-send daily kitchen headcount to all active chefs when poll cutoff is reached
  React.useEffect(() => {
    if (!matchedPg || !chefAutoSend || pgChefs.length === 0) return;
    const activeChefs = pgChefs.filter((c) => c.active);
    if (activeChefs.length === 0) return;

    const checkAndSend = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      if (`${hh}:${mm}` !== chefCutoffTime) return;

      const todayKey = `qwinbot_chef_sent_${matchedPg.id}_${now.toISOString().slice(0, 10)}`;
      try {
        if (localStorage.getItem(todayKey)) return;
        localStorage.setItem(todayKey, "1");
      } catch {
        // ignore storage errors
      }

      const message = renderChefMessage(chefMessageTemplate, {
        pgName: activePgName,
        day: now.toLocaleDateString("en-IN", { weekday: "long" }),
        cutoff: chefCutoffTime,
        breakfastCount: pgTenants.filter((t) => t.breakfast === "eating").length,
        lunchCount: pgTenants.filter((t) => t.lunch === "eating").length,
        dinnerCount: pgTenants.filter((t) => t.dinner === "eating").length,
        guestCount: pgTenants.reduce((acc, t) => acc + (t.guestPlates || 0), 0),
        totalTenants: pgTenants.length,
        breakfastMenu: todayMenu.breakfast,
        lunchMenu: todayMenu.lunch,
        dinnerMenu: todayMenu.dinner,
      });

      activeChefs.forEach((chef) => {
        fetch("/api/whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "send-dm",
            scope: matchedPg.id,
            phone: chef.phone,
            message,
          }),
        }).catch(() => {});
      });
    };

    checkAndSend();
    const interval = setInterval(checkAndSend, 30000);
    return () => clearInterval(interval);
  }, [
    matchedPg,
    chefAutoSend,
    chefCutoffTime,
    chefMessageTemplate,
    pgChefs,
    pgTenants,
    activePgName,
    todayMenu.breakfast,
    todayMenu.lunch,
    todayMenu.dinner,
  ]);

  const handleSaveProfile = async (data: {
    id: string;
    name: string;
    area: string;
    ownerName: string;
    beds: number;
    profile: PgProfileDetails;
  }) => {
    await mutateStore("complete_profile", data);
    setOwnerTab("overview");
  };
  const activePgInitials = matchedPg?.name
    ? matchedPg.name
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || "")
        .join("")
    : "PG";

  if (!authChecked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">
        Verifying PG Owner session...
      </div>
    );
  }

  const accountStatus = matchedPg?.status;
  if (
    accountStatus === "paused" ||
    accountStatus === "rejected" ||
    (accountStatus === "pending" && matchedPg?.profileCompleted)
  ) {
    const title =
      accountStatus === "paused"
        ? "Admin has paused your activities"
        : accountStatus === "pending"
          ? "Pending Admin Approval"
          : "Account Not Approved";
    const desc =
      accountStatus === "paused"
        ? "Your PG account and WhatsApp bot have been paused by the administrator. Kindly contact Qwintech Devs to resume your services."
        : accountStatus === "pending"
          ? "Thank you for registering! Once your subscription payment is verified by the admin, your PG dashboard and WhatsApp bot will be activated."
          : "Your PG registration was not approved. Kindly contact Qwintech Devs for assistance.";

    return (
      <div className="flex min-h-dvh flex-col justify-between bg-background p-3.5 text-foreground sm:p-6">
        <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center py-4">
          <div className="overflow-hidden rounded-[26px] border border-border/70 bg-card p-6 shadow-[var(--fy-shadow)] sm:p-7">
            <div className="flex items-center justify-between gap-2 pb-5">
              <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-foreground">
                {activePgName}
              </span>
              <span className="rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                {accountStatus === "paused"
                  ? "Paused"
                  : accountStatus === "pending"
                    ? "Pending Approval"
                    : "Not Approved"}
              </span>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-amber-500/12 text-amber-600">
                <Lock className="h-6 w-6" />
              </div>
              <h1 className="text-[22px] font-semibold leading-snug tracking-[-0.02em] sm:text-2xl">
                {title}
              </h1>
              <p className="mt-2 max-w-[38ch] text-[13px] leading-relaxed text-muted-foreground">
                {desc}
              </p>
            </div>

            <div className="mt-6 rounded-2xl bg-muted/60 p-4 text-center">
              <p className="text-xs font-semibold text-foreground">
                Qwintech Devs · Asodia Kushal
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Contact administrator to activate or resume your PG
              </p>
              <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <a
                  href="tel:+919978217711"
                  className="fy-primary inline-flex h-10 w-full items-center justify-center rounded-full px-3 text-xs font-semibold"
                >
                  Call +91 9978217711
                </a>
                <a
                  href="mailto:kushalasho39@gmail.com"
                  className="inline-flex h-10 w-full items-center justify-center truncate rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  kushalasho39@gmail.com
                </a>
              </div>
            </div>

            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/owner-auth", { method: "DELETE" });
                  try {
                    localStorage.removeItem("qwinbot_logged_in_phone");
                  } catch {
                    // ignore
                  }
                  router.push("/login");
                }}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <LogOut className="h-3.5 w-3.5" />
                Switch Account
              </button>
            </div>
          </div>
        </div>
        <div className="mx-auto w-full max-w-4xl">
          <QwintechFooter />
        </div>
        {accountStatus === "pending" && (
          <PwaInstallPrompt triggerOnApproval />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto flex min-h-dvh w-full max-w-[100rem] gap-[14px] p-2.5 sm:p-[14px] lg:h-dvh lg:min-h-0 lg:overflow-hidden">
        {/* Fernly Floating Rounded Sidebar */}
        <aside className="fy-scroll hidden h-full w-[228px] shrink-0 flex-col overflow-y-auto rounded-[26px] bg-muted pb-[18px] pt-[22px] lg:flex xl:w-[252px]">
          <div className="px-6">
            <QwinBotLogo size="sm" />
          </div>

          <div className="mt-5 flex-1 space-y-4">
            {OWNER_NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="px-7 pb-1.5 text-[11.5px] font-medium uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                  {group.label}
                </p>
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isLockedItem =
                      isProfileLocked &&
                      item.id !== "profile" &&
                      item.id !== "subscription";
                    const isActive = ownerTab === item.id;
                    return (
                      <li key={item.id} className="relative">
                        {isActive && (
                          <motion.span
                            layoutId="qb-nav-rail"
                            className="absolute top-1/2 left-0 h-8 w-[5px] -translate-y-1/2 rounded-r-md bg-[var(--fy-700)]"
                            transition={{
                              type: "spring",
                              bounce: 0,
                              duration: 0.4,
                            }}
                          />
                        )}
                        <button
                          type="button"
                          disabled={isLockedItem}
                          onClick={() => {
                            if (isLockedItem) return;
                            setOwnerTab(item.id);
                          }}
                          className={`flex w-full items-center gap-3 px-7 py-2.5 text-left text-[15px] transition-colors ${
                            isLockedItem
                              ? "cursor-not-allowed text-muted-foreground/45"
                              : isActive
                                ? "cursor-pointer font-semibold text-foreground"
                                : "cursor-pointer text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Icon
                            className={`h-5 w-5 shrink-0 ${
                              isActive ? "text-[var(--fy-mark)]" : ""
                            }`}
                          />
                          {item.label}
                          {isLockedItem && (
                            <Lock className="ml-auto h-3.5 w-3.5 text-muted-foreground/60" />
                          )}
                          {!isLockedItem &&
                            item.id === "billing" &&
                            pendingRentCount > 0 && (
                              <span className="ml-auto rounded-md bg-[var(--fy-950)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#f0f7f2]">
                                {pendingRentCount}
                              </span>
                            )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          {/* Fernly Swirl Bottom Card with PG Switcher */}
          <div className="fy-swirl mx-4 mt-5 shrink-0 space-y-2.5 rounded-[20px] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#eef6f1] text-[#071a10]">
                <Flag className="h-3.5 w-3.5" />
              </span>
              {ownerPgs.length > 1 && (
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-semibold leading-tight text-[#eef6f1]">
                  {ownerPgs.length} PGs
                </span>
              )}
            </div>

            {ownerPgs.length > 1 ? (
              <div className="relative">
                <select
                  value={matchedPg?.id || ""}
                  onChange={(e) => setSelectedPgId(e.target.value)}
                  aria-label="Switch PG building"
                  className="h-9 w-full cursor-pointer appearance-none rounded-xl bg-white/12 pl-3 pr-8 text-[13.5px] font-semibold text-[#eef6f1] outline-none transition-colors hover:bg-white/18 focus-visible:ring-1 focus-visible:ring-white/40"
                >
                  {ownerPgs.map((c) => (
                    <option key={c.id} value={c.id} className="text-slate-900">
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[#d7ece0]" />
              </div>
            ) : (
              <p className="truncate text-[17px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#eef6f1]">
                {activePgName}
              </p>
            )}

            <p className="text-[11.5px] leading-tight text-[#b9d4c3]">
              {pgTenants.length} active tenants · Cutoff 6 PM
            </p>

            <button
              type="button"
              onClick={async () => {
                await fetch("/api/owner-auth", { method: "DELETE" });
                try {
                  localStorage.removeItem("qwinbot_logged_in_phone");
                } catch {
                  // ignore
                }
                router.push("/login");
              }}
              className="flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--fy-800)] px-3 text-xs font-semibold text-[#eef6f1] transition-colors hover:bg-[var(--fy-700)]"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>Switch Account</span>
            </button>
          </div>
        </aside>

        {/* Right Column: Floating Header + Floating Main Board */}
        <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:gap-[14px] lg:min-h-0">
          {/* Floating Rounded Top Header (Clean on Mobile & Desktop) */}
          <header className="flex flex-col gap-2.5 rounded-[22px] bg-muted p-3 sm:flex-row sm:items-center sm:gap-3 sm:rounded-[26px] sm:px-4 sm:py-3">
            {/* Row 1 on mobile: Logo + PG Switcher + Theme/Bell */}
            <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start lg:hidden">
              <div className="shrink-0">
                <QwinBotLogo size="sm" />
              </div>

              {ownerPgs.length > 1 && (
                <div className="relative min-w-0 max-w-[135px] flex-1">
                  <select
                    value={matchedPg?.id || ""}
                    onChange={(e) => setSelectedPgId(e.target.value)}
                    aria-label="Switch PG"
                    className="h-9 w-full appearance-none truncate rounded-full border border-border bg-card pr-7 pl-3 text-xs font-semibold text-foreground outline-none"
                  >
                    {ownerPgs.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                </div>
              )}

              {/* Mobile-only Theme */}
              <div className="flex items-center gap-1.5 sm:hidden">
                <button
                  type="button"
                  onClick={() => setDarkMode((prev) => !prev)}
                  aria-label="Toggle theme"
                  className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-card text-foreground"
                >
                  {darkMode ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Search Bar (Full width on mobile Row 2, inline on sm+) */}
            <div className="relative w-full sm:max-w-[300px] sm:flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-foreground" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tenants, rooms..."
                className="h-10 w-full rounded-full bg-card pl-10 pr-4 text-sm text-foreground outline-none placeholder:text-[var(--fy-faint)] focus-visible:shadow-[0_0_0_2px_var(--fy-600)] sm:h-11"
              />
            </div>

            {/* Desktop Theme + Profile */}
            <div className="ml-auto hidden items-center gap-2 sm:flex sm:gap-3">
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                aria-label="Toggle theme"
                className="grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-card text-foreground transition-transform hover:-translate-y-0.5"
              >
                {darkMode ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>

              <div className="flex items-center gap-2.5 rounded-full py-0.5 pr-1">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#f4c9b4] text-xs font-semibold text-[#131a15]">
                  {activePgInitials}
                </span>
                <div className="hidden leading-tight xl:block">
                  <p className="max-w-[140px] truncate text-sm font-medium">
                    {activePgName}
                  </p>
                  <p className="max-w-[140px] truncate text-xs text-muted-foreground">
                    {activePgArea}
                  </p>
                </div>
              </div>
            </div>
          </header>

          {/* Floating Rounded Main Board */}
          <main className="fy-scroll min-w-0 flex-1 rounded-[22px] bg-muted px-3 pb-24 pt-5 sm:rounded-[26px] sm:px-6 lg:min-h-0 lg:overflow-y-auto lg:pb-6">
            {showWaWelcomeDeliveredBanner && matchedPg && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/12 px-4 py-3 text-xs font-medium text-[var(--fy-text)]">
                <span>
                  Your welcome message &amp; 4-digit login code have been delivered on WhatsApp!
                </span>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      localStorage.setItem(
                        `qwinbot_wa_welcome_ack_${matchedPg.id}`,
                        "1"
                      );
                    } catch {
                      // ignore
                    }
                    setWaWelcomeAckIds((prev) =>
                      prev.includes(matchedPg.id)
                        ? prev
                        : [...prev, matchedPg.id]
                    );
                  }}
                  className="shrink-0 cursor-pointer font-semibold text-[#047857] underline"
                >
                  Dismiss
                </button>
              </div>
            )}
            <AnimatePresence mode="wait">
              <motion.div
                key={ownerTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                {ownerTab === "overview" && (
                      <OverviewView
                        tenants={pgTenants}
                        rooms={pgRooms}
                        todayMenu={todayMenu}
                        onSimulateResponse={handleSimulateResponse}
                        onNavigate={(tab) => setOwnerTab(tab)}
                      />
                    )}
                    {ownerTab === "menu" && (
                      <MenuView
                        weeklyMenu={activeWeeklyMenu}
                        quickDishes={quickDishes}
                        mealTimings={mealTimings}
                        pgName={activePgName}
                        dinnerCutoff={matchedPg?.profile?.dinnerCutoff || "18:00"}
                        menuMessageTemplate={
                          matchedPg?.profile?.menuMessageTemplate
                        }
                        ownerPhone={matchedPg?.ownerPhone}
                        onUpdateMenu={handleUpdateMenu}
                        onAddQuickDish={handleAddQuickDish}
                        onRemoveQuickDish={handleRemoveQuickDish}
                        onUpdateMealTiming={handleUpdateMealTiming}
                      />
                    )}
                    {ownerTab === "chef" && (
                      <ChefView
                        pgName={activePgName}
                        ownerPhone={matchedPg?.ownerPhone}
                        tenants={pgTenants}
                        todayMenu={todayMenu}
                        chefs={pgChefs}
                        staff={pgStaff}
                        isStarterPlan={isStarterPlan}
                        chefAutoSend={chefAutoSend}
                        chefCutoffTime={chefCutoffTime}
                        chefMessageTemplate={chefMessageTemplate}
                        onAddChef={handleAddChef}
                        onToggleChef={handleToggleChef}
                        onDeleteChef={handleDeleteChef}
                        onAddStaff={(member) =>
                          mutateStore("add_staff", {
                            ...member,
                            pgId: matchedPg?.id,
                          })
                        }
                        onToggleStaff={(id) =>
                          mutateStore("toggle_staff", { id })
                        }
                        onDeleteStaff={(id) =>
                          mutateStore("delete_staff", { id })
                        }
                        onSaveChefSettings={handleSaveChefSettings}
                      />
                    )}
                    {ownerTab === "rooms" && (
                      <RoomsView
                        rooms={pgRooms}
                        tenants={pgTenants}
                        pgName={activePgName}
                        rentDueDay={matchedPg?.profile?.rentDueDay ?? 8}
                        isStarterPlan={isStarterPlan}
                        onAddRoom={handleAddRoom}
                        onEditRoom={handleEditRoom}
                        onAddTenant={handleAddTenant}
                        onUpdateTenant={handleUpdateTenant}
                        onRemoveTenant={handleRemoveTenant}
                        onImportCsv={async (rows: CsvImportRow[]) => {
                          const res = await fetch("/api/store", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              action: "import_rooms_csv",
                              pgId: matchedPg?.id,
                              rows,
                            }),
                          });
                          const data = await res.json();
                          if (!res.ok) {
                            throw new Error(data.error || "Import failed");
                          }
                          if (data.db) applyDb(data.db);
                          return {
                            roomsAdded: Number(data.roomsAdded) || 0,
                            tenantsAdded: Number(data.tenantsAdded) || 0,
                            skipped: Number(data.skipped) || 0,
                          };
                        }}
                      />
                    )}
                    {ownerTab === "tenants" && (
                      <TenantsView
                        pgId={matchedPg?.id}
                        pgName={activePgName}
                        rentDueDay={matchedPg?.profile?.rentDueDay ?? 8}
                        elecRate={matchedPg?.profile?.elecRate ?? 8}
                        guestPlateRate={
                          matchedPg?.profile?.guestPlateRate ?? 80
                        }
                        ownerPhone={matchedPg?.ownerPhone}
                        pgOwnerName={matchedPg?.ownerName}
                        pgArea={matchedPg?.area}
                        pgOwnerSignature={
                          matchedPg?.profile?.ownerSignatureDataUrl
                        }
                        rooms={pgRooms}
                        tenants={filteredTenants}
                        paymentHistory={pgPaymentHistory}
                        onUpdateTenant={async (payload) => {
                          await mutateStore("update_tenant", payload);
                        }}
                        onUpdatePoliceVerification={async (payload) => {
                          await mutateStore("update_police_verification", payload);
                        }}
                      />
                    )}
                    {ownerTab === "billing" && (
                      <BillingView
                        pgId={matchedPg?.id}
                        rooms={pgRooms}
                        tenants={pgTenants}
                        paymentHistory={pgPaymentHistory}
                        paymentProofs={pgPaymentProofs}
                        pgName={activePgName}
                        rentDueDay={matchedPg?.profile?.rentDueDay ?? 8}
                        lateFeeEnabled={
                          matchedPg?.profile?.lateFeeEnabled !== false
                        }
                        lateFeePerDay={matchedPg?.profile?.lateFeePerDay ?? 100}
                        lateFeeGraceDays={
                          matchedPg?.profile?.lateFeeGraceDays ?? 0
                        }
                        rentReminderEnabled={
                          matchedPg?.profile?.rentReminderEnabled !== false
                        }
                        elecRate={matchedPg?.profile?.elecRate ?? 8}
                        guestPlateRate={
                          matchedPg?.profile?.guestPlateRate ?? 80
                        }
                        upiId={matchedPg?.profile?.upiId}
                        upiQrDataUrl={matchedPg?.profile?.upiQrDataUrl}
                        billMessageTemplate={
                          matchedPg?.profile?.billMessageTemplate
                        }
                        ownerPhone={matchedPg?.ownerPhone}
                        onUpdateMeter={handleUpdateMeter}
                        onSendBill={handleSendBill}
                        onSendRoomBills={handleSendRoomBills}
                        onSendAllBills={handleSendAllBills}
                        onTogglePaid={handleTogglePaid}
                        onReviewProof={handleReviewProof}
                      />
                    )}
                    {ownerTab === "complaints" && (
                      <ComplaintsView
                        pgId={matchedPg?.id || ""}
                        pgName={activePgName}
                        complaints={pgComplaints}
                        staff={pgStaff}
                        isStarterPlan={isStarterPlan}
                        onUpdateStatus={(id, status, assignment) =>
                          mutateStore("update_complaint_status", {
                            id,
                            status,
                            ...(assignment || {}),
                          })
                        }
                        onDelete={(id) =>
                          mutateStore("delete_complaint", { id })
                        }
                      />
                    )}
                    {ownerTab === "bot" && (
                      <BotView
                        pgId={matchedPg?.id}
                        ownerPhone={matchedPg?.ownerPhone}
                        isStarterPlan={isStarterPlan}
                      />
                    )}
                    {ownerTab === "subscription" && (
                      <OwnerSubscriptionView
                        pg={matchedPg}
                        ownerPgs={ownerPgs}
                        isStarterPlan={isStarterPlan}
                        plans={plans}
                        requests={subscriptionRequests}
                        adminPaymentSettings={adminPaymentSettings}
                        onRequestPlan={async (payload) => {
                          await mutateStore("request_subscription", payload);
                        }}
                      />
                    )}
                    {ownerTab === "profile" && (
                      <ProfileView
                        pg={matchedPg}
                        isLocked={isProfileLocked}
                        isStarterPlan={isStarterPlan}
                        onSaveProfile={handleSaveProfile}
                      />
                    )}
                    {ownerTab === "contact" && (
                      <div className="space-y-4">
                        <div className="rounded-[22px] border border-border/70 bg-card p-5 shadow-[var(--fy-shadow)]">
                          <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-4">
                            <QwinBotLogo size="sm" />
                            <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                              Qwintech Devs
                            </span>
                          </div>

                          <div className="mt-4 space-y-1">
                            <p className="text-xs font-medium text-muted-foreground">
                              Founder &amp; Support Lead
                            </p>
                            <p className="text-base font-semibold text-foreground">
                              Asodia Kushal
                            </p>
                          </div>

                          <div className="mt-5 space-y-2.5">
                            <a
                              href="https://wa.me/919978217711"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between rounded-2xl bg-[var(--fy-600)] px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95"
                            >
                              <span className="inline-flex items-center gap-2.5">
                                <MessageCircle className="h-4 w-4 shrink-0" />
                                Chat on WhatsApp
                              </span>
                              <span className="text-xs opacity-85">Fastest</span>
                            </a>

                            <a
                              href="tel:+919978217711"
                              className="flex items-center justify-between rounded-2xl border border-border bg-muted/40 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                            >
                              <span className="inline-flex items-center gap-2.5">
                                <Phone className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
                                +91 9978217711
                              </span>
                              <span className="text-xs text-muted-foreground">Call</span>
                            </a>

                            <a
                              href="mailto:kushalasho39@gmail.com"
                              className="flex items-center justify-between rounded-2xl border border-border bg-muted/40 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                            >
                              <span className="inline-flex items-center gap-2.5 truncate">
                                <Mail className="h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
                                <span className="truncate">kushalasho39@gmail.com</span>
                              </span>
                              <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                                Email
                              </span>
                            </a>
                          </div>
                        </div>
                      </div>
                    )}
              </motion.div>
            </AnimatePresence>
            <div className="hidden sm:block">
              <QwintechFooter />
            </div>
          </main>
        </div>
      </div>

      {/* Mobile "More" Sheet (Weekly Menu, WhatsApp Bot, PG Profile) */}
      <AnimatePresence>
        {moreSheetOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.button
              type="button"
              aria-label="Close menu"
              onClick={() => setMoreSheetOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/35 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              className="fixed inset-x-4 bottom-20 z-10 mx-auto max-w-[340px] rounded-[22px] bg-card p-3 shadow-[var(--fy-pop)]"
            >
              <div className="flex items-center justify-between px-2 pb-2 pt-1">
                <span className="text-sm font-semibold">More</span>
                <button
                  type="button"
                  onClick={() => setMoreSheetOpen(false)}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-1">
                {[
                  {
                    id: "menu" as OwnerTabId,
                    label: "Weekly Menu",
                    icon: CalendarDays,
                    disabled: isProfileLocked,
                  },
                  {
                    id: "chef" as OwnerTabId,
                    label: "Chef & Staff",
                    icon: ChefHat,
                    disabled: isProfileLocked,
                  },
                  {
                    id: "tenants" as OwnerTabId,
                    label: "Tenants & Receipts",
                    icon: Users,
                    disabled: isProfileLocked,
                  },
                  {
                    id: "complaints" as OwnerTabId,
                    label: "Complaints",
                    icon: MessageSquareWarning,
                    disabled: isProfileLocked,
                  },
                  {
                    id: "bot" as OwnerTabId,
                    label: "WhatsApp Bot",
                    icon: Bot,
                    disabled: isProfileLocked,
                  },
                  {
                    id: "subscription" as OwnerTabId,
                    label: "Subscription & Plans",
                    icon: CreditCard,
                    disabled: false,
                  },
                  {
                    id: "profile" as OwnerTabId,
                    label: "PG Profile",
                    icon: UserRound,
                    disabled: false,
                  },
                  {
                    id: "contact" as OwnerTabId,
                    label: "Contact Us",
                    icon: Headphones,
                    disabled: false,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = ownerTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={item.disabled}
                      onClick={() => {
                        if (item.disabled) return;
                        setOwnerTab(item.id);
                        setMoreSheetOpen(false);
                      }}
                      className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors ${
                        item.disabled
                          ? "cursor-not-allowed text-muted-foreground/45"
                          : isActive
                            ? "bg-[var(--fy-soft)] font-semibold text-[var(--fy-text)]"
                            : "cursor-pointer text-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                      {item.disabled && (
                        <Lock className="ml-auto h-3.5 w-3.5 text-muted-foreground/60" />
                      )}
                    </button>
                  );
                })}
                <div className="mt-1 border-t border-border/70 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      setMoreSheetOpen(false);
                      await fetch("/api/owner-auth", { method: "DELETE" });
                      try {
                        localStorage.removeItem("qwinbot_logged_in_phone");
                      } catch {
                        // ignore
                      }
                      router.push("/login");
                    }}
                    className="flex h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10"
                  >
                    <LogOut className="h-4 w-4 shrink-0" />
                    Sign Out / Switch Account
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Floating Expanding Icon Nav Bar (Clean 4 Tabs: Home, Rooms, Billing, More) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 lg:hidden"
      >
        <ExpandingIconTabs
          ariaLabel="Mobile navigation"
          activeId={
            [
              "menu",
              "chef",
              "tenants",
              "complaints",
              "bot",
              "subscription",
              "profile",
              "contact",
            ].includes(ownerTab)
              ? "more"
              : ownerTab
          }
          onSelect={(id) => {
            if (id === "more") {
              setMoreSheetOpen((prev) => !prev);
            } else {
              setMoreSheetOpen(false);
              setOwnerTab(id as OwnerTabId);
            }
          }}
          items={
            [
              {
                id: "overview",
                label: "Home",
                icon: LayoutDashboard,
                disabled: isProfileLocked,
              },
              {
                id: "rooms",
                label: "Rooms",
                icon: BedDouble,
                disabled: isProfileLocked,
              },
              {
                id: "billing",
                label: "Billing",
                icon: IndianRupee,
                disabled: isProfileLocked,
              },
              { separator: true },
              {
                id: "more",
                label: "More",
                icon: Ellipsis,
                disabled: false,
              },
            ] as ExpandingTabItem[]
          }
        />
      </nav>
      <PwaInstallPrompt />
    </div>
  );
}
