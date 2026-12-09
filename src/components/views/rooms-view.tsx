"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BedDouble,
  CalendarClock,
  Check,
  Copy,
  FileDown,
  FileSpreadsheet,
  Pencil,
  Plus,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Input,
  Select,
  Switch,
} from "@/components/ui/primitives";
import { SignaturePad } from "@/components/ui/signature-pad";
import { AddressAutocomplete } from "@/components/ui/address-autocomplete";
import { printTenantRegistrationPdf } from "@/lib/tenant-pdf";
import {
  formatAadharInput,
  formatIndianPhoneInput,
  validateAadhar,
  validateIndianMobile,
} from "@/lib/validators";
import type { Room, Tenant } from "@/lib/mock-data";

export interface TenantFormPayload {
  id?: string;
  name: string;
  phone: string;
  roomId: string;
  address: string;
  aadhar: string;
  fatherPhone: string;
  emergencyPhone: string;
  occupation: string;
  depositAmount: number;
  depositDate: string;
  signatureDataUrl: string;
}

export interface CsvImportRow {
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
}

const SAMPLE_ROOMS_CSV = [
  "roomNumber,floor,type,totalBeds,rentPerBed,prevMeter,tenantName,tenantPhone,depositAmount,occupation",
  "101,1st Floor,AC,2,8500,1200,Rahul Sharma,9876543210,15000,Student",
  "101,1st Floor,AC,2,8500,1200,Amit Patel,9876543211,15000,Software Engineer",
  "102,1st Floor,Non-AC,3,6500,980,,,,",
].join("\n");

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseRoomsCsvText(text: string): CsvImportRow[] {
  const clean = text.replace(/^\uFEFF/, "").trim();
  if (!clean) return [];
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, "")
  );
  const idx = (names: string[]) =>
    headers.findIndex((h) => names.includes(h));

  const iRoom = idx(["roomnumber", "roomno", "room"]);
  if (iRoom < 0) return [];
  const iFloor = idx(["floor"]);
  const iType = idx(["type", "roomtype"]);
  const iBeds = idx(["totalbeds", "beds"]);
  const iRent = idx(["rentperbed", "rent"]);
  const iMeter = idx(["prevmeter", "meter", "openingmeter"]);
  const iTName = idx(["tenantname", "name", "tenant"]);
  const iTPhone = idx(["tenantphone", "phone", "mobile"]);
  const iDeposit = idx(["depositamount", "deposit"]);
  const iOcc = idx(["occupation", "role", "job"]);

  const rows: CsvImportRow[] = [];
  for (let r = 1; r < lines.length; r++) {
    const cols = parseCsvLine(lines[r]);
    const roomNumber = (cols[iRoom] || "").trim();
    if (!roomNumber) continue;
    rows.push({
      roomNumber,
      floor: iFloor >= 0 ? cols[iFloor] || "" : "",
      type: iType >= 0 ? cols[iType] || "AC" : "AC",
      totalBeds: iBeds >= 0 ? Number(cols[iBeds]) || 2 : 2,
      rentPerBed: iRent >= 0 ? Number(cols[iRent]) || 7000 : 7000,
      prevMeter: iMeter >= 0 ? Number(cols[iMeter]) || 0 : 0,
      tenantName: iTName >= 0 ? cols[iTName] || "" : "",
      tenantPhone: iTPhone >= 0 ? cols[iTPhone] || "" : "",
      depositAmount: iDeposit >= 0 ? Number(cols[iDeposit]) || 0 : 0,
      occupation: iOcc >= 0 ? cols[iOcc] || "" : "",
    });
  }
  return rows;
}

interface RoomsViewProps {
  rooms: Room[];
  tenants: Tenant[];
  pgName: string;
  rentDueDay?: number;
  isStarterPlan?: boolean;
  onAddRoom: (room: {
    number: string;
    floor: string;
    type: "AC" | "Non-AC";
    totalBeds: number;
    rentPerBed: number;
    prevMeter: number;
  }) => void;
  onEditRoom: (room: {
    id: string;
    number: string;
    floor: string;
    type: "AC" | "Non-AC";
    totalBeds: number;
    rentPerBed: number;
  }) => void;
  onAddTenant: (tenant: TenantFormPayload) => void;
  onUpdateTenant: (tenant: TenantFormPayload) => void;
  onRemoveTenant: (tenantId: string) => void;
  onImportCsv?: (
    rows: CsvImportRow[]
  ) => Promise<{ roomsAdded: number; tenantsAdded: number; skipped: number } | void>;
}

export function RoomsView({
  rooms,
  tenants,
  pgName,
  rentDueDay = 8,
  isStarterPlan = false,
  onAddRoom,
  onEditRoom,
  onAddTenant,
  onUpdateTenant,
  onRemoveTenant,
  onImportCsv,
}: RoomsViewProps) {
  const [subTab, setSubTab] = React.useState<"rooms" | "tenants">("rooms");
  const [filter, setFilter] = React.useState<"all" | "vacant">("all");
  const [showRoomModal, setShowRoomModal] = React.useState(false);
  const [editingRoom, setEditingRoom] = React.useState<Room | null>(null);
  const [showTenantModal, setShowTenantModal] = React.useState(false);
  const [editingTenant, setEditingTenant] = React.useState<Tenant | null>(null);

  // Add / Edit Room form state
  const [roomNumber, setRoomNumber] = React.useState("");
  const [hasFloor, setHasFloor] = React.useState(false);
  const [floor, setFloor] = React.useState("1st Floor");
  const [roomType, setRoomType] = React.useState<"AC" | "Non-AC">("AC");
  const [bedPreset, setBedPreset] = React.useState<string>("2");
  const [totalBeds, setTotalBeds] = React.useState("2");
  const [rentPerBed, setRentPerBed] = React.useState("8000");
  const [prevMeter, setPrevMeter] = React.useState("0");

  // Tenant Registration form state
  const [tenantName, setTenantName] = React.useState("");
  const [tenantPhone, setTenantPhone] = React.useState("+91 ");
  const [selectedRoomId, setSelectedRoomId] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [aadhar, setAadhar] = React.useState("");
  const [fatherPhone, setFatherPhone] = React.useState("+91 ");
  const [emergencyPhone, setEmergencyPhone] = React.useState("+91 ");
  const [occupation, setOccupation] = React.useState("");
  const [depositAmount, setDepositAmount] = React.useState("");
  const [depositDate, setDepositDate] = React.useState("");
  const [signatureDataUrl, setSignatureDataUrl] = React.useState("");
  const [formErrors, setFormErrors] = React.useState<{
    phone?: string;
    fatherPhone?: string;
    emergencyPhone?: string;
    aadhar?: string;
  }>({});

  const vacantRooms = React.useMemo(
    () =>
      rooms.filter((r) => {
        const occupied = tenants.filter((t) => t.roomId === r.id).length;
        return occupied < r.totalBeds;
      }),
    [rooms, tenants]
  );

  React.useEffect(() => {
    if (
      !editingTenant &&
      vacantRooms.length > 0 &&
      !vacantRooms.some((r) => r.id === selectedRoomId)
    ) {
      setSelectedRoomId(vacantRooms[0].id);
    }
  }, [vacantRooms, selectedRoomId, editingTenant]);

  const filteredRooms = rooms.filter((room) => {
    if (filter === "all") return true;
    const occupants = tenants.filter((t) => t.roomId === room.id).length;
    return occupants < room.totalBeds;
  });

  const openAddRoom = () => {
    setEditingRoom(null);
    setRoomNumber("");
    setHasFloor(false);
    setFloor("1st Floor");
    setRoomType("AC");
    setBedPreset("2");
    setTotalBeds("2");
    setRentPerBed("8000");
    setPrevMeter("0");
    setShowRoomModal(true);
  };

  const openEditRoom = (room: Room) => {
    setEditingRoom(room);
    setRoomNumber(room.number);
    setHasFloor(Boolean(room.floor));
    setFloor(room.floor || "1st Floor");
    setRoomType(room.type);
    setBedPreset(
      room.totalBeds >= 1 && room.totalBeds <= 8
        ? String(room.totalBeds)
        : "custom"
    );
    setTotalBeds(String(room.totalBeds));
    setRentPerBed(String(room.rentPerBed));
    setShowRoomModal(true);
  };

  const resetTenantForm = () => {
    setEditingTenant(null);
    setTenantName("");
    setTenantPhone("+91 ");
    setAddress("");
    setAadhar("");
    setFatherPhone("+91 ");
    setEmergencyPhone("+91 ");
    setOccupation("");
    setDepositAmount("");
    setDepositDate("");
    setSignatureDataUrl("");
    setFormErrors({});
  };

  const openAssignToRoom = (roomId?: string) => {
    resetTenantForm();
    if (roomId) setSelectedRoomId(roomId);
    else if (vacantRooms[0]) setSelectedRoomId(vacantRooms[0].id);
    setShowTenantModal(true);
  };

  const openEditTenant = (t: Tenant) => {
    setEditingTenant(t);
    setSelectedRoomId(t.roomId);
    setTenantName(t.name);
    setTenantPhone(t.phone);
    setAddress(t.address || "");
    setAadhar(t.aadhar || "");
    setFatherPhone(t.fatherPhone || "+91 ");
    setEmergencyPhone(t.emergencyPhone || "+91 ");
    setOccupation(t.occupation || "");
    setDepositAmount(t.depositAmount ? String(t.depositAmount) : "");
    setDepositDate(t.depositDate || "");
    setSignatureDataUrl(t.signatureDataUrl || "");
    setFormErrors({});
    setShowTenantModal(true);
  };

  const handleSaveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomNumber.trim()) return;
    if (editingRoom) {
      onEditRoom({
        id: editingRoom.id,
        number: roomNumber,
        floor: hasFloor ? floor : "",
        type: roomType,
        totalBeds: Number(totalBeds) || 1,
        rentPerBed: Number(rentPerBed) || 7000,
      });
    } else {
      onAddRoom({
        number: roomNumber,
        floor: hasFloor ? floor : "",
        type: roomType,
        totalBeds: Number(totalBeds) || 2,
        rentPerBed: Number(rentPerBed) || 7000,
        prevMeter: Number(prevMeter) || 0,
      });
    }
    setShowRoomModal(false);
    setEditingRoom(null);
  };

  const handleSubmitTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantName.trim() || !selectedRoomId) return;

    const phoneErr = validateIndianMobile(tenantPhone, true);
    const fatherErr = validateIndianMobile(fatherPhone, false);
    const emergencyErr = validateIndianMobile(emergencyPhone, false);
    const aadharErr = validateAadhar(aadhar, false);

    if (phoneErr || fatherErr || emergencyErr || aadharErr) {
      setFormErrors({
        phone: phoneErr || undefined,
        fatherPhone: fatherErr || undefined,
        emergencyPhone: emergencyErr || undefined,
        aadhar: aadharErr || undefined,
      });
      return;
    }

    const payload: TenantFormPayload = {
      id: editingTenant?.id,
      name: tenantName,
      phone: tenantPhone,
      roomId: selectedRoomId,
      address,
      aadhar,
      fatherPhone,
      emergencyPhone,
      occupation,
      depositAmount: Number(depositAmount) || 0,
      depositDate,
      signatureDataUrl,
    };

    if (editingTenant) {
      onUpdateTenant(payload);
    } else {
      onAddTenant(payload);
    }
    setShowTenantModal(false);
    resetTenantForm();
  };

  const [copiedNoticeLink, setCopiedNoticeLink] = React.useState(false);
  const [showCsvModal, setShowCsvModal] = React.useState(false);
  const [csvRows, setCsvRows] = React.useState<CsvImportRow[]>([]);
  const [csvFileName, setCsvFileName] = React.useState("");
  const [csvError, setCsvError] = React.useState("");
  const [csvResult, setCsvResult] = React.useState("");
  const [csvImporting, setCsvImporting] = React.useState(false);

  const handleDownloadSampleCsv = () => {
    const blob = new Blob(["\uFEFF" + SAMPLE_ROOMS_CSV], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "qwinbot-rooms-sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    setCsvError("");
    setCsvResult("");
    if (!file) {
      setCsvRows([]);
      setCsvFileName("");
      return;
    }
    setCsvFileName(file.name);
    const text = await file.text();
    const parsed = parseRoomsCsvText(text);
    if (parsed.length === 0) {
      setCsvError(
        "Could not find valid rows. Make sure the CSV uses the sample format with a roomNumber column."
      );
      setCsvRows([]);
      return;
    }
    setCsvRows(parsed);
  };

  const handleConfirmCsvImport = async () => {
    if (!onImportCsv || csvRows.length === 0) return;
    setCsvImporting(true);
    setCsvError("");
    try {
      const res = await onImportCsv(csvRows);
      if (res) {
        setCsvResult(
          `Imported ${res.roomsAdded} room(s) and ${res.tenantsAdded} tenant(s)${res.skipped > 0 ? ` (${res.skipped} skipped)` : ""}.`
        );
      } else {
        setCsvResult("CSV imported successfully.");
      }
      setCsvRows([]);
      setCsvFileName("");
    } catch (err) {
      setCsvError(String((err as Error)?.message || "Import failed."));
    } finally {
      setCsvImporting(false);
    }
  };

  const editingOccupiedCount = editingRoom
    ? tenants.filter((t) => t.roomId === editingRoom.id).length
    : 1;

  return (
    <div className="space-y-6">
      {/* Top Sub-Tab Switcher: Rooms & Beds | All Tenants */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-card p-1 shadow-[var(--fy-shadow)]">
          <button
            type="button"
            onClick={() => setSubTab("rooms")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              subTab === "rooms"
                ? "fy-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <BedDouble className="h-3.5 w-3.5" />
            Rooms &amp; Beds ({rooms.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("tenants")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              subTab === "tenants"
                ? "fy-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            All Tenants ({tenants.length})
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              const url = `${window.location.origin}/notice`;
              navigator.clipboard?.writeText(url);
              setCopiedNoticeLink(true);
              setTimeout(() => setCopiedNoticeLink(false), 2000);
            }}
          >
            {copiedNoticeLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
                Notice Link Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Notice Link
              </>
            )}
          </Button>
          {!isStarterPlan && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setCsvError("");
                setCsvResult("");
                setShowCsvModal(true);
              }}
            >
              <Upload className="h-3.5 w-3.5" />
              Import CSV
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={
              isStarterPlan &&
              rooms.reduce((s, r) => s + r.totalBeds, 0) >= 20
            }
            onClick={openAddRoom}
          >
            <Plus className="h-3.5 w-3.5" />
            {isStarterPlan && rooms.reduce((s, r) => s + r.totalBeds, 0) >= 20
              ? "20-Bed Starter Limit"
              : "Add Room"}
          </Button>
          <Button
            size="sm"
            onClick={() => openAssignToRoom()}
            disabled={vacantRooms.length === 0}
          >
            <UserPlus className="h-3.5 w-3.5" />
            {rooms.length > 0 && vacantRooms.length === 0
              ? "All Rooms Full"
              : "Add Tenant"}
          </Button>
        </div>
      </div>

      {subTab === "tenants" ? (
        /* ALL TENANTS DIRECTORY */
        tenants.length === 0 ? (
          <Card className="py-12 text-center">
            <Users className="mx-auto h-10 w-10 text-muted-foreground" />
            <h2 className="mt-3 text-base font-semibold">No tenants yet</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Add a room and register your first tenant with KYC, deposit, and
              digital signature.
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {tenants.map((t) => (
              <Card key={t.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">
                        {t.name}
                      </h3>
                      <p className="font-mono text-xs text-muted-foreground">
                        Room {t.roomNumber} · {t.bedLabel} · {t.phone}
                      </p>
                    </div>
                    {t.signatureDataUrl ? (
                      <Badge variant="emerald">Signed</Badge>
                    ) : (
                      <Badge variant="amber">No Sign</Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-2xl bg-muted/50 p-3 text-xs">
                    <div>
                      <p className="text-[10.5px] text-muted-foreground">
                        Security Deposit
                      </p>
                      <p className="font-mono font-semibold text-foreground">
                        ₹{Number(t.depositAmount || 0).toLocaleString("en-IN")}
                      </p>
                      {t.depositDate && (
                        <p className="text-[10px] text-muted-foreground">
                          {t.depositDate}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-[10.5px] text-muted-foreground">
                        Aadhar No.
                      </p>
                      <p className="font-mono font-medium text-foreground">
                        {t.aadhar || "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10.5px] text-muted-foreground">
                        Father&apos;s Contact
                      </p>
                      <p className="font-mono text-foreground">
                        {t.fatherPhone || "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10.5px] text-muted-foreground">
                        Occupation / College
                      </p>
                      <p className="truncate text-foreground">
                        {t.occupation || "—"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditTenant(t)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Details
                  </Button>
                  <Button
                    size="sm"
                    onClick={() =>
                      printTenantRegistrationPdf(t, pgName, rentDueDay)
                    }
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    PDF Form
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
        /* ROOMS & BEDS VIEW */
        <>
          <div className="inline-flex rounded-full bg-card p-1 shadow-[var(--fy-shadow)]">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                filter === "all"
                  ? "fy-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All Rooms ({rooms.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("vacant")}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                filter === "vacant"
                  ? "fy-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Has Vacant Beds ({vacantRooms.length})
            </button>
          </div>

          {filteredRooms.length === 0 ? (
            <Card className="py-12 text-center">
              <BedDouble className="mx-auto h-10 w-10 text-muted-foreground" />
              <h2 className="mt-3 text-base font-semibold">
                {rooms.length === 0
                  ? "No rooms added yet"
                  : "No vacant beds found"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {rooms.length === 0
                  ? "Start by adding your first PG room, then assign tenants to beds."
                  : "All existing beds are occupied. Edit a room to add beds or create a new room."}
              </p>
              <Button size="sm" className="mt-4" onClick={openAddRoom}>
                <Plus className="h-3.5 w-3.5" />
                Add Room
              </Button>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRooms.map((room) => {
                const roomTenants = tenants.filter((t) => t.roomId === room.id);
                const vacantCount = Math.max(
                  0,
                  room.totalBeds - roomTenants.length
                );

                return (
                  <Card key={room.id}>
                    <CardHeader className="flex flex-row items-start justify-between pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-base">
                            Room {room.number}
                          </CardTitle>
                          <Badge variant="secondary">{room.type}</Badge>
                        </div>
                        <CardDescription className="mt-1">
                          {room.floor ? `${room.floor} · ` : ""}₹
                          {room.rentPerBed.toLocaleString("en-IN")}/bed
                        </CardDescription>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {vacantCount > 0 ? (
                          <Badge variant="emerald">{vacantCount} Vacant</Badge>
                        ) : (
                          <Badge variant="outline">Full</Badge>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditRoom(room)}
                          aria-label={`Edit Room ${room.number}`}
                          className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-2.5">
                      {Array.from({ length: room.totalBeds }).map((_, idx) => {
                        const tenant = roomTenants[idx];
                        if (tenant) {
                          return (
                            <div
                              key={tenant.id}
                              className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => openEditTenant(tenant)}
                                className="flex cursor-pointer items-center gap-2 text-left"
                              >
                                <BedDouble className="h-3.5 w-3.5 text-muted-foreground" />
                                <div>
                                  <p className="font-medium text-foreground hover:underline">
                                    {tenant.name}
                                  </p>
                                  <p className="font-mono text-[11px] text-muted-foreground">
                                    {tenant.phone}
                                  </p>
                                  {tenant.noticeStatus === "active" &&
                                    tenant.vacatingDate && (
                                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                        <CalendarClock className="h-2.5 w-2.5" />
                                        Vacating {tenant.vacatingDate}
                                      </span>
                                    )}
                                </div>
                              </button>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    printTenantRegistrationPdf(
                                      tenant,
                                      pgName,
                                      rentDueDay
                                    )
                                  }
                                  title="Download Registration PDF"
                                  className="grid h-6 w-6 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-[var(--fy-text)]"
                                >
                                  <FileDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveTenant(tenant.id)}
                                  aria-label={`Vacate ${tenant.name}`}
                                  className="grid h-6 w-6 cursor-pointer place-items-center rounded-full text-muted-foreground/70 hover:bg-card hover:text-[var(--fy-rose)]"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <button
                            key={`vacant-${idx}`}
                            type="button"
                            onClick={() => openAssignToRoom(room.id)}
                            className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/5 px-3 py-2 text-xs transition-colors hover:bg-emerald-500/10"
                          >
                            <span className="inline-flex items-center gap-2 font-medium text-[var(--fy-text)]">
                              <BedDouble className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
                              Available Bed
                            </span>
                            <span className="text-[11px] font-semibold text-[var(--fy-text)]">
                              + Assign
                            </span>
                          </button>
                        );
                      })}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Add / Edit Room Modal */}
      <AnimatePresence>
        {showRoomModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
          >
            <motion.form
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              onSubmit={handleSaveRoom}
              className="w-full max-w-[400px] space-y-4 rounded-[22px] bg-card p-6 shadow-[var(--fy-pop)]"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-semibold">
                  {editingRoom ? `Edit Room ${editingRoom.number}` : "Add Room"}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowRoomModal(false);
                    setEditingRoom(null);
                  }}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-muted px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Specify Floor?
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Enable if your PG has multiple floors
                  </p>
                </div>
                <Switch
                  checked={hasFloor}
                  onCheckedChange={setHasFloor}
                  label="Specify floor"
                />
              </div>

              <div
                className={`grid gap-3 ${hasFloor ? "grid-cols-2" : "grid-cols-1"}`}
              >
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Room Number
                  <Input
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="101"
                    required
                  />
                </label>
                {hasFloor && (
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Floor
                    <Input
                      value={floor}
                      onChange={(e) => setFloor(e.target.value)}
                      placeholder="1st Floor"
                    />
                  </label>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Total Beds{" "}
                    {editingRoom && editingOccupiedCount > 0
                      ? `(Min ${editingOccupiedCount})`
                      : ""}
                  </label>
                  <Select
                    value={bedPreset}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBedPreset(val);
                      if (val !== "custom") {
                        setTotalBeds(val);
                      } else if (Number(totalBeds) <= 8) {
                        setTotalBeds("9");
                      }
                    }}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option
                        key={n}
                        value={String(n)}
                        disabled={
                          Boolean(editingRoom) && n < editingOccupiedCount
                        }
                      >
                        {n} {n === 1 ? "Bed" : "Beds"}
                      </option>
                    ))}
                    <option value="custom">Custom (9+ Beds)</option>
                  </Select>
                </div>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Rent / Bed (₹)
                  <Input
                    type="number"
                    value={rentPerBed}
                    onChange={(e) => setRentPerBed(e.target.value)}
                    required
                  />
                </label>
              </div>

              {bedPreset === "custom" && (
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Enter Custom Bed Count
                  <Input
                    type="number"
                    value={totalBeds}
                    onChange={(e) => setTotalBeds(e.target.value)}
                    min={Math.max(1, editingOccupiedCount)}
                    placeholder="e.g., 10"
                    required
                  />
                </label>
              )}

              <div
                className={`grid gap-3 ${editingRoom ? "grid-cols-1" : "grid-cols-2"}`}
              >
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Room Type
                  <Select
                    value={roomType}
                    onChange={(e) =>
                      setRoomType(e.target.value as "AC" | "Non-AC")
                    }
                  >
                    <option value="AC">AC</option>
                    <option value="Non-AC">Non-AC</option>
                  </Select>
                </label>
                {!editingRoom && (
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Initial Meter Reading
                    <Input
                      type="number"
                      value={prevMeter}
                      onChange={(e) => setPrevMeter(e.target.value)}
                    />
                  </label>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowRoomModal(false);
                    setEditingRoom(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingRoom ? "Update Room" : "Save Room"}
                </Button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Tenant Registration & Update Modal (Matches Paper Form + Deposit + Signature) */}
      <AnimatePresence>
        {showTenantModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-[2px] sm:p-4"
          >
            <motion.form
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              onSubmit={handleSubmitTenant}
              className="fy-scroll max-h-[90dvh] w-full max-w-[500px] space-y-4 overflow-y-auto rounded-[22px] bg-card p-5 shadow-[var(--fy-pop)] sm:p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[18px] font-semibold">
                    {editingTenant
                      ? `Update Tenant (${editingTenant.name})`
                      : "Tenant Registration Form"}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {pgName} · KYC, Deposit &amp; Digital Signature
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowTenantModal(false);
                    resetTenantForm();
                  }}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {!editingTenant && (
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Select Vacant Room
                  <Select
                    value={selectedRoomId}
                    onChange={(e) => setSelectedRoomId(e.target.value)}
                  >
                    {vacantRooms.map((r) => {
                      const occupied = tenants.filter(
                        (t) => t.roomId === r.id
                      ).length;
                      const left = r.totalBeds - occupied;
                      return (
                        <option key={r.id} value={r.id}>
                          Room {r.number} ({left} bed{left > 1 ? "s" : ""} left
                          · ₹{r.rentPerBed})
                        </option>
                      );
                    })}
                  </Select>
                </label>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Tenant Full Name
                  <Input
                    value={tenantName}
                    onChange={(e) => setTenantName(e.target.value)}
                    placeholder="e.g., Aarav Patel"
                    required
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Contact No. (WhatsApp)
                  <Input
                    type="tel"
                    inputMode="tel"
                    value={tenantPhone}
                    onChange={(e) => {
                      setTenantPhone(formatIndianPhoneInput(e.target.value));
                      setFormErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    placeholder="+91 9876543210"
                    className={`font-mono ${formErrors.phone ? "border-red-500 focus-visible:ring-red-500/30" : ""}`}
                    required
                  />
                  {formErrors.phone && (
                    <span className="text-[11px] font-normal text-red-600">
                      {formErrors.phone}
                    </span>
                  )}
                </label>
              </div>

              <AddressAutocomplete
                label="Permanent Address"
                value={address}
                onChange={setAddress}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Aadhar Card No. (12 Digits)
                  <Input
                    inputMode="numeric"
                    value={aadhar}
                    onChange={(e) => {
                      setAadhar(formatAadharInput(e.target.value));
                      setFormErrors((prev) => ({ ...prev, aadhar: undefined }));
                    }}
                    placeholder="1234 5678 9012"
                    className={`font-mono ${formErrors.aadhar ? "border-red-500 focus-visible:ring-red-500/30" : ""}`}
                    maxLength={14}
                  />
                  {formErrors.aadhar && (
                    <span className="text-[11px] font-normal text-red-600">
                      {formErrors.aadhar}
                    </span>
                  )}
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Occupation / College Details
                  <Input
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    placeholder="College / Company name"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Father&apos;s Contact No.
                  <Input
                    type="tel"
                    inputMode="tel"
                    value={fatherPhone}
                    onChange={(e) => {
                      setFatherPhone(formatIndianPhoneInput(e.target.value));
                      setFormErrors((prev) => ({
                        ...prev,
                        fatherPhone: undefined,
                      }));
                    }}
                    placeholder="+91 9876543210"
                    className={`font-mono ${formErrors.fatherPhone ? "border-red-500 focus-visible:ring-red-500/30" : ""}`}
                  />
                  {formErrors.fatherPhone && (
                    <span className="text-[11px] font-normal text-red-600">
                      {formErrors.fatherPhone}
                    </span>
                  )}
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Emergency Contact No.
                  <Input
                    type="tel"
                    inputMode="tel"
                    value={emergencyPhone}
                    onChange={(e) => {
                      setEmergencyPhone(formatIndianPhoneInput(e.target.value));
                      setFormErrors((prev) => ({
                        ...prev,
                        emergencyPhone: undefined,
                      }));
                    }}
                    placeholder="+91 9876543210"
                    className={`font-mono ${formErrors.emergencyPhone ? "border-red-500 focus-visible:ring-red-500/30" : ""}`}
                  />
                  {formErrors.emergencyPhone && (
                    <span className="text-[11px] font-normal text-red-600">
                      {formErrors.emergencyPhone}
                    </span>
                  )}
                </label>
              </div>

              <div className="grid gap-3 rounded-2xl bg-muted/50 p-3.5 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Security Deposit (₹)
                  <Input
                    type="number"
                    min={0}
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="e.g., 9000"
                    className="bg-card font-mono"
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  Deposit Paid Date
                  <Input
                    type="date"
                    value={depositDate}
                    onChange={(e) => setDepositDate(e.target.value)}
                    className="bg-card"
                  />
                </label>
              </div>

              <SignaturePad
                value={signatureDataUrl}
                onChange={setSignatureDataUrl}
              />

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowTenantModal(false);
                    resetTenantForm();
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingTenant ? "Update Tenant" : "Save & Assign Bed"}
                </Button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CSV Import Modal */}
      <AnimatePresence>
        {showCsvModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="w-full max-w-lg rounded-[24px] bg-card p-5 shadow-[var(--fy-pop)] sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    Import Rooms &amp; Tenants via CSV
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Download the sample CSV, fill your data in Excel, save as
                    CSV, and upload it here.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCsvModal(false)}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted/60 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <FileSpreadsheet className="h-5 w-5 shrink-0 text-[var(--fy-mark)]" />
                    <div className="text-xs">
                      <p className="font-semibold text-foreground">
                        Step 1: Get Excel Sample Template
                      </p>
                      <p className="text-muted-foreground">
                        Columns: roomNumber, floor, type, totalBeds, rentPerBed,
                        prevMeter, tenantName, tenantPhone, depositAmount,
                        occupation
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleDownloadSampleCsv}
                    className="shrink-0"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Sample CSV
                  </Button>
                </div>

                <label className="block cursor-pointer rounded-2xl border border-dashed border-border bg-muted/30 p-5 text-center transition-colors hover:bg-muted/50">
                  <Upload className="mx-auto h-6 w-6 text-muted-foreground" />
                  <p className="mt-2 text-xs font-semibold text-foreground">
                    {csvFileName || "Step 2: Click to choose your filled .csv file"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Leave tenant columns blank to import rooms only. Repeat the
                    same roomNumber to add multiple tenants in one room.
                  </p>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFileChange}
                    className="hidden"
                  />
                </label>

                {csvRows.length > 0 && (
                  <div className="rounded-2xl bg-[var(--fy-soft)] px-4 py-2.5 text-xs font-medium text-[var(--fy-text)]">
                    Ready to import{" "}
                    <span className="font-bold">
                      {
                        new Set(
                          csvRows.map((r) => r.roomNumber.trim().toLowerCase())
                        ).size
                      }
                    </span>{" "}
                    room(s) and{" "}
                    <span className="font-bold">
                      {
                        csvRows.filter(
                          (r) =>
                            (r.tenantName || "").trim() &&
                            (r.tenantPhone || "").trim()
                        ).length
                      }
                    </span>{" "}
                    tenant(s).
                  </div>
                )}

                {csvError && (
                  <div className="rounded-xl bg-[var(--fy-rose-bg)] px-3.5 py-2 text-xs font-medium text-[var(--fy-rose)]">
                    {csvError}
                  </div>
                )}

                {csvResult && (
                  <div className="rounded-xl bg-[var(--fy-soft)] px-3.5 py-2 text-xs font-medium text-[var(--fy-text)]">
                    {csvResult}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCsvModal(false)}
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    disabled={csvRows.length === 0 || csvImporting}
                    onClick={handleConfirmCsvImport}
                  >
                    {csvImporting ? "Importing..." : "Import Now"}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
