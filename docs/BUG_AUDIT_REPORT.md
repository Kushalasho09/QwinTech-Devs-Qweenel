# Qweenel (QwinBot) — Full Web & Backend Bug Audit Report

> **Mode:** Read-Only Audit (Zero application code was modified)
> **Total Verified Findings:** **56**

## Executive Summary

| Severity | Count | Priority |
| :--- | :---: | :--- |
| **Critical** | 10 | Fix immediately before scaling / public marketing |
| **High** | 26 | Fix in first patch batch (multi-PG, WhatsApp routing, payments) |
| **Medium** | 15 | Fix for stability, data accuracy, and UX polish |
| **Low** | 5 | Cleanup / hardening |

---

## Critical Severity (10)

### C1. Static, trivially forgeable admin session cookie value ("authenticated")
- **Category:** Security | **Shard:** Auth, Security & Core Store API
- **File:** `src/app/api/admin-auth/route.ts` (Lines: `12-18, 41-47`)
- **Root Cause:** POST sets the qwinbot_admin_session cookie to the static literal string "authenticated", and GET validates authentication solely by checking token === "authenticated".
- **Impact:** Any attacker can bypass admin authentication trivially by setting Cookie: qwinbot_admin_session=authenticated without knowing the phone number or passcode.
- **Recommended Fix:** Issue a cryptographically random session token or HMAC-SHA256 signed payload (with expiration and server-side secret) for qwinbot_admin_session, verify the signature/token in GET and all admin API routes, and set secure: process.env.NODE_ENV === "production".

### C2. Unauthenticated order creation & client-controlled order amount (price tampering)
- **Category:** Security | **Shard:** Payments, Razorpay & Reminders APIs
- **File:** `src/app/api/create-order/route.ts` (Lines: `4-47`)
- **Root Cause:** POST /api/create-order has no authentication check and directly trusts client-supplied body.amount and body.currency without looking up the subscription plan price on the server. It also omits order notes needed by the webhook.
- **Impact:** An unauthenticated attacker can create a Razorpay order for ₹1 (100 paise) and use the resulting valid payment signature to pass /api/verify-payment and activate high-value subscription plans, or abuse the server's Razorpay credentials to create arbitrary orders.
- **Recommended Fix:** Authenticate the caller, accept planId and pgCount instead of raw amount/currency, look up the authoritative plan price server-side from the database/config, compute the order amount in paise on the server, and attach pgId/planId/pgCount metadata in Razorpay order notes.

### C3. Unsigned raw phone number in owner session cookie allows trivial account impersonation
- **Category:** Security | **Shard:** Auth, Security & Core Store API
- **File:** `src/app/api/owner-auth/route.ts` (Lines: `12-27, 70-75`)
- **Root Cause:** POST stores the raw 10-digit owner phone number directly in qwinbot_owner_session without any cryptographic signature or opaque token, and GET trusts the raw cookie value to look up the PG owner.
- **Impact:** Anyone who knows a PG owner's 10-digit phone number can impersonate that owner by sending Cookie: qwinbot_owner_session=<10-digit-phone>, bypassing passcode verification.
- **Recommended Fix:** Sign the session cookie with HMAC-SHA256 using a server-side secret (or store opaque random session tokens server-side with expiry), verify the signature/token on every request, and add secure: process.env.NODE_ENV === "production" to cookie options.

### C4. Unauthenticated payment proof access, approval (PATCH), and full database leak
- **Category:** Security | **Shard:** Payments, Razorpay & Reminders APIs
- **File:** `src/app/api/payment-proof/route.ts` (Lines: `56-135, 212-272`)
- **Root Cause:** GET and PATCH handlers in /api/payment-proof perform no authentication or authorization checks, and PATCH returns the entire db object ({ ok: true, db }) on line 265.
- **Impact:** Anyone on the internet can enumerate all tenants, room numbers, bills, and UTR numbers via GET ?list=1, approve any pending payment proof via PATCH to mark rent as paid, and receive the entire application database (all PG clients, tenants, payment history, and settings) in the PATCH response.
- **Recommended Fix:** Enforce owner/admin authentication on GET ?list=1, GET ?file=, and PATCH /api/payment-proof; scope tenant invoice/upload access appropriately; and return only the updated proof/status in PATCH instead of the entire db object.

### C5. Unauthenticated GET /api/store exposes entire database including PG passcodes and all tenants' PII
- **Category:** Security | **Shard:** Auth, Security & Core Store API
- **File:** `src/app/api/store/route.ts` (Lines: `98-101`)
- **Root Cause:** GET() performs no authentication or session cookie check and returns the entire raw QwinBotDb object from readDb() via NextResponse.json(db).
- **Impact:** Any unauthenticated caller can read all PG passcodes, owner phone numbers, tenant PII (Aadhaar, phone numbers, emergency/father contacts, addresses, signatures), complaints, payment proofs, Razorpay logs, and admin UPI settings. Leaked passcodes and owner phones allow immediate account takeover via /api/owner-auth.
- **Recommended Fix:** Require a verified owner or admin session on GET /api/store. Return only the authenticated PG's scoped records for owners (stripping sensitive fields like passcode and other PGs' data), and only return full data to a verified admin session. Also strip passcodes from POST responses.

### C6. Complete absence of authentication and authorization (IDOR & admin privilege escalation) in POST /api/store
- **Category:** Security | **Shard:** Auth, Security & Core Store API
- **File:** `src/app/api/store/route.ts` (Lines: `103-1147`)
- **Root Cause:** POST() never reads or validates qwinbot_owner_session or qwinbot_admin_session cookies, and none of the ~30 action handlers verify caller identity, admin role, or resource ownership (pgId) before mutating the database.
- **Impact:** Any unauthenticated user or malicious PG owner can delete any PG (delete_pg), toggle bots, approve their own subscription requests (review_subscription_request), alter plans/admin payment UPI settings (update_plans, update_admin_payment), or read/modify/delete any other PG's rooms, tenants, menus, bills, staff, chefs, and complaints (IDOR). send_all_bills also mutates tenants across all PGs globally.
- **Recommended Fix:** Enforce server-side session verification on POST /api/store. Separate admin-only actions (delete_pg, set_pg_status, toggle_pg_bot, update_plans, update_admin_payment, review_subscription_request, simulate_pg_expiry, update_onboarding_template) behind verified admin auth, and scope all owner actions (rooms, tenants, menus, bills, chefs, staff, complaints) to the authenticated owner's pgId(s) verified against their session.

### C7. Unauthenticated IDOR exposing Aadhaar/PII and allowing financial field tampering in /api/tenant-profile/[tenantId]
- **Category:** Security | **Shard:** WhatsApp API, Worker & Tenant/Staff APIs
- **File:** `src/app/api/tenant-profile/[tenantId]/route.ts` (Lines: `5-46, 48-127`)
- **Root Cause:** GET and POST /api/tenant-profile/[tenantId] perform no authentication or ownership check and allow overwriting arbitrary tenant fields including depositAmount.
- **Impact:** Any unauthenticated caller can read sensitive tenant PII (Aadhaar number, Aadhaar photo, signature, photo, father/emergency phones, DOB, email, deposit) and overwrite profile or financial fields including depositAmount and depositDate.
- **Recommended Fix:** Require authenticated owner/admin or a verified tenant-specific token/session, disallow unauthenticated modification of financial/lease fields (depositAmount, depositDate, stayStartDate, stayEndDate), and resolve pgName from the tenant's pgId.

### C8. Missing server-side Razorpay amount/status verification & trust in client-supplied payment metadata
- **Category:** Security | **Shard:** Payments, Razorpay & Reminders APIs
- **File:** `src/app/api/verify-payment/route.ts` (Lines: `5-112`)
- **Root Cause:** POST /api/verify-payment has no authentication, only checks the HMAC signature of orderId|paymentId, and never queries Razorpay's API to verify the actual captured amount, currency, or order status. It trusts client-supplied amount, currency, pgId, and planId when writing to db.razorpayPayments.
- **Impact:** An attacker who pays ₹1 for a tampered order can submit arbitrary amount (e.g., full plan price), planId, and pgId in the verify-payment request body, causing the server to record a full-price 'paid' transaction without verifying the actual amount paid in Razorpay.
- **Recommended Fix:** Require authentication, fetch the order and payment from Razorpay's server-side API (orders.fetch / payments.fetch) to verify status === 'captured' and that amount/currency match the expected server-computed plan price, and trigger plan activation atomically on the server.

### C9. Unauthenticated requests to /api/whatsapp default to admin scope
- **Category:** Security | **Shard:** WhatsApp API, Worker & Tenant/Staff APIs
- **File:** `src/app/api/whatsapp/route.ts` (Lines: `46-57, 63-67, 112-123`)
- **Root Cause:** resolveAuthorizedScope falls through to `return { scope: "admin" }` when neither ADMIN_COOKIE nor OWNER_COOKIE is present and no requestedScope is supplied.
- **Impact:** Any unauthenticated caller omitting the scope parameter can read the admin WhatsApp QR code, pairing code, connected user, groups, and activity log, or invoke privileged actions (connect, disconnect/wipe session, send-poll, send-group, send-dm) on the admin WhatsApp account.
- **Recommended Fix:** Remove the unauthenticated fallback to { scope: "admin" } in resolveAuthorizedScope and return { scope: null, error: "Unauthorized" } when neither valid admin nor owner session is present. Restrict public onboarding actions explicitly if needed.

### C10. Forgeable unsigned cookies used for WhatsApp scope authorization
- **Category:** Security | **Shard:** WhatsApp API, Worker & Tenant/Staff APIs
- **File:** `src/app/api/whatsapp/route.ts` (Lines: `18-19, 34-43`)
- **Root Cause:** ADMIN_COOKIE is compared against the static string "authenticated" and OWNER_COOKIE is trusted as a raw phone number without cryptographic signature or server-side session lookup.
- **Impact:** Anyone can forge admin or any PG owner session by setting a plain cookie value (e.g., qwinbot_admin_session=authenticated or qwinbot_owner_session=<ownerPhone>), gaining full control over that PG's WhatsApp session.
- **Recommended Fix:** Sign session cookies with HMAC or store opaque random session tokens server-side and verify them before resolving scope.

---

## High Severity (26)

### H1. Webhook does not activate subscription plans and relies on unset order notes
- **Category:** Backend/API | **Shard:** Payments, Razorpay & Reminders APIs
- **File:** `src/app/api/razorpay-webhook/route.ts` (Lines: `58-91`)
- **Root Cause:** The payment.captured webhook handler only appends a record to db.razorpayPayments and never activates the PG subscription or creates/approves a subscriptionRequest. It also reads pgId/planId/owner metadata from entity.notes, which create-order/route.ts never sets, and logs amount in rupees while verify-payment logs raw client-supplied amount.
- **Impact:** If a user closes the browser after paying before the client-side verify-payment/onRequestPlan flow completes, the payment is captured in Razorpay and logged in razorpayPayments (with undefined pgId/planId) but the PG's subscription plan is never activated.
- **Recommended Fix:** Attach pgId, planId, pgCount, and owner metadata in create-order's Razorpay notes, and update the webhook's payment.captured handler to idempotently activate/renew the PG's subscription plan and reconcile payment records consistently with verify-payment.

### H2. Onboarding ignores non-409 /api/store errors and reports WhatsApp delivery as "sent" without awaiting
- **Category:** Backend/API | **Shard:** Public & Auth App Pages
- **File:** `src/app/onboard/page.tsx` (Lines: `192-212, 229-258`)
- **Root Cause:** handleSubmit only checks storeRes.status === 409 (line 209) and ignores other !storeRes.ok statuses. It also fires fetch("/api/whatsapp", ...) without awaiting or checking res.ok (lines 229-236), and unconditionally calls setWaStatus("sent") (line 256) if auto-login falls through.
- **Impact:** If PG creation fails with a 400/500 error, the user still sees a success screen and receives a WhatsApp message with an invalid passcode; if the WhatsApp sender is offline or fails, the UI falsely claims the 4-digit login code was delivered on WhatsApp.
- **Recommended Fix:** Check if (!storeRes.ok) and abort with an inline error before sending WhatsApp or auth requests; await the /api/whatsapp response and set waStatus to "not_linked" when !waRes.ok or connected === false.

### H3. handleSendAllBills is not PG-scoped and does not send WhatsApp bills
- **Category:** Backend/API | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/dashboard-shell.tsx` (Lines: `592-594`)
- **Root Cause:** `handleSendAllBills` calls `mutateStore("send_all_bills")` without passing `pgId` and without invoking `sendLiveWhatsAppBill`.
- **Impact:** Clicking "Send Bills" in BillingView marks pending tenants in all PGs as "sent" without actually dispatching any WhatsApp bill messages.
- **Recommended Fix:** Pass pgId: matchedPg?.id to mutateStore("send_all_bills", { pgId: matchedPg?.id }) (and update /api/store to filter by pgId), and call sendLiveWhatsAppBill for each unpaid tenant in pgTenants.

### H4. Overdue reminder button does not pass pgId to /api/rent-reminders
- **Category:** Backend/API | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/views/billing-view.tsx` (Lines: `190-209`)
- **Root Cause:** `handleSendReminders` calls `POST /api/rent-reminders` with `{ origin, force: true }` without passing `pgId`, causing the endpoint to default to `db.pgClients[0]` and all tenants.
- **Impact:** Clicking "Remind" on an overdue banner while viewing a secondary PG triggers reminders using the wrong PG's settings and tenants.
- **Recommended Fix:** Pass pgId as a prop to BillingView and include it in the POST /api/rent-reminders request body (and scope /api/rent-reminders to that pgId).

### H5. ComplaintsView sends WhatsApp DMs via admin scope instead of PG scope
- **Category:** Backend/API | **Shard:** Owner/Admin Views (Part 2) & Lib Utilities
- **File:** `src/components/views/complaints-view.tsx` (Lines: `107-125`)
- **Root Cause:** sendWaDm posts action: "send-dm" to /api/whatsapp without including scope: pgId. In src/app/api/whatsapp/route.ts, send-dm without a scope defaults to scope: "admin".
- **Impact:** Complaint In Progress and Resolved WhatsApp notifications to tenants and staff are sent from the Super Admin's WhatsApp session (or fail if Admin's bot is offline) instead of the PG Owner's isolated WhatsApp bot.
- **Recommended Fix:** Pass scope: pgId in the POST /api/whatsapp request body inside sendWaDm.

### H6. TenantsView sends profile completion DMs via admin scope instead of PG scope
- **Category:** Backend/API | **Shard:** Owner/Admin Views (Part 2) & Lib Utilities
- **File:** `src/components/views/tenants-view.tsx` (Lines: `155-168`)
- **Root Cause:** handleSendProfileLink calls POST /api/whatsapp with action: "send-dm" without a scope field (and TenantsViewProps does not receive pgId), causing /api/whatsapp to fall back to scope: "admin".
- **Impact:** Profile completion links sent to tenants on WhatsApp are dispatched from the Admin's WhatsApp session rather than the PG Owner's connected WhatsApp bot.
- **Recommended Fix:** Add pgId to TenantsViewProps and include scope: pgId in the POST /api/whatsapp payload inside handleSendProfileLink.

### H7. Auto rent-reminder effect is not scoped to the active PG
- **Category:** Data Integrity | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/dashboard-shell.tsx` (Lines: `731-754`)
- **Root Cause:** The auto-rent-reminder effect filters the global `tenants` array instead of `pgTenants`, and uses a single global localStorage key `qwinbot_rent_rem_${date}` without `matchedPg.id`.
- **Impact:** When an owner manages multiple PGs, tenants in other PGs receive WhatsApp rent bills calculated using the currently selected PG's rates, UPI ID, due day, and PG name, and the global localStorage key prevents subsequent PGs from sending reminders on the same day.
- **Recommended Fix:** Filter unpaid tenants from pgTenants instead of tenants, and scope the localStorage deduplication key by matchedPg.id (e.g., qwinbot_rent_rem_${matchedPg.id}_${date}).

### H8. Auto-send chef headcount effect leaks across PGs
- **Category:** Data Integrity | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/dashboard-shell.tsx` (Lines: `757-817`)
- **Root Cause:** The auto-send chef headcount effect iterates over global `chefs` and `tenants` instead of `pgChefs` and `pgTenants`, and uses a non-PG-scoped localStorage key.
- **Impact:** At cutoff time, active chefs across all PGs receive a single combined headcount of all PGs stamped with whichever PG happens to be selected in the UI, and the global localStorage key blocks other PGs from sending their own summaries.
- **Recommended Fix:** Use pgChefs and pgTenants instead of global chefs and tenants, and include matchedPg.id in the localStorage key qwinbot_chef_sent_${matchedPg.id}_${date}.

### H9. ComplaintsView receives unfiltered staff across all PGs
- **Category:** Data Integrity | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/dashboard-shell.tsx` (Lines: `1409-1414`)
- **Root Cause:** `dashboard-shell.tsx` computes `pgStaff` but passes the unfiltered `staff` array to `ComplaintsView` (which does not filter `staff` by `pgId`).
- **Impact:** Owners with multiple PGs see staff members from other PGs in the Complaints assignment dropdown and can assign complaints to staff from a different building.
- **Recommended Fix:** Pass staff={pgStaff} (and pre-filter complaints by matchedPg.id) to ComplaintsView instead of the unfiltered staff array.

### H10. BillingView and WhatsApp payment receipts omit late fees
- **Category:** Data Integrity | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/views/billing-view.tsx` (Lines: `46-61, 174-184, 830-845, 909-911`)
- **Root Cause:** `BillingView` accepts `lateFeeEnabled`, `lateFeePerDay`, and `lateFeeGraceDays` in its props interface but ignores them when computing `getTenantTotal`, room totals, and invoice row totals; `sendLiveReceipt` in `dashboard-shell.tsx` (lines 527-539) also omits `lateFee`.
- **Impact:** When an owner views BillingView or downloads a Rent Receipt PNG (or marks a tenant paid via sendLiveReceipt), the displayed and receipted total excludes late fees even though the WhatsApp bill sent to the tenant includes them.
- **Recommended Fix:** Destructure lateFeeEnabled, lateFeePerDay, and lateFeeGraceDays in BillingView, compute lateFee using the same threshold logic as sendLiveWhatsAppBill, and include it in getTenantTotal, roomPendingAmount, roomTotal, row totals, and sendLiveReceipt in dashboard-shell.tsx (lines 523-541).

### H11. File-based JSON DB race conditions, non-atomic writes, and silent data-wipe risk on read error
- **Category:** Data Integrity | **Shard:** Auth, Security & Core Store API
- **File:** `src/lib/db.ts` (Lines: `264-381`)
- **Root Cause:** readDb() and writeDb() perform uncoordinated synchronous fs.readFileSync/fs.writeFileSync calls with no locking or atomic temp-file rename. readDb() also mutates disk on plan promotion (L368-370) and catches all errors (L372-374) by returning INITIAL_EMPTY_DB.
- **Impact:** Concurrent API writes silently overwrite each other (lost updates). A crash or overlapping write during writeFileSync can truncate/corrupt qwinbot-db.json. Worse, if readDb() catches a transient parse error and returns INITIAL_EMPTY_DB, the next writeDb() call overwrites the entire database with an empty state.
- **Recommended Fix:** Serialize all DB read-modify-write operations with an in-process async mutex/lock queue (or migrate to SQLite/Postgres). Write atomically via a temporary file + fs.renameSync(). Do not swallow JSON parse/I/O errors in readDb() by returning an empty DB when DB_PATH already exists.

### H12. validateIndianMobile rejects valid 10-digit numbers starting with 91
- **Category:** Data Integrity | **Shard:** Owner/Admin Views (Part 2) & Lib Utilities
- **File:** `src/lib/validators.ts` (Lines: `23-26`)
- **Root Cause:** validateIndianMobile strips the leading '91' whenever digits.startsWith("91") && digits.length > 2 instead of checking digits.length > 10.
- **Impact:** Valid 10-digit Indian mobile numbers starting with '91' (e.g., '9123456789') entered without a '+91' prefix are truncated to 8 digits and falsely rejected by form validation.
- **Recommended Fix:** Only strip the '91' prefix when digits.length > 10 (e.g., digits.startsWith("91") && digits.length > 10 ? digits.slice(2) : digits), matching formatIndianPhoneInput.

### H13. Room number input permanently disabled and forced to "Other" when manual name is selected or PG has no rooms
- **Category:** Frontend/State | **Shard:** Public & Auth App Pages
- **File:** `src/app/complaint/[pgId]/page.tsx` (Lines: `45, 76-92, 145-149, 251-271`)
- **Root Cause:** selectedTenantKey defaults to "__other__" (line 45) and remains "__other__" when loadedRooms.length === 0 or when "Other (Enter manually)" is chosen. Both the Room Number Select (line 253) and fallback Input (line 265) set disabled={isOtherSelected}, and handleSubmit hardcodes finalRoom = isOtherSelected ? "Other" : roomNumber (line 149).
- **Impact:** Any tenant not in the dropdown (or any user at a newly onboarded PG with 0 rooms) cannot enter or select their room number; complaints are submitted with roomNumber "Other", making it impossible for the PG owner or staff to identify which room has the issue.
- **Recommended Fix:** Keep the Room Number Select/Input enabled when isOtherSelected is true (or when rooms.length === 0), and submit the user-entered or selected roomNumber instead of hardcoding "Other".

### H14. Form submission error replaces the entire page and discards all user input
- **Category:** Frontend/State | **Shard:** Public & Auth App Pages
- **File:** `src/app/complete-profile/[tenantId]/page.tsx` (Lines: `106, 197-209, 224-235`)
- **Root Cause:** Both the initial GET fetch (line 106) and the POST submit handler (lines 198, 207) write to the same error state, and line 224 returns a full-page "Profile Unavailable" screen whenever error is truthy.
- **Impact:** Any transient network error or server error during profile submission wipes out the entire form, including typed KYC details, uploaded photos, and the drawn digital signature, forcing the tenant to start over.
- **Recommended Fix:** Separate loadError (for the initial GET fetch, which renders "Profile Unavailable") from submitError (rendered as an inline alert inside the form so the user can retry without losing data).

### H15. Search-filtered tenants prop corrupts room occupancy, electricity splits, and KPIs
- **Category:** Frontend/State | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/dashboard-shell.tsx` (Lines: `1300-1306, 1351-1356, 1381-1388`)
- **Root Cause:** `filteredTenants` (filtered by `searchQuery`) is passed as the primary `tenants` prop to `OverviewView`, `RoomsView`, and `BillingView`, all of which derive occupancy, electricity per-head splits, and PG-wide KPIs from `tenants`.
- **Impact:** Typing in the top search bar causes RoomsView to render occupied beds as "Available Bed (+ Assign)", BillingView to charge a searched tenant 100% of the room's electricity bill instead of splitting among roommates, and OverviewView KPIs to drop non-matching tenants.
- **Recommended Fix:** Pass pgTenants as the canonical `tenants` prop to OverviewView, RoomsView, and BillingView, and pass `searchQuery` (or `filteredTenants`) separately only for display filtering.

### H16. Duplicate Baileys sockets and reconnect/listener leak in startSocket
- **Category:** Performance/Reliability | **Shard:** WhatsApp API, Worker & Tenant/Staff APIs
- **File:** `whatsapp-worker.mjs` (Lines: `95-110, 189-205`)
- **Root Cause:** startSocket only returns early when s.status is "connecting" or "connected" (ignoring "qr"), and connection === "close" never clears s.sock or its event listeners before scheduling a reconnect.
- **Impact:** Calling /connect or /request-pairing-code while a socket is in "qr" state spawns a duplicate Baileys socket without closing the previous one, causing competing connection.update handlers, reconnect storms, and listener/memory leaks.
- **Recommended Fix:** Always close and clean up any existing s.sock (calling end() and removing listeners, and setting s.sock = null) before creating a new socket, and set s.sock = null inside the connection === "close" handler.

### H17. Hardcoded fallback admin credentials in source code
- **Category:** Security | **Shard:** Auth, Security & Core Store API
- **File:** `src/app/api/admin-auth/route.ts` (Lines: `3-4, 24-39`)
- **Root Cause:** ADMIN_PHONE and ADMIN_CODE fall back to hardcoded defaults ("9376661536" and "AD-1975") when environment variables are absent.
- **Impact:** If environment variables are unset or misconfigured, anyone reading the codebase or knowing the default credentials can log in as admin. Additionally, differing status codes (404 vs 401) allow admin phone enumeration, and missing rate limiting enables brute-force of the admin code.
- **Recommended Fix:** Fail closed if QWINBOT_ADMIN_PHONE or QWINBOT_ADMIN_CODE are missing in production instead of falling back to hardcoded literals. Return uniform 401 responses for invalid phone or code, use constant-time comparison (crypto.timingSafeEqual), and add rate limiting.

### H18. Unauthenticated PII exposure and missing pgId filtering in /api/complaints
- **Category:** Security | **Shard:** WhatsApp API, Worker & Tenant/Staff APIs
- **File:** `src/app/api/complaints/route.ts` (Lines: `4-25, 38-44`)
- **Root Cause:** GET /api/complaints has no auth check, returns the entire db.rooms and db.tenants arrays without filtering by pgId, and uses `|| db.pgClients[0]` when pgId is not found.
- **Impact:** Any unauthenticated user can enumerate all tenants' names, phone numbers, and room numbers across all PGs. Additionally, passing an invalid pgId silently falls back to db.pgClients[0] instead of returning 404.
- **Recommended Fix:** Require authentication for tenant/room listing or avoid returning tenant phone numbers publicly; filter rooms and tenants by the resolved pgId; and return 404 when a specified pgId does not exist.

### H19. Unauthenticated access and arbitrary tenant notice mutation in /api/notice
- **Category:** Security | **Shard:** WhatsApp API, Worker & Tenant/Staff APIs
- **File:** `src/app/api/notice/route.ts` (Lines: `4-21, 23-65`)
- **Root Cause:** GET and POST handlers in /api/notice perform no authentication, session check, or tenant ownership verification.
- **Impact:** Any unauthenticated user can view all tenants' names, room numbers, deposit amounts, and notice statuses, and can submit or overwrite a vacating notice for any tenant by ID.
- **Recommended Fix:** Require owner/admin or verified tenant authentication on GET and POST /api/notice, scope queries to the authorized PG, and validate vacatingDate format.

### H20. Unbounded base64 upload size and missing magic-byte validation in payment proof POST
- **Category:** Security | **Shard:** Payments, Razorpay & Reminders APIs
- **File:** `src/app/api/payment-proof/route.ts` (Lines: `137-182`)
- **Root Cause:** POST /api/payment-proof has no authentication, imposes no size limit on imageDataUrl or the decoded Buffer, and only validates the data:image/(png|jpeg|jpg|webp);base64, prefix via regex without checking decoded file magic bytes.
- **Impact:** An unauthenticated caller can upload arbitrarily large base64 payloads to exhaust server memory or disk space, or upload non-image content disguised with a valid data URL prefix.
- **Recommended Fix:** Enforce a strict maximum payload/decoded byte size (e.g., 5 MB), validate decoded image magic bytes (PNG/JPEG/WebP), and require authentication or a signed tenant payment token before accepting uploads.

### H21. Unauthenticated rent reminder trigger and phishing link injection via body.origin
- **Category:** Security | **Shard:** Payments, Razorpay & Reminders APIs
- **File:** `src/app/api/rent-reminders/route.ts` (Lines: `7-17, 83, 102-109`)
- **Root Cause:** POST /api/rent-reminders has no authentication check and accepts an arbitrary body.origin string from the request body to construct proofLink (${origin}/pay/${tenant.id}) sent via WhatsApp.
- **Impact:** An unauthenticated attacker can trigger WhatsApp rent reminder blasts to all unpaid tenants and inject a malicious origin URL so tenants receive phishing payment links instead of the legitimate /pay/<tenantId> URL.
- **Recommended Fix:** Require owner/admin authentication on POST /api/rent-reminders and remove or strictly allowlist body.origin against the configured NEXT_PUBLIC_APP_URL.

### H22. Unauthenticated IDOR read and write on /api/staff-task/[complaintId]
- **Category:** Security | **Shard:** WhatsApp API, Worker & Tenant/Staff APIs
- **File:** `src/app/api/staff-task/[complaintId]/route.ts` (Lines: `4-58`)
- **Root Cause:** GET and POST /api/staff-task/[complaintId] have no authentication or authorization token check, while complaint IDs are predictable millisecond timestamps.
- **Impact:** Any anonymous caller who guesses or enumerates predictable cmp<timestamp> IDs can read complaint details (including tenant phone/address/photos and staff phone) and overwrite staff completion photos and remarks.
- **Recommended Fix:** Require staff/owner authentication or an unguessable signed task token in the URL/header for both GET and POST.

### H23. Razorpay payment replay & amount/plan mismatch in request_subscription
- **Category:** Security | **Shard:** Auth, Security & Core Store API
- **File:** `src/app/api/store/route.ts` (Lines: `789-800, 818-830`)
- **Root Cause:** When utrOrNote starts with "Razorpay Verified · ", request_subscription only checks whether any record in db.razorpayPayments has a matching paymentId and status === "paid", without checking amount, pgId, planId, or whether the paymentId was already redeemed.
- **Impact:** An attacker can obtain an auto-approved Pro or Multi-PG subscription or create a new PG without paying the required amount by replaying any existing paid Razorpay paymentId.
- **Recommended Fix:** Verify that the matched razorpayPayments record has the expected amount, pgId, planId, and currency, and ensure the paymentId has not already been consumed by an existing subscriptionRequest before auto-approving.

### H24. Mass assignment / free subscription injection and weak PRNG passcode in onboard_pg
- **Category:** Security | **Shard:** Auth, Security & Core Store API
- **File:** `src/app/api/store/route.ts` (Lines: `119-155`)
- **Root Cause:** onboard_pg spreads the unvalidated client payload (...client) directly into the new PgClient object, trusting client-supplied status, monthlyFee, planId, botOnline, and planExpiresAt.
- **Impact:** A caller registering a new PG can bypass the 7-day trial and grant themselves an active paid plan, arbitrary monthlyFee, botOnline: true, and distant planExpiresAt without paying. Additionally, auto-generated 4-digit passcodes use Math.random() instead of a CSPRNG.
- **Recommended Fix:** Explicitly whitelist allowed registration fields (name, area, ownerName, ownerPhone, beds) when creating a PgClient, force initial status/trial/monthlyFee/planExpiresAt server-side, and generate passcodes with crypto.randomInt().

### H25. Unauthenticated subscription reminder trigger with force bypass of duplicate-send guard
- **Category:** Security | **Shard:** Payments, Razorpay & Reminders APIs
- **File:** `src/app/api/subscription-reminders/route.ts` (Lines: `17-27, 79-80`)
- **Root Cause:** POST /api/subscription-reminders has no authentication check and honors body.force = true to bypass both the expiry window check and the expiryReminderSentFor === expiryKey duplicate-send guard.
- **Impact:** Any unauthenticated caller can spam all PG owners with WhatsApp subscription expiry messages and bypass the per-expiry-date deduplication guard by sending { force: true }.
- **Recommended Fix:** Require admin authentication (or a verified cron secret header) for POST /api/subscription-reminders, especially when force: true is provided.

### H26. WhatsApp worker HTTP server has no authentication
- **Category:** Security | **Shard:** WhatsApp API, Worker & Tenant/Staff APIs
- **File:** `whatsapp-worker.mjs` (Lines: `234-525`)
- **Root Cause:** The HTTP server in whatsapp-worker.mjs binds to all interfaces on PORT and performs no authentication or shared-secret check on any route.
- **Impact:** Any local or network caller able to reach WA_WORKER_PORT (default 3001) can read QR codes/groups, disconnect/wipe any scope's WhatsApp auth directory, or send arbitrary polls and messages without going through Next.js auth.
- **Recommended Fix:** Require a shared secret header (e.g., X-Worker-Secret from env) on all worker endpoints and bind to 127.0.0.1 by default.

---

## Medium Severity (15)

### M1. Missing runtime input validation, unsafe dynamic property indexing, and raw error leakage in POST /api/store
- **Category:** Backend/API | **Shard:** Auth, Security & Core Store API
- **File:** `src/app/api/store/route.ts` (Lines: `157-179, 389-442, 555-576, 1142-1147`)
- **Root Cause:** POST action handlers use TypeScript type assertions (body as { ... }) with no runtime validation, call .trim() on potentially undefined values, index objects using unvalidated meal strings (e.g., meal.toLowerCase(), db.quickDishes[meal]), and expose raw err.message in the 500 catch block.
- **Impact:** Missing or non-string fields cause unhandled TypeErrors returning 500 with raw error messages (err.message), while unvalidated meal keys in simulate_response and update_menu allow overwriting arbitrary properties (or prototype keys) on tenant/menu objects.
- **Recommended Fix:** Validate all request payloads with a schema validator (e.g., Zod) and strictly whitelist enum values (meal in ["Breakfast", "Lunch", "Dinner"], status values, numeric bounds). Return generic error messages on 500 instead of raw internal error strings.

### M2. Missing error handling in worker POST routes and async socket callbacks
- **Category:** Backend/API | **Shard:** WhatsApp API, Worker & Tenant/Staff APIs
- **File:** `whatsapp-worker.mjs` (Lines: `257-346, 100-102, 159-167`)
- **Root Cause:** POST handlers for /connect, /request-pairing-code, /set-active-sender, /refresh-groups, and /disconnect await readJson(req) and startSocket() without try/catch, and QRCode.toDataURL / requestPairingCode lack error handling.
- **Impact:** Malformed JSON bodies or errors during socket initialization/pairing cause unhandled promise rejections and leave the HTTP response hanging indefinitely instead of returning a 400/500 JSON error.
- **Recommended Fix:** Wrap all async route handlers (or the top-level createServer callback) and async event callbacks (QRCode.toDataURL, requestPairingCode) in try/catch blocks and return proper 400/500 JSON responses.

### M3. Hardcoded first PG client in computeTenantBill breaks multi-PG billing
- **Category:** Data Integrity | **Shard:** Payments, Razorpay & Reminders APIs
- **File:** `src/app/api/payment-proof/route.ts` (Lines: `26-54`)
- **Root Cause:** computeTenantBill() hardcodes db.pgClients[0] instead of matching tenant.pgId against db.pgClients.
- **Impact:** In multi-PG deployments, tenants belonging to other PGs have their electricity, guest plate, UPI ID, and PG name calculated using the first PG's profile instead of their own PG.
- **Recommended Fix:** Look up the PG matching tenant.pgId (falling back to db.pgClients[0] only if pgId is absent).

### M4. Missing duplicate-send guard and hardcoded single PG in rent reminders
- **Category:** Data Integrity | **Shard:** Payments, Razorpay & Reminders APIs
- **File:** `src/app/api/rent-reminders/route.ts` (Lines: `20, 57-110`)
- **Root Cause:** The endpoint does not persist any sent-reminder state (unlike subscription-reminders) to prevent duplicate sends in the same billing cycle, and hardcodes db.pgClients[0] while iterating over all db.tenants without filtering by pg.id.
- **Impact:** Repeated calls to /api/rent-reminders on the same day or billing cycle send duplicate WhatsApp messages to tenants, and tenants in PGs other than db.pgClients[0] are never processed or are billed using the first PG's settings.
- **Recommended Fix:** Persist a per-tenant or per-PG reminder sent marker for the billing month (unless explicitly forced by an authenticated owner), and iterate over all enabled PGs while filtering tenants by pg.id.

### M5. Phone normalization fails on 0-prefixed numbers and /send-dm lacks minimum length check
- **Category:** Data Integrity | **Shard:** WhatsApp API, Worker & Tenant/Staff APIs
- **File:** `whatsapp-worker.mjs` (Lines: `275-277, 439-443, 479-483`)
- **Root Cause:** Phone normalization only prepends "91" when digits.length === 10, and /send-dm only checks `!digits` instead of `digits.length < 10`.
- **Impact:** 11-digit local numbers with a leading zero (e.g. 09876543210) are not normalized to 91... and produce invalid WhatsApp JIDs; /send-dm also accepts short/invalid numbers (< 10 digits) and sends to malformed JIDs.
- **Recommended Fix:** Strip a leading 0 from 11-digit numbers (or normalize to E.164 consistently) and enforce digits.length >= 10 in /send-dm just like /request-pairing-code and /check-number.

### M6. Invalid PG link error does not block rendering or submission of the complaint form
- **Category:** Frontend/State | **Shard:** Public & Auth App Pages
- **File:** `src/app/complaint/[pgId]/page.tsx` (Lines: `66-68, 195-248`)
- **Root Cause:** When GET /api/complaints?pgId=... returns a non-OK status, setError(...) is called (line 67), but the component still renders the full complaint form with the fallback pgName ("Qweenel PG") and allows submission.
- **Impact:** Users visiting an invalid or expired /complaint/[pgId] URL see an error banner above an active form and can still attempt to submit a complaint to a non-existent PG.
- **Recommended Fix:** Track loadError separately from submitError and render a dedicated error state card instead of the form when the initial PG lookup fails.

### M7. Admin mutations silently fail without error handling or user feedback
- **Category:** Frontend/State | **Shard:** Public & Auth App Pages
- **File:** `src/app/qwintech-admin/page.tsx` (Lines: `97-189, 356-384`)
- **Root Cause:** All admin mutation handlers (handleTogglePgBot, handleSetPgStatus, handleDeletePg, handleSavePlans, handleResetPlans, handleAddPgClient, handleReviewRequest, onSavePaymentSettings, onSimulateExpiry) ignore non-OK HTTP responses and lack try/catch error handling.
- **Impact:** If /api/store returns an error (e.g., 401 session expired, 409 conflict, or 500) or a network error occurs, the admin UI gives no error feedback and leaves the user thinking the action succeeded or silently stalled.
- **Recommended Fix:** Wrap mutation fetches in try/catch, check res.ok, and display an error banner or toast when a request fails.

### M8. todayMenu is hardcoded to Monday instead of the current day of the week
- **Category:** Frontend/State | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/dashboard-shell.tsx` (Lines: `697-701`)
- **Root Cause:** `todayMenu` is hardcoded to read `activeWeeklyMenu[0]` (Monday) rather than matching the current day of the week.
- **Impact:** On Tuesday through Sunday, OverviewView ("Meal Cutoff"), ChefView headcount cards/preview, and the auto-send chef WhatsApp message all display and send Monday's menu instead of today's menu.
- **Recommended Fix:** Select the DayMenu entry matching the current weekday name (e.g., new Date().toLocaleDateString("en-US", { weekday: "long" })) with a fallback to activeWeeklyMenu[0].

### M9. 4-second store polling and un-debounced keystroke saves race and overwrite edits
- **Category:** Frontend/State | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/dashboard-shell.tsx` (Lines: `225-256, 301-320, 434-444`)
- **Root Cause:** `MenuView` (`src/components/views/menu-view.tsx` lines 49-53, 176-182) calls `onUpdateMenu` -> `mutateStore` on every keystroke, and `syncStore` polls `GET /api/store` every 4 seconds and unconditionally calls `applyDb(db)` without version/timestamp ordering.
- **Impact:** Fast typing in MenuView's menu text inputs or BillingView's meter reading inputs can be overwritten mid-edit by out-of-order POST responses or the 4-second background poll.
- **Recommended Fix:** Debounce menu and meter mutations (or commit on blur/save), track a monotonic request/mutation sequence number so older GET/POST responses do not overwrite newer state, and pause background sync while inputs are dirty.

### M10. BotView polling ignores non-OK responses, leaves stale slot status on offline, and has dead dependency
- **Category:** Frontend/State | **Shard:** Owner/Admin Views (Part 2) & Lib Utilities
- **File:** `src/components/views/bot-view.tsx` (Lines: `129-151`)
- **Root Cause:** fetchStatus does not check res.ok before calling setWa(data), sets only top-level status: "worker_offline" in catch without updating slots, and includes unused selectedGroupId in its useCallback dependencies.
- **Impact:** 1) Non-2xx responses (e.g. 403) wipe out WaStatusResponse fields; 2) when the worker goes offline after being connected, slot cards still show 'connected'; 3) polling interval restarts unnecessarily when groups load.
- **Recommended Fix:** Check res.ok before calling setWa(data), reset or handle slot status when worker_offline occurs, and remove the unused selectedGroupId state and dependency.

### M11. "Post Poll to Group" button in OverviewView is a no-op
- **Category:** Frontend/State | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/views/overview-view.tsx` (Lines: `89-92, 334-341`)
- **Root Cause:** `handleSendSummary` only sets local `summarySent` state to `true` for 3 seconds without calling any API or callback prop.
- **Impact:** Owners clicking "Post Poll to Group" see "Summary Sent" even though no WhatsApp message or poll is sent.
- **Recommended Fix:** Wire the button to an actual poll-dispatch API/handler or remove/replace it with navigation to the WhatsApp Bot tab.

### M12. Add New PG request locks Buy Plan buttons on the existing PG
- **Category:** Frontend/State | **Shard:** Owner/Admin Views (Part 2) & Lib Utilities
- **File:** `src/components/views/owner-subscription-view.tsx` (Lines: `166-180`)
- **Root Cause:** myRequests filters only by r.pgId === pg.id without excluding requests that have newPgPayload (unlike the backend check in src/app/api/store/route.ts).
- **Impact:** Submitting an 'Add New PG (₹649/mo)' request causes the existing PG to show a 'Payment Verification Pending' banner and disables all 'Buy Plan' buttons on the current PG until the new PG request is reviewed.
- **Recommended Fix:** Exclude requests with newPgPayload when computing myRequests/pendingReq for the current PG: r.pgId === pg.id && !r.newPgPayload.

### M13. ProfileView useEffect fails to sync ownerSignatureDataUrl when pg changes
- **Category:** Frontend/State | **Shard:** Owner/Admin Views (Part 2) & Lib Utilities
- **File:** `src/components/views/profile-view.tsx` (Lines: `163-193`)
- **Root Cause:** The useEffect hook that syncs pg and pg.profile props into local state omits setOwnerSignatureDataUrl.
- **Impact:** When pg loads asynchronously after mount or when switching between PGs in a multi-PG account, ownerSignatureDataUrl retains its initial/previous value and saving the profile can overwrite the PG's stored signature.
- **Recommended Fix:** Call setOwnerSignatureDataUrl(pg.profile.ownerSignatureDataUrl || "") inside the useEffect([pg]) hook when syncing pg.profile fields.

### M14. CSV import fails on comma-formatted numbers and cannot re-select the same file
- **Category:** Frontend/State | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/views/rooms-view.tsx` (Lines: `130-138, 384-403, 1170-1175`)
- **Root Cause:** `parseRoomsCsvText` passes raw CSV strings to `Number()`, producing `NaN` for values like `"8,500"` or `"₹8,500"`, and `handleCsvFileChange` does not reset `e.target.value = ""` so re-selecting the same file path does not trigger `onChange`.
- **Impact:** Comma-formatted currency values from Excel silently fall back to default rent (7000) or 0 deposit, and users cannot re-upload an edited CSV with the same filename without refreshing the page.
- **Recommended Fix:** Strip currency symbols and commas (e.g., val.replace(/[₹,\s]/g, "")) before calling Number() in parseRoomsCsvText, and reset e.target.value = "" in handleCsvFileChange.

### M15. No brute-force protection, predictable fallback passcode ("QB-1234"), and account enumeration in owner-auth
- **Category:** Security | **Shard:** Auth, Security & Core Store API
- **File:** `src/app/api/owner-auth/route.ts` (Lines: `43-64`)
- **Root Cause:** POST /api/owner-auth has no rate limiting or account lockout, falls back to a static default passcode "QB-1234" when matched.passcode is falsy, uses non-constant-time !== comparison, and returns distinct error strings for missing account vs wrong passcode.
- **Impact:** 4-digit passcodes (only 9,000 combinations) and the static fallback "QB-1234" can be brute-forced rapidly against POST /api/owner-auth, and distinct error messages ("No PG found..." vs "Incorrect passcode...") allow user enumeration.
- **Recommended Fix:** Add per-IP/per-phone rate limiting and lockout on failed attempts, remove the static "QB-1234" fallback, use stronger passcodes/passwords with proper hashing and constant-time verification, and return a generic 401 message for both unknown phone and wrong passcode.

---

## Low Severity (5)

### L1. Non-OK WhatsApp worker /status response silently falls through
- **Category:** Backend/API | **Shard:** Payments, Razorpay & Reminders APIs
- **File:** `src/app/api/subscription-reminders/route.ts` (Lines: `31-59`)
- **Root Cause:** The worker status check only inspects slot connectivity inside `if (statusRes.ok)` and silently falls through with `preferredSlot = "dedicated"` when statusRes.ok is false.
- **Impact:** If the WhatsApp worker /status endpoint returns a non-2xx HTTP status, the route proceeds to attempt sending reminders on the 'dedicated' slot instead of aborting with an error.
- **Recommended Fix:** Handle !statusRes.ok explicitly by returning an error response rather than falling through with the default preferredSlot.

### L2. Missing WhatsApp phone number validation on complaint submission
- **Category:** Frontend/State | **Shard:** Public & Auth App Pages
- **File:** `src/app/complaint/[pgId]/page.tsx` (Lines: `142-177, 294-303`)
- **Root Cause:** handleSubmit validates finalName and relies on HTML required for description, but never runs validateIndianMobile on tenantPhone (which initializes to "+91 ").
- **Impact:** Tenants can submit complaints with an empty ("+91 ") or incomplete WhatsApp number, preventing the owner or bot from contacting them on WhatsApp.
- **Recommended Fix:** Validate tenantPhone using validateIndianMobile(tenantPhone, true) inside handleSubmit before posting to /api/complaints.

### L3. Unbounded memory growth in worker scopes Map
- **Category:** Performance/Reliability | **Shard:** WhatsApp API, Worker & Tenant/Staff APIs
- **File:** `whatsapp-worker.mjs` (Lines: `14-17, 32-47, 239`)
- **Root Cause:** getScope() unconditionally inserts a new scope object into the global scopes Map for any sanitized scope string, including on unauthenticated or invalid GET /status?scope=... calls.
- **Impact:** Repeated requests with arbitrary scope query parameters allocate permanent entries in the in-memory scopes Map that are never evicted, causing unbounded memory growth.
- **Recommended Fix:** Only create scope entries on explicit connect/authenticated actions or evict disconnected/idle scopes that have no persisted auth directory.

### L4. Unescaped image URLs in printable HTML PDF templates
- **Category:** Security | **Shard:** Owner/Admin Views (Part 2) & Lib Utilities
- **File:** `src/lib/tenant-pdf.ts` (Lines: `57-59, 643-655`)
- **Root Cause:** tenant.signatureDataUrl, pgOwnerSignature, tenant.photoDataUrl, and tenant.aadharPhotoDataUrl are interpolated directly into <img src="..."> without escapeHtml() or scheme validation.
- **Impact:** If any image data URL field contains unescaped quotes or malicious HTML attributes, it can break out of the img src attribute in the generated print window HTML.
- **Recommended Fix:** Escape attribute values with escapeHtml() and validate that image data URLs start with data:image/ before interpolating into HTML.

### L5. Mobile bottom nav loses active highlight on Complaints, Subscription, and Contact tabs
- **Category:** UI/UX | **Shard:** Dashboard Shell & Owner Views (Part 1)
- **File:** `src/components/dashboard-shell.tsx` (Lines: `1588-1592`)
- **Root Cause:** `ExpandingIconTabs` `activeId` only maps `["menu", "chef", "tenants", "bot", "profile"]` to `"more"`, omitting `"complaints"`, `"subscription"`, and `"contact"`.
- **Impact:** On mobile viewports, navigating to Complaints, Subscription, or Contact Us via the More sheet leaves no tab highlighted in the bottom navigation bar.
- **Recommended Fix:** Include "complaints", "subscription", and "contact" in the array that maps ownerTab to "more" for activeId.

---

## Live Browser Visual & Layout Audit (`https://qweenel.in`)

> Verified via headless browser inspection across Mobile (`360×800`) and Desktop (`1280×800`) viewports on public routes (`/welcome`, `/login`, `/onboard`, `/pay`, `/notice`).

### V1. Mobile horizontal overflow & clipped CTA buttons on `/welcome`
- **Severity:** High | **Viewport:** Mobile (`360×800`)
- **Observed:** In the `"Scan QR to Register Your PG Profile Now"` section (`x=41`, `width=334` -> right edge `375px > 360px`), the heading, paragraph, `"Open Registration Form"` button, and `+91 9978217711` button overflow the right edge of the viewport and clip. Tight overlap also occurs between the circular arrow CTA and hero headline text, plus overlapping elements over `"Rent Bills, Receipts & Complaints"` in the tutorial section.
- **Recommended Fix:** Fix container horizontal padding/grid constraints on mobile (`min-w-0`, `w-full`, `overflow-hidden`) and add proper spacing between hero CTA and headline.

### V2. Desktop pricing card misalignment & tutorial scramble-text glitches on `/welcome`
- **Severity:** Medium | **Viewport:** Desktop (`1280×800`)
- **Observed:** 1) Price boxes across the 3 pricing cards do not align horizontally because of 1-line vs 2-line subtitles; 2) Scramble-text animation briefly shows gibberish (`Se1A3`, `En&SFB`) on scroll; 3) Ghosted/duplicate SVG frames appear inside tutorial video thumbnails; 4) Repeated `net::ERR_ABORTED` range requests on `/videos/Final-V2.mp4`.
- **Recommended Fix:** Equalize pricing card header heights (`min-h`), remove scramble-text on headings so titles are immediately readable, and clean up thumbnail overlays.

### V3. Double dropdown arrows, misaligned `<select>` text, and duplicate room option on `/pay` & `/notice`
- **Severity:** High | **Viewport:** Mobile (`360×800`)
- **Observed:** Both `Select Room` and `Select Your Name` `<select>` controls render **two** dropdown arrows (native black `▼` + custom `⌄`) with selected text aligned near the top instead of vertically centered. Additionally, `Select Room` lists `Room A1` twice, and bare `/pay` & `/notice` fall back to a default `"abc"` PG exposing live tenant names (`Rahul`, `Nishit`).
- **Recommended Fix:** Add `appearance-none` and proper vertical alignment to `<select>` primitives, deduplicate room options, and show a "Missing/Invalid PG link" prompt on bare `/pay` and `/notice` instead of loading a default PG.

### V4. Mobile label/button wrapping & clipped placeholder on `/onboard`
- **Severity:** Medium | **Viewport:** Mobile (`360×800`)
- **Observed:** `PG Address (OpenStreetMap Free)` label and `Use GPS` button both wrap onto 2 lines side-by-side; address placeholder `"Type area, e.g. Navrangpura Ahmedabad"` clips on the right; footer items wrap unevenly.
- **Recommended Fix:** Shorten label to `PG Address`, add `whitespace-nowrap shrink-0` to `Use GPS`, shorten placeholder text, and remove technical `"OpenStreetMap"` branding.

### V5. Clipped placeholder & missing calendar affordance on `/notice`
- **Severity:** Low | **Viewport:** Mobile (`360×800`)
- **Observed:** `Reason for Leaving (Optional)` placeholder clips (`"...Job relocatio"`) and the `Move-Out / Vacating Date` field lacks a calendar icon indicator.
- **Recommended Fix:** Shorten placeholder text and add a clear calendar icon indicator on the date input.

### V6. Splash video overlay blocks `/login` & `/onboard` on initial load
- **Severity:** Low | **Viewport:** Mobile & Desktop
- **Observed:** Full-screen white splash overlay (`splash-intro.mp4`) blocks the login/onboard form until skipped/finished and triggers an aborted video request (`net::ERR_ABORTED`) on transition.
- **Recommended Fix:** Disable or skip the splash overlay on `/login` and `/onboard` so returning PG owners can log in immediately.

---

## PG Owner UI/UX & Automation Suggestions (For Next Iteration)

1. **Unify All `<select>` Inputs Globally:** Fixing `appearance-none` and vertical centering in `src/components/ui/primitives.tsx` will immediately polish `/pay`, `/notice`, `Rooms`, `Tenants`, `Complaints`, and `PG Profile` together.
2. **Require Explicit PG Token/ID on Public Links (`/pay`, `/notice`):** Never fall back to a default PG (`"abc"`) when no PG ID is in the URL — protects tenant privacy and prevents accidental cross-PG submissions.
3. **Overview `Post Poll to Group` Real Integration:** Connect the Overview quick-action button to `/api/whatsapp` (`send-poll`) using the PG's linked group & today's menu so it actually posts instead of faking a toast (`M11`).
4. **Search Scoping Fix:** Keep KPI totals (`Plates`, `Occupied Beds`, `Pending Dues`) and electricity split calculations bound to the full `tenants` list, and only filter the displayed rows when searching (`H15`).
5. **1-Tap `Forgot Passcode` on `/login`:** Add a `"Send Passcode on WhatsApp"` button on `/login` so owners who forget their 4-digit code can recover it instantly without contacting support.
6. **Smart `Week A / Week B` Menu Rotation:** Let owners set 2 alternating weekly menus once so tenants don't get bored and owners never have to edit menus again.
7. **WhatsApp Screenshot Fraud & Old-Date Guard (V2):** Store image hash + 12-digit UPI UTR on every approved payment proof and flag duplicate/old-month screenshots automatically.

