# CampusBot Services

A dispatch web application for the Modular Campus Service Robot, a six-member multidisciplinary engineering project at Western University (ES 1050, January to April 2026).

**Our team placed first in the Robotics category and third overall at Western Engineering's 2026 ES 1050 Winter Showcase.** See [project evidence](#project-evidence).

**Live demo: <https://campusbot-services.netlify.app/>**

The demo runs entirely in your browser and robot dispatch is simulated. Google Maps needs a separate API key, so the Campus Map page shows a key-required message in the hosted demo and every other page works. To see the map, [run it locally](#run-it-locally) with your own key.

![Operations dashboard with the report queue, robot fleet and dispatch panel](docs/screenshots/ops-dashboard.png)

CampusBot Services lets a user file snow and ice hazard reports for campus locations, ranks them by priority, and lets an operator assign a robot to each one. It is a browser-based prototype: it runs entirely in one browser with no server, accounts or shared data.

Robot dispatch is simulated. The app never communicated with the physical robot. The two robots on the dashboard are data records in the browser.

## My contribution

I developed the dispatch web application in this repository:

- The report, queue, dispatch and completion workflow, and the reducer store behind it.
- The priority and ETA calculations.
- The Google Maps view, including marker grouping, filters and the coordinate editor.
- The operations dashboard, the My Reports page and the activity timeline.
- The 29-location campus dataset and the seed data used for demonstrations.

## Team and project background

Snow and ice make campus routes hard to use, and the worst cases block people who cannot step around them: plow windrows close crossings and curb cuts, slush collects at building approaches, and refrozen patches form on busy paths. Our team built a modular robotic platform for campus accessibility and winter maintenance, with interchangeable attachments for different jobs. The web app models how reports for those hazards could be ranked and assigned to a robot.

The robot was designed and built by the whole six-member team. These areas were collaborative team work, not mine alone:

- Mechanical design and drivetrain development
- Modular quick-attach mechanisms
- CAD modelling in Onshape
- Arduino-based motor control and sensor systems
- Electronics integration
- Engineering decision matrices and risk analysis
- Physical prototype development and testing

## What the application does

- 29 campus locations, six hazard categories and five severity levels.
- A report form that requires a location, issue type, severity and a description of at least 12 characters. Reporters can be anonymous, student or staff, with an optional email for the last two.
- Deterministic hazard priority scoring and ETA estimation (formulas below).
- Battery-aware simulated robot allocation.
- An operations dashboard with a filterable queue, a fleet panel and a dispatch panel.
- A report lifecycle (New, Triaged, In Progress, Resolved) with a timestamped activity log on every report.
- A My Reports page to filter, sort, edit and remove reports stored in the current browser.
- A Google Maps view with report markers, filters, location search and a coordinate editor.
- Reducer-based state management, so the queue, map and dashboard always show the same data.
- Local storage persistence with migration of state saved by earlier builds.

### Screenshots

| | |
|---|---|
| ![Home](docs/screenshots/home.png) Home page | ![Submit report](docs/screenshots/submit-report.png) Report form with ETA preview |
| ![My Reports](docs/screenshots/my-reports.png) My Reports | ![Campus map](docs/screenshots/campus-map.png) Campus map with report markers |
| ![Dispatch](docs/screenshots/ops-dispatch.png) Dispatching a robot | ![Complete](docs/screenshots/ops-complete.png) Completing a report |

The screenshots were captured on April 9, 2026. Since then a few labels were reworded to describe the simulation more accurately. Priority scores in the screenshots are higher than a fresh install shows, because the score includes waiting time and the browser had been in use for several days. The map screenshot shows the Google Maps integration working at that time.

## Physical prototype and engineering design

The robot was built by the whole six-member team. These photographs and drawings are here for context. The dispatch app in this repository never connected to the robot or controlled it.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/hardware/completed-prototype.jpg" alt="Completed scaled robot prototype with a white 3D-printed body, four yellow-hubbed wheels, an ultrasonic sensor on top and an attachment plate at the front" width="100%"><br><sub>Completed scaled prototype: 3D-printed body, four-wheel drive base, ultrasonic sensor and a front attachment plate.</sub></td>
<td width="50%" valign="top"><img src="docs/hardware/internal-electronics-packaging.jpg" alt="Robot with its top cover open, showing an Arduino board and breadboard packaged inside the body" width="100%"><br><sub>Internal packaging: the Arduino board and breadboard sit inside the body, with the quick-attach plate mounted at the front.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/hardware/early-chassis-electronics-integration.jpg" alt="Early open chassis mounted on two gear motors with a breadboard, ultrasonic sensor and motor driver board wired together" width="100%"><br><sub>Earlier build: open chassis on two gear motors, with the breadboard, ultrasonic sensor and motor driver wired in.</sub></td>
<td width="50%" valign="top"><img src="docs/hardware/full-assembly-exploded-cad.jpg" alt="Exploded CAD drawing of the full robot assembly with numbered parts and a parts list" width="100%"><br><sub>Full assembly, exploded view. The parts list covers the base, panels, frame, four motors and wheels, the quick-attach plate and magnets.</sub><br><br><img src="docs/hardware/quick-attach-exploded-cad.jpg" alt="Exploded CAD drawing of the quick-attach mechanism with a plate, two locking handles and two caps" width="100%"><br><sub>Quick-attach mechanism: the plate on the robot, the attachment, two handles and two caps.</sub></td>
</tr>
<tr>
<td colspan="2"><img src="docs/hardware/showcase-display.jpg" alt="Showcase table with the prototype robot, the project poster, a laptop showing the dispatch web application and a laptop showing a CAD model of the attachment" width="100%"><br><sub>Winter Showcase table: the prototype beside the project poster, the dispatch app on one laptop and the attachment CAD model on the other (cropped from a larger photo).</sub></td>
</tr>
</table>

## How it works

### Priority and ETA

The logic is in `src/types/index.ts` and `src/context/AppContext.tsx`.

- Priority score = severity x 10 + minutes waiting / 10 + 3 for each additional unresolved report at the same location.
- ETA in minutes = round(base minutes for the issue type x severity multiplier + 6).
  Base minutes: Icy Patch 10, Slush Buildup 12, Entrance Blocked 14, Windrow Blocking Curb Cut 16, Windrow Blocking Crossing 18, Staircase Blocked 20.
  Severity multiplier: 1 = 0.8, 2 = 0.9, 3 = 1.0, 4 = 1.15, 5 = 1.3.
- The ETA is a lookup. It does not use distance, the map or a robot position.

### Simulated robot dispatch

The store holds two robots, Robot A and Robot B, each with a status (Available or Busy), a battery percentage and a current assignment. When an operator dispatches a report, the app uses the robot they chose or the available robot with the highest battery. If no robot is free, dispatch is refused. Dispatching sets the report to In Progress, marks the robot Busy and records the ETA. Completing the report resolves it and frees the robot. Battery values are fixed numbers in the seed data. Nothing is sent to or received from a robot.

### Google Maps

The map page uses the Google Maps JavaScript API through `@react-google-maps/api`. It shows a hybrid map with one marker per location that has matching reports, sized by report count and coloured by the highest severity. In Ops View, a coordinate editor lets you click the map to move a location's pin and save the override.

The integration was implemented and working during the original project. Running it today needs a separately configured API key from a Google Cloud project with billing enabled. The repository does not include a key. Without one, the map page shows a message asking for a key and every other page works normally.

### State and persistence

One `useReducer` store in `AppContext` holds reports, robots, location overrides and interface preferences, and every page reads and writes through the `useApp()` hook. The store is saved to the browser's local storage under `western-snow-app-v3` on every change. On load, the app migrates state saved by earlier builds (the `wsr_*_v2` keys): it normalises issue types, statuses, robot ids and activity logs, and resets saved map coordinates when the location dataset version changes.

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

Built with React 18, TypeScript 5 (strict mode), Vite 5, React Router 6, Tailwind CSS 3, lucide-react and `@react-google-maps/api`. There is no backend and no test framework.

## Run it locally

Vite 5 needs Node.js 18 or later.

```bash
npm ci
npm run build     # type-checks, then builds to dist/
npm run dev       # development server at http://localhost:5173
```

To enable the map, copy `.env.example` to `.env` (`cp .env.example .env`, or `copy .env.example .env` on Windows) and set `VITE_GOOGLE_MAPS_API_KEY` to your own key. The key needs the Maps JavaScript API enabled on a project with billing. Restrict it to your own HTTP referrers. Vite compiles `VITE_` variables into the browser bundle, so anyone who can load a deployed copy can read the key. Never commit `.env`, and do not publish a `dist/` folder built with a real key.

Use the User View / Ops View button in the navigation bar to open the dashboard and the coordinate editor. To reset the demo data, delete the `western-snow-app-v3` entry in the browser's local storage.

## Project evidence

- A teammate's public LinkedIn post about the team's first-place Robotics and third-place overall finish: <https://www.linkedin.com/feed/update/urn:li:activity:7464935272896618498/>
- My LinkedIn profile, which has more project photographs and descriptions: <https://www.linkedin.com/in/alifashraf/>

These are supporting references, not an official results document from the event.

## Build and verification

I recovered this project from archived files and re-verified it in December 2026. The original April 2026 commits are preserved in the history. Checked on Node.js 24.14 with npm 11.11:

- Clean install: `npm ci` in an empty directory installed 147 packages from the lockfile.
- Dependencies: `npm audit fix` (without `--force`) updated 30 locked packages within their existing version ranges, including React Router 6.30.3 to 6.30.6, and cut the advisories from 12 to 4. `package.json` and all major versions are unchanged (React 18, Vite 5, React Router 6).
- TypeScript: `tsc --noEmit` reported zero errors.
- Production build: `npm run build` succeeded, with no API key present and no key in the output.
- Reproducible build: two separate clean clones produced identical bundles.
- Browser checks (headless Chrome, no API key): submitting a report, dispatching it to a robot, completing it, and reloading the page with the data persisted.
- Migration: state saved in the older `wsr_*_v2` format loaded and was converted to the current format.
- Not re-tested: the live map. The original key's project no longer has billing enabled, so the April 9 screenshot is the evidence that it worked.

## Limitations

- Robot dispatch is simulated and the app does not talk to the physical robot.
- There is no backend. Data lives in one browser's local storage, so nothing is shared between devices or users, and My Reports lists every report in that browser.
- Ops View is a toggle in the interface, not a login.
- The photo field stores the file name only. The image is not uploaded.
- ETA is a formula and is set once at dispatch. It does not count down.
- The Other Services page (lawn care, litter pickup, delivery support, outdoor event setup, path inspection) holds disabled placeholders.
- The High Priority count on the home page is one quarter of the unresolved reports, rounded up. It is not a threshold.
- Known interface issues: the map search box is very narrow at some widths, the dispatch panel shows the robot's internal id (for example `robot-beta`), a resolved report still shows an enabled Dispatch button, and two locations (Middlesex College and Medical Sciences Building) share the same coordinates.
- Email addresses and phone numbers in the demo data and footer are fictional.
- There are no automated tests.
- `npm audit` still reports 4 advisories (2 moderate, 2 high) that only major upgrades fix: Vite 5 to 8 with esbuild (development server only, not in the shipped bundle) and React Router 6 to 7. I did not make those upgrades because they change the toolchain and routing API. The app uses only fixed internal routes, with no redirects, server rendering or user-supplied link targets.

## Possible next steps

- A backend with accounts, so reports are shared and Ops View is protected.
- An interface to the robot controller for live position, battery and task status.
- Route-based ETA from the robot's position.
- Photo upload, unit tests for the ETA, priority and reducer logic, and dependency upgrades.

## Acknowledgements

Thank you to my teammates on the six-member ES 1050 Modular Campus Service Robot team. The robot is the result of the whole team's work, and the photographs and drawings in `docs/hardware` come from the team's project.

CampusBot Services is a student project and is not affiliated with or endorsed by Western University.
