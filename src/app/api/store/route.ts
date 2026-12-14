import { NextResponse } from "next/server";
import {
  DEFAULT_PLANS,
  readDb,
  writeDb,
  type ChefMember,
  type StaffMember,
  type SubscriptionPlan,
} from "@/lib/db";
import type { MealResponseStatus, MealType } from "@/lib/mock-data";
import type { PgClient, PgProfileDetails } from "@/lib/admin-mock-data";

export async function GET() {
  const db = readDb();
  return NextResponse.json(db);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const db = readDb();
    const { action } = body as { action: string };

    if (action === "check_pg_phone") {
      const target10 = String(body.phone || "")
        .replace(/\D/g, "")
        .slice(-10);
      const exists =
        target10.length === 10 &&
        db.pgClients.some(
          (c) => String(c.ownerPhone || "").replace(/\D/g, "").slice(-10) === target10
        );
      return NextResponse.json({ exists });
    }

    if (action === "onboard_pg") {
      const client = body.client as Omit<PgClient, "id" | "joinedAt">;
      const target10 = String(client.ownerPhone || "")
        .replace(/\D/g, "")
        .slice(-10);
      if (
        target10.length === 10 &&
        db.pgClients.some(
          (c) => String(c.ownerPhone || "").replace(/\D/g, "").slice(-10) === target10
        )
      ) {
        return NextResponse.json(
          {
            ok: false,
            duplicate: true,
            error: "Number already exists. Please register with a new number.",
          },
          { status: 409 }
        );
      }
      const generatedPasscode =
        client.passcode?.trim() ||
        String(Math.floor(1000 + Math.random() * 9000));
      const now = new Date();
      const trialDays = client.status === "active" ? 30 : 7;
      const expiresAt = new Date(
        now.getTime() + trialDays * 24 * 60 * 60 * 1000
      );
      const created: PgClient = {
        ...client,
        passcode: generatedPasscode,
        id: `pg${Date.now()}`,
        joinedAt: now.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        planStartedAt: client.planStartedAt || now.toISOString(),
        planExpiresAt: client.planExpiresAt || expiresAt.toISOString(),
      };
      db.pgClients.unshift(created);
      writeDb(db);
      return NextResponse.json({ ok: true, client: created, db });
    }

    if (action === "complete_profile") {
      const { id, name, area, ownerName, beds, profile } = body as {
        id: string;
        name: string;
        area: string;
        ownerName: string;
        beds: number;
        profile: PgProfileDetails;
      };
      db.pgClients = db.pgClients.map((c) =>
        c.id === id
          ? {
              ...c,
              name: name.trim() || c.name,
              area: area.trim() || c.area,
              ownerName: ownerName.trim() || c.ownerName,
              beds: Number(beds) || c.beds,
              profileCompleted: true,
              profile,
            }
          : c
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "delete_pg") {
      const { id } = body as { id: string };
      db.pgClients = db.pgClients.filter((c) => c.id !== id);
      db.rooms = db.rooms.filter((r) => r.pgId !== id);
      db.tenants = db.tenants.filter((t) => t.pgId !== id);
      db.complaints = db.complaints.filter((c) => c.pgId !== id);
      db.subscriptionRequests = db.subscriptionRequests.filter(
        (r) => r.pgId !== id
      );
      if (db.pgMenus && db.pgMenus[id]) {
        delete db.pgMenus[id];
      }
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "toggle_pg_bot") {
      const { id } = body as { id: string };
      db.pgClients = db.pgClients.map((c) =>
        c.id === id
          ? {
              ...c,
              botOnline: !c.botOnline,
              status: !c.botOnline
                ? c.monthlyFee > 0
                  ? "active"
                  : "trial"
                : "paused",
            }
          : c
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "add_room") {
      const { pgId, number, floor, type, totalBeds, rentPerBed, prevMeter } =
        body as {
          pgId?: string;
          number: string;
          floor: string;
          type: "AC" | "Non-AC";
          totalBeds: number;
          rentPerBed: number;
          prevMeter: number;
        };
      db.rooms.push({
        id: `r${Date.now()}`,
        pgId: pgId || db.pgClients[0]?.id,
        number: number.trim(),
        floor: (floor || "").trim(),
        type: type === "AC" ? "AC" : "Non-AC",
        totalBeds: Number(totalBeds) || 2,
        rentPerBed: Number(rentPerBed) || 7000,
        prevMeter: Number(prevMeter) || 0,
        currMeter: Number(prevMeter) || 0,
      });
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "edit_room") {
      const { id, number, floor, type, totalBeds, rentPerBed } = body as {
        id: string;
        number: string;
        floor: string;
        type: "AC" | "Non-AC";
        totalBeds: number;
        rentPerBed: number;
      };
      const occupied = db.tenants.filter((t) => t.roomId === id).length;
      const nextBeds = Math.max(occupied, Number(totalBeds) || 1);
      db.rooms = db.rooms.map((r) =>
        r.id === id
          ? {
              ...r,
              number: number.trim() || r.number,
              floor: floor.trim(),
              type: type === "AC" ? "AC" : "Non-AC",
              totalBeds: nextBeds,
              rentPerBed: Number(rentPerBed) || r.rentPerBed,
            }
          : r
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "add_tenant") {
      const {
        name,
        phone,
        roomId,
        address,
        aadhar,
        fatherPhone,
        emergencyPhone,
        occupation,
        depositAmount,
        depositDate,
        signatureDataUrl,
      } = body as {
        name: string;
        phone: string;
        roomId: string;
        address?: string;
        aadhar?: string;
        fatherPhone?: string;
        emergencyPhone?: string;
        occupation?: string;
        depositAmount?: number;
        depositDate?: string;
        signatureDataUrl?: string;
      };
      const room = db.rooms.find((r) => r.id === roomId);
      if (!room) {
        return NextResponse.json({ error: "Room not found" }, { status: 404 });
      }
      const existingInRoom = db.tenants.filter((t) => t.roomId === roomId).length;
      if (existingInRoom >= room.totalBeds) {
        return NextResponse.json(
          { error: `Room ${room.number} is already full. Edit room to add more beds.` },
          { status: 400 }
        );
      }
      const bedLetter = String.fromCharCode(65 + existingInRoom);
      db.tenants.push({
        id: `t${Date.now()}`,
        pgId: room.pgId || (body.pgId as string | undefined) || db.pgClients[0]?.id,
        name: name.trim(),
        phone: phone.trim(),
        roomId: room.id,
        roomNumber: room.number,
        bedLabel: `Bed ${bedLetter}`,
        monthlyRent: room.rentPerBed,
        address: address?.trim() || "",
        aadhar: aadhar?.trim() || "",
        fatherPhone: fatherPhone?.trim() || "",
        emergencyPhone: emergencyPhone?.trim() || "",
        occupation: occupation?.trim() || "",
        depositAmount: Number(depositAmount) || 0,
        depositDate: depositDate || "",
        signatureDataUrl: signatureDataUrl || "",
        breakfast: "pending",
        lunch: "pending",
        dinner: "pending",
        guestPlates: 0,
        lastReplyAt: "Not yet",
        billStatus: "pending",
      });
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "update_tenant") {
      const {
        id,
        name,
        phone,
        monthlyRent,
        address,
        aadhar,
        fatherPhone,
        emergencyPhone,
        occupation,
        depositAmount,
        depositDate,
        signatureDataUrl,
      } = body as {
        id: string;
        name: string;
        phone: string;
        monthlyRent?: number;
        address?: string;
        aadhar?: string;
        fatherPhone?: string;
        emergencyPhone?: string;
        occupation?: string;
        depositAmount?: number;
        depositDate?: string;
        signatureDataUrl?: string;
      };
      db.tenants = db.tenants.map((t) =>
        t.id === id
          ? {
              ...t,
              name: name.trim() || t.name,
              phone: phone.trim() || t.phone,
              monthlyRent:
                monthlyRent !== undefined
                  ? Number(monthlyRent) || t.monthlyRent
                  : t.monthlyRent,
              address: address?.trim() ?? t.address,
              aadhar: aadhar?.trim() ?? t.aadhar,
              fatherPhone: fatherPhone?.trim() ?? t.fatherPhone,
              emergencyPhone: emergencyPhone?.trim() ?? t.emergencyPhone,
              occupation: occupation?.trim() ?? t.occupation,
              depositAmount:
                depositAmount !== undefined
                  ? Number(depositAmount) || 0
                  : t.depositAmount,
              depositDate: depositDate ?? t.depositDate,
              signatureDataUrl: signatureDataUrl || t.signatureDataUrl,
            }
          : t
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "remove_tenant") {
      const { tenantId } = body as { tenantId: string };
      db.tenants = db.tenants.filter((t) => t.id !== tenantId);
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "update_menu") {
      const { pgId, day, meal, value } = body as {
        pgId?: string;
        day: string;
        meal: MealType;
        value: string;
      };
      const mealKey = meal.toLowerCase() as "breakfast" | "lunch" | "dinner";
      const targetPgId = pgId || db.pgClients[0]?.id;
      if (targetPgId) {
        if (!db.pgMenus) db.pgMenus = {};
        const base =
          db.pgMenus[targetPgId] && db.pgMenus[targetPgId].length === 7
            ? db.pgMenus[targetPgId]
            : structuredClone(db.weeklyMenu);
        db.pgMenus[targetPgId] = base.map((m) =>
          m.day === day ? { ...m, [mealKey]: value } : m
        );
      }
      if (!pgId || pgId === db.pgClients[0]?.id) {
        db.weeklyMenu = db.weeklyMenu.map((m) =>
          m.day === day ? { ...m, [mealKey]: value } : m
        );
      }
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "add_quick_dish") {
      const { meal, dish } = body as { meal: MealType; dish: string };
      const clean = dish.trim();
      if (clean && !db.quickDishes[meal].includes(clean)) {
        db.quickDishes[meal].push(clean);
        writeDb(db);
      }
      return NextResponse.json({ ok: true, db });
    }

    if (action === "remove_quick_dish") {
      const { meal, dish } = body as { meal: MealType; dish: string };
      db.quickDishes[meal] = db.quickDishes[meal].filter((d) => d !== dish);
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "update_meal_timing") {
      const { meal, enabled, time } = body as {
        meal: MealType;
        enabled: boolean;
        time: string;
      };
      db.mealTimings[meal] = { enabled, time };
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "update_meter") {
      const { roomId, prevMeter, currMeter } = body as {
        roomId: string;
        prevMeter?: number;
        currMeter: number;
      };
      db.rooms = db.rooms.map((r) =>
        r.id === roomId
          ? {
              ...r,
              prevMeter:
                prevMeter !== undefined ? Number(prevMeter) || 0 : r.prevMeter,
              currMeter: Number(currMeter) || 0,
            }
          : r
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "mark_paid") {
      const { tenantId, elecRate = 8, guestPlateRate = 80 } = body as {
        tenantId: string;
        elecRate?: number;
        guestPlateRate?: number;
      };
      const target = db.tenants.find((t) => t.id === tenantId);
      if (!target) {
        return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
      }
      const nextStatus = target.billStatus === "paid" ? "pending" : "paid";
      db.tenants = db.tenants.map((t) =>
        t.id === tenantId ? { ...t, billStatus: nextStatus } : t
      );

      const now = new Date();
      const monthLabel = now.toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      });

      if (nextStatus === "paid") {
        const room = db.rooms.find((r) => r.id === target.roomId);
        const occupants = Math.max(
          1,
          db.tenants.filter((t) => t.roomId === target.roomId).length
        );
        const units = room
          ? Math.max(0, room.currMeter - room.prevMeter)
          : 0;
        const elecAmount = Math.round((units * elecRate) / occupants);
        const guestAmount = target.guestPlates * guestPlateRate;
        const totalAmount = target.monthlyRent + elecAmount + guestAmount;
        const paidAtDisplay = now.toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });

        db.paymentHistory.unshift({
          id: `pay${Date.now()}`,
          pgId: target.pgId || db.pgClients[0]?.id,
          tenantId: target.id,
          tenantName: target.name,
          roomNumber: target.roomNumber,
          monthLabel,
          rentAmount: target.monthlyRent,
          elecAmount,
          guestAmount,
          totalAmount,
          paidAtDisplay,
        });
      } else {
        // Undo latest payment for this tenant in current month
        const idx = db.paymentHistory.findIndex(
          (p) => p.tenantId === tenantId && p.monthLabel === monthLabel
        );
        if (idx >= 0) {
          db.paymentHistory.splice(idx, 1);
        }
      }

      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "send_bill") {
      const { tenantId } = body as { tenantId: string };
      db.tenants = db.tenants.map((t) =>
        t.id === tenantId ? { ...t, billStatus: "sent" } : t
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "send_all_bills") {
      db.tenants = db.tenants.map((t) =>
        t.billStatus === "pending" ? { ...t, billStatus: "sent" } : t
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "simulate_response") {
      const { tenantId, meal, status, addGuest } = body as {
        tenantId: string;
        meal: MealType;
        status: MealResponseStatus;
        addGuest?: boolean;
      };
      const mealKey = meal.toLowerCase() as "breakfast" | "lunch" | "dinner";
      db.tenants = db.tenants.map((t) =>
        t.id === tenantId
          ? {
              ...t,
              [mealKey]: status,
              guestPlates: addGuest ? t.guestPlates + 1 : t.guestPlates,
              lastReplyAt: "Just now",
            }
          : t
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "add_chef") {
      const { pgId, name, phone, role } = body as {
        pgId?: string;
        name: string;
        phone: string;
        role?: ChefMember["role"];
      };
      const chef: ChefMember = {
        id: `chef${Date.now()}`,
        pgId: pgId || db.pgClients[0]?.id,
        name: String(name || "").trim(),
        phone: String(phone || "").trim(),
        role: role || "All Meals",
        active: true,
      };
      db.chefs.push(chef);
      writeDb(db);
      return NextResponse.json({ ok: true, chef, db });
    }

    if (action === "toggle_chef") {
      const { id } = body as { id: string };
      db.chefs = db.chefs.map((c) =>
        c.id === id ? { ...c, active: !c.active } : c
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "delete_chef") {
      const { id } = body as { id: string };
      db.chefs = db.chefs.filter((c) => c.id !== id);
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "add_staff") {
      const { pgId, name, phone, role } = body as {
        pgId?: string;
        name: string;
        phone: string;
        role?: StaffMember["role"];
      };
      const member: StaffMember = {
        id: `staff${Date.now()}`,
        pgId: pgId || db.pgClients[0]?.id,
        name: String(name || "").trim(),
        phone: String(phone || "").trim(),
        role: role || "Cleaning",
        active: true,
      };
      db.staff.push(member);
      writeDb(db);
      return NextResponse.json({ ok: true, staff: member, db });
    }

    if (action === "toggle_staff") {
      const { id } = body as { id: string };
      db.staff = db.staff.map((s) =>
        s.id === id ? { ...s, active: !s.active } : s
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "delete_staff") {
      const { id } = body as { id: string };
      db.staff = db.staff.filter((s) => s.id !== id);
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "update_chef_settings") {
      const { chefAutoSend, chefCutoffTime, chefMessageTemplate } = body as {
        chefAutoSend?: boolean;
        chefCutoffTime?: string;
        chefMessageTemplate?: string;
      };
      if (typeof chefAutoSend === "boolean") db.chefAutoSend = chefAutoSend;
      if (typeof chefCutoffTime === "string" && chefCutoffTime) {
        db.chefCutoffTime = chefCutoffTime;
      }
      if (typeof chefMessageTemplate === "string") {
        db.chefMessageTemplate = chefMessageTemplate;
      }
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "set_pg_status") {
      const { id, status } = body as {
        id: string;
        status: "active" | "trial" | "pending" | "paused" | "rejected";
      };
      db.pgClients = db.pgClients.map((c) =>
        c.id === id
          ? {
              ...c,
              status,
              botOnline: status === "active" || status === "trial",
            }
          : c
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "update_plans") {
      const { plans, reset } = body as {
        plans?: SubscriptionPlan[];
        reset?: boolean;
      };
      db.plans = reset
        ? structuredClone(DEFAULT_PLANS)
        : Array.isArray(plans) && plans.length > 0
          ? plans
          : db.plans;
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "update_admin_payment") {
      const { upiId, payeeName, qrDataUrl } = body as {
        upiId?: string;
        payeeName?: string;
        qrDataUrl?: string;
      };
      db.adminPaymentSettings = {
        upiId: String(upiId || "9978217711@yespop").trim(),
        payeeName: String(payeeName || "Qwintech Devs").trim(),
        qrDataUrl:
          qrDataUrl !== undefined
            ? String(qrDataUrl || "")
            : db.adminPaymentSettings?.qrDataUrl || "",
      };
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "request_subscription") {
      const {
        pgId,
        planId,
        pgCount = 1,
        utrOrNote = "",
        screenshotDataUrl = "",
        screenshotFileName = "",
        newPgPayload,
      } = body as {
        pgId: string;
        planId: string;
        pgCount?: number;
        utrOrNote?: string;
        screenshotDataUrl?: string;
        screenshotFileName?: string;
        newPgPayload?: {
          name: string;
          area: string;
          beds: number;
        };
      };
      const pg = db.pgClients.find((c) => c.id === pgId);
      const plan = db.plans.find((p) => p.id === planId);
      if (!pg || !plan) {
        return NextResponse.json(
          { error: "PG or plan not found" },
          { status: 404 }
        );
      }
      const alreadyPending =
        !newPgPayload &&
        db.subscriptionRequests.some(
          (r) => r.pgId === pgId && !r.newPgPayload && r.status === "pending"
        );
      if (alreadyPending) {
        return NextResponse.json(
          { error: "A subscription request is already pending admin approval." },
          { status: 400 }
        );
      }
      const count = newPgPayload
        ? 1
        : plan.id === "multi-pg"
          ? Math.max(2, Number(pgCount) || 2)
          : 1;
      const amount = plan.priceMonthly * count;
      const reqItem = {
        id: `subreq${Date.now()}`,
        pgId: pg.id,
        pgName: newPgPayload ? `${newPgPayload.name} (New PG)` : pg.name,
        ownerName: pg.ownerName,
        ownerPhone: pg.ownerPhone,
        planId: plan.id,
        planName: plan.name,
        pgCount: count,
        amount,
        utrOrNote: String(utrOrNote || "").trim() || undefined,
        screenshotDataUrl: String(screenshotDataUrl || "").trim() || undefined,
        screenshotFileName:
          String(screenshotFileName || "").trim() || undefined,
        newPgPayload: newPgPayload
          ? {
              name: String(newPgPayload.name || "").trim(),
              area: String(newPgPayload.area || "").trim(),
              beds: Math.max(1, Number(newPgPayload.beds) || 20),
            }
          : undefined,
        status: "pending" as const,
        requestedAt: new Date().toISOString(),
      };
      db.subscriptionRequests.unshift(reqItem);
      writeDb(db);
      return NextResponse.json({ ok: true, request: reqItem, db });
    }

    if (action === "update_complaint_status") {
      const {
        id,
        status,
        assignedStaffId,
        assignedStaffName,
        assignedStaffPhone,
        assignedNote,
      } = body as {
        id: string;
        status: "open" | "in_progress" | "resolved";
        assignedStaffId?: string;
        assignedStaffName?: string;
        assignedStaffPhone?: string;
        assignedNote?: string;
      };
      db.complaints = db.complaints.map((c) =>
        c.id === id
          ? {
              ...c,
              status,
              assignedStaffId:
                assignedStaffId !== undefined
                  ? assignedStaffId
                  : c.assignedStaffId,
              assignedStaffName:
                assignedStaffName !== undefined
                  ? assignedStaffName
                  : c.assignedStaffName,
              assignedStaffPhone:
                assignedStaffPhone !== undefined
                  ? assignedStaffPhone
                  : c.assignedStaffPhone,
              assignedNote:
                assignedNote !== undefined ? assignedNote : c.assignedNote,
              assignedAt:
                status === "in_progress" && assignedStaffName
                  ? new Date().toISOString()
                  : c.assignedAt,
              resolvedAt:
                status === "resolved" ? new Date().toISOString() : undefined,
            }
          : c
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "delete_complaint") {
      const { id } = body as { id: string };
      db.complaints = db.complaints.filter((c) => c.id !== id);
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "simulate_pg_expiry") {
      const { pgId, mode } = body as {
        pgId: string;
        mode: "trial" | "expiring_1d" | "expired";
      };
      const now = new Date();
      const targetExpiry =
        mode === "expired"
          ? new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000)
          : mode === "expiring_1d"
            ? new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000)
            : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      db.pgClients = db.pgClients.map((c) => {
        if (c.id !== pgId) return c;
        if (mode === "trial") {
          return {
            ...c,
            status: "trial",
            plan: "Trial",
            planId: undefined,
            monthlyFee: 0,
            botOnline: true,
            planStartedAt: now.toISOString(),
            planExpiresAt: targetExpiry.toISOString(),
            scheduledPlan: undefined,
            expiryReminderSentFor: undefined,
          };
        }
        return {
          ...c,
          status: mode === "expired" ? "paused" : c.status,
          botOnline: mode !== "expired",
          planExpiresAt: targetExpiry.toISOString(),
          expiryReminderSentFor: undefined,
        };
      });
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "review_subscription_request") {
      const { requestId, decision, reviewNote = "" } = body as {
        requestId: string;
        decision: "approved" | "rejected";
        reviewNote?: string;
      };
      const target = db.subscriptionRequests.find((r) => r.id === requestId);
      if (!target) {
        return NextResponse.json(
          { error: "Subscription request not found" },
          { status: 404 }
        );
      }
      const now = new Date();
      const reviewedAt = now.toISOString();
      db.subscriptionRequests = db.subscriptionRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: decision,
              reviewedAt,
              reviewNote: String(reviewNote || "").trim() || undefined,
            }
          : r
      );

      if (decision === "approved") {
        if (target.newPgPayload) {
          const parentPg = db.pgClients.find((c) => c.id === target.pgId);
          const expiresAt = new Date(
            now.getTime() + 30 * 24 * 60 * 60 * 1000
          ).toISOString();
          const newPg: PgClient = {
            id: `pg${Date.now()}`,
            name: target.newPgPayload.name,
            area: target.newPgPayload.area,
            ownerName: target.ownerName,
            ownerPhone: target.ownerPhone,
            beds: target.newPgPayload.beds,
            planId: target.planId,
            plan: `${target.planName} ₹${target.amount}`,
            monthlyFee: target.amount,
            status: "active",
            botOnline: true,
            groupLinked: parentPg?.groupLinked || "",
            joinedAt: now.toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            }),
            planStartedAt: reviewedAt,
            planExpiresAt: expiresAt,
            passcode: parentPg?.passcode,
            profileCompleted: true,
            profile: parentPg?.profile ? { ...parentPg.profile } : undefined,
          };
          db.pgClients.push(newPg);
        } else {
          const label =
            target.pgCount > 1
              ? `${target.planName} (${target.pgCount} PGs) ₹${target.amount}`
              : `${target.planName} ₹${target.amount}`;

          db.pgClients = db.pgClients.map((c) => {
          if (c.id !== target.pgId) return c;
          let trialEnd = c.planExpiresAt ? new Date(c.planExpiresAt) : null;
          if (!trialEnd || Number.isNaN(trialEnd.getTime())) {
            const joined = new Date(c.joinedAt);
            const base = Number.isNaN(joined.getTime()) ? now : joined;
            trialEnd = new Date(base.getTime() + 7 * 24 * 60 * 60 * 1000);
          }
          const inActiveTrial =
            (c.status === "trial" || c.plan === "Trial") &&
            trialEnd.getTime() > now.getTime();

          if (inActiveTrial) {
            const scheduledExpires = new Date(
              trialEnd.getTime() + 30 * 24 * 60 * 60 * 1000
            ).toISOString();
            return {
              ...c,
              status: "trial",
              botOnline: true,
              planExpiresAt: trialEnd.toISOString(),
              scheduledPlan: {
                planId: target.planId,
                planName: target.planName,
                planLabel: label,
                monthlyFee: target.amount,
                startsAt: trialEnd.toISOString(),
                expiresAt: scheduledExpires,
              },
            };
          }

          const expiresAt = new Date(
            now.getTime() + 30 * 24 * 60 * 60 * 1000
          ).toISOString();
          return {
            ...c,
            status: "active",
            botOnline: true,
            planId: target.planId,
            plan: label,
            monthlyFee: target.amount,
            planStartedAt: reviewedAt,
            planExpiresAt: expiresAt,
            scheduledPlan: undefined,
            expiryReminderSentFor: undefined,
          };
        });
        }
      }

      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "clear_notice") {
      const { tenantId } = body as { tenantId: string };
      db.tenants = db.tenants.map((t) =>
        t.id === tenantId
          ? {
              ...t,
              noticeStatus: "none",
              noticeDate: undefined,
              vacatingDate: undefined,
              noticeReason: undefined,
            }
          : t
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "import_rooms_csv") {
      const { pgId, rows } = body as {
        pgId?: string;
        rows: {
          roomNumber: string;
          floor?: string;
          type?: string;
          totalBeds?: number;
          rentPerBed?: number;
          prevMeter?: number;
          tenantName?: string;
          tenantPhone?: string;
          depositAmount?: number;
          occupation?: string;
        }[];
      };
      if (!Array.isArray(rows) || rows.length === 0) {
        return NextResponse.json(
          { error: "No valid rows found in CSV." },
          { status: 400 }
        );
      }

      let roomsAdded = 0;
      let tenantsAdded = 0;
      let skipped = 0;
      const baseTs = Date.now();
      const targetPgId = pgId || db.pgClients[0]?.id;

      rows.forEach((raw, idx) => {
        const roomNo = String(raw.roomNumber || "").trim();
        if (!roomNo) {
          skipped += 1;
          return;
        }

        let room = db.rooms.find(
          (r) =>
            (!targetPgId || !r.pgId || r.pgId === targetPgId) &&
            r.number.trim().toLowerCase() === roomNo.toLowerCase()
        );

        if (!room) {
          const isNonAc = String(raw.type || "")
            .toLowerCase()
            .includes("non");
          const prevM = Number(raw.prevMeter) || 0;
          room = {
            id: `r${baseTs}_${idx}`,
            pgId: targetPgId,
            number: roomNo,
            floor: String(raw.floor || "").trim(),
            type: isNonAc ? "Non-AC" : "AC",
            totalBeds: Math.max(1, Number(raw.totalBeds) || 2),
            rentPerBed: Math.max(0, Number(raw.rentPerBed) || 7000),
            prevMeter: prevM,
            currMeter: prevM,
          };
          db.rooms.push(room);
          roomsAdded += 1;
        }

        const tName = String(raw.tenantName || "").trim();
        const tPhone = String(raw.tenantPhone || "").trim();
        if (tName && tPhone) {
          const inRoom = db.tenants.filter((t) => t.roomId === room!.id);
          const normPhone = tPhone.replace(/\D/g, "").slice(-10);
          const duplicate = inRoom.some(
            (t) => t.phone.replace(/\D/g, "").slice(-10) === normPhone
          );
          if (duplicate || inRoom.length >= room.totalBeds) {
            skipped += 1;
            return;
          }
          const bedLetter = String.fromCharCode(65 + inRoom.length);
          db.tenants.push({
            id: `t${baseTs}_${idx}`,
            pgId: targetPgId,
            name: tName,
            phone: tPhone,
            roomId: room.id,
            roomNumber: room.number,
            bedLabel: `Bed ${bedLetter}`,
            monthlyRent: room.rentPerBed,
            address: "",
            aadhar: "",
            fatherPhone: "",
            emergencyPhone: "",
            occupation: String(raw.occupation || "").trim(),
            depositAmount: Number(raw.depositAmount) || 0,
            depositDate: "",
            signatureDataUrl: "",
            breakfast: "pending",
            lunch: "pending",
            dinner: "pending",
            guestPlates: 0,
            lastReplyAt: "Not yet",
            billStatus: "pending",
          });
          tenantsAdded += 1;
        }
      });

      writeDb(db);
      return NextResponse.json({
        ok: true,
        roomsAdded,
        tenantsAdded,
        skipped,
        db,
      });
    }

    if (action === "update_police_verification") {
      const { tenantId, status, referenceNumber } = body as {
        tenantId: string;
        status: "pending" | "submitted" | "verified";
        referenceNumber?: string;
      };
      if (
        !tenantId ||
        !["pending", "submitted", "verified"].includes(status)
      ) {
        return NextResponse.json(
          { error: "Valid tenantId and status are required." },
          { status: 400 }
        );
      }
      db.tenants = db.tenants.map((t) =>
        t.id === tenantId
          ? {
              ...t,
              policeVerificationStatus: status,
              policeVerificationRef:
                typeof referenceNumber === "string"
                  ? referenceNumber.trim()
                  : t.policeVerificationRef,
              policeVerificationUpdatedAt: new Date().toISOString(),
            }
          : t
      );
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    if (action === "update_onboarding_template") {
      const template =
        typeof body.template === "string" ? body.template.trim() : "";
      db.onboardingMessageTemplate = template;
      writeDb(db);
      return NextResponse.json({ ok: true, db });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: String((err as Error)?.message || err) },
      { status: 500 }
    );
  }
}
