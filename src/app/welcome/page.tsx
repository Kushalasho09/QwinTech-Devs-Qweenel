"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Maximize2,
  Pause,
  Phone,
  Play,
  PlayCircle,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { QwintechFooter } from "@/components/qwintech-footer";
import { Provably } from "@/components/ui/provably";
import type { ProvablyCredential } from "@/components/ui/provably";
import { QrReveal } from "@/components/ui/qr-reveal";
import ReadingMorphCard from "@/components/ui/reading-morph-card";
import type { ReadingStat, ReadingScene } from "@/components/ui/reading-morph-card";
import { RuixenGradientFooter } from "@/components/ui/ruixen-gradient-footer";
import { WarpGrid } from "@/components/ui/warp-grid";
import type { WarpItem } from "@/components/ui/warp-grid";
import type { SubscriptionPlan } from "@/lib/db";

const HERO_WORKFLOWS: ProvablyCredential[] = [
  {
    title: "Meal Polls & Chef",
    recipient: "Daily 6 PM Cutoff",
    accent: "#059669",
    icon: "pen",
    skills: ["WhatsApp Poll", "Exact Plate Count", "Zero Food Waste", "Weekly Menu"],
  },
  {
    title: "Rent & Bijli Split",
    recipient: "1st of Every Month",
    accent: "#0d9488",
    icon: "chart",
    skills: ["Meter Reading", "UPI QR & /pay", "Auto Late Fee", "Paid Receipt"],
  },
  {
    title: "Digital KYC & Staff",
    recipient: "Tenants & Wardens",
    accent: "#10b981",
    icon: "type",
    skills: ["Aadhar + Signature", "Complaint Link", "Staff Photo Proof", "Multi-PG Switch"],
  },
];

type FeatureCardItem = {
  title: string;
  subtitle: string;
  desc: string;
  scenes: ReadingScene[];
  stats: ReadingStat[];
};

const FEATURES: FeatureCardItem[] = [
  {
    title: "Daily WhatsApp Meal Polls",
    subtitle: "WhatsApp Native · Zero Tenant Apps",
    desc: "Automated Breakfast, Lunch & Dinner polls posted straight to your PG WhatsApp group every day before cutoff — zero app downloads for tenants.",
    scenes: [
      { src: "/images/features/meal-polls.jpg", alt: "Fresh Indian thali meals with WhatsApp poll on phone" },
      { src: "/images/features/chef-staff.jpg", alt: "PG chef checking daily headcount in clean kitchen" },
      { src: "/images/features/multi-pg.jpg", alt: "Modern PG building exterior" },
    ],
    stats: [
      { value: "0 Apps", label: "For Tenants" },
      { value: "3x / Day", label: "Auto Polls" },
      { value: "6 PM", label: "Cutoff" },
      { value: "Live", label: "Group Sync", restOnly: true },
    ],
  },
  {
    title: "Chef & Staff Automation",
    subtitle: "Kitchen Headcount & Cleaning Proof",
    desc: "Auto-send exact plate counts to your Chef at cutoff, plus assign room cleaning or repair tasks to Staff with mandatory photo proof on completion.",
    scenes: [
      { src: "/images/features/chef-staff.jpg", alt: "Smiling Indian PG chef checking plate count tablet" },
      { src: "/images/features/meal-polls.jpg", alt: "Indian PG dining counter" },
      { src: "/images/features/rooms-csv.jpg", alt: "Clean modern PG room" },
    ],
    stats: [
      { value: "Exact", label: "Plate Count" },
      { value: "Photo", label: "Staff Proof" },
      { value: "Auto", label: "WhatsApp" },
      { value: "Zero", label: "Food Waste", restOnly: true },
    ],
  },
  {
    title: "Rent, Bijli Split & Late Fee",
    subtitle: "Meter Reading · UPI /pay · Receipts",
    desc: "Dynamic room electricity meter split, 1-tap /pay screenshot upload, automatic late fee after due date, and instant emerald Paid Receipt images.",
    scenes: [
      { src: "/images/features/rent-meter.jpg", alt: "Digital electricity sub-meter beside UPI payment verified UI" },
      { src: "/images/features/digital-kyc.jpg", alt: "Tenant phone verification" },
      { src: "/images/features/multi-pg.jpg", alt: "PG building" },
    ],
    stats: [
      { value: "Meter", label: "Auto Split" },
      { value: "Instant", label: "UPI Receipt" },
      { value: "Auto", label: "Late Fee" },
      { value: "/pay", label: "Upload Link", restOnly: true },
    ],
  },
  {
    title: "Paperless KYC & Notice",
    subtitle: "Aadhar · E-Signature · 30-Day Form",
    desc: "Send a 1-tap link to tenants for Aadhar details, home address, and finger digital signature. Generate printable Registration PDFs anytime.",
    scenes: [
      { src: "/images/features/digital-kyc.jpg", alt: "Tenant signing digital KYC signature on smartphone" },
      { src: "/images/features/rooms-csv.jpg", alt: "Modern PG bedroom" },
      { src: "/images/features/rent-meter.jpg", alt: "Digital billing" },
    ],
    stats: [
      { value: "Aadhar", label: "Digital KYC" },
      { value: "E-Sign", label: "On Phone" },
      { value: "PDF", label: "1-Click" },
      { value: "30-Day", label: "Notice", restOnly: true },
    ],
  },
  {
    title: "Rooms, Beds & CSV Import",
    subtitle: "Live Occupancy · Excel Bulk Upload",
    desc: "Track occupied and vacant beds room-by-room in real time, edit tenant numbers anytime, or import your entire Excel CSV sheet in one click.",
    scenes: [
      { src: "/images/features/rooms-csv.jpg", alt: "Bright modern Indian PG twin bedroom" },
      { src: "/images/features/multi-pg.jpg", alt: "PG apartment building" },
      { src: "/images/features/digital-kyc.jpg", alt: "Tenant onboarding" },
    ],
    stats: [
      { value: "Live", label: "Bed Map" },
      { value: "Excel", label: "CSV Import" },
      { value: "1-Click", label: "Bulk Load" },
      { value: "Real-time", label: "Vacancy", restOnly: true },
    ],
  },
  {
    title: "Multi-PG & Toggle Controls",
    subtitle: "Switch Buildings · Full Service Toggles",
    desc: "Manage and switch between multiple PG buildings from one sidebar switcher, and turn any automated reminder, late fee, or poll ON/OFF anytime.",
    scenes: [
      { src: "/images/features/multi-pg.jpg", alt: "Modern boutique multi-story PG building" },
      { src: "/images/features/rent-meter.jpg", alt: "Automated billing and meter split" },
      { src: "/images/features/chef-staff.jpg", alt: "Kitchen and staff control" },
    ],
    stats: [
      { value: "Multi-PG", label: "Switcher" },
      { value: "ON / OFF", label: "Toggles" },
      { value: "₹649/mo", label: "Extra PG" },
      { value: "1 Login", label: "All PGs", restOnly: true },
    ],
  },
];

const VIDEO_STEPS = [
  {
    step: "Step 1",
    title: "Register Your PG & Login",
    desc: "Create your PG account in 30 seconds and start your 7-day free trial.",
    src: "/videos/instruction/Instruction-1.mp4",
  },
  {
    step: "Step 2",
    title: "Complete PG Profile & Rules",
    desc: "Set UPI ID, QR, electricity rate, dinner cutoff, late fee, and toggles.",
    src: "/videos/instruction/instruction-2.mp4",
  },
  {
    step: "Step 3",
    title: "Link WhatsApp & PG Group",
    desc: "Scan QR via WhatsApp Linked Devices and select your PG group.",
    src: "/videos/instruction/instruction-3.mp4",
  },
  {
    step: "Step 4",
    title: "Add Rooms, CSV & Tenant KYC",
    desc: "Add rooms or import via Excel CSV, then send KYC signature links.",
    src: "/videos/instruction/instruction-4.mp4",
  },
  {
    step: "Step 5",
    title: "Weekly Menu, Polls & Chef/Staff",
    desc: "Set 7-day menu, send meal polls, and add your Chef & Cleaning Staff.",
    src: "/videos/instruction/instruction-5.mp4",
  },
  {
    step: "Step 6",
    title: "Rent Bills, Receipts & Complaints",
    desc: "Enter meter readings, send bills, verify proofs, and track complaints.",
    src: "/videos/instruction/instruction-6.mp4",
  },
];

const makeVideoThumbnail = (index: number) => {
  const scenes = [
    // 0: Step 1 - Register Your PG & Login (PG Name, Area, WhatsApp, Beds, Start Trial + Passcode Verified)
    `<rect x="195" y="110" width="430" height="335" rx="22" fill="#ffffff" stroke="#d1e7da" stroke-width="2"/>
     <text x="230" y="152" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="700" fill="#131a15">Register Your PG</text>
     <rect x="230" y="172" width="350" height="34" rx="10" fill="#f5f6f5" stroke="#e2e8e4"/>
     <text x="244" y="194" font-family="system-ui,-apple-system,sans-serif" font-size="13" fill="#545d57">PG Name · GreenNest Residency</text>
     <rect x="230" y="216" width="350" height="34" rx="10" fill="#f5f6f5" stroke="#e2e8e4"/>
     <text x="244" y="238" font-family="system-ui,-apple-system,sans-serif" font-size="13" fill="#545d57">WhatsApp · +91 99782 17711</text>
     <rect x="230" y="260" width="168" height="34" rx="10" fill="#f5f6f5" stroke="#e2e8e4"/>
     <text x="244" y="282" font-family="system-ui,-apple-system,sans-serif" font-size="13" fill="#545d57">Area · Koramangala</text>
     <rect x="412" y="260" width="168" height="34" rx="10" fill="#f5f6f5" stroke="#e2e8e4"/>
     <text x="426" y="282" font-family="system-ui,-apple-system,sans-serif" font-size="13" fill="#545d57">Total Beds · 48</text>
     <rect x="230" y="316" width="350" height="44" rx="22" fill="url(#pill)"/>
     <text x="405" y="343" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="15" font-weight="700" fill="#ffffff">Start 7-Day Free Trial</text>
     <rect x="615" y="150" width="215" height="128" rx="18" fill="#ffffff" stroke="#bbf7d0" stroke-width="2"/>
     <circle cx="722" cy="192" r="18" fill="#059669"/>
     <path d="M714 192 L720 198 L732 185" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
     <text x="722" y="236" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="15" font-weight="700" fill="#131a15">Passcode Verified</text>`,
    // 1: PG Profile & Rules (UPI ID, QR, Electricity Rate, Dinner Cutoff, Toggles, Verified & Unlocked)
    `<rect x="195" y="110" width="450" height="335" rx="22" fill="#ffffff" stroke="#d1e7da" stroke-width="2"/>
     <text x="230" y="152" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="700" fill="#131a15">PG Profile &amp; Rules</text>
     <rect x="230" y="174" width="230" height="34" rx="10" fill="#f5f6f5" stroke="#e2e8e4"/>
     <text x="244" y="196" font-family="system-ui,-apple-system,sans-serif" font-size="13" fill="#545d57">UPI ID · 9978217711@yespop</text>
     <rect x="230" y="218" width="230" height="34" rx="10" fill="#f5f6f5" stroke="#e2e8e4"/>
     <text x="244" y="240" font-family="system-ui,-apple-system,sans-serif" font-size="13" fill="#545d57">Electricity · ₹9 / Unit</text>
     <rect x="230" y="262" width="230" height="34" rx="10" fill="#f5f6f5" stroke="#e2e8e4"/>
     <text x="244" y="284" font-family="system-ui,-apple-system,sans-serif" font-size="13" fill="#545d57">Dinner Cutoff · 6:00 PM</text>
     <rect x="490" y="178" width="120" height="28" rx="14" fill="#dcfce7"/>
     <circle cx="594" cy="192" r="10" fill="#059669"/>
     <text x="502" y="196" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="600" fill="#047857">Auto Polls</text>
     <rect x="490" y="222" width="120" height="28" rx="14" fill="#dcfce7"/>
     <circle cx="594" cy="236" r="10" fill="#059669"/>
     <text x="502" y="240" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="600" fill="#047857">Late Fee</text>
     <rect x="490" y="266" width="120" height="28" rx="14" fill="#dcfce7"/>
     <circle cx="594" cy="280" r="10" fill="#059669"/>
     <text x="502" y="284" font-family="system-ui,-apple-system,sans-serif" font-size="11" font-weight="600" fill="#047857">Rent Alert</text>
     <rect x="230" y="318" width="380" height="44" rx="22" fill="url(#pill)"/>
     <text x="420" y="345" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="15" font-weight="700" fill="#ffffff">Save &amp; Unlock Dashboard</text>
     <rect x="615" y="150" width="215" height="128" rx="18" fill="#ffffff" stroke="#bbf7d0" stroke-width="2"/>
     <circle cx="722" cy="192" r="18" fill="#059669"/>
     <path d="M714 192 L720 198 L732 185" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
     <text x="722" y="236" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="15" font-weight="700" fill="#131a15">Verified &amp; Unlocked</text>`,
    // 2: Step 3 - WhatsApp Bot QR, Linked Devices & PG Group
    `<rect x="170" y="110" width="420" height="335" rx="22" fill="#ffffff" stroke="#d1e7da" stroke-width="2"/>
     <text x="202" y="150" font-family="system-ui,-apple-system,sans-serif" font-size="16" font-weight="700" fill="#131a15">WhatsApp Bot</text>
     <rect x="202" y="170" width="165" height="165" rx="16" fill="#f5f6f5" stroke="#cde7d8" stroke-width="2"/>
     <rect x="226" y="194" width="38" height="38" rx="7" fill="#059669" fill-opacity="0.28"/>
     <rect x="304" y="194" width="38" height="38" rx="7" fill="#059669" fill-opacity="0.28"/>
     <rect x="226" y="272" width="38" height="38" rx="7" fill="#059669" fill-opacity="0.28"/>
     <rect x="304" y="272" width="38" height="38" rx="7" fill="#059669" fill-opacity="0.65"/>
     <rect x="392" y="172" width="168" height="44" rx="12" fill="#dcfce7"/>
     <text x="476" y="199" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="700" fill="#047857">Connected ✓</text>
     <rect x="392" y="232" width="168" height="38" rx="10" fill="#f5f6f5" stroke="#e2e8e4"/>
     <text x="406" y="255" font-family="system-ui,-apple-system,sans-serif" font-size="12" fill="#545d57">PG WhatsApp Group ▾</text>
     <rect x="392" y="286" width="168" height="42" rx="21" fill="url(#pill)"/>
     <text x="476" y="312" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="700" fill="#ffffff">Generate Owner QR</text>
     <rect x="615" y="145" width="185" height="265" rx="26" fill="#ffffff" stroke="#bbf7d0" stroke-width="2.5"/>
     <rect x="645" y="185" width="125" height="125" rx="16" fill="#ecfdf5" stroke="#a7f3d0"/>
     <circle cx="707" cy="247" r="24" fill="#059669"/>
     <path d="M697 247 L704 254 L718 239" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
     <text x="707" y="346" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="700" fill="#131a15">Linked Devices</text>
     <text x="707" y="368" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" fill="#047857">Scan &amp; Ready</text>`,
    // 3: Step 4 - Rooms & Beds, Excel CSV & Tenant KYC Signature
    `<rect x="170" y="110" width="420" height="335" rx="22" fill="#ffffff" stroke="#d1e7da" stroke-width="2"/>
     <text x="202" y="150" font-family="system-ui,-apple-system,sans-serif" font-size="16" font-weight="700" fill="#131a15">Rooms &amp; Beds</text>
     <rect x="202" y="172" width="168" height="72" rx="14" fill="#ecfdf5" stroke="#bbf7d0"/>
     <text x="286" y="204" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="700" fill="#047857">Add Room</text>
     <text x="286" y="224" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" fill="#545d57">Beds · Rent Setup</text>
     <rect x="388" y="172" width="172" height="72" rx="14" fill="#f5f6f5" stroke="#e2e8e4"/>
     <text x="474" y="204" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="700" fill="#131a15">Import Excel CSV</text>
     <text x="474" y="224" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" fill="#545d57">1-Click Bulk Upload</text>
     <rect x="202" y="264" width="358" height="146" rx="16" fill="#f7faf8" stroke="#dce7e0" stroke-dasharray="6 6"/>
     <text x="220" y="290" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#545d57">Digital Signature</text>
     <path d="M245 365 C295 320, 345 385, 395 340 C445 305, 485 370, 530 330" fill="none" stroke="#059669" stroke-opacity="0.7" stroke-width="4" stroke-linecap="round"/>
     <rect x="615" y="145" width="185" height="265" rx="26" fill="#ffffff" stroke="#bbf7d0" stroke-width="2.5"/>
     <text x="707" y="190" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="700" fill="#131a15">Tenant KYC</text>
     <rect x="640" y="210" width="135" height="34" rx="10" fill="#f5f6f5"/>
     <text x="707" y="232" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" fill="#545d57">Aadhar + Photo</text>
     <rect x="640" y="256" width="135" height="34" rx="10" fill="#f5f6f5"/>
     <text x="707" y="278" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="11" fill="#545d57">E-Sign Verified</text>
     <rect x="640" y="314" width="135" height="44" rx="22" fill="#dcfce7"/>
     <text x="707" y="341" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="700" fill="#047857">Profile Complete ✓</text>`,
    // 4: Step 5 - Weekly Menu, Meal Polls & Chef/Staff
    `<rect x="170" y="110" width="420" height="335" rx="22" fill="#ffffff" stroke="#d1e7da" stroke-width="2"/>
     <text x="202" y="150" font-family="system-ui,-apple-system,sans-serif" font-size="16" font-weight="700" fill="#131a15">Weekly Menu · Mon–Sun</text>
     <rect x="202" y="172" width="110" height="38" rx="19" fill="#dcfce7"/>
     <text x="257" y="196" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="700" fill="#047857">Poha</text>
     <rect x="326" y="172" width="110" height="38" rx="19" fill="#f5f6f5"/>
     <text x="381" y="196" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="600" fill="#131a15">Dal · Roti</text>
     <rect x="450" y="172" width="110" height="38" rx="19" fill="#dcfce7"/>
     <text x="505" y="196" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="700" fill="#047857">Paneer</text>
     <rect x="202" y="232" width="358" height="90" rx="16" fill="#f7faf8" stroke="#e2e8e4"/>
     <text x="381" y="272" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="700" fill="#131a15">Chef &amp; Cleaning Staff</text>
     <text x="381" y="296" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" fill="#047857">Auto-Send Plate Count &amp; Tasks</text>
     <rect x="202" y="346" width="358" height="44" rx="22" fill="url(#pill)"/>
     <text x="381" y="373" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="700" fill="#ffffff">Send Poll to Group</text>
     <rect x="615" y="145" width="185" height="265" rx="26" fill="#ffffff" stroke="#bbf7d0" stroke-width="2.5"/>
     <text x="707" y="190" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="700" fill="#131a15">WhatsApp Poll</text>
     <rect x="640" y="212" width="135" height="36" rx="10" fill="#ecfdf5"/>
     <text x="707" y="235" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#047857">Dinner Yes (42)</text>
     <rect x="640" y="258" width="135" height="36" rx="10" fill="#f5f6f5"/>
     <text x="707" y="281" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" fill="#545d57">Skip Meal (8)</text>
     <rect x="640" y="316" width="135" height="42" rx="21" fill="#dcfce7"/>
     <text x="707" y="342" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="700" fill="#047857">Auto-Send Active</text>`,
    // 5: Step 6 - Rent & Meter, Paid Receipt & Complaints
    `<rect x="170" y="110" width="420" height="335" rx="22" fill="#ffffff" stroke="#d1e7da" stroke-width="2"/>
     <text x="202" y="150" font-family="system-ui,-apple-system,sans-serif" font-size="16" font-weight="700" fill="#131a15">Rent &amp; Meter Billing</text>
     <rect x="202" y="172" width="170" height="106" rx="16" fill="#f5f6f5"/>
     <text x="287" y="216" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="700" fill="#131a15">Meter Reading</text>
     <text x="287" y="242" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" fill="#545d57">Rent + Electricity Split</text>
     <rect x="390" y="172" width="170" height="106" rx="16" fill="#dcfce7"/>
     <text x="475" y="216" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="700" fill="#047857">Complaints</text>
     <text x="475" y="242" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" fill="#047857">Completed + Proof ✓</text>
     <rect x="202" y="308" width="358" height="46" rx="23" fill="url(#pill)"/>
     <text x="381" y="336" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="700" fill="#ffffff">Send All Bills on WhatsApp</text>
     <rect x="615" y="145" width="185" height="265" rx="26" fill="#ffffff" stroke="#bbf7d0" stroke-width="2.5"/>
     <circle cx="707" cy="208" r="24" fill="#059669"/>
     <path d="M697 208 L704 215 L718 200" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
     <text x="707" y="256" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="700" fill="#131a15">Paid Receipt</text>
     <text x="707" y="278" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" fill="#545d57">UPI Proof Approved</text>
     <rect x="640" y="314" width="135" height="42" rx="21" fill="#dcfce7"/>
     <text x="707" y="340" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="700" fill="#047857">Instant WhatsApp ✓</text>`,
  ];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f7faf8"/>
        <stop offset="100%" stop-color="#ecfdf5"/>
      </linearGradient>
      <radialGradient id="glow" cx="82%" cy="18%" r="65%">
        <stop offset="0%" stop-color="#059669" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#059669" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="pill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#10b981"/>
        <stop offset="100%" stop-color="#047857"/>
      </linearGradient>
    </defs>
    <rect width="960" height="540" fill="url(#bg)"/>
    <rect width="960" height="540" fill="url(#glow)"/>
    <g stroke="#e2ece5" stroke-width="1">
      <line x1="160" y1="0" x2="160" y2="540"/>
      <line x1="320" y1="0" x2="320" y2="540"/>
      <line x1="480" y1="0" x2="480" y2="540"/>
      <line x1="640" y1="0" x2="640" y2="540"/>
      <line x1="800" y1="0" x2="800" y2="540"/>
    </g>
    ${scenes[index % scenes.length]}
    <!-- Qweenel Wordmark Top-Left -->
    <g transform="translate(46, 36)">
      <path d="M27.6 15C26 10.8 21.8 7.8 17 7.8C10.8 7.8 5.7 12.9 5.7 19.1C5.7 25.3 10.8 30.5 17 30.5C21.1 30.5 24.6 28.4 26.6 25.2" fill="none" stroke="#00A859" stroke-width="4.5" stroke-linecap="butt"/>
      <path d="M12.6 18.9L18.6 24L31.5 10.2" fill="none" stroke="#00A859" stroke-width="4.5" stroke-linecap="square" stroke-linejoin="miter"/>
      <path d="M20.4 22.5L27.3 29.7" fill="none" stroke="#00A859" stroke-width="4.5" stroke-linecap="square"/>
      <text x="38" y="27" font-family="system-ui,-apple-system,sans-serif" font-size="25" font-weight="800" letter-spacing="-0.03em" fill="#0F172A">weenel</text>
    </g>
    <g transform="translate(820, 36)">
      <rect width="94" height="34" rx="17" fill="#dcfce7" stroke="#bbf7d0"/>
      <text x="47" y="22" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="700" fill="#047857">Step ${index + 1}</text>
    </g>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const WARP_VIDEO_ITEMS: WarpItem[] = VIDEO_STEPS.map((item, index) => ({
  src: makeVideoThumbnail(index),
  alt: item.title,
  title: item.title,
  meta: item.desc,
  videoSrc: item.src,
}));

function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function VideoSlot({
  src,
  title,
  compact = false,
  autoPlayOnMount = false,
  onExpand,
  className = "",
}: {
  src: string;
  title: string;
  compact?: boolean;
  autoPlayOnMount?: boolean;
  onExpand?: () => void;
  className?: string;
}) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = React.useState(false);
  const [playing, setPlaying] = React.useState(false);
  const [started, setStarted] = React.useState(autoPlayOnMount);
  const [muted, setMuted] = React.useState(false);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);

  React.useEffect(() => {
    if (!autoPlayOnMount || failed) return;
    const v = videoRef.current;
    if (!v) return;
    v.play().catch(() => {});
  }, [autoPlayOnMount, failed]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) {
      v.play().catch(() => {});
      setPlaying(true);
      setStarted(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    v.currentTime = ratio * duration;
    setCurrentTime(v.currentTime);
  };

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#059669]/25 bg-[#f7faf8] text-center ${
          compact ? "aspect-video p-4" : "aspect-video p-6"
        } ${className}`}
      >
        <PlayCircle className="h-8 w-8 text-[#059669]" />
        <p className="mt-2 text-xs font-semibold text-[#131a15]">{title}</p>
        <p className="mt-0.5 font-mono text-[11px] text-[#646d67]">{src}</p>
      </div>
    );
  }

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      onClick={togglePlay}
      className={`group relative aspect-video w-full cursor-pointer overflow-hidden rounded-[20px] border border-[#059669]/20 bg-[#0d1410] shadow-[0_20px_44px_-22px_rgba(5,150,105,0.35),0_2px_8px_rgba(19,26,21,0.08)] select-none ${className}`}
    >
      <video
        ref={videoRef}
        src={`${src}#t=0.1`}
        playsInline
        preload="metadata"
        onError={() => setFailed(true)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onEnded={() => setPlaying(false)}
        onPlay={() => {
          setPlaying(true);
          setStarted(true);
        }}
        onPause={() => setPlaying(false)}
        className="size-full object-cover"
      />

      {/* Emerald-tinted scrim before playback or while paused */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
          playing
            ? "opacity-0 group-hover:opacity-100"
            : "opacity-100"
        }`}
        style={{
          background: started
            ? "linear-gradient(to top, rgba(13,20,16,0.65) 0%, transparent 38%)"
            : "radial-gradient(circle at 50% 50%, rgba(5,150,105,0.14), rgba(13,20,16,0.58) 70%)",
        }}
      />

      {/* Centered Play Button Overlay (No Autoplay) */}
      {!playing && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            aria-label={`Play ${title}`}
            className="grid size-16 place-items-center rounded-full bg-[linear-gradient(110deg,#10b981,#059669_52%,#047857)] text-white shadow-[0_18px_36px_-10px_rgba(5,150,105,0.9)] ring-4 ring-white/25 transition-transform duration-300 group-hover:scale-105 active:scale-95 sm:size-[72px]"
          >
            <Play className="ml-1 size-7 fill-white text-white" />
          </button>
        </div>
      )}

      {/* Slim Single-Line Emerald Control Pill */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute inset-x-3 bottom-3 flex h-10 items-center gap-3 rounded-full border border-white/15 bg-[#131a15]/80 px-2.5 text-white backdrop-blur-md transition-all duration-300 ${
          started
            ? playing
              ? "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"
              : "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-2 opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause" : "Play"}
          className="grid size-7 shrink-0 place-items-center rounded-full bg-white/10 transition-colors hover:bg-[#059669]"
        >
          {playing ? (
            <Pause className="size-3.5 fill-white" />
          ) : (
            <Play className="ml-0.5 size-3.5 fill-white" />
          )}
        </button>

        <div
          onClick={handleSeek}
          className="relative h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/20"
        >
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,#10b981,#34d399)] transition-[width] duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "Unmute" : "Mute"}
          className="grid size-7 shrink-0 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
        >
          {muted ? (
            <VolumeX className="size-3.5" />
          ) : (
            <Volume2 className="size-3.5" />
          )}
        </button>

        {onExpand && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              videoRef.current?.pause();
              onExpand();
            }}
            aria-label="Open in dialog"
            className="grid size-7 shrink-0 place-items-center rounded-full bg-white/10 transition-colors hover:bg-[#059669]"
          >
            <Maximize2 className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export default function WelcomeShowcasePage() {
  const [onboardLink, setOnboardLink] = React.useState("/onboard");
  const [plans, setPlans] = React.useState<SubscriptionPlan[]>([]);
  const [playingCardIndex, setPlayingCardIndex] = React.useState<number | null>(null);
  const [activeVideo, setActiveVideo] = React.useState<WarpItem | null>(null);

  React.useEffect(() => {
    const url = `${window.location.origin}/onboard`;
    setOnboardLink(url);

    fetch("/api/store?public=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((db) => {
        if (Array.isArray(db?.plans) && db.plans.length > 0) {
          setPlans(db.plans);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div
      className="min-h-dvh overflow-x-clip bg-white text-[#131a15] antialiased"
      style={{
        fontFamily:
          "var(--font-jakarta), 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif",
      }}
    >
      {/* Interactive Qweenel Hero Section */}
      <Provably
        brand={{ name: "Qweenel", href: "#top", logoSrc: "/qweenel-logo.png" }}
        navLinks={[
          { label: "Features", href: "#features" },
          { label: "Setup Videos", href: "#videos" },
          { label: "Pricing", href: "#pricing" },
          { label: "Register QR", href: "#register-qr" },
        ]}
        navCta={{ label: "Owner Login", href: "/login" }}
        copy={{
          eyebrow: "WhatsApp PG Automation",
          lines: ["Run your PG", "smart &"],
          lastWord: "online.",
          subtext:
            "Automate daily meal polls, chef headcounts, rent & electricity splits, digital KYC, and staff complaints — right on WhatsApp.",
        }}
        links={{
          explore: { label: "Start 7-Day Free Trial", href: "/onboard" },
          howItWorks: { label: "Watch Setup Videos", href: "#videos" },
        }}
        toggle={{
          label: "Activate PG automation",
          hint: { pointer: "Click to activate", touch: "Tap to activate" },
        }}
        stats={{
          value: 12500,
          suffix: "+",
          word: "Meals & Bills",
          states: { off: "tracked", on: "automated" },
          note: "Zero tenant app downloads required",
        }}
        certificate={{
          kicker: "Qweenel",
          type: "PG Automation Workflow",
          sampleLabel: "Live Workflow",
          demoNote: "Included in 7-Day Free Trial, zero tenant app needed",
          recipientLabel: "Handled for",
          recipientNote: "via WhatsApp",
          status: { on: "Active", off: "Manual" },
          statusDetail: {
            on: "Running automatically on your PG WhatsApp group.",
            off: "Switch automation on to preview this workflow live.",
          },
          hover: "Inspect workflow",
          share: {
            idle: "Copy onboard link",
            done: "Onboard link copied",
            locked: "Activate to copy",
          },
          tilt: { rest: 9, verified: 4, hover: 0 },
        }}
        credentials={HERO_WORKFLOWS}
        statusBadge={{
          off: "MANUAL PG OPS",
          on: "AUTO-PILOT ON",
          tail: "QWEENEL • ZERO APPS",
          stampTilt: -6,
          hint: "Inspect seal",
          back: {
            title: "WhatsApp Native",
            text: "Tenants never download an app. Polls, bills & receipts run in WhatsApp.",
            action: "Back",
          },
        }}
        trust={{
          label: "Everything your PG needs in one place",
          logos: [],
          items: [
            "Meal Polls & Chef",
            "Rent & Meter Split",
            "UPI Receipts",
            "Digital KYC",
            "Staff Proof",
            "Multi-PG Switch",
          ],
        }}
        sharePath="/onboard"
      />

      {/* Unified Hero-Matched Grid Canvas for All Lower Sections */}
      <div className="relative overflow-x-clip bg-white">
        {/* Continuous Hairline Grid Matching Hero */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, #edf1ee 1px, transparent 1px)",
            backgroundSize: "clamp(72px, 8vw, 116px) 100%",
            backgroundPosition:
              "calc(50% - clamp(72px, 8vw, 116px) / 2) 0",
            maskImage:
              "linear-gradient(to bottom, transparent 0, #000 60px, #000 94%, transparent)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0, #000 60px, #000 94%, transparent)",
          }}
        />

        <main className="relative z-10 mx-auto max-w-6xl space-y-16 px-4 py-12 sm:space-y-24 sm:px-6 sm:py-20">
          {/* Product Demo Video */}
          <section className="relative overflow-hidden rounded-[24px] border border-[#059669]/15 bg-white p-5 shadow-[0_22px_48px_-24px_rgba(5,150,105,0.25),0_2px_8px_rgba(19,26,21,0.04)] sm:p-8 lg:p-10">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(90% 80% at 100% 0%, rgba(5, 150, 105, 0.08), transparent 60%)",
              }}
            />
            <div className="relative grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
              <div className="space-y-4 lg:col-span-5">
                <h2 className="text-[26px] font-bold leading-[1.08] tracking-[-0.035em] text-[#131a15] sm:text-[34px]">
                  Watch How Qweenel Runs Your PG
                </h2>
                <p className="text-[14.5px] leading-relaxed text-[#545d57] sm:text-[15.5px]">
                  See how meal polls, chef plate counts, monthly meter splits,
                  UPI receipts, and complaint photo proofs work in under 2
                  minutes.
                </p>
                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
                  <Link
                    href="/onboard"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(110deg,#10b981,#059669_52%,#047857)] px-6 text-sm font-semibold text-white shadow-[0_14px_28px_-14px_rgba(5,150,105,0.8)] transition-transform duration-300 hover:-translate-y-0.5 sm:w-auto"
                  >
                    <span>Register Your PG</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="https://wa.me/919978217711?text=Hi%20Kushal%2C%20I%20want%20a%20live%20demo%20of%20Qweenel"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#059669]/35 bg-white px-5 text-sm font-semibold text-[#047857] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#f0fdf4] sm:w-auto"
                  >
                    <Phone className="h-4 w-4 text-[#059669]" />
                    <span>WhatsApp Demo</span>
                  </a>
                </div>
              </div>
              <div className="lg:col-span-7">
                <VideoSlot
                  src="/videos/Final-V2.mp4"
                  title="Qweenel Product Demo Video"
                />
              </div>
            </div>
          </section>

          {/* Features Grid */}
          <section id="features" className="space-y-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-[26px] font-bold leading-[1.1] tracking-[-0.035em] text-[#131a15] sm:text-[36px]">
                Everything a Modern PG Needs
              </h2>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#545d57] sm:text-[16px]">
                Built specifically for Indian PG &amp; hostel owners — tenants
                use only WhatsApp, never an extra app.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <ReadingMorphCard
                  key={f.title}
                  title={f.title}
                  author={f.subtitle}
                  synopsis={f.desc}
                  scenes={f.scenes}
                  stats={f.stats}
                  resumeLabel=""
                  width="100%"
                  height="440px"
                />
              ))}
            </div>
          </section>

          {/* Step-by-Step Setup Videos */}
          <section id="videos" className="space-y-8">
            <div className="max-w-2xl">
              <h2 className="text-[26px] font-bold leading-[1.1] tracking-[-0.035em] text-[#131a15] sm:text-[36px]">
                Setup in 5 Minutes — Step-by-Step Videos
              </h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#545d57] sm:text-[16px]">
                Follow these 6 quick 15-second walkthroughs to launch your PG
                yourself.
              </p>
            </div>

            <WarpGrid
              items={WARP_VIDEO_ITEMS}
              warp={1}
              aspect={16 / 9}
              onItemClick={(_, index) => setPlayingCardIndex(index)}
              renderPictureOverlay={(item, index) =>
                playingCardIndex === index ? (
                  <div className="absolute inset-0 z-20">
                    <VideoSlot
                      src={item.videoSrc ?? "/videos/Final-V2.mp4"}
                      title={item.title}
                      compact
                      autoPlayOnMount
                      onExpand={() => {
                        setPlayingCardIndex(null);
                        setActiveVideo(item);
                      }}
                      className="size-full rounded-[16px]"
                    />
                  </div>
                ) : null
              }
            />
          </section>

          {/* Pricing Section */}
          <section id="pricing" className="space-y-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-[26px] font-bold leading-[1.1] tracking-[-0.035em] text-[#131a15] sm:text-[36px]">
                Simple, Transparent Pricing
              </h2>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#545d57] sm:text-[16px]">
                Start with a 7-day free trial (all Pro features unlocked).
                Choose your plan when ready.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className={`relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-white p-6 transition-all duration-300 hover:-translate-y-1 ${
                    plan.highlighted
                      ? "border-2 border-[#059669] shadow-[0_26px_50px_-22px_rgba(5,150,105,0.4)]"
                      : "border border-black/[0.07] shadow-[0_14px_30px_-20px_rgba(5,150,105,0.2),0_2px_6px_rgba(19,26,21,0.03)]"
                  }`}
                >
                  {plan.highlighted && (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "radial-gradient(110% 80% at 100% 0%, rgba(5, 150, 105, 0.09), transparent 58%)",
                      }}
                    />
                  )}
                  <div className="relative">
                    <div className="flex items-start justify-between gap-2 lg:min-h-[64px]">
                      <div className="min-w-0">
                        <h3 className="text-lg font-bold tracking-[-0.015em] text-[#131a15]">
                          {plan.name}
                        </h3>
                        <p className="text-xs text-[#646d67]">{plan.tagline}</p>
                      </div>
                      {plan.badge && (
                        <span
                          className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            plan.highlighted
                              ? "bg-[#dcfce7] text-[#047857]"
                              : "bg-[#f3f5f4] text-[#545d57]"
                          }`}
                        >
                          {plan.highlighted && (
                            <Sparkles className="mr-1 h-3 w-3 shrink-0 text-[#059669]" />
                          )}
                          {plan.badge}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 rounded-2xl border border-black/[0.04] bg-[#f7faf8] px-4 py-3.5">
                      <div className="flex items-baseline gap-1">
                        <span className="font-mono text-[32px] font-bold tracking-tight text-[#131a15]">
                          ₹{plan.priceMonthly}
                        </span>
                        <span className="text-xs font-medium text-[#646d67]">
                          {plan.isTrial && plan.durationDays
                            ? `/${plan.durationDays} days`
                            : "/mo"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#646d67]">
                        {plan.billingNote}
                      </p>
                    </div>

                    <ul className="mt-5 space-y-2.5">
                      {plan.features.map((feat, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-[13.5px] leading-snug text-[#131a15]"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/onboard"
                    className={`relative mt-6 inline-flex h-11 w-full items-center justify-center rounded-full text-sm font-semibold transition-all duration-300 ${
                      plan.highlighted
                        ? "bg-[linear-gradient(110deg,#10b981,#059669_52%,#047857)] text-white shadow-[0_14px_26px_-14px_rgba(5,150,105,0.8)] hover:-translate-y-0.5"
                        : "border border-[#059669]/35 bg-white text-[#047857] hover:-translate-y-0.5 hover:bg-[#f0fdf4]"
                    }`}
                  >
                    Start 7-Day Free Trial
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* Register QR & Contact Card (Hero-Styled White Card with Emerald Radial Accent) */}
          <section
            id="register-qr"
            className="relative overflow-hidden rounded-[26px] border border-[#059669]/20 bg-white p-6 shadow-[0_26px_54px_-24px_rgba(5,150,105,0.28),0_2px_8px_rgba(19,26,21,0.04)] sm:p-8 lg:p-10"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(100% 90% at 100% 0%, rgba(5, 150, 105, 0.1), transparent 62%)",
              }}
            />
            <div className="relative grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
              <div className="min-w-0 space-y-4 lg:col-span-8">
                <h2 className="text-[26px] font-bold leading-[1.1] tracking-[-0.035em] text-[#131a15] sm:text-[34px]">
                  Scan QR to Register Your PG Profile Now
                </h2>
                <p className="max-w-xl text-[14.5px] leading-relaxed text-[#545d57] sm:text-[15.5px]">
                  Scan this QR code from any phone camera to open the PG
                  registration form directly, or click below. Need help setting
                  up? Call or WhatsApp Asodia Kushal directly.
                </p>
                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
                  <Link
                    href="/onboard"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(110deg,#10b981,#059669_52%,#047857)] px-6 text-sm font-semibold text-white shadow-[0_14px_26px_-14px_rgba(5,150,105,0.8)] transition-transform duration-300 hover:-translate-y-0.5 sm:w-auto"
                  >
                    <span>Open Registration Form</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="tel:+919978217711"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#059669]/35 bg-white px-5 text-sm font-semibold text-[#047857] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#f0fdf4] sm:w-auto"
                  >
                    <Phone className="h-4 w-4 text-[#059669]" />
                    <span>+91 9978217711</span>
                  </a>
                </div>
              </div>

              <div className="flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#059669]/15 bg-[#f7faf8] p-4 text-[#131a15] lg:col-span-4">
                <QrReveal value={onboardLink} label={onboardLink} />
              </div>
            </div>
          </section>
        </main>

        <RuixenGradientFooter gradientHeight="28vh" minReveal={0.05}>
          <div className="mx-auto max-w-6xl px-4 pb-6 sm:px-6">
            <QwintechFooter />
          </div>
        </RuixenGradientFooter>
      </div>

      {/* Video Player Modal for Self-Serve Onboarding WarpGrid */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#131a15]/60 p-4 backdrop-blur-sm"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-[24px] border border-[#059669]/20 bg-white p-4 shadow-[0_32px_70px_-24px_rgba(5,150,105,0.45)] sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                {activeVideo.badge && (
                  <span className="inline-flex rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#047857]">
                    {activeVideo.badge}
                  </span>
                )}
                <h3 className="mt-1.5 text-lg font-bold tracking-[-0.02em] text-[#131a15] sm:text-xl">
                  {activeVideo.title}
                </h3>
                {activeVideo.meta && (
                  <p className="mt-0.5 text-xs text-[#545d57] sm:text-sm">
                    {activeVideo.meta}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="Close video"
                className="grid size-9 shrink-0 place-items-center rounded-full border border-black/10 text-[#545d57] transition-colors hover:bg-[#f3f5f4] hover:text-[#131a15]"
              >
                <X className="size-4" />
              </button>
            </div>
            <VideoSlot
              src={activeVideo.videoSrc ?? "/videos/demo.mp4"}
              title={activeVideo.title}
            />
          </div>
        </div>
      )}
    </div>
  );
}
