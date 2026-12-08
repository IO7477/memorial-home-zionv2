import { createSectionFallbackBlueprintUri } from './mapConfig'

const MEMORY_LAWNS_1_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1647.06" width="1000" height="1647.06">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="1647.06" fill="#FAFAFA"/>
  <rect x="24" y="24" width="952" height="1599" rx="18" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="500" y="92" font-family="Newsreader, Georgia, serif" font-size="28" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="500" y="126" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="600" letter-spacing="2.2" fill="#525B60" text-anchor="middle">MEMORY LAWNS 1 · PAGE 01</text>

  <!-- Reserve Areas (Top Left) -->
  <rect x="52" y="180" width="320" height="310" rx="14" fill="#F2F6F4" stroke="#D8E0DC" stroke-width="1.5" stroke-dasharray="6 4"/>
  <text x="212" y="328" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="600" letter-spacing="1.8" fill="#525B60" text-anchor="middle">RESERVE AREAS</text>

  <!-- Top Entry Loop & Carnation Avenue (10.00m R.O.W.) -->
  <path d="M 382 178 L 382 460 Q 382 520 445 520 L 545 520 Q 608 520 608 455 L 608 178" fill="none" stroke="#DCE3DF" stroke-width="12"/>
  <rect x="430" y="255" width="132" height="160" rx="66" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>
  <rect x="436" y="318" width="120" height="32" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>

  <!-- Sweeping Carnation Avenue Roadway along left of L0013–L0044 -->
  <path d="M 596 420 Q 590 540 532 640 L 182 1245" fill="none" stroke="#DCE3DF" stroke-width="88" stroke-linecap="round"/>
  <path d="M 596 420 Q 590 540 532 640 L 182 1245" fill="none" stroke="#CBD5E1" stroke-width="90" stroke-linecap="round" opacity="0.45"/>
  <path d="M 596 420 Q 590 540 532 640 L 182 1245" fill="none" stroke="#FAFAFA" stroke-width="2" stroke-dasharray="12 10"/>

  <!-- Right Property Boundary -->
  <line x1="940" y1="175" x2="940" y2="1170" stroke="#2E5E4E" stroke-width="3"/>
  <text transform="translate(962, 680) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="500" letter-spacing="1.4" fill="#525B60" text-anchor="middle">EASTERN PROPERTY BOUNDARY</text>

  <!-- Sales Pavilion & Admin Office (Top Right) -->
  <rect x="786" y="242" width="138" height="138" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <line x1="786" y1="290" x2="882" y2="290" stroke="#D8E0DC" stroke-width="1.5"/>
  <line x1="882" y1="242" x2="882" y2="380" stroke="#D8E0DC" stroke-width="1.5"/>
  <text x="834" y="271" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="700" fill="#1A1D20" text-anchor="middle">SALES PAVILION</text>
  <text x="834" y="338" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" fill="#525B60" text-anchor="middle">ADMIN OFFICE</text>

  <!-- C.R. (Comfort Room) near L0013 -->
  <rect x="640" y="352" width="46" height="40" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/>
  <text x="663" y="376" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#525B60" text-anchor="middle">C.R.</text>

  <!-- Lawn Grounds Container Framing L0001–L0044 -->
  <polygon points="642,404 934,404 934,1120 278,1120 356,964 494,720 584,536 626,438" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>

  <!-- 2.00m Pathwalk (Bottom Edge below L0044–L0012) -->
  <rect x="268" y="1120" width="666" height="32" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/>
  <text x="600" y="1140" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="600" letter-spacing="1.6" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- 2.00m Pathwalk (Left) -->
  <rect x="54" y="968" width="160" height="24" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="134" y="984" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- Road Label along Carnation Avenue -->
  <text transform="translate(352, 875) rotate(-59)" font-family="Inter, system-ui, sans-serif" font-size="15" font-weight="700" letter-spacing="2.4" fill="#525B60" text-anchor="middle">CARNATION AVENUE (10.00 m. R.O.W.)</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(918, 92)">
    <circle cx="0" cy="0" r="24" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-16 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,16 5,0 0,4 -5,0" fill="#C5A059"/>
    <text x="0" y="-28" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
</svg>
`.trim()

const ESTATE_OF_PEACE_1_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 607.14" width="1000" height="607.14">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="607.14" fill="#FAFAFA"/>
  <rect x="20" y="20" width="960" height="567.14" rx="16" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="415" y="64" font-family="Newsreader, Georgia, serif" font-size="22" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="415" y="88" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="600" letter-spacing="2" fill="#525B60" text-anchor="middle">ESTATE OF PEACE 1 · PAGE 07 · 168 FAMILY ESTATE LOTS</text>

  <!-- Excluded 8.00m R.O.W. (Left Diagonal Strip) -->
  <polygon points="104,132 162,132 204,506 146,506" fill="#DCE3DF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text transform="translate(152, 315) rotate(-96)" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">EXCLUDED (8.00 m. R.O.W.)</text>

  <!-- 3.00m Pathwalk (Top of Estate Grid) -->
  <rect x="174" y="200" width="464" height="32" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/>
  <text x="406" y="220" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">3.00 m. PATHWALK</text>

  <!-- Clean Estate Grounds Framing E0001–E0014 -->
  <rect x="196" y="232" width="442" height="112" rx="4" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>
  <line x1="196" y1="287.7" x2="638" y2="287.7" stroke="#CBD5E1" stroke-width="1.5"/>

  <!-- Tulip Drive (8.00m R.O.W.) -->
  <path d="M 184 378 L 682 378 Q 716 378 716 344 L 716 58" fill="none" stroke="#DCE3DF" stroke-width="64" stroke-linejoin="round"/>
  <path d="M 184 378 L 682 378 Q 716 378 716 344 L 716 58" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>
  <text x="425" y="383" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="2" fill="#525B60" text-anchor="middle">TULIP DRIVE (8.00 m. R.O.W.)</text>

  <!-- Gardenia Drive Label -->
  <text transform="translate(692, 200) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="700" letter-spacing="1.8" fill="#525B60" text-anchor="middle">GARDENIA DRIVE (8.00 m. R.O.W.)</text>

  <!-- 3.00m Pathwalk (East of Gardenia Drive) -->
  <rect x="750" y="148" width="120" height="24" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="810" y="164" font-family="Inter, system-ui, sans-serif" font-size="9" font-weight="600" letter-spacing="0.8" fill="#525B60" text-anchor="middle">3.00 m. PATHWALK</text>

  <!-- Utility Block & Reserve Area (Bottom) -->
  <rect x="192" y="420" width="356" height="86" rx="8" fill="#F2F6F4" stroke="#D8E0DC" stroke-width="1.5"/>
  <text x="370" y="467" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="600" letter-spacing="1.6" fill="#525B60" text-anchor="middle">UTILITY BLOCK</text>

  <rect x="558" y="420" width="236" height="86" rx="8" fill="#F2F6F4" stroke="#D8E0DC" stroke-width="1.5" stroke-dasharray="6 4"/>
  <text x="676" y="467" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="600" letter-spacing="1.6" fill="#525B60" text-anchor="middle">RESERVE AREA</text>

  <!-- Tier Legend Footer Note -->
  <text x="48" y="544" font-family="Inter, system-ui, sans-serif" font-size="10" fill="#525B60">Special Premium (South along Tulip Drive + E0002) · Premium (North along 3.00m Pathwalk)</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(928, 72)">
    <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-15 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,15 5,0 0,4 -5,0" fill="#C5A059"/>
    <text x="0" y="-25" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
</svg>
`.trim()

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const MEMORY_LAWNS_1_URI = svgToDataUri(MEMORY_LAWNS_1_SVG)
const ESTATE_OF_PEACE_1_URI = svgToDataUri(ESTATE_OF_PEACE_1_SVG)

export function getSectionVectorBackdropUri(
  sectionId?: string | null,
  sectionTitle?: string,
): string {
  switch (sectionId) {
    case 'memory-lawns-1':
      return MEMORY_LAWNS_1_URI
    case 'estate-of-peace-1':
      return ESTATE_OF_PEACE_1_URI
    default:
      return createSectionFallbackBlueprintUri(sectionTitle)
  }
}
