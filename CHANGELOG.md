# Changelog — rcvda-national-density

## 2027-01-02 — v0.2.1 — Page no longer slides sideways on phones

- The map and league table panels now fit the screen on phones. The league table scrolls inside its own panel.

## 2026-12-31 — v0.2.0 — Timed series
- Year control across the State of the Sector anchor dates (2019 → current); the choropleth, league table, KPI tiles and bid sentences all update to the selected year.
- Colour bands held fixed to the current year so colour change over time reads as real change.
- Reads data/national-vcse-density-series.json (all-LAD series) alongside the current snapshot, live from rcvda/england-vcse-density via jsDelivr with bundled fallback.

## 2026-12-31 — v0.1.0 — National VCFSE density dashboard (snapshot)
- GSS-keyed England LAD choropleth of active based-in VCFSE organisations per 10,000 people (2026 boundaries), sequential density ramp, Tees Valley outlined.
- Sortable all-LAD league table with Tees Valley highlighted, filter and jump-to-TV.
- KPI tiles (England density, Tees Valley range and rank) and copy-ready sourced bid sentences.
- Reads live from rcvda/england-vcse-density via jsDelivr with a bundled fallback. Theme-aware (light/dark), Atkinson Hyperlegible, DESIGN.md palette.
