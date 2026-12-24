import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getTenantMissingFields } from "@/lib/tenant-profile";
import {
  verifyAdminSessionToken,
  verifyOwnerSessionToken,
} from "@/lib/session";

function normalize10(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function getAuthForTenant(
  req: NextRequest,
  db: ReturnType<typeof readDb>,
  tenantPgId?: string
) {
  const isAdmin = verifyAdminSessionToken(
    req.cookies.get("qwinbot_admin_session")?.value
  );
  const ownerPhone10 = verifyOwnerSessionToken(
    req.cookies.get("qwinbot_owner_session")?.value
  );
  const ownedPgIds = new Set(
    ownerPhone10
      ? db.pgClients
          .filter((c) => normalize10(c.ownerPhone) === ownerPhone10)
          .map((c) => c.id)
      : []
  );
  const isOwningOwner = Boolean(
    ownerPhone10 &&
      (tenantPgId ? ownedPgIds.has(tenantPgId) : ownedPgIds.size > 0)
  );
  return {
    isAuthorizedStaff: isAdmin || isOwningOwner,
    isOtherOwner: Boolean(ownerPhone10 && !isAdmin && !isOwningOwner),
  };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ tenantId: string }> }
) {
  const { tenantId } = await context.params;
  const db = readDb();
  const tenant = db.tenants.find((t) => t.id === tenantId);
  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
  }

  const { isAuthorizedStaff, isOtherOwner } = getAuthForTenant(
    req,
    db,
    tenant.pgId
  );
  if (isOtherOwner) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const matchedPg = tenant.pgId
    ? db.pgClients.find((c) => c.id === tenant.pgId)
    : db.pgClients[0];
  const pgName = matchedPg?.name || "Qweenel PG";
  const missingFields = getTenantMissingFields(tenant);

  if (!isAuthorizedStaff) {
    return NextResponse.json({
      pgName,
      tenant: {
        id: tenant.id,
        name: tenant.name,
        roomNumber: tenant.roomNumber,
        bedLabel: tenant.bedLabel,
        monthlyRent: tenant.monthlyRent,
      },
      missingFields,
    });
  }

  return NextResponse.json({
    pgName,
    tenant: {
      id: tenant.id,
      name: tenant.name,
      phone: tenant.phone,
      roomNumber: tenant.roomNumber,
      bedLabel: tenant.bedLabel,
      monthlyRent: tenant.monthlyRent,
      address: tenant.address || "",
      aadhar: tenant.aadhar || "",
      fatherPhone: tenant.fatherPhone || "",
      emergencyPhone: tenant.emergencyPhone || "",
      occupation: tenant.occupation || "",
      depositAmount: tenant.depositAmount || 0,
      depositDate: tenant.depositDate || "",
      signatureDataUrl: tenant.signatureDataUrl || "",
      fatherName: tenant.fatherName || "",
      dob: tenant.dob || "",
      gender: tenant.gender || "",
      email: tenant.email || "",
      officeOrCollege: tenant.officeOrCollege || "",
      stayStartDate: tenant.stayStartDate || "",
      stayEndDate: tenant.stayEndDate || "",
      photoDataUrl: tenant.photoDataUrl || "",
      aadharPhotoDataUrl: tenant.aadharPhotoDataUrl || "",
    },
    missingFields,
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { tenantId } = await context.params;
    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      address?: string;
      aadhar?: string;
      fatherPhone?: string;
      emergencyPhone?: string;
      occupation?: string;
      depositAmount?: number;
      depositDate?: string;
      signatureDataUrl?: string;
      fatherName?: string;
      dob?: string;
      gender?: string;
      email?: string;
      officeOrCollege?: string;
      stayStartDate?: string;
      stayEndDate?: string;
      photoDataUrl?: string;
      aadharPhotoDataUrl?: string;
    };

    const db = readDb();
    const idx = db.tenants.findIndex((t) => t.id === tenantId);
    if (idx < 0) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    }

    const existing = db.tenants[idx];
    const { isAuthorizedStaff, isOtherOwner } = getAuthForTenant(
      req,
      db,
      existing.pgId
    );
    if (isOtherOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = {
      ...existing,
      name: isAuthorizedStaff
        ? body.name?.trim() || existing.name
        : existing.name,
      phone: isAuthorizedStaff
        ? body.phone?.trim() || existing.phone
        : existing.phone,
      address: body.address?.trim() ?? existing.address ?? "",
      aadhar: body.aadhar?.trim() ?? existing.aadhar ?? "",
      fatherPhone: body.fatherPhone?.trim() ?? existing.fatherPhone ?? "",
      emergencyPhone:
        body.emergencyPhone?.trim() ?? existing.emergencyPhone ?? "",
      occupation: body.occupation?.trim() ?? existing.occupation ?? "",
      depositAmount:
        isAuthorizedStaff && body.depositAmount !== undefined
          ? Number(body.depositAmount) || 0
          : existing.depositAmount,
      depositDate: isAuthorizedStaff
        ? body.depositDate ?? existing.depositDate ?? ""
        : existing.depositDate ?? "",
      signatureDataUrl:
        body.signatureDataUrl || existing.signatureDataUrl || "",
      fatherName: body.fatherName?.trim() ?? existing.fatherName ?? "",
      dob: body.dob?.trim() ?? existing.dob ?? "",
      gender: body.gender?.trim() ?? existing.gender ?? "",
      email: body.email?.trim() ?? existing.email ?? "",
      officeOrCollege:
        body.officeOrCollege?.trim() ?? existing.officeOrCollege ?? "",
      stayStartDate: isAuthorizedStaff
        ? body.stayStartDate?.trim() ?? existing.stayStartDate ?? ""
        : existing.stayStartDate ?? "",
      stayEndDate: isAuthorizedStaff
        ? body.stayEndDate?.trim() ?? existing.stayEndDate ?? ""
        : existing.stayEndDate ?? "",
      photoDataUrl: body.photoDataUrl || existing.photoDataUrl || "",
      aadharPhotoDataUrl:
        body.aadharPhotoDataUrl || existing.aadharPhotoDataUrl || "",
    };

    db.tenants[idx] = updated;
    writeDb(db);

    return NextResponse.json({
      ok: true,
      missingFields: getTenantMissingFields(updated),
    });
  } catch (err) {
    return NextResponse.json(
      { error: String((err as Error)?.message || err) },
      { status: 500 }
    );
  }
}
