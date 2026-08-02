# COVID Narrative Visualization (CS 416)

D3 interactive slideshow for the narrative visualization assignment.

## Run locally

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765/

## GitHub Pages

Push this repo and enable Pages from the `main` branch root. Submit that URL on Coursera.

## Spec checklist

- Structure: interactive slideshow
- Scenes: 4 (shared chart area, cleared/redrawn each time)
- Annotations: always visible on each scene (not hover-only)
- Parameters: `state.sceneIndex`, `state.selectedCountry`
- Triggers: Back/Next/dots, country select, hover tooltips
- Library: D3 only

## Data

`data/covid_story.csv` - weekly sample of World + 10 countries from the course JHU file. Rebuild with `python3 scripts/prep_data.py`.
