# Level 1 site plan generator

Source geometry for the park overview map (`/map`, `/staff/map` Level 1).

- `geom.py` — parcels, pads, property line, roundabout, section cells (traced in photo-pixel space from the park board, checked against the official sectional map PDF).
- `network.py` — road and pathwalk centerlines plus the snapping rules:
  - an end that meets another end becomes a shared, rounded corner;
  - an end that meets another road is snapped onto that road's centerline and clipped at its far edge (a T-junction);
  - road surfaces are partitioned, so no two roads overlap;
  - pathwalks snap to roads, pads, the property line or earlier paths, and are cut by road surfaces.
- `build_site_plan.py` — notes shared boundaries, snaps everything to a 0.1-unit grid, and writes `src/data/parkNetwork.ts`, `src/data/parkSitePlanArt.ts`, `src/data/parkSiteGeo.ts` (the site artwork as vector geometry for the MapLibre map) and the section outlines in `src/data/sections.ts`.
- `fit_sections.py` — places each section's sheet lots inside its lawn (largest fit with a 1.2-unit clearance from roads and pathwalks, rotation within ±12° of the lawn axis, near-uniform scale) and writes `src/data/sectionFits.ts`. Rerun it after the section outlines or the sheet data change.

```bash
pip install -r scripts/site-plan/requirements.txt
python scripts/site-plan/build_site_plan.py
python scripts/site-plan/fit_sections.py
npm test
```

To move a road, edit its centerline in `network.py` (`RAW_ROADS`) and rebuild. The tests fail if anything overlaps or an end is left unsnapped.
If section outlines change, bump `STORAGE_KEYS.sections` in `src/services/storage.ts` so browsers reload them.
