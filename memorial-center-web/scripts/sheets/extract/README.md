# Sheet digitizing pipeline

These scripts read the March 2026 sectional sheets (`Rosales - Section Map March 2026.PDF`, 17 pages) and write one JSON per section to `../extracted/`. `../build_sections.py` turns those JSON files into the app's data.

Run every step from a scratch folder that holds the page renders, not from the repo:

```bash
pdftoppm -r 400 -png "Rosales - Section Map March 2026.PDF" pg      # pg-01.png … pg-17.png
mkdir hi && pdftoppm -r 800 -png "Rosales - Section Map March 2026.PDF" hi/pg   # hi/pg-01.png …
```

Run the 800 dpi pages one at a time. Each one needs about 3 GB of memory.

## Pages

| Page | Section | Script |
|---|---|---|
| 1 | Emerald Lawn 1 | `el1.py` |
| 2 | Emerald Lawns 4 | `run4.py 2 1`, then `treefix.py 2` |
| 3–6 | Eternal Lawns 1–4 | `run2.py <page>` (400 dpi) |
| 7, 16, 17 | Estate of Peace 1, Plaza of Dignity 1, Plaza of Hope 1 | `special.py` |
| 8 | Gentle Acres Lawn 1 | `MHZ_PX=46 run4.py 8 1`, then `ga_fix.py`, then `treefix.py 8` |
| 9, 10, 12, 13, 15 | Memory Lawn 1, 2, 4, 5, 6B | `run4.py <page> 1`, then `treefix.py <page>` |
| 11 | Memory Lawn 3 | `ml3.py` |
| 14 | Memory Lawn 6 | `ml6.py` |

`run4.py` holds the block numbering for sheets whose labels OCR cannot read reliably (`COLUMN_CODES`, `COLUMN_STARTS`). `el1.py`, `ml3.py`, `ml6.py` and `ga_fix.py` hold layouts and fixes read off the sheet by eye. `corrections.json` holds per-block slot fixes that `export_sheet.py` applies.

## Export and build

```bash
python3 export_sheet.py <page> <repo>/scripts/sheets/extracted/<section-id>.json
python3 <repo>/scripts/sheets/build_sections.py
```

Check any page with `python3 ov.py <page> x0 y0 x1 y1 out.png [scale]`. It draws each block and a dot per lot, coloured by kind, over the 800 dpi render.

After a rebuild, update `../sheet-counts.json`. The smoke test compares the app's data against it.
