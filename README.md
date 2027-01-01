# London, on&on · Interactive Trip Map

Interactive Google Maps itinerary planner for London (`Jan 31 – Feb 10`).

## Features

- Date-first itinerary (`1/31 – 2/10`) with friend-free day indicators (`Wed / Fri / Sat / Sun`)
- Interactive Google Maps JS view (`@vis.gl/react-google-maps`) with Transit Layer (London Underground & Rail), custom markers, route polylines, and quick Google Maps directions
- Editable day assignment, stop ordering, visited checkboxes, side-trip day switcher (`London / Oxford / Seven Sisters / Edinburgh`), and quick-add via pasted Google Maps link or map click

## Local Development

1. Copy `.env.example` to `.env` and set your Google Maps JavaScript API key:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies and run the dev server:
   ```bash
   npm install
   npm run dev
   ```

## Production Build & Run

```bash
npm run build
npm start
```

The Express server (`server.js`) serves `./dist` on `process.env.PORT` (default `8080`).

## Key Files

- `src/App.tsx` — Main map, day strip, stop list, and interactive controls
- `src/data/londonTrip.ts` — All 33 places, initial day assignments, and side-trip definitions
- `server.js` — Production static server for Cloud Run deployment
