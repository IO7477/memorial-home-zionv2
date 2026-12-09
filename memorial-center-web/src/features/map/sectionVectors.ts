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

const MEMORY_LAWNS_2_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 760" width="1000" height="760">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="760" fill="#FAFAFA"/>
  <rect x="20" y="20" width="960" height="720" rx="18" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="450" y="54" font-family="Newsreader, Georgia, serif" font-size="22" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="450" y="76" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="600" letter-spacing="2" fill="#525B60" text-anchor="middle">MEMORY LAWNS 2 · PAGE 02 · 939 LAWN LOTS</text>

  <!-- Reserve Areas (Top Left & Center) -->
  <rect x="92" y="92" width="424" height="58" rx="10" fill="#F2F6F4" stroke="#D8E0DC" stroke-width="1.5" stroke-dasharray="6 4"/>
  <text x="304" y="126" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="600" letter-spacing="1.6" fill="#525B60" text-anchor="middle">RESERVE AREAS</text>

  <!-- Chapel Building (Top Right) -->
  <rect x="536" y="90" width="144" height="62" rx="8" fill="#FFFFFF" stroke="#2E5E4E" stroke-width="1.8"/>
  <rect x="548" y="98" width="90" height="46" rx="4" fill="#F4F7F5" stroke="#D8E0DC" stroke-width="1"/>
  <text x="593" y="125" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#1A1D20" text-anchor="middle">CHAPEL</text>
  <rect x="646" y="102" width="24" height="38" rx="3" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1"/>

  <!-- C.R. (Comfort Room) near Entrance -->
  <rect x="692" y="126" width="38" height="28" rx="5" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="711" y="144" font-family="Inter, system-ui, sans-serif" font-size="9" font-weight="700" fill="#525B60" text-anchor="middle">C.R.</text>

  <!-- East Entry Roundabout Island -->
  <rect x="796" y="220" width="140" height="82" rx="41" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>
  <line x1="866" y1="220" x2="866" y2="302" stroke="#FFFFFF" stroke-width="4"/>

  <!-- 2.00m Pathwalk (Top Border above L0090–L0050) -->
  <rect x="90" y="158" width="600" height="22" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="390" y="173" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- 2.00m Pathwalk (Left Border) -->
  <rect x="66" y="180" width="24" height="480" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text transform="translate(81, 420) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- Lawn Grounds Container Framing L0045–L0099 -->
  <polygon points="90,180 666,180 666,206 704,206 704,458 666,515 628,595 586,660 90,660" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>

  <!-- 2.00m Pathwalk (Bottom Edge) -->
  <rect x="90" y="662" width="496" height="22" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="338" y="677" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- Carnation Avenue (10.00m R.O.W.) curving along Eastern/Southeast Edge -->
  <path d="M 768 176 L 768 398 Q 768 475 724 548 L 598 718" fill="none" stroke="#DCE3DF" stroke-width="68" stroke-linecap="round"/>
  <path d="M 768 176 L 768 398 Q 768 475 724 548 L 598 718" fill="none" stroke="#FAFAFA" stroke-width="2" stroke-dasharray="10 8"/>
  <text transform="translate(768, 345) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="1.8" fill="#525B60" text-anchor="middle">CARNATION AVENUE</text>
  <text transform="translate(696, 588) rotate(-54)" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.6" fill="#525B60" text-anchor="middle">(10.00 m. R.O.W.)</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(928, 70)">
    <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-15 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,15 5,0 0,4 -5,0" fill="#C5A059"/>
    <text x="0" y="-25" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
</svg>
`.trim()

const MEMORY_LAWNS_4_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 760" width="1000" height="760">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="760" fill="#FAFAFA"/>
  <rect x="20" y="20" width="960" height="720" rx="18" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="500" y="54" font-family="Newsreader, Georgia, serif" font-size="22" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="500" y="76" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="600" letter-spacing="2" fill="#525B60" text-anchor="middle">MEMORY LAWNS 4 · PAGE 04 · 893 LAWN LOTS</text>

  <!-- Comfort Room (Upper-Left Corner) -->
  <rect x="44" y="88" width="70" height="38" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/>
  <text x="79" y="111" font-family="Inter, system-ui, sans-serif" font-size="8.5" font-weight="700" fill="#525B60" text-anchor="middle">COMFORT RM</text>

  <!-- 2.00m Pathwalk (Top Border framing L0203–L0150) -->
  <rect x="118" y="96" width="796" height="24" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text x="516" y="112" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="600" letter-spacing="1.6" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- 2.00m Pathwalk (Diagonal Left Framing L0203–L0202) -->
  <polygon points="74,122 100,122 252,504 226,514" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text transform="translate(148, 326) rotate(68)" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.2" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- Lawn Grounds Polygon Framing L0150–L0205 -->
  <polygon points="104,120 906,120 886,250 820,400 726,480 550,480 420,455 280,528 242,506" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>

  <!-- Orchid Road (8.00m R.O.W.) curving along Bottom-Left -->
  <path d="M 186 588 Q 430 462 678 552" fill="none" stroke="#DCE3DF" stroke-width="58" stroke-linecap="round"/>
  <path d="M 186 588 Q 430 462 678 552" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>
  <text x="435" y="544" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="700" letter-spacing="1.8" fill="#525B60" text-anchor="middle">ORCHID ROAD (8.00 m. R.O.W.)</text>

  <!-- Carnation Avenue (10.00m R.O.W.) along Bottom-Right -->
  <path d="M 656 592 Q 730 562 790 484 L 948 188" fill="none" stroke="#DCE3DF" stroke-width="64" stroke-linecap="round"/>
  <path d="M 656 592 Q 730 562 790 484 L 948 188" fill="none" stroke="#FAFAFA" stroke-width="2" stroke-dasharray="10 8"/>
  <text transform="translate(856, 392) rotate(-61)" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="700" letter-spacing="1.8" fill="#525B60" text-anchor="middle">CARNATION AVENUE (10.00 m. R.O.W.)</text>

  <!-- Excluded Right-Margin Context -->
  <rect x="44" y="644" width="240" height="24" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>
  <text x="164" y="660" font-family="Inter, system-ui, sans-serif" font-size="9" font-weight="600" letter-spacing="1" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK (ORCHID RD)</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(932, 66)">
    <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-15 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,15 5,0 0,4 -5,0" fill="#C5A059"/>
    <text x="0" y="-25" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
</svg>
`.trim()

const MEMORY_LAWNS_5_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1260" width="1000" height="1260">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="1260" fill="#FAFAFA"/>
  <rect x="20" y="20" width="960" height="1220" rx="18" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="500" y="64" font-family="Newsreader, Georgia, serif" font-size="24" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="500" y="92" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="600" letter-spacing="2" fill="#525B60" text-anchor="middle">MEMORY LAWNS 5 · PAGE 05 · 1,442 LAWN LOTS</text>

  <!-- 2.00m Pathwalk (Top Edge) -->
  <rect x="278" y="132" width="650" height="28" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/>
  <text x="603" y="150" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="600" letter-spacing="1.6" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- Right Property Boundary -->
  <line x1="932" y1="130" x2="932" y2="1010" stroke="#2E5E4E" stroke-width="3"/>
  <text transform="translate(956, 560) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="500" letter-spacing="1.4" fill="#525B60" text-anchor="middle">PROPERTY OF TIMOTEO V. VILLAR</text>

  <!-- Lawn Grounds Container Framing L0296–L0376 -->
  <polygon points="334,160 926,160 926,982 288,982 214,800 120,602 184,454 274,284" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>

  <!-- Carnation Avenue (Upper-Left Curve) + Orchid Road (Lower-Left Curve) + Hydrangea Road (Bottom) -->
  <path d="M 284 114 L 106 492 Q 74 560 100 622 L 244 956 Q 270 1028 338 1028 L 932 1028" fill="none" stroke="#DCE3DF" stroke-width="70" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 284 114 L 106 492 Q 74 560 100 622 L 244 956 Q 270 1028 338 1028 L 932 1028" fill="none" stroke="#FAFAFA" stroke-width="2" stroke-dasharray="12 10"/>

  <!-- Road Typography -->
  <text transform="translate(154, 344) rotate(-65)" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="700" letter-spacing="2" fill="#525B60" text-anchor="middle">CARNATION AVENUE (10.00 m. R.O.W.)</text>
  <text transform="translate(132, 796) rotate(66)" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.8" fill="#525B60" text-anchor="middle">ORCHID ROAD (8.00 m. R.O.W.)</text>
  <text x="615" y="1033" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="700" letter-spacing="2.2" fill="#525B60" text-anchor="middle">HYDRANGEA ROAD (10.00 m. R.O.W.)</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(928, 72)">
    <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-15 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,15 5,0 0,4 -5,0" fill="#C5A059"/>
    <text x="0" y="-25" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
</svg>
`.trim()

const ETERNAL_LAWNS_2_WEST_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 840" width="1000" height="840">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="840" fill="#FAFAFA"/>
  <rect x="20" y="20" width="960" height="800" rx="18" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="410" y="54" font-family="Newsreader, Georgia, serif" font-size="22" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="410" y="76" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="600" letter-spacing="2" fill="#525B60" text-anchor="middle">ETERNAL LAWNS 2 (WEST) · PAGE 08 · 439 LAWN LOTS</text>

  <!-- Quarter-Circle Lawn Grounds -->
  <path d="M 192 664 A 560 510 0 0 1 740 166 L 740 664 Z" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>

  <!-- Outer Orchid Road (8.00m R.O.W.) + Vertical Carnation Avenue (10.00m R.O.W.) -->
  <path d="M 136 740 L 136 678 A 618 562 0 0 1 754 116 L 754 78" fill="none" stroke="#DCE3DF" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 796 168 L 796 58" fill="none" stroke="#DCE3DF" stroke-width="56" stroke-linecap="round"/>
  <path d="M 136 740 L 136 678 A 618 562 0 0 1 754 116 L 754 78" fill="none" stroke="#FAFAFA" stroke-width="2" stroke-dasharray="10 8"/>
  <path d="M 796 168 L 796 58" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>

  <!-- Eastern & Southern Perimeter Connectors -->
  <line x1="768" y1="678" x2="915" y2="678" stroke="#DCE3DF" stroke-width="46" stroke-linecap="round"/>
  <line x1="754" y1="692" x2="754" y2="792" stroke="#DCE3DF" stroke-width="46" stroke-linecap="round"/>
  <line x1="768" y1="678" x2="915" y2="678" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>
  <line x1="754" y1="692" x2="754" y2="792" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>

  <!-- 2.00m Pathwalks (Right & Bottom Edges) -->
  <rect x="740" y="176" width="26" height="488" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text transform="translate(756, 420) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <rect x="192" y="664" width="548" height="26" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text x="466" y="681" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- Central Roundabout Corner (Bottom Right) -->
  <circle cx="754" cy="678" r="50" fill="#DCE3DF" stroke="#CBD5E1" stroke-width="1.5"/>
  <circle cx="754" cy="678" r="26" fill="#E6EFEA" stroke="#C5A059" stroke-width="2"/>

  <!-- Road Typography -->
  <text transform="translate(274, 286) rotate(-42)" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="2" fill="#525B60" text-anchor="middle">ORCHID ROAD (8.00 m. R.O.W.)</text>
  <text transform="translate(800, 128) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" letter-spacing="1.4" fill="#525B60" text-anchor="middle">CARNATION AVE</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(928, 72)">
    <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-15 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,15 5,0 0,4 -5,0" fill="#C5A059"/>
    <text x="0" y="-25" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
</svg>
`.trim()

const ETERNAL_LAWNS_2_EAST_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 840" width="1000" height="840">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="840" fill="#FAFAFA"/>
  <rect x="20" y="20" width="960" height="800" rx="18" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="590" y="54" font-family="Newsreader, Georgia, serif" font-size="22" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="590" y="76" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="600" letter-spacing="2" fill="#525B60" text-anchor="middle">ETERNAL LAWNS 2 (EAST) · PAGE 09 · 439 LAWN LOTS</text>

  <!-- Quarter-Circle Lawn Grounds -->
  <path d="M 260 166 A 560 510 0 0 1 808 664 L 260 664 Z" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>

  <!-- Carnation Avenue + Outer Orchid Road + Branching Hydrangea Road -->
  <path d="M 246 78 L 246 116 A 618 562 0 0 1 864 678 L 864 740" fill="none" stroke="#DCE3DF" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 204 168 L 204 58" fill="none" stroke="#DCE3DF" stroke-width="56" stroke-linecap="round"/>
  <path d="M 683 281 L 876 138" fill="none" stroke="#DCE3DF" stroke-width="56" stroke-linecap="round"/>
  <path d="M 246 78 L 246 116 A 618 562 0 0 1 864 678 L 864 740" fill="none" stroke="#FAFAFA" stroke-width="2" stroke-dasharray="10 8"/>
  <path d="M 204 168 L 204 58" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>
  <path d="M 683 281 L 876 138" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>

  <!-- Western & Southern Perimeter Connectors -->
  <line x1="85" y1="678" x2="232" y2="678" stroke="#DCE3DF" stroke-width="46" stroke-linecap="round"/>
  <line x1="246" y1="692" x2="246" y2="792" stroke="#DCE3DF" stroke-width="46" stroke-linecap="round"/>
  <line x1="85" y1="678" x2="232" y2="678" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>
  <line x1="246" y1="692" x2="246" y2="792" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>

  <!-- 2.00m Pathwalks (Left & Bottom Edges) -->
  <rect x="234" y="176" width="26" height="488" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text transform="translate(250, 420) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <rect x="260" y="664" width="548" height="26" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text x="534" y="681" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- Central Roundabout Corner (Bottom Left) -->
  <circle cx="246" cy="678" r="50" fill="#DCE3DF" stroke="#CBD5E1" stroke-width="1.5"/>
  <circle cx="246" cy="678" r="26" fill="#E6EFEA" stroke="#C5A059" stroke-width="2"/>

  <!-- Road Typography -->
  <text transform="translate(728, 286) rotate(42)" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="2" fill="#525B60" text-anchor="middle">ORCHID ROAD (8.00 m. R.O.W.)</text>
  <text transform="translate(200, 128) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" letter-spacing="1.4" fill="#525B60" text-anchor="middle">CARNATION AVE</text>
  <text transform="translate(788, 206) rotate(-36)" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.6" fill="#525B60" text-anchor="middle">HYDRANGEA RD</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(928, 72)">
    <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-15 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,15 5,0 0,4 -5,0" fill="#C5A059"/>
    <text x="0" y="-25" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
</svg>
`.trim()

const ETERNAL_LAWNS_3_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 840" width="1000" height="840">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="840" fill="#FAFAFA"/>
  <rect x="20" y="20" width="960" height="800" rx="18" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="590" y="54" font-family="Newsreader, Georgia, serif" font-size="22" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="590" y="76" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="600" letter-spacing="2" fill="#525B60" text-anchor="middle">ETERNAL LAWNS 3 · PAGE 10 · 439 LAWN LOTS</text>

  <!-- Quarter-Circle Lawn Grounds -->
  <path d="M 808 176 A 560 510 0 0 1 260 674 L 260 176 Z" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>

  <!-- Outer Orchid Road (8.00m R.O.W.) + Branching Calla Lily Road -->
  <path d="M 864 100 L 864 162 A 618 562 0 0 1 246 724 L 246 786" fill="none" stroke="#DCE3DF" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 683 559 L 876 702" fill="none" stroke="#DCE3DF" stroke-width="56" stroke-linecap="round"/>
  <path d="M 864 100 L 864 162 A 618 562 0 0 1 246 724 L 246 786" fill="none" stroke="#FAFAFA" stroke-width="2" stroke-dasharray="10 8"/>
  <path d="M 683 559 L 876 702" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>

  <!-- Top & Left Roundabout Connectors -->
  <line x1="85" y1="162" x2="232" y2="162" stroke="#DCE3DF" stroke-width="46" stroke-linecap="round"/>
  <line x1="246" y1="48" x2="246" y2="148" stroke="#DCE3DF" stroke-width="46" stroke-linecap="round"/>
  <line x1="85" y1="162" x2="232" y2="162" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>
  <line x1="246" y1="48" x2="246" y2="148" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>

  <!-- 2.00m Pathwalks (Top & Left Edges) -->
  <rect x="260" y="150" width="548" height="26" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text x="534" y="167" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <rect x="234" y="176" width="26" height="498" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text transform="translate(250, 425) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- Central Roundabout Corner (Top Left) -->
  <circle cx="246" cy="162" r="50" fill="#DCE3DF" stroke="#CBD5E1" stroke-width="1.5"/>
  <circle cx="246" cy="162" r="26" fill="#E6EFEA" stroke="#C5A059" stroke-width="2"/>

  <!-- Road Typography -->
  <text transform="translate(728, 554) rotate(-42)" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="2" fill="#525B60" text-anchor="middle">ORCHID ROAD (8.00 m. R.O.W.)</text>
  <text transform="translate(788, 636) rotate(36)" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.6" fill="#525B60" text-anchor="middle">CALLA LILY ROAD</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(928, 72)">
    <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-15 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,15 5,0 0,4 -5,0" fill="#C5A059"/>
    <text x="0" y="-25" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
</svg>
`.trim()

const ETERNAL_LAWNS_4_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 840" width="1000" height="840">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="840" fill="#FAFAFA"/>
  <rect x="20" y="20" width="960" height="800" rx="18" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="410" y="54" font-family="Newsreader, Georgia, serif" font-size="22" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="410" y="76" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="600" letter-spacing="2" fill="#525B60" text-anchor="middle">ETERNAL LAWNS 4 · PAGE 11 · 439 LAWN LOTS</text>

  <!-- Quarter-Circle Lawn Grounds -->
  <path d="M 740 674 A 560 510 0 0 1 192 176 L 740 176 Z" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>

  <!-- Outer Orchid Road (8.00m R.O.W.) + Branching Gardenia Drive -->
  <path d="M 754 786 L 754 724 A 618 562 0 0 1 136 162 L 136 100" fill="none" stroke="#DCE3DF" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 317 559 L 124 702" fill="none" stroke="#DCE3DF" stroke-width="56" stroke-linecap="round"/>
  <path d="M 754 786 L 754 724 A 618 562 0 0 1 136 162 L 136 100" fill="none" stroke="#FAFAFA" stroke-width="2" stroke-dasharray="10 8"/>
  <path d="M 317 559 L 124 702" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>

  <!-- Top & Right Roundabout Connectors -->
  <line x1="768" y1="162" x2="915" y2="162" stroke="#DCE3DF" stroke-width="46" stroke-linecap="round"/>
  <line x1="754" y1="48" x2="754" y2="148" stroke="#DCE3DF" stroke-width="46" stroke-linecap="round"/>
  <line x1="768" y1="162" x2="915" y2="162" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>
  <line x1="754" y1="48" x2="754" y2="148" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>

  <!-- 2.00m Pathwalks (Top & Right Edges) -->
  <rect x="192" y="150" width="548" height="26" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text x="466" y="167" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <rect x="740" y="176" width="26" height="498" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text transform="translate(756, 425) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- Central Roundabout Corner (Top Right) -->
  <circle cx="754" cy="162" r="50" fill="#DCE3DF" stroke="#CBD5E1" stroke-width="1.5"/>
  <circle cx="754" cy="162" r="26" fill="#E6EFEA" stroke="#C5A059" stroke-width="2"/>

  <!-- Road Typography -->
  <text transform="translate(274, 554) rotate(42)" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="2" fill="#525B60" text-anchor="middle">ORCHID ROAD (8.00 m. R.O.W.)</text>
  <text transform="translate(212, 636) rotate(-36)" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.6" fill="#525B60" text-anchor="middle">GARDENIA DRIVE</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(928, 72)">
    <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-15 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,15 5,0 0,4 -5,0" fill="#C5A059"/>
    <text x="0" y="-25" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
</svg>
`.trim()

const PLAZA_OF_DIGNITY_1_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 640" width="1000" height="640">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="640" fill="#FAFAFA"/>
  <rect x="20" y="20" width="960" height="600" rx="18" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="500" y="50" font-family="Newsreader, Georgia, serif" font-size="22" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="500" y="72" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="600" letter-spacing="2" fill="#525B60" text-anchor="middle">PLAZA OF DIGNITY 1 · PAGE 13 · 540 FAMILY ESTATE LOTS</text>

  <!-- Perimeter Roads: Gardenia Drive (Top/Left), Tulip Drive (Bottom), Rose Lane (Right) -->
  <path d="M 74 440 L 74 108 Q 74 96 106 96 L 880 96" fill="none" stroke="#DCE3DF" stroke-width="54" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 74 416 L 926 416" fill="none" stroke="#DCE3DF" stroke-width="56" stroke-linecap="round"/>
  <path d="M 926 96 L 926 440" fill="none" stroke="#DCE3DF" stroke-width="52" stroke-linecap="round"/>

  <path d="M 74 440 L 74 108 Q 74 96 106 96 L 880 96" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>
  <path d="M 74 416 L 926 416" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>
  <path d="M 926 96 L 926 440" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>

  <!-- Central 2.00m Vertical Pathwalk & Horizontal 3.00m Pathwalk -->
  <rect x="492" y="122" width="22" height="50" rx="3" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <rect x="124" y="172" width="758" height="26" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text x="503" y="189" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">3.00 m. PATHWALK</text>

  <!-- Clean Estate Grounds Framing P0001–P0030 -->
  <rect x="124" y="198" width="758" height="166" rx="4" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>
  <line x1="124" y1="280" x2="882" y2="280" stroke="#CBD5E1" stroke-width="1.5"/>

  <!-- Road Typography -->
  <text x="295" y="100" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="700" letter-spacing="1.8" fill="#525B60" text-anchor="middle">GARDENIA DRIVE (8.00 m. R.O.W.)</text>
  <text x="500" y="421" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="2" fill="#525B60" text-anchor="middle">TULIP DRIVE (8.00 m. R.O.W.)</text>
  <text transform="translate(930, 265) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="1.6" fill="#525B60" text-anchor="middle">ROSE LANE (7.00 m. R.O.W.)</text>

  <!-- Utility Block & Reserve Area (South of Tulip Drive) -->
  <rect x="128" y="468" width="362" height="86" rx="8" fill="#F2F6F4" stroke="#D8E0DC" stroke-width="1.5"/>
  <text x="309" y="516" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="600" letter-spacing="1.6" fill="#525B60" text-anchor="middle">UTILITY BLOCK</text>

  <rect x="516" y="468" width="362" height="86" rx="8" fill="#F2F6F4" stroke="#D8E0DC" stroke-width="1.5" stroke-dasharray="6 4"/>
  <text x="697" y="516" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="600" letter-spacing="1.6" fill="#525B60" text-anchor="middle">RESERVE AREA</text>

  <!-- Tier Note -->
  <text x="48" y="586" font-family="Inter, system-ui, sans-serif" font-size="10" fill="#525B60">Special Premium (Odd blocks P0001–P0029 + P0002 &amp; P0030) · Premium (Even blocks P0004–P0028)</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(932, 62)">
    <circle cx="0" cy="0" r="20" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-14 4.5,0 0,-3.5 -4.5,0" fill="#2E5E4E"/>
    <polygon points="0,14 4.5,0 0,3.5 -4.5,0" fill="#C5A059"/>
    <text x="0" y="-23" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
</svg>
`.trim()

const GENTLE_ACRES_LAWNS_1_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1260" width="1000" height="1260">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="1260" fill="#FAFAFA"/>
  <rect x="20" y="20" width="960" height="1220" rx="18" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="500" y="58" font-family="Newsreader, Georgia, serif" font-size="24" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="500" y="84" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="600" letter-spacing="2" fill="#525B60" text-anchor="middle">GENTLE ACRES LAWNS 1 · PAGE 18 · 972 LAWN LOTS</text>

  <!-- Chrysanthemum Lane (Top) + Hydrangea Road (Left) + Orchid Road (Bottom Curve) + Calla Lily Road -->
  <path d="M 132 96 L 132 710 Q 340 740 530 855 T 775 1130 L 775 1190" fill="none" stroke="#DCE3DF" stroke-width="64" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 132 134 L 875 134" fill="none" stroke="#DCE3DF" stroke-width="58" stroke-linecap="round"/>
  <path d="M 790 1095 L 945 1095" fill="none" stroke="#DCE3DF" stroke-width="54" stroke-linecap="round"/>

  <path d="M 132 96 L 132 710 Q 340 740 530 855 T 775 1130 L 775 1190" fill="none" stroke="#FAFAFA" stroke-width="2" stroke-dasharray="12 10"/>
  <path d="M 132 134 L 875 134" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>
  <path d="M 790 1095 L 945 1095" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>

  <!-- Eastern Boundary -->
  <line x1="856" y1="110" x2="856" y2="1080" stroke="#2E5E4E" stroke-width="3"/>

  <!-- Lawn Grounds Polygon Framing L0562–L0626 -->
  <polygon points="218,188 818,188 818,1066 780,1066 640,860 440,695 218,660" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>

  <!-- 2.00m Pathwalk (Right Edge) & Bottom-Left Pathwalk Stub -->
  <rect x="820" y="190" width="26" height="874" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text transform="translate(836, 625) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="600" letter-spacing="1.6" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <rect x="415" y="868" width="24" height="150" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text transform="translate(430, 943) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="8.5" font-weight="600" letter-spacing="1" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- Comfort Room (Bottom Right) -->
  <rect x="864" y="982" width="84" height="48" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/>
  <text x="906" y="1010" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="700" fill="#525B60" text-anchor="middle">COMFORT RM</text>

  <!-- Road Typography -->
  <text x="515" y="139" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="700" letter-spacing="2" fill="#525B60" text-anchor="middle">CHRYSANTHEMUM LANE (8.00 m. R.O.W.)</text>
  <text transform="translate(136, 430) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="700" letter-spacing="2" fill="#525B60" text-anchor="middle">HYDRANGEA ROAD (10.00 m. R.O.W.)</text>
  <text transform="translate(525, 860) rotate(33)" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="700" letter-spacing="2" fill="#525B60" text-anchor="middle">ORCHID ROAD (8.00 m. R.O.W.)</text>
  <text x="874" y="1100" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.4" fill="#525B60" text-anchor="middle">CALLA LILY RD</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(928, 72)">
    <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-15 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,15 5,0 0,4 -5,0" fill="#C5A059"/>
    <text x="0" y="-25" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
</svg>
`.trim()

const PLAZA_OF_HOPE_1_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 620" width="1000" height="620">
  <!-- Crisp Botanical Canvas -->
  <rect width="1000" height="620" fill="#FAFAFA"/>
  <rect x="20" y="20" width="960" height="580" rx="18" fill="none" stroke="#D8E0DC" stroke-width="1.5"/>

  <!-- Section Architectural Title Header -->
  <text x="500" y="54" font-family="Newsreader, Georgia, serif" font-size="22" font-weight="500" fill="#2E5E4E" text-anchor="middle">Mt. Zion Memorial Park — Rosales</text>
  <text x="500" y="76" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="600" letter-spacing="2" fill="#525B60" text-anchor="middle">PLAZA OF HOPE 1 · PAGE 19-A · 144 FAMILY ESTATE LOTS</text>

  <!-- Northern Property Boundary -->
  <line x1="168" y1="112" x2="880" y2="112" stroke="#2E5E4E" stroke-width="3"/>
  <text x="524" y="102" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="600" letter-spacing="1.4" fill="#525B60" text-anchor="middle">PROPERTY OF TIMOTEO V. VILLAR</text>

  <!-- Hydrangea Road (10.00m R.O.W., Left) & Chrysanthemum Lane (8.00m R.O.W., Bottom) -->
  <path d="M 118 96 L 118 532" fill="none" stroke="#DCE3DF" stroke-width="66" stroke-linecap="round"/>
  <path d="M 118 378 L 918 378" fill="none" stroke="#DCE3DF" stroke-width="58" stroke-linecap="round"/>
  <path d="M 118 96 L 118 532" fill="none" stroke="#FAFAFA" stroke-width="2" stroke-dasharray="10 8"/>
  <path d="M 118 378 L 918 378" fill="none" stroke="#FAFAFA" stroke-width="1.8" stroke-dasharray="10 8"/>

  <!-- Clean Estate Grounds Framing P0031–P0038 -->
  <rect x="184" y="172" width="680" height="152" rx="4" fill="#E6EFEA" stroke="#CBD5E1" stroke-width="2"/>

  <!-- Comfort Room & 2.00m Pathwalk (South-East) -->
  <rect x="766" y="422" width="78" height="38" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.8"/>
  <text x="805" y="445" font-family="Inter, system-ui, sans-serif" font-size="9" font-weight="700" fill="#525B60" text-anchor="middle">COMFORT RM</text>

  <rect x="852" y="416" width="24" height="122" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>
  <text transform="translate(867, 477) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="8.5" font-weight="600" letter-spacing="1" fill="#525B60" text-anchor="middle">2.00 m. PATHWALK</text>

  <!-- Road Typography -->
  <text transform="translate(123, 275) rotate(-90)" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="1.8" fill="#525B60" text-anchor="middle">HYDRANGEA ROAD (10.00 m. R.O.W.)</text>
  <text x="530" y="383" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="2" fill="#525B60" text-anchor="middle">CHRYSANTHEMUM LANE (8.00 m. R.O.W.)</text>

  <!-- Tier Note -->
  <text x="184" y="556" font-family="Inter, system-ui, sans-serif" font-size="10" fill="#525B60">All Blocks P0031–P0038 are Special Premium Family-Estate parcels (18 lots each)</text>

  <!-- Botanical North Compass (Top Right) -->
  <g transform="translate(932, 62)">
    <circle cx="0" cy="0" r="20" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-14 4.5,0 0,-3.5 -4.5,0" fill="#2E5E4E"/>
    <polygon points="0,14 4.5,0 0,3.5 -4.5,0" fill="#C5A059"/>
    <text x="0" y="-23" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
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
const MEMORY_LAWNS_2_URI = svgToDataUri(MEMORY_LAWNS_2_SVG)
const MEMORY_LAWNS_4_URI = svgToDataUri(MEMORY_LAWNS_4_SVG)
const MEMORY_LAWNS_5_URI = svgToDataUri(MEMORY_LAWNS_5_SVG)
const ETERNAL_LAWNS_2_WEST_URI = svgToDataUri(ETERNAL_LAWNS_2_WEST_SVG)
const ETERNAL_LAWNS_2_EAST_URI = svgToDataUri(ETERNAL_LAWNS_2_EAST_SVG)
const ETERNAL_LAWNS_3_URI = svgToDataUri(ETERNAL_LAWNS_3_SVG)
const ETERNAL_LAWNS_4_URI = svgToDataUri(ETERNAL_LAWNS_4_SVG)
const ESTATE_OF_PEACE_1_URI = svgToDataUri(ESTATE_OF_PEACE_1_SVG)
const PLAZA_OF_DIGNITY_1_URI = svgToDataUri(PLAZA_OF_DIGNITY_1_SVG)
const GENTLE_ACRES_LAWNS_1_URI = svgToDataUri(GENTLE_ACRES_LAWNS_1_SVG)
const PLAZA_OF_HOPE_1_URI = svgToDataUri(PLAZA_OF_HOPE_1_SVG)

export function getSectionVectorBackdropUri(
  sectionId?: string | null,
  sectionTitle?: string,
): string {
  switch (sectionId) {
    case 'memory-lawns-1':
      return MEMORY_LAWNS_1_URI
    case 'memory-lawns-2':
      return MEMORY_LAWNS_2_URI
    case 'memory-lawns-4':
      return MEMORY_LAWNS_4_URI
    case 'memory-lawns-5':
      return MEMORY_LAWNS_5_URI
    case 'eternal-lawns-2-west':
      return ETERNAL_LAWNS_2_WEST_URI
    case 'eternal-lawns-2-east':
      return ETERNAL_LAWNS_2_EAST_URI
    case 'eternal-lawns-3':
      return ETERNAL_LAWNS_3_URI
    case 'eternal-lawns-4':
      return ETERNAL_LAWNS_4_URI
    case 'estate-of-peace-1':
      return ESTATE_OF_PEACE_1_URI
    case 'plaza-of-dignity-1':
      return PLAZA_OF_DIGNITY_1_URI
    case 'gentle-acres-lawns-1':
      return GENTLE_ACRES_LAWNS_1_URI
    case 'plaza-of-hope-1':
      return PLAZA_OF_HOPE_1_URI
    default:
      return createSectionFallbackBlueprintUri(sectionTitle)
  }
}
