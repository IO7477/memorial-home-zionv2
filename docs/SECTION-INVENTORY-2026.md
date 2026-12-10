# Section inventory — March 2026 sectional sheets

Source: `Rosales - Section Map March 2026.PDF` (17 sheets, dated March 4, 2026), compared with the app's seed data (`memorial-center-web/src/data/sections/*.ts`).
Rule agreed with the park: **where the 2026 sheets and the app disagree, the sheets win.**

## Block numbering

Lot blocks are numbered in one series across the park (`L0xxx` for lawns, `E` for Estate of Peace, `P` for the plazas). Every lawn block is 2 rows × 10 lots (A–J over K–T), except partial blocks at curved edges, where only some letters exist.

| Sheet | Section id | Block numbers | Blocks | Lots | Sold (highlighted) |
|---|---|---|---|---|---|
| Memory Lawn 1 | `memory-lawns-1` | LO001–LO044 | 44 | 700 | 66 |
| Memory Lawn 2 | `memory-lawns-2` | LO045–LO099 | 55 | 939 | 30 |
| Memory Lawn 3 | `memory-lawns-3` | LO100–LO149 | 50 | 817 | 0 |
| Memory Lawn 4 | `memory-lawns-4` | LO150–LO205 | 56 | 895 | 25 |
| Memory Lawn 5 | `memory-lawns-5` | LO296–LO376, no LO303 / LO308 / LO323 | 78 | 1,442 | 123 |
| Memory Lawn 6 | `memory-lawns-6` | LO206–210, 213–220, 228–236, 244–253, 261–268, 276–282, 290–295 | 53 | 918 | 0 |
| Memory Lawn 6B | `memory-lawns-6b` | LO211–212, 221–227, 237–243, 254–260, 269–275, 283–289 | 37 | 665 | 0 |
| Eternal Lawns 1 | `eternal-lawns-2-west` | LO377–LO404 | 28 | 439 | 65 |
| Eternal Lawns 2 | `eternal-lawns-2-east` | LO405–LO432 | 28 | 439 | 33 |
| Eternal Lawns 3 | `eternal-lawns-3` | LO433–LO460 | 28 | 439 | 25 |
| Eternal Lawns 4 | `eternal-lawns-4` | LO461–LO488 | 28 | 439 | 13 |
| Emerald Lawn 1 | `emerald-lawns-1` | LO489–LO561 | 73 | 1,260 | 0 |
| Gentle Acres Lawn 1 | `gentle-acres-lawns-1` | LO562–LO627 | 66 | 977 | 0 |
| Emerald Lawns 4 | `emerald-lawns-4` | L0846–L0851, L0855–L0860, L0864–L0869 | 18 | 267 | 0 |
| Estate of Peace 1 | `estate-of-peace-1` | E0001–E0014 | 14 | 168 | 78 |
| Plaza of Dignity 1 | `plaza-of-dignity-1` | P0001–P0030 | 30 | 540 | 21 |
| Plaza of Hope 1 | `plaza-of-hope-1` | P0031–P0038 | 8 | 144 | 36 |
| **Total** | | | **694** | **11,488** | **515** |

All 17 sections are digitized from the 2026 sheets, and the app's data is generated from them (`memorial-center-web/scripts/sheets/`). The sheets replaced the earlier app data, including the lot counts of Memory Lawn 1 (was 693), Memory Lawn 4 (was 893) and Gentle Acres (was 65 blocks, 972 lots).

## How the lots were read

Each block was read cell by cell from 800-dpi renders of the sheets: lot cells by colour, block rows from the printed grid lines, block numbers from the labels or, where the label font defeats OCR, from per-column numbering tables read off the sheet. The results were spot-checked by eye against overlays drawn on the sheets.

Known limits:

- A lot hidden under a block label box is read from the visible part of the cell. A few of these were corrected by hand (Gentle Acres LO616, LO622–LO625). Others may still have the wrong category.
- At curved road edges, grass that looks like a "lot with trees" cell was removed by colour. A real tree lot at such an edge could have been dropped with it.
- The sold tier of a highlighted lot is guessed from its colour under the highlight. This only affects the price shown for a lot that is already sold.

## Lot categories on the sheets

Each lot cell is coloured by the legend: **typical** (light yellow / khaki), **premium** (orange), **special premium** (blue), **with trees** (green), plus a red **highlight**. The app stores the same categories per lot (`tier`, `hasTree`), and every lot now carries the category its sheet shows.

Several sheets have many **highlighted** lots (for example most of Eternal Lawns 1's lower rows, parts of Memory Lawn 5), and the Memory Lawn 5 and Eternal Lawns 4 sheets show a "SOLD" tag beside the legend. Highlighted lots are seeded as *Sold* (decision 1 below).

## Decisions (December 10, 2026)

1. **Highlighted lots are marked Sold** on the public map.
2. **Gentle Acres LO627** is added (lots D, E, N, O).
3. **Emerald Lawns 4 "L0048"** is treated as **L0846**.
