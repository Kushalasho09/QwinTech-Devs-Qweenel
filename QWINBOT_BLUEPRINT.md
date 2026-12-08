# QwinBot — Product, Business & Technical Blueprint
**Company:** Qwintech Devs  
**Product:** QwinBot (WhatsApp Automation + Web Admin Platform)  
**First Vertical:** PG & Mess Operations (Ahmedabad / Gujarat Launch)  
**Project Path:** `/Volumes/SSD/kushal_flutter/qwinbot`

---

## 1. The Core Problem (Validated from Real PG Workflow)
PG owners and hostel managers (e.g., Navrangpura, Vastrapur, SG Highway, Prahlad Nagar in Ahmedabad) currently manage daily operations manually:
- **Daily Meal Polls:** Owner manually types & posts a WhatsApp Group Poll (`Tomorrow Menu` with Breakfast, Lunch, Dinner options) every day to estimate kitchen headcount.
- **Public Rent Reminders:** Owner posts rent due messages in the public group (`"Pay your rent in cash by 7/12/2026"`) instead of private 1-on-1 reminders to only pending tenants.
- **Room Electricity Billing:** Owner walks room-to-room noting electricity meter readings on paper and manually splits bills among roommates.
- **Multi-Language Reality:** Group notices and complaints happen in English, Hindi, and Gujarati (including Roman Gujarati).
- **App Fatigue:** Students/tenants refuse to download separate PG apps; owners don't want to manage heavy Android/iOS apps either.

---

## 2. Product Architecture ("Zero App Download")
- **Tenants / Students → 100% WhatsApp:** No app install, no web login. They vote on the daily `Tomorrow Menu` poll in their PG group and receive private 1-on-1 rent/electricity bills + UPI links.
- **PG Owner → Standalone Responsive Web App (PWA):** Works on mobile browser and laptop (`app.qwinbot.in/dashboard`). Clean Shadcn UI (`new-york`, `slate` + `emerald`, Light/Dark mode).
  - **Kitchen & Live Count:** Real-time Breakfast / Lunch / Dinner plate count + cook summary trigger.
  - **Weekly Menu Planner:** Mon–Sun menu templates + 1-tap quick dish chips + auto-broadcast schedule.
  - **Rooms & Beds:** Floor-wise room grid, AC/Non-AC tags, occupied vs. vacant beds.
  - **Rent & Electricity Split:** Previous/Current meter reading input → auto per-head split + Guest meal charges + 1-tap WhatsApp UPI bill.
  - **WhatsApp Bot Settings:** Group link / QR connection, cutoff lock rules, multi-language templates (English / Hindi / Gujarati).

---

## 3. Multi-Tenant SaaS & Super Admin Control
- **Single Codebase & URL:** One deployed platform (`app.qwinbot.in`), NOT separate deployments per PG. Every record is scoped by `pg_id`.
- **Two Roles:**
  1. `PG_OWNER` (`/dashboard`): Sees only their own PG, rooms, tenants, menu, and bot.
  2. `SUPER_ADMIN` (`/admin` — Qwintech Devs): Sees all onboarded PGs, bed counts, active/trial/expired subscription status, total MRR, and a **1-click bot pause/kill switch** for unpaid accounts.

---

## 4. WhatsApp Integration Strategy (Key Technical Decision)
| Approach | Capability | Pros | Cons / Requirements |
| :--- | :--- | :--- | :--- |
| **Option 1: WhatsApp Web Bridge (`Baileys` / `whatsapp-web.js`)** | Posts native **`Tomorrow Menu` Polls directly inside existing PG WhatsApp Groups**, reads live votes, and sends 1-on-1 rent DMs | Matches exact current PG habit; zero behavior change for tenants | Needs an always-on Node.js worker (Railway / Render / VPS), not serverless Vercel alone; unofficial bridge |
| **Option 2: Official Meta WhatsApp Cloud API** | Sends 1-on-1 interactive button messages (`[Eating]` / `[Skip]` / `[Guest]`) and private rent/UPI reminders | 100% official, zero ban risk; customer replies within 24h window cost ₹0; utility templates ~₹0.12–₹0.15/msg | Cannot post polls inside WhatsApp Groups |

---

## 5. On-the-Spot 5-Minute PG Onboarding Flow
When pitching a PG owner in person and they say "Yes":
1. **Create PG Account (1 min):** Open `/admin` → Add PG name, owner phone, and activate 14-day free trial.
2. **Connect WhatsApp Group (2 min):**
   - *Via QR Scan:* Owner scans QR on dashboard → selects their existing PG WhatsApp group.
   - *Or Bot Number:* Owner adds QwinBot's number to their group as Admin → dashboard auto-detects and links the group.
3. **Live Proof (2 min):** Click *"Send Tomorrow Menu Poll"* → Poll appears inside their PG group immediately.

---

## 6. Competitor Landscape & Pricing Strategy
### Market Pricing Observed (India)
- **EasyAavaas:** ₹0/month (requires tenant app download)
- **My PG Manager:** ₹159/month flat (basic ledger, no WhatsApp group poll automation)
- **PGHandle:** Free tier / ₹199–₹399/month
- **TrackMyPG:** ₹299–₹999/month
- **PG Setu:** ₹19 per occupied bed/month (~₹950/mo for 50 beds)
- **RentOk:** ₹40–₹60 per tenant/month (~₹2,000–₹3,000/mo for 50 beds)

### QwinBot Locked Pricing (Simple Flat Tiers)
- **Free Trial:** 14 days (to prove value with zero friction)
- **Small PG (up to 40 beds):** **₹499 / month** (or **₹4,990 / year** — 2 months free)
- **Standard PG (41–100 beds):** **₹999 / month** (or **₹9,990 / year** — 2 months free)
- **Optional Setup Fee:** ₹1,000–₹1,500 one-time *"Done-For-You Setup"* (waived on yearly plans)

**Why Flat ₹499 / ₹999 Wins:**
- Undercuts PG Setu (₹19/bed) and RentOk (₹40–₹60/bed) without racing to the bottom against ₹0–₹159 ledger apps.
- Avoids monthly disputes over fluctuating bed occupancy.
- Easy to automate via Razorpay / UPI AutoPay.

---

## 7. Tech Stack & Infrastructure
- **Frontend + Web API:** Next.js 16 (App Router, TypeScript, Tailwind CSS v4, `lucide-react`)
- **UI System:** Shadcn `new-york` aesthetic, `slate` base + `emerald` primary accent, Light/Dark mode
- **Database (Planned):** Supabase / Neon (PostgreSQL) — 5 core tables (`pgs`, `rooms`, `tenants`, `weekly_menu`, `meal_responses`) + `super_admin` & `subscriptions`
- **Hosting:** Vercel (Web App) + Railway/Render/VPS (if running `Baileys` WhatsApp Group Bot worker)
- **Payments:** Razorpay Subscriptions / UPI links

---

## 8. Current Build Status & Next Steps
- [x] Project scaffolded at `/Volumes/SSD/kushal_flutter/qwinbot`
- [x] Shadcn `slate` + `emerald` Light/Dark UI built (Overview, Weekly Menu, Rooms & Beds, Rent & Electricity, WhatsApp Bot views)
- [ ] Decide & design **QwinBot Logo**
- [ ] Add Super Admin (`/admin`) + Multi-language (Gujarati/Hindi/English) templates + WhatsApp Group Poll preview
- [ ] Connect real PostgreSQL (Supabase) + Authentication + WhatsApp worker (`Baileys` or Meta Cloud API)
- [ ] Pilot live at 1st PG (*Shyam Sundar PG*) for 14 days
