# Level 1 site plan generator

Source geometry for the park overview map (`/map`, `/staff/map` Level 1), traced from the official park board `source/park-board-2026.pdf`.

- `trace_board.py` — traces the board by colour: roads and pathwalks are routed along the centre of the drawn asphalt between a few rough waypoints, widths come from the distance to the road edge, and the roundabout is fitted to its ring. Writes `board_trace.py`. Needs `pdfimages` (poppler-utils).
- `trace_frontage.py` — copies the MacArthur Highway frontage 1:1 (see `docs/adr/0001`): both highway edges, the admin and chapel pads (sharing the highway's east edge), Carnation Avenue's flared mouth, the ADMIN box, the chapel outline and the gate marker. Each edge is fitted with straight runs and the script fails if any lands more than 3 board px off the board. Writes `frontage_trace.py`. Run it after `trace_board.py`.
- `geom.py` — parcels, pads, property line and a seed point inside each section's lawn, read off the same board; `B()` converts board pixels into the generator's working space.
- `network.py` — road and pathwalk centerlines plus the snapping rules:
  - an end that meets another end becomes a shared, rounded corner;
  - an end that meets another road is snapped onto that road's centerline and clipped at its far edge (a T-junction);
  - road surfaces are partitioned, so no two roads overlap;
  - pathwalks snap to roads, pads, the property line or earlier paths, and are cut by road surfaces.
- `build_site_plan.py` — notes shared boundaries, snaps everything to a 0.1-unit grid, and writes `src/data/parkNetwork.ts`, `src/data/parkSitePlanArt.ts`, `src/data/parkSiteGeo.ts` (the site artwork as vector geometry for the MapLibre map) and the section outlines in `src/data/sections.ts`.
- `fit_sections.py` — places each section's sheet lots inside its lawn (largest fit with a 1.2-unit clearance from roads and pathwalks, rotation within ±12° of the lawn axis, near-uniform scale) and writes `src/data/sectionFits.ts`. Rerun it after the section outlines or the sheet data change.

```bash
pip install -r scripts/site-plan/requirements.txt
python scripts/site-plan/trace_board.py    # only after changing a waypoint in it
python scripts/site-plan/trace_frontage.py # only after trace_board.py or a change to the frontage trace
python scripts/site-plan/build_site_plan.py
python scripts/site-plan/fit_sections.py
npm test
```

To move a road, adjust its waypoints in `trace_board.py` (`ROADS`) and rerun the three scripts. The tests fail if anything overlaps or an end is left unsnapped.
If section outlines change, bump `STORAGE_KEYS.sections` in `src/services/storage.ts` so browsers reload them.
