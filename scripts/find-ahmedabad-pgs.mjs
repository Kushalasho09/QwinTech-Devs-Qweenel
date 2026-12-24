#!/usr/bin/env node
/**
 * Ahmedabad PG Lead Finder (Google Places API v1 + Public Website Email Extractor)
 *
 * Usage:
 *   node scripts/find-ahmedabad-pgs.mjs
 *
 * Output:
 *   data/ahmedabad-pg-leads.csv
 */

import fs from "node:fs";
import path from "node:path";

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv();

const API_KEY = process.env.GOOGLE_PLACES_API_KEY;
if (!API_KEY) {
  console.error("Missing GOOGLE_PLACES_API_KEY in .env");
  process.exit(1);
}

const AHMEDABAD_AREAS = [
  "Navrangpura",
  "Gulbai Tekra",
  "Gujarat University",
  "CG Road",
  "Ellisbridge",
  "Gota",
  "SG Highway",
  "Vastrapur",
  "Bopal",
  "South Bopal",
  "Shela",
  "Satellite",
  "Jodhpur",
  "Anandnagar",
  "Prahlad Nagar",
  "Makarba",
  "Sarkhej",
  "Paldi",
  "Vasna",
  "Ambawadi",
  "Naranpura",
  "Memnagar",
  "Thaltej",
  "Bodakdev",
  "Science City",
  "Sola",
  "Ghatlodia",
  "Chandlodia",
  "Ranip",
  "New Ranip",
  "Sabarmati",
  "Chandkheda",
  "Motera",
  "Vaishnodevi Circle",
  "Jagatpur",
  "Nikol",
  "Naroda",
  "Bapunagar",
  "Vastral",
  "Odhav",
  "Maninagar",
  "Isanpur",
];

const QUERY_TYPES = [
  { label: "Boys", suffix: "boys PG hostel" },
  { label: "Girls", suffix: "girls PG hostel" },
  { label: "Co-living", suffix: "PG accommodation paying guest" },
];

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.googleMapsUri",
  "places.rating",
  "places.userRatingCount",
  "nextPageToken",
].join(",");

function isNonPgHotel(name) {
  const lower = (name || "").toLowerCase();
  if (/\b(pg|p\.g\.|paying guest|hostel|chhatralaya|dormitory|co-?living|coliving)\b/.test(lower)) {
    return false;
  }
  return /\b(hotel|resort|motel|oyo|ginger|marriott|hyatt|novotel|radisson|taj|itc|lemontree)\b/.test(lower);
}

function inferCategory(name, fallbackLabel) {
  const lower = (name || "").toLowerCase();
  if (/\b(girls|girl|ladies|women|woman|female|kanya)\b/.test(lower)) return "Girls";
  if (/\b(boys|boy|gents|men|male)\b/.test(lower)) return "Boys";
  if (/\b(co-?living|coliving|unisex)\b/.test(lower)) return "Co-living";
  return fallbackLabel;
}

function estimateScale(ratingCount) {
  const n = Number(ratingCount) || 0;
  if (n >= 80) return "Large (50+ reviews - Pro/Multi-PG)";
  if (n >= 25) return "Medium (25-79 reviews)";
  return "Small / New";
}

function normalizePhone(intl, nat) {
  const raw = (intl || nat || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (digits.length >= 10) {
    return `+91 ${digits.slice(-10)}`;
  }
  return raw;
}

async function extractPublicEmail(websiteUri) {
  if (!websiteUri) return "";
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(websiteUri, {
      signal: controller.signal,
      headers: { "User-Agent": "QweenelLeadResearch/1.0" },
    });
    clearTimeout(timer);
    if (!res.ok) return "";
    const html = await res.text();
    const match = html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
    const clean = match.find(
      (e) =>
        !e.endsWith(".png") &&
        !e.endsWith(".jpg") &&
        !e.includes("sentry") &&
        !e.includes("example.com") &&
        !e.includes("wixpress")
    );
    return clean || "";
  } catch {
    return "";
  }
}

async function searchText(textQuery, pageToken) {
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": API_KEY,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery,
      pageSize: 20,
      ...(pageToken ? { pageToken } : {}),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `HTTP ${res.status}`);
  }
  return data;
}

function csvEscape(val) {
  const str = String(val ?? "").replace(/\r?\n/g, " ").trim();
  if (/[",]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

async function main() {
  const seen = new Map();
  let apiCalls = 0;

  console.log("Searching Ahmedabad PGs across", AHMEDABAD_AREAS.length, "areas...");

  for (const area of AHMEDABAD_AREAS) {
    for (const qType of QUERY_TYPES) {
      let pageToken;
      for (let page = 0; page < 3; page++) {
        const query = `${qType.suffix} in ${area}, Ahmedabad`;
        try {
          apiCalls++;
          const data = await searchText(query, pageToken);
          const places = Array.isArray(data.places) ? data.places : [];
          for (const p of places) {
            if (!p.id) continue;
            const name = p.displayName?.text || "";
            if (isNonPgHotel(name)) continue;
            const phone = normalizePhone(
              p.internationalPhoneNumber,
              p.nationalPhoneNumber
            );
            if (!seen.has(p.id)) {
              seen.set(p.id, {
                id: p.id,
                pgName: name,
                category: inferCategory(name, qType.label),
                area,
                address: p.formattedAddress || "",
                phone,
                email: "",
                ownerName: "",
                rating: p.rating || "",
                reviewCount: p.userRatingCount || 0,
                scale: estimateScale(p.userRatingCount),
                website: p.websiteUri || "",
                googleMapsUrl: p.googleMapsUri || "",
                outreachStatus: "New",
              });
            }
          }
          pageToken = data.nextPageToken;
          if (!pageToken) break;
          await new Promise((r) => setTimeout(r, 300));
        } catch (err) {
          console.error(`Error for "${query}":`, err.message);
          break;
        }
      }
    }
    console.log(`Area done: ${area} | Unique PGs so far: ${seen.size}`);
  }

  // Enrich public emails from websites (concurrency 8)
  const leads = Array.from(seen.values());
  const withWeb = leads.filter((l) => l.website);
  console.log(`Checking ${withWeb.length} PG websites for public contact email...`);
  for (let i = 0; i < withWeb.length; i += 8) {
    await Promise.all(
      withWeb.slice(i, i + 8).map(async (lead) => {
        lead.email = await extractPublicEmail(lead.website);
      })
    );
  }

  // Sort by reviewCount descending (biggest PGs first)
  leads.sort((a, b) => (Number(b.reviewCount) || 0) - (Number(a.reviewCount) || 0));

  const headers = [
    "PG Name",
    "Category",
    "Area",
    "Address",
    "Phone Number",
    "Public Email",
    "Owner Name",
    "Rating",
    "Reviews",
    "Estimated Scale",
    "Website",
    "Google Maps Link",
    "Outreach Status",
  ];

  const rows = [
    headers.join(","),
    ...leads.map((l) =>
      [
        l.pgName,
        l.category,
        l.area,
        l.address,
        l.phone,
        l.email,
        l.ownerName,
        l.rating,
        l.reviewCount,
        l.scale,
        l.website,
        l.googleMapsUrl,
        l.outreachStatus,
      ]
        .map(csvEscape)
        .join(",")
    ),
  ];

  const outPath = path.join(process.cwd(), "data", "ahmedabad-pg-leads.csv");
  fs.writeFileSync(outPath, "\uFEFF" + rows.join("\n"), "utf8");

  const withPhone = leads.filter((l) => l.phone).length;
  const withEmail = leads.filter((l) => l.email).length;
  console.log("\nDone!");
  console.log(`API requests made: ${apiCalls}`);
  console.log(`Total unique Ahmedabad PGs: ${leads.length}`);
  console.log(`With phone number: ${withPhone}`);
  console.log(`With public email: ${withEmail}`);
  console.log(`Saved CSV: ${outPath}`);
}

main();
