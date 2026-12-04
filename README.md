# CampusBot Services

A dispatch web application for the Modular Campus Service Robot, a six-member multidisciplinary engineering project at Western University (ES 1050, January to April 2026).

**Our team placed first in the Robotics category and third overall at Western Engineering's 2026 ES 1050 Winter Showcase.**

![Operations dashboard with the report queue, robot fleet and dispatch panel](docs/screenshots/ops-dashboard.png)

CampusBot Services lets people report snow and ice hazards on campus, ranks those reports, and lets an operator assign a robot to each one. I built it as my individual contribution to the project. The robot hardware was a team effort, described below.

The robot dispatch in this application is simulated. The web app never communicated with the physical robot. The two robots on the dashboard are data records in the browser.

## What the application contains

- 29 campus locations (buildings, residences, crossings, entrances, a bus stop, a parking lot and a facilities yard).
- Six hazard categories and five severity levels.
- Deterministic hazard priority scoring, so the same inputs always produce the same queue order.
- ETA estimation from issue type and severity.
- Battery-aware simulated robot allocation.
- An operations dashboard with a filterable queue, a fleet panel and a dispatch panel.
- A report lifecycle (New, Triaged, In Progress, Resolved) with a timestamped activity log on every report.
- Reducer-based state management, so the queue, map and dashboard always show the same data.
- Local storage persistence with version migration of state saved by earlier builds of the app.
- Google Maps integration (see the note on API keys below).

## Project background

Snow and ice make campus routes hard to use, and the worst cases block people who cannot step around them. Plow windrows close crossings and curb cuts, slush collects at building approaches, drifts narrow entrances, and refrozen patches form on busy paths. Our team set out to build a modular robotic platform that addresses campus accessibility and winter maintenance, starting with those hazards. Modularity meant a robot that could take different attachments for different jobs.

A robot like that needs to know where it is wanted and in what order. CampusBot Services is the coordination layer for that: people report a hazard against a known location, operations staff work a shared queue, and everyone sees the same status.

## Team contributions

The robot was designed and built by the whole six-member team. These areas were collaborative team work, not mine alone:

- Mechanical design and drivetrain development
- Modular quick-attach mechanisms
- CAD modelling in Onshape
- Arduino-based motor control and sensor systems
- Electronics integration
- Engineering decision matrices and risk analysis
- Physical prototype development and testing

## My contribution

I developed the dispatch web application in this repository:

- The report, queue, dispatch and completion workflow, and the reducer store behind it.
- The priority and ETA calculations.
- The Google Maps view, including marker grouping, filters and the coordinate editor.
- The operations dashboard, the My Reports page and the activity timeline.
- The 29-location campus dataset and the seed data used for demonstrations.

## Screenshots

| | |
|---|---|
| ![Home](docs/screenshots/home.png) Home page with live counts | ![Submit report](docs/screenshots/submit-report.png) Report form with ETA preview |
| ![My Reports](docs/screenshots/my-reports.png) My Reports | ![Campus map](docs/screenshots/campus-map.png) Campus map with report markers |
| ![Dispatch](docs/screenshots/ops-dispatch.png) Dispatching a robot | ![Complete](docs/screenshots/ops-complete.png) Completing a report |

The screenshots were captured on April 9, 2026. The map screenshot shows the Google Maps integration working at that time. Priority scores in the screenshots are higher than a fresh install shows, because the score includes time spent waiting and the browser had been in use for several days.

## How it works

### Reporting and the queue

A report needs a location, an issue type, a severity from 1 to 5, and a description of at least 12 characters. The reporter can be anonymous, a student or staff; an optional email is accepted for the last two. Reports start as New and move through Triaged and In Progress to Resolved. Every change adds an entry to the report's timeline.

### Priority and ETA

All of this is in `src/types/index.ts` and `src/context/AppContext.tsx`.

- Priority score = severity x 10 + minutes waiting / 10 + 3 for each additional unresolved report at the same location.
- ETA in minutes = round(base minutes for the issue type x severity multiplier + 6).
  Base minutes: Icy Patch 10, Slush Buildup 12, Entrance Blocked 14, Windrow Blocking Curb Cut 16, Windrow Blocking Crossing 18, Staircase Blocked 20.
  Severity multiplier: 1 = 0.8, 2 = 0.9, 3 = 1.0, 4 = 1.15, 5 = 1.3.
- The ETA is a lookup. It does not use distance, the map or a robot position.

### Simulated robot dispatch

The store holds two robots, Robot A and Robot B, each with a status (Available or Busy), a battery percentage and a current assignment. When an operator dispatches a report, the app either uses the robot they chose or picks the available robot with the highest battery. If no robot is free, dispatch is refused. Dispatching sets the report to In Progress, marks the robot Busy and records the ETA. Completing the report resolves it and frees the robot.

Battery values are fixed numbers in the seed data. Nothing is sent to a robot and nothing is received from one.

### Campus map

The map page uses the Google Maps JavaScript API through `@react-google-maps/api`. It shows a hybrid map with one marker per location that has matching reports. Marker size follows the report count and colour follows the highest severity. The page has filters, location search and a side panel with dispatch and complete buttons for each report. In Ops View, a coordinate editor lets you click the map to move a location's pin and save the override; overrides can be reset.

Google Maps integration was implemented and working during the original project. Running it today needs a separately configured API key from a Google Cloud project with billing enabled. The repository does not include a key. Without one, the map page shows a message asking for a key and every other page works normally.

### State and persistence

A single `useReducer` store in `AppContext` holds reports, robots, location overrides and interface preferences. Every page reads and writes through the `useApp()` hook. The store is saved to local storage under the key `western-snow-app-v3` on every change. On load, the app migrates state saved by earlier builds (the `wsr_*_v2` keys): it normalises issue types, statuses, robot ids and activity logs, and it resets saved map coordinates when the location dataset version changes. There is no server.

## Architecture

```
src/
  pages/            Landing, ReportForm, MyReports, CampusMap, AdminDashboard, OtherServices
  components/       Navbar, Footer, Badges, Modal, Toast, ActivityTimeline
  components/maps/  CampusMap (Google Maps view and coordinate editor)
  context/          AppContext: reducer store, persistence, state migration
  data/             locations.ts (29 locations), mockData.ts (seed reports and robots)
  types/            Domain types and pure functions for ETA, priority and formatting
```

## Technology

- React 18, TypeScript 5 (strict mode), Vite 5
- React Router 6
- Tailwind CSS 3 and lucide-react icons
- Google Maps JavaScript API via `@react-google-maps/api`
- No backend and no test framework

## Run it locally

Vite 5 needs Node.js 18 or later. The steps below were verified on a clean copy of the project (no existing `node_modules`, no `.env`) with Node.js 24.14 and npm 11.11.

```bash
npm install
npm run build     # type-checks, then builds to dist/
npm run dev       # development server at http://localhost:5173
```

To enable the map, copy `.env.example` to `.env` (`cp .env.example .env`, or `copy .env.example .env` on Windows) and set `VITE_GOOGLE_MAPS_API_KEY` to your own key. The key needs the Maps JavaScript API enabled on a project with billing. Restrict it to your own HTTP referrers. Vite compiles `VITE_` variables into the browser bundle, so anyone who can load a deployed copy can read the key. Never commit `.env`, and do not publish a `dist/` folder built with a real key.

Use the User View / Ops View button in the navigation bar to open the dashboard and the coordinate editor. To reset the demo data, delete the `western-snow-app-v3` entry in the browser's local storage.

## Limitations

- Robot dispatch is simulated. The app does not talk to the physical robot.
- There is no backend. Data lives in one browser's local storage, so reports are not shared between devices or users, and My Reports lists every report in that browser.
- Ops View is a toggle in the interface, not a login.
- The photo field stores the file name only. The image is not uploaded.
- ETA is a formula and is set once at dispatch. It does not count down.
- The Other Services page (lawn care, litter pickup, delivery support, outdoor event setup, path inspection) holds disabled placeholders.
- The High Priority count on the home page is one quarter of the unresolved reports, rounded up. It is not a threshold.
- Known interface issues: the map search box is very narrow at some widths, the dispatch panel shows the robot's internal id (for example `robot-beta`), a resolved report still shows an enabled Dispatch button, and two locations (Middlesex College and Medical Sciences Building) share the same coordinates.
- Email addresses and phone numbers in the demo data and footer are fictional.
- There are no automated tests.
- `npm audit` reports known advisories in build-tool dependencies. Dependency versions are unchanged from the original April 2026 build.

## Possible next steps

- A backend with accounts, so reports are shared and Ops View is protected.
- An interface to the robot controller for live position, battery and task status.
- Route-based ETA from the robot's position.
- Photo upload.
- Unit tests for the ETA, priority and reducer logic.
- Dependency upgrades.

## Acknowledgements

Thank you to my teammates on the six-member ES 1050 Modular Campus Service Robot team. The robot is the result of the whole team's work.

CampusBot Services is a student project and is not affiliated with or endorsed by Western University.
