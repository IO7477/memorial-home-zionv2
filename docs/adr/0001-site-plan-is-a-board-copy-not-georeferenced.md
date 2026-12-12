# The site plan is a 1:1 copy of the park board, not placed on real coordinates

The Level 1 park map copies the park board PDF (`memorial-center-web/scripts/site-plan/source/park-board-2026.pdf`) edge for edge. Every traced edge is within 3 board px, and lines are straight. The map stays on the app's own internal grid rather than real Rosales coordinates. We planned to place the park at its true location and extend MacArthur Highway with OpenStreetMap data. We dropped that plan because OpenStreetMap doesn't map the park yet, and Overpass refuses queries from our tooling network. Beyond the board's cut ends, the highway carries straight on at the board's width to the edge of the panning area.

## Considered Options

- **Georeference using OpenStreetMap's highway**: rejected for now because the park isn't on OpenStreetMap, so there's nothing to check the fit against. If it's revisited, OpenStreetMap-derived data must sit in a separate ODbL-marked file, with a visible "© OpenStreetMap contributors" credit.
- **Georeference from a single gate pin**: rejected. It gives true coordinates but no real road to verify the fit.

## Consequences

- No basemap and no true-north compass; the map opens in the board's orientation.
- The board is the single source of truth for geometry. Revisions are traced in phases (phase 1: MacArthur Highway, the admin and chapel pads and buildings, the gate, and Carnation Avenue's west end). Each phase is approved on a before/after overlay.
