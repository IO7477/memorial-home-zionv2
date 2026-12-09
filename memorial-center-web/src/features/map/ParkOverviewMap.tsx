import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import L from 'leaflet'
import { Info, LocateFixed, Minus, Plus, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { OVERVIEW_BOUNDS, svgToLeaflet } from '../../data/sections'
import { lotService } from '../../services/lotService'
import { sectionService } from '../../services/sectionService'
import type { Lot, ParkSection } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import type { MapMode } from './mapConfig'

interface ParkOverviewMapProps {
  mode: MapMode
  onSelectSection: (sectionId: string) => void
}

const EMPTY_SECTIONS: ParkSection[] = []

const EMPTY_LOTS: Lot[] = []

/** Park footprint on the 1000x800 site-plan sheet; the default view frames this, not the whole sheet. */
const OVERVIEW_FIT_BOUNDS: L.LatLngBoundsExpression = [
  [95, 0],
  [705, 1000],
]

const SHORT_SECTION_LABELS: Record<string, string> = {
  'memory-lawns-1': 'Memory Lawns 1',
  'memory-lawns-2': 'Memory Lawns 2',
  'memory-lawns-4': 'Memory Lawns 4',
  'memory-lawns-5': 'Memory Lawns 5',
  'estate-of-peace-1': 'Estate of Peace 1',
  'eternal-lawns-2-west': 'Eternal 2S',
  'eternal-lawns-2-east': 'Eternal 2N',
  'eternal-lawns-3': 'Eternal 3',
  'eternal-lawns-4': 'Eternal 4',
  'plaza-of-dignity-1': 'Plaza of Dignity',
  'gentle-acres-lawns-1': 'Gentle Acres',
  'plaza-of-hope-1': 'Plaza of Hope',
}

/** Roundabout quadrants are small: show a shorter badge so the four labels don't collide. */
const COMPACT_BADGE_SECTION_IDS = new Set([
  'eternal-lawns-2-west',
  'eternal-lawns-2-east',
  'eternal-lawns-3',
  'eternal-lawns-4',
])

const PARK_OVERVIEW_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1000 800" width="1000" height="800">
  <defs>
    <pattern id="g-minor" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#E4EBE7" stroke-width="0.5"/></pattern>
    <pattern id="g-major" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="url(#g-minor)"/><path d="M50 0H0V50" fill="none" stroke="#D6E0DA" stroke-width="0.8"/></pattern>
    <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="#A3B3AA" stroke-width="0.7"/></pattern>
    <pattern id="hatch-fine" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path d="M0 0V4" stroke="#C4D0C9" stroke-width="0.5"/></pattern>
    <pattern id="lawn-dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="0.55" fill="#B9CCC1"/></pattern>
    <path id="lbl-hwy" d="M129.6 378.1 L129.9 378.8 L135.1 391.2 L139.9 403.8 L144.4 416.2 L148.6 428.8 L152.4 441.2 L156.1 453.8 L159.6 466.2 L162.9 478.8 L166.1 491.2 L169 503.8 L171.8 516.2 L174.3 528.8 L176.7 541.2 L178.9 553.3 L180.8 565 L182.6 576.2 L184.2 587 L185.5 597.3 L185.6 598.3"/><path id="lbl-carn" d="M209.2 350 L211.6 349.6 L215.4 349.1 L219.5 348.7 L223.7 348.3 L228.1 348 L232.7 347.8 L237.5 347.6 L242.5 347.4 L247.5 347.5 L252.5 347.7 L257.5 348 L262.5 348.5 L267.5 349.2 L272.5 350 L277.5 350.9 L282.5 352.1 L287.5 353.2 L292.5 354.5 L297.5 355.8 L302.5 357.2 L307.5 358.6 L312.5 360.1 L317.5 361.7 L322.5 363.3 L327.4 364.9 L332.2 366.5 L336.8 368.1 L341.4 369.7 L345.9 371.3 L350.2 372.9 L354.4 374.5 L358.6 376 L362.2 377.4 L365.3 378.6 L367.8 379.5 L368.5 379.8"/><path id="lbl-hyd" d="M363 238 L404 321"/><path id="lbl-chry" d="M651.1 218.2 L656.8 225.8 L668.5 241 L682.2 258.7 L697.9 278.8 L715.6 301.2 L731.1 320.9 L744.3 337.8 L750.8 346"/><path id="lbl-chry-n" d="M469.2 198 L479.4 194.1 L502.4 185.5 L522.5 178 L539.8 171.6 L554.1 166.4 L565.6 162.2 L574.1 159.2 L575.6 158.8"/><path id="lbl-calla" d="M615.2 319.9 L701 287"/><path id="lbl-rose" d="M620 349 L666.8 480.8"/><path id="lbl-gard" d="M471.5 461 L517.5 581"/><path id="lbl-tulip-e" d="M777.5 380 L777.6 380.5 L777.7 381.4 L778 382.8 L778.3 384.7 L778.7 387 L779.1 389.8 L779.7 393.1 L780.3 396.9 L780.8 400.7 L781.1 404.5 L781.3 408.4 L781.4 412.3 L781.3 416.2 L781.1 420.2 L780.8 424.2 L780.2 428.3 L779.6 432.3 L778.8 436.4 L777.9 440.4 L776.8 444.4 L775.5 448.4 L774.1 452.3 L772.6 456.3 L770.9 460.2 L769.1 464.1 L767.2 467.8 L765.1 471.5 L762.9 475.1 L760.6 478.6 L758.2 482 L755.6 485.4 L752.9 488.6 L750.1 491.8 L747.2 494.8 L744.3 497.7 L741.2 500.5 L738.1 503.1 L734.8 505.7 L731.5 508.1 L728 510.4 L724.6 512.6 L721.1 514.8 L717.6 516.8 L714.1 518.8 L713.9 518.9"/><path id="lbl-orch" d="M375.5 417.3 L377.1 421.5 L379.1 425.6 L381.2 429.6 L383.7 433.4 L386.3 437 L389.2 440.5 L392.2 443.9 L395.5 447 L398.9 449.9 L402.6 452.6 L406.3 455.1 L410.3 457.3 L414.3 459.3 L418.5 461.1 L422.7 462.6 L427.1 463.8 L431.5 464.8 L436 465.4 L440.5 465.9 L445 466 L449.5 465.9 L454 465.4 L458.5 464.8 L462.9 463.8 L467.3 462.6 L471.5 461.1 L475.7 459.3 L479.7 457.3 L483.7 455.1 L487.4 452.6 L491.1 449.9 L494.5 447 L497.8 443.9 L500.8 440.5 L503.7 437 L506.3 433.4 L508.8 429.6 L510.9 425.6 L512.9 421.5 L514.5 417.3"/>
    <style>
      text { font-family: Inter, 'Segoe UI', system-ui, sans-serif; }
      .rd { font-size: 6.4px; font-weight: 700; letter-spacing: 1.1px; fill: #FFFFFF; text-anchor: middle; }
      .hwy { font-size: 9px; font-weight: 700; letter-spacing: 2.4px; fill: #F1F5F9; text-anchor: middle; }
      .ctx { font-size: 7px; font-style: italic; font-weight: 500; letter-spacing: 0.6px; fill: #6B7C73; text-anchor: middle; }
      .tb { font-size: 7px; letter-spacing: 0.8px; fill: #525B60; }
    </style>
  </defs>

  <!-- Drafting sheet -->
  <rect width="1000" height="800" fill="#F5F8F6"/>
  <rect width="1000" height="800" fill="url(#g-major)"/>
  <rect x="10" y="10" width="980" height="780" rx="14" fill="none" stroke="#CFDAD4" stroke-width="1"/>

  <!-- Tree line (decorative, from the park board) -->
  <g fill="#DDE8E1" stroke="#C3D4C9" stroke-width="0.6" opacity="0.9">
    <circle cx="467.9" cy="92.3" r="10.6"/><circle cx="461.4" cy="100.8" r="9"/><circle cx="474.3" cy="94.7" r="7.2"/><circle cx="484.1" cy="85.1" r="7.5"/><circle cx="497.2" cy="96.3" r="7.7"/><circle cx="491.9" cy="91.9" r="12.2"/><circle cx="514.5" cy="81.3" r="12.4"/><circle cx="500.7" cy="91.5" r="8.6"/><circle cx="516.5" cy="69.7" r="8.7"/><circle cx="534" cy="71.1" r="10.2"/><circle cx="542.7" cy="69.9" r="10"/><circle cx="527.7" cy="63" r="8.1"/><circle cx="557.1" cy="65.6" r="8.7"/><circle cx="554.6" cy="66.2" r="8.6"/><circle cx="573.4" cy="66.1" r="8.3"/><circle cx="567.7" cy="62.3" r="11.8"/><circle cx="585.6" cy="56.9" r="12.4"/><circle cx="569.7" cy="59.7" r="11.2"/><circle cx="584.8" cy="63.5" r="7.2"/><circle cx="598.3" cy="69.6" r="10.2"/><circle cx="617.9" cy="61.9" r="10.8"/><circle cx="610.6" cy="67.8" r="9.5"/><circle cx="631.2" cy="78" r="9.6"/><circle cx="626.6" cy="58.6" r="10.9"/><circle cx="640.4" cy="81.4" r="11.5"/><circle cx="631" cy="68" r="10.7"/><circle cx="638.4" cy="71.9" r="7.9"/><circle cx="640.8" cy="63.1" r="11.2"/><circle cx="655.4" cy="69.4" r="9.2"/><circle cx="674.7" cy="65.8" r="9.5"/><circle cx="677.9" cy="152.4" r="9"/><circle cx="693.7" cy="164.3" r="7.8"/><circle cx="689" cy="152.7" r="8.3"/><circle cx="697" cy="160.5" r="8.4"/><circle cx="698.2" cy="161.1" r="9"/><circle cx="712.8" cy="172.8" r="10.8"/><circle cx="725.2" cy="169.7" r="10.7"/><circle cx="713.2" cy="175.9" r="11.3"/><circle cx="748.2" cy="177.9" r="9.2"/><circle cx="735.8" cy="162.7" r="10.5"/><circle cx="739.8" cy="167.4" r="8.1"/><circle cx="742.4" cy="173.4" r="7.3"/><circle cx="745.8" cy="181.4" r="7.6"/><circle cx="755.3" cy="178.6" r="11.8"/><circle cx="769.4" cy="193.5" r="8.4"/><circle cx="762.4" cy="198.3" r="7.7"/><circle cx="783.1" cy="224.3" r="9.6"/><circle cx="773.6" cy="204.3" r="7.6"/><circle cx="777.5" cy="220.4" r="11.6"/><circle cx="772.8" cy="215.1" r="12.2"/><circle cx="789.9" cy="230" r="10"/><circle cx="776.9" cy="238.4" r="12.4"/><circle cx="806.3" cy="254.2" r="8.4"/><circle cx="793.3" cy="242.6" r="11.2"/><circle cx="808.1" cy="265.3" r="8.8"/><circle cx="800" cy="266" r="12.4"/><circle cx="828.9" cy="273" r="11.5"/><circle cx="825.9" cy="260.2" r="9.8"/><circle cx="828.4" cy="263" r="7.2"/><circle cx="826.4" cy="268.1" r="10.8"/><circle cx="856.5" cy="279.3" r="12.2"/><circle cx="857.3" cy="290.5" r="9"/><circle cx="849.8" cy="281.6" r="8.1"/><circle cx="849.4" cy="290.3" r="12"/><circle cx="878.4" cy="294.3" r="10.6"/><circle cx="877.3" cy="285.6" r="10.6"/><circle cx="891.3" cy="310" r="11.1"/><circle cx="880.1" cy="296.7" r="11.3"/><circle cx="887.4" cy="319.5" r="12.3"/><circle cx="889" cy="310.7" r="12.2"/><circle cx="908.6" cy="314.7" r="7.7"/><circle cx="893.7" cy="330.9" r="11.4"/><circle cx="904.7" cy="338.3" r="12.4"/><circle cx="917.9" cy="327.8" r="10"/><circle cx="915.3" cy="329.6" r="12.3"/><circle cx="928.8" cy="340.8" r="12.1"/><circle cx="934.3" cy="357.5" r="11.5"/><circle cx="928.5" cy="343.9" r="8.6"/><circle cx="940.3" cy="360.4" r="8.4"/><circle cx="945" cy="350.4" r="12"/><circle cx="952.7" cy="367.9" r="10.2"/><circle cx="967.1" cy="367" r="12"/><circle cx="962" cy="382.8" r="9.9"/><circle cx="949.5" cy="380.7" r="8"/><circle cx="954.5" cy="401.9" r="7.9"/><circle cx="966.7" cy="400.3" r="10.1"/><circle cx="968.3" cy="409" r="10.1"/><circle cx="980.2" cy="399.9" r="10.1"/><circle cx="971.7" cy="417" r="11.2"/><circle cx="978.5" cy="423.2" r="11.2"/><circle cx="994.4" cy="433.9" r="10.4"/><circle cx="983.8" cy="435.4" r="10.8"/><circle cx="987.9" cy="449.2" r="9.6"/><circle cx="1000.6" cy="452.8" r="11.8"/><circle cx="1006.1" cy="456.4" r="10.1"/><circle cx="1006.1" cy="469.2" r="7.8"/><circle cx="990.2" cy="473.7" r="7.4"/><circle cx="993.3" cy="465.6" r="10.7"/><circle cx="1002.4" cy="553.7" r="7.8"/><circle cx="1000.6" cy="548.5" r="7.8"/><circle cx="1010" cy="571.5" r="8.2"/><circle cx="1011.8" cy="559" r="9.7"/><circle cx="1017.7" cy="584.8" r="7.9"/><circle cx="1003.2" cy="577.8" r="8.9"/><circle cx="1002.1" cy="589.8" r="11"/><circle cx="997.5" cy="594.9" r="9.4"/><circle cx="1002.5" cy="606.3" r="10.4"/><circle cx="1015.3" cy="600.4" r="12.4"/><circle cx="262.5" cy="585.4" r="7.6"/><circle cx="276.5" cy="572.1" r="7.7"/><circle cx="267.3" cy="586.2" r="11.5"/><circle cx="277.3" cy="571.7" r="12.1"/><circle cx="285.4" cy="583.8" r="7.5"/><circle cx="286.3" cy="585.7" r="9.3"/><circle cx="286.7" cy="591.2" r="10.5"/><circle cx="320" cy="574.6" r="11.7"/><circle cx="300.9" cy="591.8" r="9.5"/><circle cx="322" cy="588.1" r="12.1"/><circle cx="320.2" cy="578.8" r="9.9"/><circle cx="333.2" cy="582.6" r="7.9"/><circle cx="328.3" cy="584.6" r="8.7"/><circle cx="348.8" cy="601.1" r="8.6"/><circle cx="353.8" cy="588.3" r="8.9"/><circle cx="355.1" cy="594.2" r="7.1"/><circle cx="373.7" cy="600.8" r="8"/><circle cx="380.8" cy="613.5" r="7.6"/><circle cx="389.7" cy="602.4" r="9.7"/><circle cx="399.7" cy="611.6" r="9.8"/><circle cx="395.8" cy="624.5" r="8.9"/><circle cx="407.6" cy="630.5" r="10.5"/><circle cx="396.5" cy="622.6" r="7.3"/><circle cx="397.4" cy="628.5" r="11.1"/><circle cx="400.6" cy="630.6" r="7.5"/><circle cx="423.9" cy="658.2" r="10.7"/><circle cx="409.3" cy="644.3" r="8.6"/><circle cx="620.6" cy="641.8" r="10"/><circle cx="602" cy="641.6" r="8.7"/><circle cx="656.1" cy="618.7" r="9.9"/><circle cx="683.1" cy="620.6" r="10.9"/><circle cx="686.4" cy="614.8" r="8.8"/><circle cx="702.5" cy="613.9" r="11"/><circle cx="693.6" cy="611.6" r="11.6"/><circle cx="713.5" cy="628.9" r="11"/><circle cx="711.4" cy="618.2" r="9.9"/><circle cx="716.7" cy="637.9" r="11.4"/><circle cx="725.1" cy="632.4" r="11.9"/><circle cx="734.8" cy="639.3" r="8.3"/><circle cx="717.8" cy="626.9" r="9"/>
  </g>

  <!-- Park ground (Phase 1 + Phase 2) -->
  <path d="M133 319 L169 305 L631 114 L640 116 L820 356 L847.5 334 L871 347 L916 391 L940 436 L960 477.5 L981 500 L876 541 L772.5 582 L647.5 609 L548 648 L468 684 L449 684 L434 635 L415 603 L391 573 L364 547 L344 526 L272.5 548 L236 565 L168 380 L135 380 Z" fill="#EAF1EC" stroke="#8FA398" stroke-width="1.1"/>

  <!-- Context lawns (future sectional pages) -->
  <g fill="#E1EBE4" stroke="#BCCDC3" stroke-width="0.7">
    <path d="M265.8 528.8 L290.8 519.8 L309.6 513.6 L318.2 511.2 L326.6 509.5 L334.4 508.5 L342 508.3 L342.5 507.8 L316.9 435.9 L238.9 465.7 Z"/><path d="M355.8 511 L362.6 514.9 L382.8 533.5 L401.3 551.8 L412 563.6 L418.8 571.8 L428.2 584.2 L434.9 593.9 L506.5 571.8 L467.4 469.8 L460.8 471.4 L452.9 472.6 L445 473 L437.1 472.6 L429.2 471.4 L421.5 469.5 L415.8 467.6 L408.6 464.4 L410 465 L355.9 507.2 L392.8 463.2 L353.4 510.3 Z"/><path d="M514.8 554.5 L514.2 549.2 L515.5 548.1 L582.4 530.5 L580.1 515.4 L578.6 515.7 L577.4 514.6 L560.8 468.9 L525.7 384.6 L526 392 L525.8 398 L524 409.7 L520.6 421.2 L515.5 431.9 L508.9 441.8 L500.9 450.7 L491.6 458.2 L486.6 461.5 L480.5 464.8 Z"/><path d="M661.4 446.1 L687.9 520.8 L692.5 520 Z M580.7 513.7 L580.1 515.4 L582.4 530.5 L576.3 532.1 L669.5 507.7 L607.1 332.2 L526.6 364.4 Z M535.3 398.5 L545.9 433.3 L560.8 468.9 Z"/><path d="M700.6 517.9 L717.5 508.8 L727.5 502.4 L733.6 497.7 L739.5 492.6 L745 487 L750.1 481 L754.8 474.7 L759 468 L762.8 461 L766.1 453.6 L768.9 446.2 L771.1 438.6 L772.7 431.1 L773.8 423.5 L774.4 412.3 L773.8 401.4 L770.7 381.9 L701.8 294.2 L627.7 322.6 L619 326.8 L688.7 522.9 Z M692.5 520 L687.9 520.8 L661.4 446.1 Z"/><path d="M606.6 330.7 L595.5 335 L606.9 331.6 Z M551.1 174.4 L504.7 191.6 L481.7 200.2 L474.5 202.9 L480.6 200.6 L524.2 347.3 L601.9 317.5 Z M517.2 347.9 L517.8 349.8 L520.4 348.8 Z"/><path d="M618.7 326 L619 326.8 L627.7 322.6 Z M612.1 152.7 L617 156.6 L622 162.2 L620 150 L609.9 151.6 Z M614.1 312.9 L692.7 282.7 L651.7 229.7 L634.2 206.4 L624.7 192.7 L614.3 173.9 L610.7 168.8 L606.4 164.5 L602.3 162.5 L596.7 161.4 L589 161.9 L581.7 163.6 L563.3 170 Z"/><path d="M622 162.2 L626.4 168.9 L635.7 185.7 L639.1 190.9 L652.4 209.1 L668.5 230.3 L687.1 218.2 L688.4 218 L689.6 218.7 L690 220.2 L689.3 221.6 L671 233.5 L781 373.9 L782.8 375.4 L801.2 358.3 L626.3 124.7 L610 135 L614.2 150.9 L620 150 Z M625.8 194.4 L625.8 194.4 L626.3 195.1 Z M804.1 361.8 L784.6 379.8 L784.8 381 L806.3 363.2 Z"/><path d="M622.9 119.9 L622.2 117.7 L470.4 180.4 L471 190.3 L552.8 159.9 L578.2 151.1 L587 149.1 L595.1 148.4 L602.4 149.1 L606.3 150.1 L609.9 151.6 L614.2 150.9 L610 135 L626.3 124.7 L632.9 133.5 Z"/>
  </g>
  <g fill="url(#lawn-dots)">
    <path d="M265.8 528.8 L290.8 519.8 L309.6 513.6 L318.2 511.2 L326.6 509.5 L334.4 508.5 L342 508.3 L342.5 507.8 L316.9 435.9 L238.9 465.7 Z"/><path d="M355.8 511 L362.6 514.9 L382.8 533.5 L401.3 551.8 L412 563.6 L418.8 571.8 L428.2 584.2 L434.9 593.9 L506.5 571.8 L467.4 469.8 L460.8 471.4 L452.9 472.6 L445 473 L437.1 472.6 L429.2 471.4 L421.5 469.5 L415.8 467.6 L408.6 464.4 L410 465 L355.9 507.2 L392.8 463.2 L353.4 510.3 Z"/><path d="M514.8 554.5 L514.2 549.2 L515.5 548.1 L582.4 530.5 L580.1 515.4 L578.6 515.7 L577.4 514.6 L560.8 468.9 L525.7 384.6 L526 392 L525.8 398 L524 409.7 L520.6 421.2 L515.5 431.9 L508.9 441.8 L500.9 450.7 L491.6 458.2 L486.6 461.5 L480.5 464.8 Z"/><path d="M661.4 446.1 L687.9 520.8 L692.5 520 Z M580.7 513.7 L580.1 515.4 L582.4 530.5 L576.3 532.1 L669.5 507.7 L607.1 332.2 L526.6 364.4 Z M535.3 398.5 L545.9 433.3 L560.8 468.9 Z"/><path d="M700.6 517.9 L717.5 508.8 L727.5 502.4 L733.6 497.7 L739.5 492.6 L745 487 L750.1 481 L754.8 474.7 L759 468 L762.8 461 L766.1 453.6 L768.9 446.2 L771.1 438.6 L772.7 431.1 L773.8 423.5 L774.4 412.3 L773.8 401.4 L770.7 381.9 L701.8 294.2 L627.7 322.6 L619 326.8 L688.7 522.9 Z M692.5 520 L687.9 520.8 L661.4 446.1 Z"/><path d="M606.6 330.7 L595.5 335 L606.9 331.6 Z M551.1 174.4 L504.7 191.6 L481.7 200.2 L474.5 202.9 L480.6 200.6 L524.2 347.3 L601.9 317.5 Z M517.2 347.9 L517.8 349.8 L520.4 348.8 Z"/><path d="M618.7 326 L619 326.8 L627.7 322.6 Z M612.1 152.7 L617 156.6 L622 162.2 L620 150 L609.9 151.6 Z M614.1 312.9 L692.7 282.7 L651.7 229.7 L634.2 206.4 L624.7 192.7 L614.3 173.9 L610.7 168.8 L606.4 164.5 L602.3 162.5 L596.7 161.4 L589 161.9 L581.7 163.6 L563.3 170 Z"/><path d="M622 162.2 L626.4 168.9 L635.7 185.7 L639.1 190.9 L652.4 209.1 L668.5 230.3 L687.1 218.2 L688.4 218 L689.6 218.7 L690 220.2 L689.3 221.6 L671 233.5 L781 373.9 L782.8 375.4 L801.2 358.3 L626.3 124.7 L610 135 L614.2 150.9 L620 150 Z M625.8 194.4 L625.8 194.4 L626.3 195.1 Z M804.1 361.8 L784.6 379.8 L784.8 381 L806.3 363.2 Z"/><path d="M622.9 119.9 L622.2 117.7 L470.4 180.4 L471 190.3 L552.8 159.9 L578.2 151.1 L587 149.1 L595.1 148.4 L602.4 149.1 L606.3 150.1 L609.9 151.6 L614.2 150.9 L610 135 L626.3 124.7 L632.9 133.5 Z"/>
  </g>
  <path d="M616.9 620.3 L555.7 643.7 L469 678.6 L468.5 681 L467.5 683.3 L468 684 L548 648 L631.9 615.1 Z M695.7 597.5 L662.8 605.7 L687.2 600.4 Z M744.9 506.5 L731.9 516.2 L721.1 522.9 L710.1 528.8 L697 534.7 L652.1 552.5 L525.9 601.5 L454.4 630.1 L458.8 642.2 L464.2 660 L560.8 621.3 L598 606.9 L623.1 598 L647.7 590.2 L672.2 583.5 L740.5 568.1 Z" fill="url(#hatch-fine)" stroke="#BCCDC3" stroke-width="0.7"/>

  <!-- Sectional lawn parcels (interactive overlay sits on top) -->
  <g fill="#DCE8E0" stroke="#A9BFB2" stroke-width="0.8">
    <path d="M202.9 342 L214.3 340.2 L223 339.3 L237.1 338.6 L247.8 338.5 L258.4 339 L268.7 340.2 L279.2 342.1 L289.3 344.4 L256.9 268.7 L197 293.4 Z"/><path d="M261 267 L294.8 345.8 L310.1 350 L325.3 354.8 L344.4 361.3 L367.1 369.7 L369.4 362.8 L371.8 357.4 L375.5 350.4 L378.8 345.4 L382.4 340.6 L387.7 334.7 L393.6 329.4 L399.1 325.3 L356.7 239.7 L356.5 237.8 L356.8 235.9 L357.7 234.2 L359 232.8 L373.1 227.2 L370.7 221.6 Z"/><path d="M474.8 216.4 L470.7 204.4 L372 241.6 L376 249.6 L475 220 Z"/><path d="M524.2 347.3 L480.6 200.6 L474.5 202.9 L521.9 341.4 L521.8 342.9 L520.6 343.9 L519.1 343.8 L518.1 342.6 L470.7 204.4 L372 241.6 L410.1 318.9 L415.8 316.4 L423.4 313.9 L429.2 312.6 L437.1 311.4 L445 311 L451 311.2 L456.9 311.9 L464.7 313.4 L470.4 315.1 L477.8 317.9 L484.9 321.5 L491.6 325.8 L496.4 329.4 L502.3 334.7 L507.6 340.6 L512 346.4 L520.4 348.8 Z"/><path d="M209.2 359.1 L190.8 362.4 L194.5 373.6 L199 372.5 L236.5 460.2 L314.8 430.2 L291.9 365.8 L291.8 364.7 L292.2 363.7 L270.9 358.8 L256.2 356.9 Z"/><path d="M351.3 382.9 L319.7 371.9 L296.3 364.8 L345.8 503.8 L385.5 456.4 L387.6 455.2 L390 455.1 L392.2 456.2 L393.6 458.1 L394 460.5 L392.8 463.2 L355.9 507.2 L410 465 L400 459.3 L392.1 453.3 L385 446.4 L378.8 438.6 L375.5 433.6 L371.8 426.6 L369.4 421.2 L366.9 413.6 L365.6 407.8 L364.4 399.9 L364.1 387.8 Z"/><path d="M522.6 585.8 L520 587.5 L518 588 L515.3 587.6 L513.5 586.7 L511.2 584.1 L507.7 575.1 L436.9 597 L444.9 610.1 L448.7 617.3 L523 587.6 Z"/><path d="M524 578.5 L524.5 581.2 L523.9 583.9 L521.8 586.5 L519.1 587.8 L519.2 589.1 L676.6 527.8 L670.8 511.5 L516.5 551.9 L515.3 551.9 L514.4 551.2 L514.8 554.5 Z"/><path d="M459.6 326.6 L449.9 325.2 L443.4 325 L436.8 325.5 L430.3 326.6 L424 328.4 L417.8 330.7 L412 333.7 L406.4 337.2 L401.2 341.3 L396.5 345.8 L392.2 350.8 L388.4 356.2 L385.2 361.9 L382.5 367.9 L380.4 374.1 L379.2 379.6 L441.2 391.9 L443.2 390.6 L457.5 328.7 L458.2 327.7 L459.3 327.5 Z"/><path d="M511.9 388.7 L510.4 377.3 L506.9 366.4 L502.5 357.6 L495.7 348.2 L487.5 340.2 L479.4 334.5 L469.1 329.5 L459.6 326.6 L459.3 327.5 L460.3 328.2 L460.5 329.3 L446.2 391.3 L447.4 393 L511 403.8 L511.8 396.9 Z"/><path d="M435.2 458.3 L441.7 458.9 L448.3 458.9 L459.7 457.4 L466 455.6 L472.2 453.3 L482.2 447.7 L487.5 443.8 L492.4 439.4 L499.8 430.6 L503.3 425 L506.3 419.2 L508.6 413 L510.4 406.7 L446.9 396 L445 397.4 Z"/><path d="M378.7 382.6 L378 390.4 L378.2 396.9 L380 408.3 L381.9 414.6 L384.4 420.6 L387.5 426.4 L391.2 431.9 L395.4 437 L400 441.6 L409.2 448.6 L414.9 451.8 L420.9 454.5 L432 457.7 L442 396.9 L440.6 394.9 Z"/>
  </g>

  <!-- Reserve area -->
  <path d="M788.1 403.9 L788.3 416.6 L787.7 425.1 L786.5 433.4 L783.5 446.2 L779 459 L775.4 467.1 L771.2 474.9 L763.9 486.1 L755.2 496.6 L744.9 506.5 L740.5 568.1 L754.5 564.9 L771.5 559.4 L848 530 L886.3 516.6 L912.1 508.3 L969.7 490.9 L972.1 490.5 L960 477.5 L940 436 L916 391 L871 347 L847.5 334 L820 356 L819 354.7 L818.2 358.8 L816.7 361 L815.4 362.2 L812.2 363.7 L808.1 363.8 Z" fill="#E6ECE8" stroke="#8FA398" stroke-width="0.9" stroke-dasharray="6 3"/>
  <path d="M788.1 403.9 L788.3 416.6 L787.7 425.1 L786.5 433.4 L783.5 446.2 L779 459 L775.4 467.1 L771.2 474.9 L763.9 486.1 L755.2 496.6 L744.9 506.5 L740.5 568.1 L754.5 564.9 L771.5 559.4 L848 530 L886.3 516.6 L912.1 508.3 L969.7 490.9 L972.1 490.5 L960 477.5 L940 436 L916 391 L871 347 L847.5 334 L820 356 L819 354.7 L818.2 358.8 L816.7 361 L815.4 362.2 L812.2 363.7 L808.1 363.8 Z" fill="url(#hatch)" opacity="0.55"/>

  <!-- Entrance pads + building footprints -->
  <g fill="#FFFFFF" stroke="#BAC6BF" stroke-width="0.9">
    <path d="M134 319 L170 305 L180 341 L146 354 Z"/>
    <path d="M163.5 381.5 L199 372.5 L268.5 535 L235.5 551 Z"/>
  </g>
  <g fill="#F6EFE0" stroke="#C5A059" stroke-width="0.9">
    <path d="M140 323 L161 315 L166 331 L145 339 Z"/>
    <path d="M179 394 L201 388 L209 408 L187 415 Z"/>
  </g>

  <!-- Property line (phantom) -->
  <path d="M198 293 L631 114" fill="none" stroke="#5E7266" stroke-width="0.9" stroke-dasharray="14 3 2 3"/>

  <!-- MacArthur Highway -->
  <path d="M-11 159.3 L51.8 267.2 L76 310.9 L89.9 337.2 L102 361.7 L107.6 373.8 L117.9 398.1 L126.9 422.3 L134.7 446.6 L141.8 471.1 L151 507.9 L156.2 532.3 L160.7 557.1 L166.6 596.8 L169.9 624.8 L177.6 706.7 L214.4 703.3 L208.2 635.8 L205.1 606.4 L201.4 577.9 L194.9 538.1 L189.8 512.3 L180.8 474 L170.2 436 L161.9 410.4 L152.3 384.6 L141.5 358.9 L129.3 333.2 L115.9 307.1 L83.9 248.9 L21 140.7 Z" fill="#5D6A77" stroke="#4A5562" stroke-width="0.8"/>
  <path d="M5 150 L6.2 152.1 L8.7 156.3 L12.4 162.7 L17.3 171.1 L23.5 181.6 L30.9 194.3 L39.6 209.1 L49.4 225.9 L58.9 242.3 L67.9 258 L76.4 273.3 L84.6 288 L92.2 302.1 L99.5 315.7 L106.3 328.8 L112.7 341.2 L118.8 353.8 L124.5 366.2 L125.7 369" fill="none" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="9 7"/><path d="M186.7 608.2 L186.7 608.4 L188.3 622.8 L189.8 637.5 L191.2 652.5 L192.4 665.6 L193.4 676.9 L194.3 686.2 L195 693.8 L195.5 699.4 L195.8 703.1 L196 705" fill="none" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="9 7"/>

  <!-- Pathwalks -->
  <path d="M689.5 221.3 L690 220 L689.6 218.7 L688.4 218 L687.1 218.2 L663.7 233.4 L663 234.6 L663.2 235.9 L664.4 236.9 L665.9 236.8 Z M518.4 343.2 L519.7 344 L521 343.7 L521.9 342.7 L521.9 341.4 L472.9 198.4 L471.9 197.2 L470.4 197.1 L469.2 198.1 L469.1 199.6 Z M296.3 360.4 L297.6 361.2 L299.3 360.9 L300.2 359.6 L300.1 358.1 L261.1 267.1 L259.8 265.9 L258.1 265.9 L256.9 267.2 L256.9 268.9 Z M807.9 358.1 L808.2 356.6 L807.5 355.3 L806.1 354.8 L804.6 355.2 L778.3 379.5 L777.8 380.9 L778.2 382.4 L779.7 383.2 L781.4 382.8 Z M344.2 512.3 L345.7 513.2 L347.2 512.9 L348.1 511.8 L348.1 510.2 L296.1 364.2 L295 363 L293.2 362.9 L292 364 L291.9 365.8 L314.8 430.2 L233.9 461.2 L232.3 462.8 L232.2 465.1 L233.8 466.7 L236.1 466.8 L316.9 435.9 Z M577.6 515 L578.6 515.7 L579.8 515.6 L580.6 514.7 L580.6 513.4 L526.6 364.4 L525.7 363.4 L524.4 363.4 L523.4 364.3 L523.4 365.6 Z M681.2 508.6 L681.9 507.5 L681.8 506.1 L680.8 505.2 L679.5 505.1 L515.5 548.1 L514.3 549 L514.1 550.5 L515 551.7 L516.5 551.9 Z M516.1 572.3 L516.7 571.3 L516.5 570.2 L515.7 569.4 L514.5 569.3 L433.5 594.3 L432.5 595.2 L432.3 596.5 L433.2 597.5 L434.5 597.7 Z" fill="#FBFCFB" stroke="#AFBDB5" stroke-width="0.5"/>

  <!-- Internal road network -->
  <path d="M393.6 329.4 L387.7 334.7 L382.4 340.6 L377.7 347 L373.6 353.8 L370.2 361 L367.2 369.7 L335.1 358 L304.9 348.5 L279.2 342.1 L268.7 340.2 L258.1 339 L247.8 338.5 L237.3 338.6 L214.3 340.2 L170.8 347.5 L139.1 353.6 L146.5 370.5 L173.9 365.2 L216.5 358.1 L237.8 356.6 L247.3 356.5 L256.7 357 L266.2 358.1 L275.7 359.7 L300.1 365.9 L329.3 375.1 L364.2 387.8 L364 392 L364.4 399.9 L365.6 407.8 L367.5 415.5 L370.2 423 L373.6 430.2 L377.7 437 L382.4 443.4 L387.7 449.3 L393.6 454.6 L400 459.3 L406.8 463.4 L414 466.8 L421.5 469.5 L429.2 471.4 L437.1 472.6 L445 473 L452.9 472.6 L460.8 471.4 L467.4 469.8 L511 583.5 L512 585.3 L514 587.1 L516 587.8 L518 588 L521.2 586.9 L523.2 585 L524.4 581.9 L524.3 579.1 L480.4 464.7 L490 459.3 L496.4 454.6 L502.3 449.3 L507.6 443.4 L512.3 437 L516.4 430.2 L519.8 423 L522.5 415.5 L524.4 407.8 L525.6 399.9 L526 392 L525.6 384.1 L524.4 376.2 L522.5 368.5 L520.8 363.6 L606.6 330.7 L676.6 527.8 L520.8 588.4 L448.7 617.3 L442.3 605.7 L431.1 588.4 L418.8 571.8 L408.5 559.6 L393.8 544.1 L362.6 514.9 L356.7 511.4 L353.4 510.3 L393.1 462.8 L394 460.1 L393.2 457.3 L391.4 455.6 L388.6 455 L386.7 455.6 L385.2 456.8 L342 508.3 L334.4 508.5 L327.4 509.4 L318.2 511.2 L309.1 513.7 L282.5 522.6 L261.4 530.5 L250 535.4 L228.9 545.4 L226.6 547.3 L225 549.7 L224.1 552.5 L224.1 555.5 L224.6 557.4 L226 560 L228 562 L230.6 563.4 L233.5 564 L235.5 563.9 L238.3 563 L263.3 551.4 L275 546.7 L289.2 541.5 L315 532.8 L323.1 530.6 L330.2 529.2 L336.3 528.4 L341.4 528.3 L345.4 528.8 L348.3 529.6 L350.2 530.6 L376.2 554.9 L390.3 569.2 L403.1 584.2 L417.5 603.9 L427.5 620 L431.9 628.6 L436 638 L439.8 648.4 L446.3 670.2 L445.5 673.9 L446.2 677.6 L447.6 680 L449.8 682 L451.9 685 L454.2 686.8 L456 687.5 L459.9 688 L461.8 687.6 L464.5 686.4 L466.7 684.4 L467.8 682.8 L469 678.6 L555.7 643.7 L616.9 620.3 L641.1 612.1 L676.9 601.9 L759 583.3 L770.6 579.8 L795.4 570.8 L854.7 547.8 L879.7 538.9 L917.6 526.5 L976.1 508.8 L978.5 507.3 L979.8 506 L981.6 502.8 L982 500 L981.8 498.2 L981.3 496.4 L979.8 494 L978.5 492.7 L976.1 491.2 L974.4 490.7 L971.6 490.5 L912.1 508.3 L886.3 516.6 L860.7 525.4 L835.4 534.8 L788.7 553.1 L759 563.6 L751 565.7 L672.2 583.5 L647.7 590.2 L622.9 598.1 L598 606.9 L560.8 621.3 L464.2 660 L458.8 642.2 L454.4 630.1 L511.9 607 L666.6 546.9 L702.7 532.3 L713.8 526.9 L724.8 520.7 L735.6 513.8 L745.9 505.6 L752.3 499.6 L758.3 493.1 L763.7 486.3 L768.8 479 L773.3 471.3 L777.2 463.2 L780.7 454.9 L783.4 446.5 L785.6 438 L787.2 429.4 L788.1 420.8 L788.4 412.4 L787.7 399.8 L784.4 378.8 L783 375.7 L781 373.9 L703 274.7 L652.4 209.1 L635.7 185.7 L626.4 168.8 L621.6 161.7 L615.9 155.5 L612.1 152.7 L606.3 150.1 L599.6 148.6 L592.5 148.5 L584.2 149.6 L577.8 151.2 L563.4 156.1 L477.1 188 L360.7 231.9 L358.6 233.3 L357.4 234.8 L356.7 236.5 L356.6 239.1 L357.2 240.9 L399.1 325.3 Z M507.6 340.6 L502.3 334.7 L496.4 329.4 L490 324.7 L483.2 320.6 L476 317.2 L468.5 314.5 L460.8 312.6 L452.9 311.4 L445 311 L437.1 311.4 L429.2 312.6 L421.5 314.5 L414 317.2 L410.2 319 L372 241.6 L551.1 174.4 L601.9 317.5 L514.8 351.1 L512.3 347 Z M380.6 386.3 L381.7 383.8 L382 381.2 L381.5 378.6 L380 375.9 L383.1 366.4 L385.9 360.4 L389.3 354.8 L393.2 349.5 L397.6 344.6 L402.5 340.2 L407.8 336.3 L413.4 332.9 L419.4 330.1 L425.6 327.9 L431.9 326.3 L438.4 325.3 L445 325 L451.6 325.3 L458.1 326.3 L464.4 327.9 L470.6 330.1 L476.6 332.9 L482.2 336.3 L487.5 340.2 L492.4 344.6 L496.8 349.5 L500.7 354.8 L504.1 360.4 L506.9 366.4 L509.1 372.6 L510.7 378.9 L511.7 385.4 L512 392 L511.7 398.6 L510.7 405.1 L509.1 411.4 L506.9 417.6 L504.1 423.6 L500.7 429.2 L496.8 434.5 L492.4 439.4 L487.5 443.8 L482.2 447.7 L476.6 451.1 L470.6 453.9 L464.4 456.1 L458.1 457.7 L451.6 458.7 L445 459 L438.4 458.7 L431.9 457.7 L425.6 456.1 L419.4 453.9 L413.4 451.1 L407.8 447.7 L402.5 443.8 L397.6 439.4 L393.2 434.5 L389.3 429.2 L385.9 423.6 L383.1 417.6 L380.9 411.4 L379.3 405.1 L378.3 398.6 L378 392 L378.2 388.9 Z M581.7 163.6 L591.2 161.6 L598.2 161.5 L601.1 162.1 L604.6 163.4 L606.4 164.5 L609 166.9 L613.6 172.8 L624.7 192.7 L634.2 206.4 L651.7 229.7 L692.7 282.7 L614.1 312.9 L563.3 170 Z M773.8 401.4 L774.4 412.3 L774.1 419.7 L772.7 431.1 L771.1 438.6 L767.6 449.9 L764.5 457.3 L761 464.5 L754.8 474.7 L750.1 481 L745 487 L739.5 492.6 L730.6 500.1 L720.8 506.7 L710.8 512.7 L700.6 517.9 L688.7 522.9 L618.7 326 L701.8 294.2 L770.7 381.9 Z M120.9 316.6 L103.3 283.4 L96.7 271.3 L83.5 247.9 L76.5 235.8 L100.8 279 Z M15.1 204.4 L43.8 253.1 L15.3 204.2 Z M172.6 659 L173.2 659 L169.2 618.9 Z M206 614.1 L200.9 573.5 L199.1 561.9 L197.1 550.2 L195.3 540.4 L201.4 577.9 Z M806.2 363.2 L808.7 363.9 L811.4 363.9 L813.9 363.1 L816.7 361 L818.2 358.8 L819 355.4 L818.5 351.9 L817.2 349.6 L638.2 110.6 L635.6 108.3 L632.3 107.1 L628.8 107.3 L625.6 108.8 L623.3 111.4 L622.1 114.7 L622.3 118.2 L623.8 121.4 L802.8 360.4 L804 361.7 Z" fill="#8C979E" stroke="#5F6B73" stroke-width="0.9"/>
  <g fill="none" stroke="#E9EEF1" stroke-width="0.45" stroke-dasharray="7 2.5 1.2 2.5" opacity="0.8">
    <path d="M138 363 L138.5 362.9 L139.4 362.7 L140.8 362.4 L142.7 362.1 L145 361.6 L147.8 361 L151.1 360.4 L154.9 359.6 L158.5 358.9 L162.1 358.2 L165.6 357.6 L169 356.9 L172.3 356.3 L175.6 355.8 L178.7 355.2 L181.8 354.8 L184.9 354.2 L188 353.7 L191.2 353.2 L194.5 352.6 L197.8 352 L201.1 351.4 L204.5 350.8 L208 350.2 L211.6 349.6 L215.4 349.1 L219.5 348.7 L223.7 348.3 L228.1 348 L232.7 347.8 L237.5 347.6 L242.5 347.4 L247.5 347.5 L252.5 347.7 L257.5 348 L262.5 348.5 L267.5 349.2 L272.5 350 L277.5 350.9 L282.5 352.1 L287.5 353.2 L292.5 354.5 L297.5 355.8 L302.5 357.2 L307.5 358.6 L312.5 360.1 L317.5 361.7 L322.5 363.3 L327.4 364.9 L332.2 366.5 L336.8 368.1 L341.4 369.7 L345.9 371.3 L350.2 372.9 L354.4 374.5 L358.6 376 L362.2 377.4 L365.3 378.6 L367.8 379.5 L369.9 380.3 L371.5 380.9 L372.5 381.3 L373 381.5"/><path d="M363 238 L404 321"/><path d="M363 238 L366.2 236.8 L372.7 234.3 L382.4 230.7 L395.3 225.8 L411.5 219.7 L430.9 212.4 L453.6 203.9 L479.4 194.1 L502.4 185.5 L522.5 178 L539.8 171.6 L554.1 166.4 L565.6 162.2 L574.1 159.2 L579.8 157.4 L582.7 156.6 L585.4 156 L587.9 155.5 L590.4 155.2 L592.7 155 L595 154.9 L597.1 154.9 L599.1 155.1 L600.9 155.4 L602.7 155.8 L604.4 156.3 L606 156.9 L607.5 157.6 L608.9 158.4 L610.2 159.2 L611.4 160.2 L612.6 161.3 L613.6 162.4 L614.7 163.5 L615.7 164.6 L616.6 165.8 L617.5 166.9 L618.3 168.1 L619.1 169.4 L619.9 170.6 L620.7 172.1 L621.7 173.8 L622.8 175.8 L624 178 L625.4 180.4 L626.8 183 L628.4 185.9 L630.1 189.1 L633.8 194.6 L639.5 202.6 L647.2 213 L656.8 225.8 L668.5 241 L682.2 258.7 L697.9 278.8 L715.6 301.2 L731.1 320.9 L744.3 337.8 L755.4 351.9 L764.2 363.1 L770.9 371.6 L775.3 377.2 L777.5 380"/><path d="M631 116 L810 355"/><path d="M518.5 357 L701 287"/><path d="M555 166 L685 532"/><path d="M471.5 461 L517.5 581"/><path d="M777.5 380 L777.6 380.5 L777.7 381.4 L778 382.8 L778.3 384.7 L778.7 387 L779.1 389.8 L779.7 393.1 L780.3 396.9 L780.8 400.7 L781.1 404.5 L781.3 408.4 L781.4 412.3 L781.3 416.2 L781.1 420.2 L780.8 424.2 L780.2 428.3 L779.6 432.3 L778.8 436.4 L777.9 440.4 L776.8 444.4 L775.5 448.4 L774.1 452.3 L772.6 456.3 L770.9 460.2 L769.1 464.1 L767.2 467.8 L765.1 471.5 L762.9 475.1 L760.6 478.6 L758.2 482 L755.6 485.4 L752.9 488.6 L750.1 491.8 L747.2 494.8 L744.3 497.7 L741.2 500.5 L738.1 503.1 L734.8 505.7 L731.5 508.1 L728 510.4 L724.6 512.6 L721.1 514.8 L717.6 516.8 L714.1 518.8 L710.6 520.7 L707.1 522.5 L703.5 524.2 L700 525.8 L694.2 528.2 L686.3 531.5 L676.2 535.5 L664 540.4 L649.6 546 L633 552.5 L614.2 559.7 L593.3 567.8 L573.7 575.3 L555.6 582.4 L538.8 588.9 L523.4 595 L509.3 600.5 L496.7 605.5 L485.4 610 L475.6 614 L466.9 617.5 L459.5 620.5 L453.3 623 L448.4 625 L444.7 626.5 L442.2 627.5 L441 628"/><path d="M234 554 L234.6 553.7 L235.7 553.2 L237.4 552.4 L239.6 551.3 L242.4 550 L245.8 548.4 L249.8 546.6 L254.2 544.4 L259.4 542.2 L265.1 539.8 L271.4 537.4 L278.3 534.8 L285.9 532.1 L294 529.2 L302.8 526.3 L312.2 523.2 L320.8 520.9 L328.6 519.3 L335.6 518.4 L341.9 518.3 L347.3 518.9 L352 520.3 L355.9 522.3 L359.1 525.2 L362.3 528.1 L365.5 531.1 L368.9 534.2 L372.3 537.4 L375.9 540.7 L379.5 544.2 L383.1 547.7 L386.9 551.3 L390.5 555 L394.1 558.7 L397.7 562.5 L401.1 566.3 L404.5 570.1 L407.7 574 L410.9 578 L414.1 582 L417.1 586 L420.1 590.1 L423 594.2 L425.8 598.3 L428.5 602.5 L431.2 606.7 L433.8 610.9 L436.2 615.1 L438.7 619.6 L441 624.3 L443.2 629.2 L445.3 634.3 L447.3 639.7 L449.3 645.2 L451.1 651 L452.9 657 L454.4 662.2 L455.7 666.8 L456.8 670.5 L457.7 673.5 L458.3 675.8 L458.8 677.2 L459 678"/><path d="M455 674 L456.4 673.4 L459.2 672.3 L463.4 670.6 L469.1 668.3 L476.1 665.4 L484.5 662 L494.4 658 L505.6 653.5 L517 648.9 L528.6 644.2 L540.3 639.6 L552.2 634.9 L564.2 630.2 L576.4 625.4 L588.8 620.7 L601.2 615.8 L613.7 611.3 L626 607 L638.3 603 L650.5 599.3 L662.6 595.9 L674.6 592.7 L686.6 589.8 L698.4 587.2 L709.3 584.8 L719.1 582.6 L728 580.6 L735.8 578.9 L742.6 577.3 L748.4 576 L753.1 574.9 L756.9 574.1 L761.7 572.7 L767.7 570.8 L774.7 568.3 L782.8 565.4 L792 562 L802.3 558 L813.8 553.5 L826.2 548.5 L838.8 543.6 L851.4 538.9 L864 534.3 L876.6 529.9 L889.3 525.6 L902.1 521.5 L914.8 517.4 L927.7 513.6 L938.9 510.2 L948.5 507.3 L956.5 504.8 L962.9 502.9 L967.7 501.5 L970.9 500.5 L972.5 500"/><path d="M345 512.5 L389 460"/>
    <circle cx="445" cy="392" r="74"/>
  </g>

  <!-- Roundabout walkways + hub -->
  <g stroke="#FFFFFF" stroke-width="3" stroke-linecap="round">
    <line x1="444" y1="394" x2="376" y2="380.5"/><line x1="444" y1="394" x2="459" y2="329"/><line x1="444" y1="394" x2="515" y2="406"/><line x1="444" y1="394" x2="433" y2="461"/>
  </g>
  <circle cx="445" cy="392" r="67" fill="none" stroke="#C5A059" stroke-width="0.8"/>
  <circle cx="444" cy="394" r="4.2" fill="#FFFFFF" stroke="#C5A059" stroke-width="1.2"/>

  <!-- Road names -->
  <text class="hwy" dy="2.3"><textPath href="#lbl-hwy" xlink:href="#lbl-hwy" startOffset="50%">MACARTHUR HIGHWAY</textPath></text><text class="rd" dy="2.3"><textPath href="#lbl-carn" xlink:href="#lbl-carn" startOffset="50%">CARNATION AVENUE · 10 M ROW</textPath></text><text class="rd" dy="2.3"><textPath href="#lbl-hyd" xlink:href="#lbl-hyd" startOffset="50%">HYDRANGEA RD</textPath></text><text class="rd" dy="2.3"><textPath href="#lbl-chry" xlink:href="#lbl-chry" startOffset="50%">CHRYSANTHEMUM LANE · 8 M ROW</textPath></text><text class="rd" dy="2.3"><textPath href="#lbl-chry-n" xlink:href="#lbl-chry-n" startOffset="50%">CHRYSANTHEMUM LANE</textPath></text><text class="rd" dy="2.3"><textPath href="#lbl-calla" xlink:href="#lbl-calla" startOffset="50%">CALLA LILY ROAD</textPath></text><text class="rd" dy="2.3"><textPath href="#lbl-rose" xlink:href="#lbl-rose" startOffset="50%">ROSE LANE · 7 M ROW</textPath></text><text class="rd" dy="2.3"><textPath href="#lbl-gard" xlink:href="#lbl-gard" startOffset="50%">GARDENIA DR</textPath></text><text class="rd" dy="2.3"><textPath href="#lbl-tulip-e" xlink:href="#lbl-tulip-e" startOffset="50%">TULIP DRIVE · 8 M ROW</textPath></text><text class="rd" dy="2.3"><textPath href="#lbl-orch" xlink:href="#lbl-orch" startOffset="50%">ORCHIDS ROAD · 8 M ROW</textPath></text>

  <!-- Context names -->
  <text class="ctx" x="436.2" y="521.9">Memory Lawns 6-A / 6-B</text><text class="ctx" x="527.1" y="485.8">Emerald Lawns 1</text>
  <text class="ctx" x="615" y="580" transform="rotate(-21 615 580)">Utility Block</text>

  <!-- North arrow -->
  <g transform="translate(942, 74)">
    <circle r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-16 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,16 5,0 0,4 -5,0" fill="#C5A059"/>
    <text y="-26" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>

  <!-- Title block -->
  <g transform="translate(640, 642)">
    <rect width="330" height="58" rx="6" fill="#FFFFFF" fill-opacity="0.92" stroke="#CFDAD4"/>
    <line x1="0" y1="24" x2="330" y2="24" stroke="#E1E8E4"/>
    <line x1="188" y1="24" x2="188" y2="58" stroke="#E1E8E4"/>
    <text x="12" y="16" font-family="Newsreader, Georgia, serif" font-size="12" font-weight="600" fill="#1A1D20">Mt. Zion Memorial Park · Rosales</text>
    <text class="tb" x="318" y="16" text-anchor="end" fill="#2E5E4E" font-weight="700">SITE PLAN</text>
    <text class="tb" x="12" y="38">Brgy. Palakipak, Rosales, Pangasinan</text>
    <text class="tb" x="12" y="50" fill="#7A858C">Traced from official sectional maps (2024)</text>
    <text class="tb" x="200" y="38">PHASE 1 · 47,001.00 SQM</text>
    <text class="tb" x="200" y="50">PHASE 2 · 37,382.00 SQM</text>
  </g>
</svg>
`.trim()

const PARK_OVERVIEW_SVG_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  PARK_OVERVIEW_SVG,
)}`

const LANDMARK_MARKERS: Array<{ id: string; label: string; coords: [number, number] }> = [
  { id: 'lm-admin', label: 'Admin Office', coords: svgToLeaflet(104, 318) },
  { id: 'lm-gate', label: 'Main Gate', coords: svgToLeaflet(112, 372) },
  { id: 'lm-chapel', label: 'Chapel', coords: svgToLeaflet(224, 470) },
  { id: 'lm-reserve', label: 'Reserve Area', coords: svgToLeaflet(860.4, 446.0) },
]

export function ParkOverviewMap({ mode, onSelectSection }: ParkOverviewMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const sectionsLayerRef = useRef<L.LayerGroup | null>(null)
  const noticeRef = useRef<HTMLDivElement | null>(null)

  const [comingSoonNotice, setComingSoonNotice] = useState<string | null>(null)

  const sectionsQuery = useQuery({
    queryKey: ['sections'],
    queryFn: () => sectionService.getAll(),
  })

  const lotsQuery = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
  })

  const sections = sectionsQuery.data ?? EMPTY_SECTIONS
  const lots = lotsQuery.data ?? EMPTY_LOTS

  const availableCountBySection = useMemo(() => {
    const counts = new Map<string, number>()
    for (const lot of lots) {
      if (lot.status === 'Available') {
        counts.set(lot.sectionId, (counts.get(lot.sectionId) ?? 0) + 1)
      }
    }
    return counts
  }, [lots])

  useEffect(() => {
    if (!comingSoonNotice) return

    const el = noticeRef.current
    const anim =
      el && !prefersReducedMotion()
        ? animate(el, {
            opacity: [0, 1],
            translateY: [-6, 0],
            duration: 180,
            ease: 'outQuad',
          })
        : null

    const timer = window.setTimeout(() => {
      setComingSoonNotice(null)
    }, 3800)

    return () => {
      anim?.revert()
      window.clearTimeout(timer)
    }
  }, [comingSoonNotice])

  // Initialize Leaflet CRS.Simple once
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const map = L.map(container, {
      crs: L.CRS.Simple,
      zoomControl: false,
      attributionControl: false,
      minZoom: -2,
      maxZoom: 2,
      zoomSnap: 0.25,
      maxBounds: [
        [-80, -100],
        [880, 1100],
      ],
      maxBoundsViscosity: 0.85,
    })

    L.imageOverlay(PARK_OVERVIEW_SVG_URI, OVERVIEW_BOUNDS).addTo(map)

    const landmarksLayer = L.layerGroup().addTo(map)
    for (const landmark of LANDMARK_MARKERS) {
      L.marker(landmark.coords, {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [96, 20],
          iconAnchor: [48, 10],
          html: `<div class="mhz-ov-landmark" style="display:inline-flex;align-items:center;justify-content:center;width:96px;padding:1.5px 6px;border-radius:9999px;background:rgba(255,255,255,0.95);border:1px solid #C5A059;color:#1A1D20;font-family:var(--font-sans);font-size:10px;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,0.14);white-space:nowrap;">${landmark.label}</div>`,
        }),
      }).addTo(landmarksLayer)
    }

    const sectionsLayer = L.layerGroup().addTo(map)
    map.fitBounds(OVERVIEW_FIT_BOUNDS, { padding: [16, 16] })

    // Label density follows zoom so narrow screens stay legible (see .mhz-ov-* in index.css)
    const syncLabelDensity = () => {
      const zoom = map.getZoom()
      container.dataset.density = zoom < -1.1 ? 'minimal' : zoom < -0.6 ? 'names' : 'full'
    }
    map.on('zoomend', syncLabelDensity)
    syncLabelDensity()

    mapRef.current = map
    sectionsLayerRef.current = sectionsLayer

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize()
          })
        : null
    resizeObserver?.observe(container)

    return () => {
      resizeObserver?.disconnect()
      sectionsLayerRef.current = null
      mapRef.current = null
      map.remove()
    }
  }, [])

  // Render interactive ParkSection polygons and compact non-overlapping badges
  useEffect(() => {
    const layer = sectionsLayerRef.current
    if (!layer) return

    layer.clearLayers()

    for (const section of sections) {
      const availableCount = availableCountBySection.get(section.id) ?? 0
      const baseStyle: L.PathOptions = section.isDigitized
        ? {
            color: '#2E5E4E',
            fillColor: '#2E7D5B',
            weight: 2.5,
            opacity: 0.95,
            fillOpacity: 0.26,
          }
        : {
            color: '#64748B',
            fillColor: '#64748B',
            dashArray: '4, 4',
            weight: 1.4,
            opacity: 0.72,
            fillOpacity: 0.14,
          }

      const polygon = L.polygon(section.overviewPolygonCoords, baseStyle)

      polygon.on('mouseover', () => {
        if (section.isDigitized) {
          polygon.setStyle({
            color: '#C5A059',
            weight: 3.5,
            fillOpacity: 0.42,
          })
        } else {
          polygon.setStyle({
            color: '#2E5E4E',
            fillOpacity: 0.22,
          })
        }
      })

      polygon.on('mouseout', () => {
        polygon.setStyle(baseStyle)
      })

      polygon.on('click', () => {
        if (section.isDigitized) {
          onSelectSection(section.id)
        } else {
          setComingSoonNotice(
            `${section.name} (${section.pageRef}) is scheduled for blueprint digitization.`,
          )
        }
      })

      polygon.bindTooltip(
        section.isDigitized
          ? `<strong>${section.name}</strong> · ${availableCount} Available (${section.pageRef})`
          : `<strong>${section.name}</strong> · Coming Soon (${section.pageRef})`,
        { direction: 'top', sticky: true },
      )

      polygon.addTo(layer)

      const shortLabel = SHORT_SECTION_LABELS[section.id] ?? section.name
      const isCompact = COMPACT_BADGE_SECTION_IDS.has(section.id)
      const badgeText = section.isDigitized
        ? `${availableCount} ${isCompact ? 'avail.' : 'Available'}`
        : 'Coming Soon'
      const badgeBg = section.isDigitized ? '#2E5E4E' : 'rgba(255, 255, 255, 0.92)'
      const badgeColor = section.isDigitized ? '#FFFFFF' : '#525B60'
      const badgeBorder = section.isDigitized ? '#C5A059' : '#CBD5E1'

      L.marker(section.labelPosition, {
        interactive: false,
        icon: L.divIcon({
          className: 'mhz-div-icon',
          iconSize: [110, 32],
          iconAnchor: [55, 16],
          html: `<div class="mhz-ov-label${isCompact ? ' mhz-ov-roundabout' : ''}" style="display:flex;flex-direction:column;align-items:center;gap:1.5px;pointer-events:none;width:110px;">
            <span style="padding:1px 5px;border-radius:4px;background:rgba(255,255,255,0.92);color:#1A1D20;font-family:var(--font-sans);font-size:9.5px;font-weight:700;line-height:1.2;box-shadow:0 1px 2px rgba(0,0,0,0.12);white-space:nowrap;">${shortLabel}</span>
            <span class="mhz-ov-badge" style="padding:0.5px 5px;border-radius:9999px;background:${badgeBg};color:${badgeColor};border:1px solid ${badgeBorder};font-family:var(--font-mono);font-size:8.5px;font-weight:600;line-height:1.25;white-space:nowrap;">${badgeText}</span>
          </div>`,
        }),
      }).addTo(layer)
    }
  }, [sections, availableCountBySection, onSelectSection])

  function handleZoomIn() {
    mapRef.current?.zoomIn(0.5)
  }

  function handleZoomOut() {
    mapRef.current?.zoomOut(0.5)
  }

  function handleResetView() {
    mapRef.current?.fitBounds(OVERVIEW_FIT_BOUNDS, { padding: [16, 16] })
  }

  const isLoading = sectionsQuery.isLoading || lotsQuery.isLoading

  return (
    <div
      className="relative isolate w-full h-[calc(100vh-140px)] min-h-[520px] rounded-2xl border overflow-hidden shadow-xs"
      style={{
        borderColor: 'var(--color-border-subtle)',
        backgroundColor: '#F4F7F5',
      }}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Mt. Zion Memorial Park Rosales master overview map"
      />

      {/* Top Instruction & Coming Soon Banner */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-[400] flex flex-wrap items-start justify-between gap-2">
        <div
          className="pointer-events-auto rounded-lg border px-3 py-1.5 shadow-sm backdrop-blur-sm"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.94)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <p className="text-xs font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
            <span className="font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
              Park Overview ({mode === 'staff' ? 'Staff' : 'Visitor'})
            </span>
            {' · '}Select any highlighted section to open its detailed lot blueprint.
          </p>
        </div>

        {comingSoonNotice && (
          <div
            ref={noticeRef}
            role="status"
            className="pointer-events-auto flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs shadow-sm"
            style={{
              backgroundColor: 'var(--color-brand-accent-soft)',
              borderColor: 'var(--color-brand-accent)',
              color: 'var(--color-ink-primary)',
            }}
          >
            <Info
              className="h-4 w-4 shrink-0"
              style={{ color: 'var(--color-brand-accent)' }}
              aria-hidden="true"
            />
            <span>{comingSoonNotice}</span>
            <button
              type="button"
              onClick={() => setComingSoonNotice(null)}
              aria-label="Dismiss notice"
              className="ml-1 rounded p-0.5 cursor-pointer"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {isLoading && (
        <div className="pointer-events-none absolute inset-0 z-[450] flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
          <div
            className="rounded-xl border px-4 py-3 text-sm font-medium shadow-sm"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-secondary)',
            }}
          >
            Loading Mt. Zion Rosales park sections…
          </div>
        </div>
      )}

      {/* Bottom-Left Overview Legend */}
      <div
        className="pointer-events-auto absolute bottom-3 left-3 z-[400] rounded-xl border px-2.5 py-2 shadow-sm backdrop-blur-sm space-y-1"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div className="flex items-center gap-2 text-[11px]">
          <span
            className="h-2.5 w-4 rounded border-2"
            style={{ backgroundColor: 'rgba(46,125,91,0.28)', borderColor: '#2E5E4E' }}
          />
          <span style={{ color: 'var(--color-ink-primary)' }}>Digitized</span>
        </div>
        {sections.some((s) => !s.isDigitized) && (
          <div className="flex items-center gap-2 text-[11px]">
            <span
              className="h-2.5 w-4 rounded border border-dashed"
              style={{ backgroundColor: 'rgba(100,116,139,0.16)', borderColor: '#64748B' }}
            />
            <span style={{ color: 'var(--color-ink-secondary)' }}>Coming Soon</span>
          </div>
        )}
      </div>

      {/* Accessible Zoom & Reset Controls (44x44px min touch targets) */}
      <div
        className="absolute bottom-3 right-3 z-[400] flex flex-col gap-1.5"
        role="group"
        aria-label="Overview map zoom and view controls"
      >
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Zoom in"
          className="flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm cursor-pointer"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-primary)',
          }}
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Zoom out"
          className="flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm cursor-pointer"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-primary)',
          }}
        >
          <Minus className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          aria-label="Reset overview map"
          title="Reset overview map"
          className="flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm cursor-pointer"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-brand-primary)',
          }}
        >
          <LocateFixed className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
