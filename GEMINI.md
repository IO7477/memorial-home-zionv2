# Memorial Center Dual-Portal — Workspace Rules

## Architecture & Data Boundary
- **Frontend-only MVP (backend-ready)**: All data reads and writes MUST go through async service modules in `src/services/` (`sectionService`, `lotService`, `deceasedService`, `inquiryService`, `paymentService`, `servicePackageService`, `authService`, `accountService`).
- **No direct `localStorage` in UI**: Components and hooks must never read or write `localStorage` directly. Only `src/services/` may touch `localStorage`.
- **Async by default**: Every service method returns a `Promise` with a brief simulated delay (150–300ms) and is consumed via **TanStack Query** (`useQuery` / `useMutation`) so swapping to a real REST/GraphQL API later requires zero UI rewrites.
- **Validation**: Use **Zod** schemas in `src/types/schemas.ts` as the single source of truth for TypeScript types and **React Hook Form** validation.

## Portals & Routes
- **Entry** (`/`): redirects to `/login`; signed-in users go on to `/account` or `/staff`. The sign-in page lists one sample account per role (hide with `VITE_SHOW_SAMPLE_ACCOUNTS=false`).
- **Customer Portal** (`/home`): Public, serene, responsive (desktop `1440px` + phone `390px`), 4-slide horizontal portal.
  - `/home` (`CustomerPortalPage` with `?slide=home|map|packages|visit`, `?tab=locator|browse`, `?section=`, `?block=`, `?lot=`, `?type=`)
  - `/map` → redirects to `/home?slide=map`
  - `/locator` → redirects to `/home?slide=map&tab=locator`
- **Unified Authentication**:
  - `/login`, `/login/forgot`, `/login/reset` (5-attempt lockout with 15-min countdown; routes `Customer` → `/account`, staff → `/staff`)
  - `/staff/login` → redirects to `/login`
- **Customer Account Portal** (`/account`, role-gated to `Customer`):
  - `/account` (Overview), `/account/lots` (My lots), `/account/lots/:lotId` (Lot detail), `/account/payments` (Payments & OR receipts), `/account/holds` (Holds: 7-day holds plus inquiry history), `/account/profile` (Profile, reminders & password)
  - One header for a signed-in customer (`SignedInCustomerHeader`), on account pages and the park pages alike: Overview · My lots · Payments · Holds | Park map · Packages, with Profile & settings and Sign out in the name menu. No second row of tabs. Phones keep the top bar + bottom tab bar.
  - The signed-in header and the account pages run the full window width (no centred max-width column); wide screens use a 12-column grid. The public home slides keep their centred 1440px column.
  - My lots shows all of a customer's lots on one map with each lot's details beside it: a lot close-up (`buildLotCloseup`: each lot drawn as its own plot among its neighbours, numbered like the lot cards) with a small park inset, falling back to the section view when lots are too far apart. The Holds page uses the same close-up for the held lot (dashed).
  - Holds and inquiries are the staff inquiries themselves: status, dates, lot, price (with 20% down) and section come from the inquiry and its lot, so a customer and staff always see the same hold. The account adds only what staff records don't keep (expiry, who answered, the reply, why it ended). A customer cancelling goes through `releaseInquiry` (the same release staff use): the inquiry is released and dated, and the lot is back on the map. Owned lots show their lot's current section name.
  - Clock-based wording (greeting, office open/closed, hold and payment countdowns), the installment strip, the plan bar, dates to remember, the site-plan locator and the lot close-up come from pure helpers in `src/features/account/accountInsights.ts`, tested in `npm test`; times use the park clock (Asia/Manila). The helpers take their data as arguments: pages read sections and lots through `sectionService`/`lotService` (`useSitePlanData` in `accountQueries.ts`), never from the seed.
- **Staff Portal** (`/staff`, desktop-first, role-gated via `StaffRouteGuard` with No Access card):
  - `/staff` (Dashboard — 4 role variants: Admin, Manager, Sales Agent, Cashier)
  - `/staff/map` (Map Editor — read-only for Cashier)
  - `/staff/inquiries` (Inquiry Queue — Admin, Manager, Sales Agent)
  - `/staff/payments` (Payments — Admin, Manager, Cashier)
  - `/staff/lots` (Lot Registry — Admin, Manager)
  - `/staff/deceased` (Deceased Registry — Admin, Manager)
- **Dev Only**: `/dev/ui` (`UiShowcasePage`, gated by `import.meta.env.DEV`)
- **Roles**: `Admin`, `Manager`, `Sales Agent`, `Cashier`, `Customer`.
- **Privacy**: Customer views must never expose owner contact info, internal staff notes, or pricing on `Occupied` / `Not for Sale` lots.

## Interactive Map (MapLibre GL)
- Use **MapLibre GL** via `src/features/map/UnifiedParkMap.tsx` with the real vectorized park network and 17 digitized sections in `src/data/`.
- Supports 3-stage drill-down (Park Overview → Section Blocks → Individual Lots) plus `LotInspectorDrawer` (desktop side panel / phone bottom sheet, `z-[1200]`).
- Never convey lot status by color alone: pair fill colors with stroke patterns/icons and text badges (`StatusBadge`).

## Shared UI Component System
- All new/refactored UI uses CSS custom properties from `src/styles/design-tokens.css` (no hard-coded hex colors in UI components) and the typography utilities in `src/index.css`.
- Reusable primitives live in `src/components/ui/`: `Button`, `TextField`, `TextArea`, `SearchField`, `FilterSelect`, `Tab`/`TabList`, `Modal`, `Toast`/`ToastProvider` + `toastContext.ts`, and `DataState`.
- Domain badges & shells: `StatusBadge`, `InquiryStatusBadge`, `PaymentStatusBadge`, `DataTable`, `AppShellStaff` (`StaffSidebar`), `AppShellCustomer` (`CustomerTopNav` for visitors), `PhoneTopBar`, `SignedInCustomerHeader`, `AccountNav` (`PhoneAccountTabBar`), the account visuals in `AccountVisuals.tsx` (`AccountCard`, `AccountHero`, `RingProgress`, `InstallmentStrip`/`PlanProgress`, `PlanTimeline`, `PlanBar`, `HoldTrackerCard`, `BringToOfficeCard`, `DatesCard`, `OfficeTiles`, `HowToPayCard`), the site-plan drawings in `SitePlanMaps.tsx` (`ParkLocatorMap`, `LotCloseupMap`, `SitePlanArt`), `LotsMapPanel`, and `PackageCard`.

## Design & Motion (Anime.js)
- Follow `docs/design-tokens.css` (**Crisp Botanical & Slate + Gold Accent**).
- Use **Anime.js** for:
  - Customer Portal: calm, dignified transitions (`400ms–700ms`, `outQuad`/`outCubic`), staggered card entrances, and pulsing gold (`#C5A059`) lot highlights on `/map`.
  - Staff Portal: fast, unobtrusive transitions (`150ms–200ms`) and KPI counter roll-ups.
- Always respect `window.matchMedia('(prefers-reduced-motion: reduce)').matches`.

## Scope Discipline
- Only build the requested phase. Do not modify files outside the current phase's scope.


# Project Design System & Memory

## Primary Color Scheme & Typography

Use the following CSS custom properties as the primary design tokens for **Memorial Home Zion** (Crisp Botanical & Slate theme with Forest Green + Muted Gold accents, semantic lot statuses, and Newsreader / Inter / JetBrains Mono typography):

```css
:root {
  /* Surfaces & Ink (Crisp Botanical & Slate) */
  --color-surface-canvas: #FAFAFA;
  --color-surface-card: #FFFFFF;
  --color-surface-subtle: #E6EFEA;   /* Sage Mist */
  --color-surface-hover: #F5F8F6;
  --color-surface-overlay: rgba(26, 29, 32, 0.45);
  --color-ink-primary: #1A1D20;      /* Charcoal */
  --color-ink-secondary: #525B60;
  --color-ink-inverse: #FFFFFF;
  --color-border-subtle: #D8E0DC;

  /* Sidebar (Staff Portal — Forest Green shell) */
  --color-sidebar-ink-muted: #C9D9D0;
  --color-sidebar-active-bg: rgba(255, 255, 255, 0.14);
  --color-sidebar-surface: rgba(255, 255, 255, 0.08);

  /* Role Badge Palette */
  --color-role-cashier: #7A4E9C;
  --color-role-cashier-soft: #F3ECF8;
  --color-role-cashier-border: #C9B2DE;

  /* Brand + Gold Accent */
  --color-brand-primary: #2E5E4E;    /* Forest Green */
  --color-brand-primary-hover: #23493C;
  --color-brand-accent: #C5A059;     /* Muted Gold (CTAs, highlights, badges) */
  --color-brand-accent-soft: #F6EFE0;
  --color-brand-accent-ink: #8F7032;

  /* Lot Statuses + Soft & Border Variants (Figma MHZ Tokens) */
  --color-lot-available: #2E7D5B;
  --color-lot-available-soft: #E8F4EE;
  --color-lot-available-border: #B8DEC9;
  --color-lot-reserved: #D9822B;
  --color-lot-reserved-soft: #FDF3E3;
  --color-lot-reserved-border: #F0CFA0;
  --color-lot-sold: #3B6B9B;
  --color-lot-sold-soft: #EAF1F8;
  --color-lot-sold-border: #B6CEE5;
  --color-lot-occupied: #64748B;
  --color-lot-occupied-soft: #EEF2F6;
  --color-lot-occupied-border: #CBD5E1;
  --color-lot-maintenance: #B9382C;
  --color-lot-maintenance-soft: #FBECEB;
  --color-lot-maintenance-border: #E9B9B5;
  --color-lot-not-for-sale: #14532D;
  --color-lot-not-for-sale-soft: #DCFCE7;
  --color-lot-not-for-sale-border: #86C79C;

  /* Semantic Feedback Statuses + Soft Variants */
  --color-status-success: #2E7D5B;
  --color-status-success-soft: #E8F4EE;
  --color-status-warning: #B26A12;
  --color-status-warning-soft: #FDF3E3;
  --color-status-info: #3B6B9B;
  --color-status-info-soft: #EAF1F8;
  --color-status-error: #B9382C;
  --color-status-error-soft: #FBEAE8;

  /* Spacing, Radius & Elevation (Figma MHZ Dimensions) */
  --space-2: 2px; --space-4: 4px; --space-8: 8px; --space-12: 12px; --space-16: 16px;
  --space-20: 20px; --space-24: 24px; --space-32: 32px; --space-40: 40px; --space-48: 48px; --space-64: 64px;
  --radius-sm: 5px; --radius-md: 8px; --radius-lg: 10px; --radius-xl: 14px; --radius-full: 999px;
  --shadow-card: 0 1px 2px 0 rgba(26, 29, 32, 0.04);
  --shadow-popover: 0 4px 16px 0 rgba(26, 29, 32, 0.10), 0 1px 3px 0 rgba(26, 29, 32, 0.06);
  --shadow-modal: 0 24px 48px 0 rgba(26, 29, 32, 0.18), 0 4px 12px 0 rgba(26, 29, 32, 0.08);

  /* Typography */
  --font-display: 'Newsreader', Georgia, serif;
  --font-sans: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}
```


