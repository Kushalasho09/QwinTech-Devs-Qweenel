# Qweenel UI Cleanup & Removal Log

This document tracks every UI element removed, hidden on mobile, or reorganized during the UI/UX cleanup review so everything can be reviewed before final production deployment.

---

## 1. App Bar / Navigation Shell (`src/components/dashboard-shell.tsx`)
- **Removed:** Notification Bell button (`<Bell />` + red dot) from both **Mobile Top Header** and **Desktop Header** (notifications are not a feature in the app).
- **Hidden on Mobile (`hidden sm:block`):** `QwintechFooter` card at the bottom of the Owner Dashboard (`<div className="hidden sm:block"><QwintechFooter /></div>`).
- **Added:** Dedicated **Contact Us** screen (`ownerTab === "contact"`) accessible from the Mobile `...` **More** menu, containing `Qwintech Devs`, `Asodia Kushal`, and one-tap **Chat on WhatsApp**, **Call (`+91 9978217711`)**, and **Email (`kushalasho39@gmail.com`)** buttons.

---

## 2. Dashboard / Overview Tab (`src/components/views/overview-view.tsx`)
- **Hidden on Mobile (`hidden sm:block`):** `Recent Tenant Responses` table on mobile view (clipped horizontally on small screens; `Plates` card already shows the live count; kept visible on desktop/tablet).

---

## 3. Rooms & Beds Tab (`src/components/views/rooms-view.tsx`)
- **Removed:** Duplicate `Rooms & Beds | All Tenants` sub-tab switcher and the embedded `All Tenants` directory view (since the app already has a dedicated `Tenants` tab).
- **Removed:** `Copy Notice Link` button from the Rooms action bar.
- **Reorganized Top Bar:**
  - Row 1 (50/50 equal width on mobile): `+ Room` | `+ Tenant` (or `All Full`).
  - Row 2 (edge-to-edge balanced): `All (N) | Vacant (N)` filter pill on the left + `Import CSV` button on the right.
- **Converted to Collapsible Accordions:** Room cards now render as slim 1-line dropdown bars (`Room Name`, `AC/Non-AC`, `₹/bed · X/Y occupied`, `Vacant/Full` badge, chevron) and **stay collapsed by default** until tapped.

---

## 4. Billing & Rent Tab (`src/components/views/billing-view.tsx`)
- **Removed:** Developer testing buttons **`Simulate Bill`** and **`Simulate Receipt`** (`WaSimulateModal` + `renderBillMessage` + `generateFernlyReceiptPng` usage in Billing tab).
- **Collapsed by Default:** `Electricity Meter Split` card is now a collapsible dropdown (`⚡ Electricity Meter Split · ₹X/unit ⌄`) so 30+ room meter cards don't push the Rent Ledger down.
- **Collapsed by Default:** Room dropdowns inside `Monthly Rent Ledger` now start collapsed (matching the Rooms tab).
- **Simplified & Owner-Convenience Improvements:**
  - `Auto Rent Reminder` & `Overdue` banners unified into a compact 1-line bar with a **`Remind`** button in both states.
  - `Monthly Rent & UPI Invoice Ledger` header simplified to `Monthly Rent Ledger` + smart **`Send Bills (N)`** button (shows `All Paid` when 0 unpaid).
  - Filter pill simplified to **`All (N) | Pending (M)`**.
  - Rooms with pending rent auto-sort to the top (`Pending` first, `All Paid` below).
  - Room row amount now shows the actual **pending amount** when pending > 0 (matching the top `Pending` card 100%).
  - Top `Pending (N)` card is now tappable as a 1-tap filter shortcut.
  - `Uploaded Payment Screenshots (N)` header shortened to **`Payment Proofs (N)`** for clean 1-line mobile alignment.
  - Paid tenant row now shows **`Undo`** (with an "Are you sure?" confirmation modal) + **`Rent Receipt`** (1-tap PNG receipt download) side-by-side.
- **Added:** Top 2-column Financial Snapshot (`Pending (N)` vs `Collected (N)`) and an amber dot indicator on `Proofs (N)` when payment proofs are waiting for review.

---

## 5. Weekly Menu Tab (`src/components/views/menu-view.tsx`)
- **Removed:** Developer testing button **`Simulate Menu Poll`** (`WaSimulateModal` + `renderMenuIntro` usage in Menu tab).
- **Moved & Improved:** **`Save & Sync Weekly Menu`** button moved to the bottom after Breakfast, Lunch, and Dinner cards, and stays **disabled** until the owner edits a dish or meal timing (`hasEdits`).

---

## 6. Chef & Kitchen Tab (`src/components/views/chef-view.tsx`)
- **Removed:** Developer testing button **`Simulate Chef Msg`** (`WaSimulateModal` + `renderChefMessage` usage in Chef tab).
- **Removed:** Top **`Send to All Chefs (N)`** button (auto-send handles daily headcount automatically).
- **List-First Layout + Add Modals:** Removed the inline creation forms inside **PG Chefs** and **Cleaning & Staff** cards. Both now display the clean roster list first with **`+ Add Chef`** / **`+ Add Staff`** buttons in their headers that open clean modals.
- **Added:** Live **WhatsApp Preview** bubble below `Chef WhatsApp Message Template` that renders dynamic counts, menus, and `*bold*` formatting in real time as the owner edits.

---

## 7. Tenants & Receipts Tab (`src/components/views/tenants-view.tsx`)
- **Compact Spotlight Card (50%+ shorter on mobile):**
  - Phone number moved under the tenant name (`Room A1 · Bed A · +91 ...`) and `Edit` moved to a compact pencil icon button in the header.
  - 5 stacked full-width action buttons replaced with a clean **2×2 grid** (`Rent Receipt`, `Deposit Receipt`, `Reg. PDF`, `View Details`).
  - `Profile Incomplete` box slimmed to a single-line **`KYC Pending (N)`** strip with `Send` + copy link buttons.
  - **Police Verification** converted into a **collapsible accordion** (closed by default) with a 3-column `PDF | Copy | GujHome` action row inside.

---

## 8. Tenant Complaints Tab (`src/components/views/complaints-view.tsx`)
- **Removed:** `Complaint Link for PG` card (`Copy Link` / `Copy Bio Text`) — will be placed in a dedicated **Links** tab alongside Notice Link, etc.
- **Cleaned Up:** Replaced the 3-row wrapping filter grid (`All`, `Open`, `In Progress`, `Staff Responses`, `Resolved`) with a single clean horizontal scrollable pill row (`All`, `Open`, `In Progress`, `Staff`, `Resolved`).

---

## 9. WhatsApp Bot Tab (`src/components/views/bot-view.tsx`)
- **Removed:** **`Post Live Meal Poll to PG Group`** card and **`Test 1-on-1 Rent / UPI WhatsApp DM`** card (along with unused poll/DM form state and handlers).

---

## 10. Subscription & Plans Tab (`src/components/views/owner-subscription-view.tsx`)
- **Updated Copy:** Replaced outdated *"with payment screenshot verification"* subtitle with *"Manage your plan validity, add a PG, or upgrade anytime."*
- **Cleaned Header:** Moved the status badge inside the Current Plan card so `Add New PG` sits cleanly on its own.
- **Mobile Ordering:** Highlighted `Pro` plan (`₹999`) now appears first on mobile (`order-first md:order-none`).

---

## 11. PG Profile Tab (`src/components/views/profile-view.tsx`)
- **Added PG Links & Group Bio Hub:** Added a collapsible **PG Links & Group Bio** section with 1-tap `Copy` buttons for **Complaint Portal**, **Rent Pay & Proof**, and **Notice / Vacating** links, plus a **`Copy All Links for WhatsApp Group Bio`** button.
- **Collapsible Accordions:** Converted **Property Details**, **UPI Billing & Mess Automation**, **Automation & Service Controls**, **WhatsApp Message Templates**, and **Owner Digital Signature** into clean collapsible accordions (closed by default when unlocked; `Property` & `Billing` stay open during initial setup) with a unified **`Update PG Profile`** save bar at the bottom.
