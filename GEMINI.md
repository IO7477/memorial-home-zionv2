# Memorial Center Dual-Portal — Workspace Rules

## Architecture & Data Boundary
- **Frontend-only MVP (backend-ready)**: All data reads and writes MUST go through async service modules in `src/services/` (`lotService`, `deceasedService`, `inquiryService`, `paymentService`, `authService`).
- **No direct `localStorage` in UI**: Components and hooks must never read or write `localStorage` directly. Only `src/services/` may touch `localStorage`.
- **Async by default**: Every service method returns a `Promise` with a brief simulated delay (150–300ms) and is consumed via **TanStack Query** (`useQuery` / `useMutation`) so swapping to a real REST/GraphQL API later requires zero UI rewrites.
- **Validation**: Use **Zod** schemas in `src/types/schemas.ts` as the single source of truth for TypeScript types and **React Hook Form** validation.

## Portals & Roles
- **Customer Portal** (`/`): Public, serene, mobile-first. Routes: `/`, `/locator`, `/map`.
- **Staff Portal** (`/staff`): Compact, desktop-first, role-gated. Routes: `/staff/login`, `/staff`, `/staff/map`, `/staff/inquiries`, `/staff/payments`, `/staff/lots`, `/staff/deceased`.
- **Roles**: `Admin`, `Manager`, `Sales Agent`, `Cashier`, `Customer`.
- **Privacy**: Customer views must never expose owner contact info, pricing negotiations, or payment records.

## Interactive Map (Leaflet `CRS.Simple`)
- Use **Leaflet** with `L.CRS.Simple` and `L.imageOverlay` pointing to `/assets/blueprint.png`.
- Render 30–50 sample lot polygons across 1–2 sections linked by `Lot.id`.
- Never convey lot status by color alone: pair fill colors with stroke patterns and text badges (`StatusBadge`).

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


