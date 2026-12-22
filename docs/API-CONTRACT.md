# Memorial Home Zion — Backend Integration & REST API Contract

This document defines the canonical data models, REST endpoints, transactional invariants, and role-based permissions required to replace the frontend mock persistence layer with a live backend API.

---

## 1. Frontend Service-Layer Swap Guide

All UI components and hooks consume data exclusively through **TanStack Query** and async service modules in `memorial-center-web/src/services/`. No UI file touches `localStorage` directly.

To connect a production REST backend (with **zero changes to React components or pages**):
1. Create a shared HTTP client (e.g., `src/services/httpClient.ts`) configured with `VITE_API_BASE_URL` and auth credentials/headers.
2. Replace the mock storage calls in the **7 service modules** below with HTTP requests matching Section 3:
   - `src/services/sectionService.ts`
   - `src/services/lotService.ts`
   - `src/services/deceasedService.ts`
   - `src/services/inquiryService.ts`
   - `src/services/paymentService.ts`
   - `src/services/servicePackageService.ts`
   - `src/services/authService.ts`
   - `src/services/accountService.ts`
3. Remove `src/services/storage.ts` once all services call the live backend API.

---

## 2. Canonical Entities & Zod Schemas

Source of truth: `memorial-center-web/src/types/schemas.ts`.

### Enums & Shared Primitives
- `UserRole`: `'Admin' | 'Manager' | 'Sales Agent' | 'Cashier' | 'Customer'`
- `LotStatus`: `'Available' | 'Reserved' | 'Sold' | 'Occupied' | 'Maintenance' | 'Not for Sale'`
- `LotType`: `'Lawn Lot' | 'Garden Lot' | 'Family Estate' | 'Columbarium Niche'`
- `LotTier`: `'Regular' | 'Premium' | 'Special Premium'`
- `SectionCategory`: `'Lawn' | 'Family Estate'`
- `InquiryStatus`: `'Pending' | 'Approved - Awaiting Payment' | 'Completed' | 'Released'`
- `InquiryType`: `'Inquiry' | 'Hold Request'`
- `PaymentMethod`: `'Cash' | 'Bank Transfer' | 'Check'`
- `CoordinatePair`: `[number, number]` (`[y, x]` park-grid coordinates projected for MapLibre GL)

### `ParkSection`
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Slug ID (e.g., `memory-lawns-1`) |
| `name` | `string` | Display name (e.g., `Memory Lawns 1`) |
| `pageRef` | `string` | Blueprint page (e.g., `Page 01`) |
| `category` | `SectionCategory` | `'Lawn' \| 'Family Estate'` |
| `isDigitized` | `boolean` | Interactive in Level 2 when `true` |
| `overviewPolygonCoords` | `CoordinatePair[]` | Min 3 points in `[0,0]..[800,1000]` overview space |
| `labelPosition` | `CoordinatePair` | Overview label anchor |
| `blueprintImageUrl` | `string \| undefined` | Optional blueprint asset path |
| `bounds` | `[CoordinatePair, CoordinatePair]` | Exact aspect-ratio bounds for Level 2 |
| `neighbors` | `{ label: string; targetSectionId: string; position: CoordinatePair }[]` | Adjacent section links |

### `LotBlock`
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Block identifier |
| `sectionId` | `string` | Foreign key to `ParkSection.id` |
| `blockCode` | `string` | e.g., `L0001`, `E0001` |
| `gridRows` | `number` | Positive integer (`1`, `2`, or `3`) |
| `gridCols` | `number` | Positive integer (`10` for lawns, `6` for estates) |
| `cornerCoords` | `[CoordinatePair, CoordinatePair, CoordinatePair, CoordinatePair]` | `[TL, TR, BR, BL]` |
| `activeSlots` | `string[]` | Active slot letters (e.g., `['A'..'T']`) |
| `defaultType` | `LotType` | Default lot classification |
| `defaultTier` | `LotTier` | Default pricing tier |
| `defaultPrice` | `number` | Non-negative PHP amount |
| `dimensions` | `string` | e.g., `1.0m × 2.5m` |
| `slotOverrides` | `Record<string, { tier?: LotTier; hasTree?: boolean; status?: LotStatus; price?: number }>` | Optional per-slot overrides |

### `Lot`
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | e.g., `lot-memory-lawns-1-l0001-a` |
| `code` | `string` | `${blockCode}-${slotLetter}` (e.g., `L0001-A`) |
| `sectionId` | `string` | Foreign key to `ParkSection.id` |
| `section` | `string` | Section display name |
| `block` | `string` | Display label (`Block L0001`) |
| `blockCode` | `string` | Short code (`L0001`) |
| `slotLetter` | `string` | Slot letter (`A`–`T`) |
| `type` | `LotType` | Classification |
| `tier` | `LotTier` | Pricing tier |
| `hasTree` | `boolean` | Tree landmark indicator |
| `status` | `LotStatus` | Current lifecycle state |
| `price` | `number` | Non-negative PHP price |
| `dimensions` | `string` | Plot dimensions |
| `polygonCoords` | `CoordinatePair[]` | 4-point subdivided polygon |
| `notes` | `string \| undefined` | **Staff-only** internal notes (omit for `Customer` / public) |

### `DeceasedRecord`
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Unique identifier |
| `fullName` | `string` | Public deceased name |
| `birthDate` | `string` | `YYYY-MM-DD` |
| `deathDate` | `string` | `YYYY-MM-DD` |
| `intermentDate` | `string` | `YYYY-MM-DD` |
| `lotId` | `string` | Foreign key to `Lot.id` |
| `section` | `string` | Denormalized section name |
| `lotCode` | `string` | Denormalized lot code |

### `Inquiry`
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Reference ID returned to customer |
| `lotId` | `string` | Foreign key to `Lot.id` |
| `lotCode` | `string` | Denormalized lot code |
| `customerName` | `string` | Min 2 chars |
| `customerEmail` | `string` | Valid email |
| `customerPhone` | `string` | Min 7 chars |
| `type` | `InquiryType` | `'Inquiry' \| 'Hold Request'` |
| `status` | `InquiryStatus` | Defaults to `'Pending'` on creation |
| `notes` | `string` | Max 500 chars |
| `createdAt` | `string` | ISO 8601 timestamp |

### `PaymentRecord`
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Unique identifier |
| `inquiryId` | `string` | Foreign key to `Inquiry.id` |
| `lotId` | `string` | Foreign key to `Lot.id` |
| `lotCode` | `string` | Denormalized lot code |
| `amount` | `number` | Positive PHP amount |
| `method` | `PaymentMethod` | `'Cash' \| 'Bank Transfer' \| 'Check'` |
| `receiptNumber` | `string` | e.g., `MHZ-2026-0001` |
| `recordedBy` | `string` | Staff user name / ID |
| `customerName` | `string?` | Payer shown on the receipt (optional) |
| `purpose` | `string?` | `"Full payment"`, `"Down payment"` or `"Installment N"` (optional). Dashboards count only full and down payments as lot sales. |
| `createdAt` | `string` | ISO 8601 timestamp |

### `InstallmentAccount`
One monthly plan as the cashier sees it: `lotId`, `lotCode`, `customerName`, `monthlyAmount`, `termMonths`, `paidCount`, `overdueCount`, `overdueAmount`, `daysOverdue`, `nextDueDate` (`YYYY-MM-DD`, first unpaid due date). The mock derives it from receipts; the backend should return it from its plan table.

### `AuditEvent`
`id`, `at` (ISO), `kind` (`'security' | 'admin'`), `action` (e.g. `"Account locked"`, `"Staff invited"`), `actor` (who did it, or whose account), `detail`, `subject?` (email the event concerns). The server writes these itself on sign-in failures, lockouts, password resets, unlocks and invites; repeat failed sign-ins for one email within 15 minutes collapse into one entry.

### `ServicePackage`
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Unique identifier |
| `name` | `string` | Package title |
| `category` | `string` | Category label |
| `price` | `number` | Non-negative PHP price |
| `description` | `string` | Public summary |
| `inclusions` | `string[]` | Non-empty checklist |

### `User`
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Unique user ID |
| `name` | `string` | Full name |
| `email` | `string` | Email address |
| `role` | `UserRole` | RBAC role |

### `InstallmentPlan` & `Installment`
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Plan ID |
| `userId` | `string` | Owner `User.id` |
| `lotId`, `lotCode`, `sectionId`, `sectionName`, `blockCode` | `string` | Lot references |
| `totalPrice`, `downPayment`, `monthlyAmount` | `number` | PHP amounts; paid/balance totals are computed dynamically |
| `termMonths` | `number` | e.g., `36` |
| `installments` | `Installment[]` | `{ number, dueDate, amount, status: 'Paid' \| 'Due' \| 'Upcoming' \| 'Overdue', receiptNumber?, method?, paidAt? }` |

### `CustomerProfile` & `CustomerHoldItem`
- `CustomerProfile`: `{ userId, accountNumber, ownerSince, fullName, email, phone, address, passwordUpdatedLabel, reminders: { smsBeforeDue, emailReceipt, parkNews } }`
- `CustomerHoldItem`: `{ id, lotId, lotCode, sectionId, sectionName, type, status, price, downPayment, submittedAt, expiresAt?, handledBy?, replyNote?, releaseReason? }`

---

## 3. REST Endpoint Mapping

Base path suggestion: `/api/v1`. All responses return JSON; errors return `{ "message": string, "code"?: string }`.

### Sections (`src/services/sectionService.ts`)
| Service Method | HTTP & Path | Request | Response | Auth / Roles |
|---|---|---|---|---|
| `sectionService.getAll()` | `GET /api/v1/sections` | — | `ParkSection[]` | Public |
| `sectionService.getById(id)` | `GET /api/v1/sections/:id` | — | `ParkSection` (`404` if missing) | Public |

### Lots (`src/services/lotService.ts`)
| Service Method | HTTP & Path | Request | Response | Auth / Roles |
|---|---|---|---|---|
| `lotService.getAll()` | `GET /api/v1/lots` | — | `Lot[]` | Public (redact `notes` for non-staff) |
| `lotService.getBySection(sectionId)` | `GET /api/v1/lots?sectionId=:sectionId` | — | `Lot[]` | Public (redact `notes` for non-staff) |
| `lotService.getById(id)` | `GET /api/v1/lots/:id` | — | `Lot` | Public (redact `notes` for non-staff) |
| `lotService.update(id, patch)` | `PATCH /api/v1/lots/:id` | `Partial<Omit<Lot, 'id'>>` | Updated `Lot` | `Admin`, `Manager`, `Sales Agent` (map edits); `Admin`, `Manager` (registry edits) |

### Deceased Records (`src/services/deceasedService.ts`)
| Service Method | HTTP & Path | Request | Response | Auth / Roles |
|---|---|---|---|---|
| `deceasedService.getAll()` | `GET /api/v1/deceased` | — | `DeceasedRecord[]` | Public |
| `deceasedService.create(data)` | `POST /api/v1/deceased` | `Omit<DeceasedRecord, 'id'>` | Created `DeceasedRecord` (`201`) | `Admin`, `Manager` |
| `deceasedService.update(id, patch)` | `PATCH /api/v1/deceased/:id` | `Partial<Omit<DeceasedRecord, 'id'>>` | Updated `DeceasedRecord` | `Admin`, `Manager` |
| `deceasedService.remove(id)` | `DELETE /api/v1/deceased/:id` | — | `204 No Content` | `Admin`, `Manager` |

**Transactional Rule**: `POST /api/v1/deceased` and `PATCH /api/v1/deceased/:id` MUST atomically update the target `Lot.status` to `'Occupied'`.

### Inquiries (`src/services/inquiryService.ts`)
| Service Method | HTTP & Path | Request | Response | Auth / Roles |
|---|---|---|---|---|
| `inquiryService.getAll()` | `GET /api/v1/inquiries` | — | `Inquiry[]` | `Admin`, `Manager`, `Sales Agent`, `Cashier` |
| `inquiryService.create(data)` | `POST /api/v1/inquiries` | `Omit<Inquiry, 'id' \| 'status' \| 'createdAt'>` | Created `Inquiry` (`201`, `status: 'Pending'`) | Public / `Customer` |
| `inquiryService.updateStatus(id, status)` | `PATCH /api/v1/inquiries/:id/status` | `{ status: InquiryStatus }` | Updated `Inquiry` | `Admin`, `Manager`, `Sales Agent` |

**Transactional Rules**:
- On `POST /api/v1/inquiries` with `type === 'Hold Request'`, verify the lot is `'Available'` and atomically set `Lot.status = 'Reserved'`.
- On `PATCH /api/v1/inquiries/:id/status` with `status === 'Released'`, atomically reset the linked `Lot.status = 'Available'`.

### Payments (`src/services/paymentService.ts`)
| Service Method | HTTP & Path | Request | Response | Auth / Roles |
|---|---|---|---|---|
| `paymentService.getAll()` | `GET /api/v1/payments` | — | `PaymentRecord[]` | `Admin`, `Manager`, `Cashier` |
| `paymentService.recordPayment(data)` | `POST /api/v1/payments` | `{ inquiryId, lotId, lotCode, amount, method, receiptNumber?, recordedBy, customerName?, purpose? }` | Created `PaymentRecord` (`201`) | `Admin`, `Manager`, `Cashier` |
| `paymentService.getInstallmentAccounts(asOf?)` | `GET /api/v1/installment-accounts?asOf=YYYY-MM-DD` | — | `InstallmentAccount[]`, most overdue first | `Admin`, `Manager`, `Cashier` |

**Transactional Rule**: `POST /api/v1/payments` MUST atomically insert the `PaymentRecord`, set the matching `Inquiry.status = 'Completed'` (if `inquiryId` names one), and set `Lot.status = 'Sold'` only when the lot is `Available` or `Reserved` — an installment on a `Sold` or `Occupied` lot leaves its status alone. Installment receipts use `inquiryId = 'PLAN-<lotCode>'` and a `purpose` of `Installment N` or `Installments N–M`; one receipt may cover several months.

### Service Packages (`src/services/servicePackageService.ts`)
| Service Method | HTTP & Path | Request | Response | Auth / Roles |
|---|---|---|---|---|
| `servicePackageService.getAll()` | `GET /api/v1/service-packages` | — | `ServicePackage[]` | Public |

### Authentication (`src/services/authService.ts`)
| Service Method | HTTP & Path | Request | Response | Notes |
|---|---|---|---|---|
| `authService.getCurrentUser()` | `GET /api/v1/auth/me` | — | `User \| null` | Returns `null` (`401` handled gracefully) when signed out |
| `authService.signIn(email, password, keepSignedIn?)` | `POST /api/v1/auth/login` | `{ email, password, keepSignedIn? }` | `User` | Locks account for 15 minutes after 5 consecutive wrong passwords (`ACCOUNT_LOCKED`) |
| `authService.signOut()` | `POST /api/v1/auth/logout` | — | `204 No Content` | Clears session cookie/token |
| `authService.requestPasswordReset(email)` | `POST /api/v1/auth/forgot-password` | `{ email }` | `{ email, expiresInMinutes, resetToken? }` | Reset link expires after 30 minutes (`resetToken` is dev-mock only; real API emails it) |
| `authService.resetPassword(token, newPassword)` | `POST /api/v1/auth/reset-password` | `{ token, newPassword }` | `204 No Content` | Validates token & expiry, updates password, clears lockout/failed attempts |
| `authService.unlockAccount(email)` | `POST /api/v1/auth/unlock` | `{ email }` | `204 No Content` | `Admin` only; clears failed attempts & lockout |
| `authService.getAuthOverview()` | `GET /api/v1/auth/accounts` | — | `AuthAccountOverview[]` | `Admin` only; returns `isLocked`, `failedAttempts`, `lockedUntil` |

**Lockout & Password Rules**:
- 5 consecutive failed sign-in attempts lock the account for 15 minutes (`MAX_LOGIN_ATTEMPTS = 5`, `LOCKOUT_DURATION_MS = 900_000`).
- Failures 1–4 return `INVALID_CREDENTIALS` with `remainingTries` (`"4 tries left before the account is locked for 15 minutes."`).
- Password reset requires at least 8 characters and 1 digit, and clears any active lockout.
- **Dev Mock Accounts** (shared mock password: `Zion2026!`; no demo role picker in UI):
  - `Admin`: `m.reyes@mtzion.ph` (Maria Reyes)
  - `Manager`: `a.cruz@mtzion.ph` (Antonio Cruz)
  - `Sales Agent`: `l.mendoza@mtzion.ph` (Liza Mendoza), `r.santos@mtzion.ph` (Ramon Santos)
  - `Cashier`: `g.delapena@mtzion.ph` (Grace Dela Peña)
  - `Customer`: `maria.santos@gmail.com` (Maria Clara Santos)

### Audit log (`src/services/auditService.ts`)
| Frontend method | Endpoint | Payload | Response | Roles |
|---|---|---|---|---|
| `auditService.getRecent(limit?)` | `GET /api/v1/audit-events?limit=50` | — | `AuditEvent[]`, newest first | `Admin` |
| `authService.unlockAccount(email, unlockedBy?)` | `POST /api/v1/staff/{email}/unlock` | — | `204` (logs an admin event) | `Admin` |
| `authService.inviteStaff(email, role, invitedBy)` | `POST /api/v1/staff-invites` | `{ email, role }` | `201` (logs an admin event) | `Admin` |

### Customer Account (`src/services/accountService.ts`)
| Service Method | HTTP & Path | Request | Response | Auth / Roles |
|---|---|---|---|---|
| `accountService.getOverview()` | `GET /api/v1/account/overview` | — | `CustomerOverviewPayload` | `Customer` |
| `accountService.getOwnedLots()` | `GET /api/v1/account/lots` | — | `CustomerOwnedLot[]` | `Customer` |
| `accountService.getOwnedLotById(lotId)` | `GET /api/v1/account/lots/:lotId` | — | `{ lot, plan, totals }` | `Customer` |
| `accountService.getInstallmentPlans()` | `GET /api/v1/account/plans` | — | `InstallmentPlan[]` | `Customer` |
| `accountService.getHoldsAndInquiries()` | `GET /api/v1/account/holds` | — | `CustomerHoldItem[]` | `Customer` |
| `accountService.cancelHold(holdId)` | `POST /api/v1/account/holds/:holdId/cancel` | — | Updated `CustomerHoldItem` | `Customer` (releases lot if Reserved) |
| `accountService.getProfile()` | `GET /api/v1/account/profile` | — | `CustomerProfile` | `Customer` |
| `accountService.updateProfile(patch)` | `PATCH /api/v1/account/profile` | `CustomerProfileFormValues` | Updated `CustomerProfile` | `Customer` |
| `accountService.updateReminders(patch)` | `PATCH /api/v1/account/reminders` | `Partial<CustomerReminders>` | Updated `CustomerProfile` | `Customer` |
| `accountService.changePassword(currentPassword, newPassword)` | `POST /api/v1/account/change-password` | `{ currentPassword, newPassword }` | `204 No Content` | `Customer` |

---

## 4. Privacy & Security Rules

1. **Public / Customer Redaction**:
   - Never return `Lot.notes`, `Inquiry` records (`customerEmail`, `customerPhone`), or `PaymentRecord` data to unauthenticated or `Customer` callers.
   - Customer Deceased Locator (`GET /api/v1/deceased`) exposes only `fullName`, `birthDate`, `deathDate`, `intermentDate`, `lotId`, `section`, and `lotCode`.
2. **Portal Route Permission Matrix**:
   - `Admin`, `Manager`: All routes (`/staff`, `/staff/map`, `/staff/inquiries`, `/staff/payments`, `/staff/lots`, `/staff/deceased`).
   - `Sales Agent`: `/staff`, `/staff/map` (edit), `/staff/inquiries`.
   - `Cashier`: `/staff`, `/staff/map` (read-only), `/staff/payments`.
   - `Customer` / Unauthenticated: `/home`, `/locator`, `/map` only (`/` redirects to `/login`).
