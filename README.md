# CalibreBench

**CalibreBench** is an interactive browser-based 3D watchmaking simulator spanning 5 unified workspaces (**Guide**, **Learn**, **Build**, **Design**, and **Test**) backed by a deterministic horological kinematics engine, procedural Web Audio synthesizer, and a single synchronized Zustand state store.

> CalibreBench — Independent interactive horology simulation. All movements, ratios, dimensions, and performance curves are original representative models for educational and design exploration.

## Tech Stack

- **UI & State:** React 19, TypeScript, Tailwind CSS v4, Zustand
- **3D Rendering & Fallbacks:** Vite, React Three Fiber (`@react-three/fiber`), `@react-three/drei`, Three.js, plus automatic HTML5 2D Canvas fallbacks
- **Audio & Optics:** Procedural Web Audio API tick/tock and escapement synthesizer (muted by default), custom 2D dial/certificate canvas compositor

## 5 Connected Modules

1. **Guide (`WatchGuide`)** — Beginner-friendly interactive horology handbook with **Watchmaking Fundamentals (8 lessons)** & **Custom Design & Fit Handbook (7 lessons)**, interactive **Gear Ratio Explorer**, live **Beat-Rate Sweep** comparison, **Timegrapher Slope Visualiser**, clickable **Watch Anatomy** cutaway, live **Vertical Stack Cross-Section**, dedicated **Node Guide**, searchable **Glossary**, bench **Cheat Sheets**, and transparent **Model Scope**.
2. **Learn (`MovementLab`)** — Explore live deterministic gear-train kinematics (`21,600`, `25,200`, `28,800 vph`, `1 Hz` quartz, `5 bps` chrono, and `8 rev/s` continuous EM-Glide), layer cutaways, Dark/Light workbench themes, Educational Colour-Coded vs. Realistic PBR finishes, and interactive part callouts.
3. **Build (`AssemblyBench` + `NodeBuilder`)** — Step-by-step guided, bench, and expert assembly with tool validation, viscosity-specific ruby oiling (`Oiler A (Light)` / `Oiler B (Heavy)`), screw fastening animations, *"What Went Wrong?"* diagnostics, replay mode, **plus** a visual **Node Builder** with typed SVG Bezier wiring, `Nodes + Code` live two-way recipe editor, dynamic 3D gear generation, `.json` blueprint Import/Export, and 1-click Test Lab handoff.
4. **Design (`CustomStudio` + `ExteriorBuilder`)** — Custom round, diver, fluted, ultra-thin, and rectangular brancard configurator + **Exterior Nodes & Code** procedural builder with deterministic millimeter fit validation, live vertical stack cross-section diagram, `1024×1024` PNG signature upload & metallic foil tinting, curved dial text, Night Lume check, and exhibition caseback view.
5. **Test (`TestSuite`)** — Acoustic simulated Timegrapher oscilloscope, 6-position testing & Balance Cock regulation, 48-hour / 7-day power-reserve wear simulator, ISO ID-1 credit-card calibrated 1:1 wrist fit studio, and downloadable `1600×1000` Atelier Certificate PNG + JSON Dossier.

## Included Calibres (10 CB-Series Models)

1. **CB-216 Standard Auto** — Bidirectional Twin-Pawl Lever automatic (`21,600 vph / 3 Hz`, ~41 h reserve)
2. **CB-252 Twin-Barrel Dual-Impulse** — Twin-barrel Dual-Impulse 3-Tier precision automatic (`25,200 vph / 3.5 Hz`, silicon hairspring, ~60 h)
3. **CB-288 Overcoil Lattice** — Dual reversing wheels, Blue Alloy Raised Overcoil & Hollow-Lattice escapement (`28,800 vph / 4 Hz`, ~70 h)
4. **CB-33U Ultra-Thin Auto** — Ultra-thin automatic architecture (`~3.3 mm`, `28,800 vph / 4 Hz`, 22k peripheral rotor, ~70 h)
5. **CB-160R Five-Day Rose-Gold** — 18k rose-gold mainplate & bridges, off-centre 22k guilloché rotor (`21,600 vph`, ~160 h / 7-day reserve)
6. **CB-OT4 Orbital Tourbillon** — Blued titanium celestial plate, 4-arm orbital carrier with 60s flying tourbillon, globe, diamond & differential mini-dial (`21,600 vph`, ~60 h)
7. **CB-Q02 Slim Rectangular Quartz** — Slim 2-hand rectangular `1 Hz` quartz reference (~3 yr cell)
8. **CB-Q10 Stepper Quartz** — Pure electronic `32,768 Hz → 1 Hz` rotary stepper, coin battery, green PCB, crystal canister & copper coil (~5 yr cell)
9. **CB-HC5 Hybrid Chrono** — Dual-tier electronic base + mechanical `5 bps` sweep chronograph deck with heart-shaped reset cams (`<0.02 s` snap-reset)
10. **CB-EG72 Silent EM-Glide** — `~72 h` mainspring barrel, `8 rev/s (480 rpm)` Glide Wheel, Triple-Mode EM Regulator copper stator & flex IC (`0 dB` continuous sweep, `0 ticks/bps`)

## Local Setup & Commands

```bash
npm install
npm run dev          # start Vite dev server
npx tsc --noEmit     # strict TypeScript type check
npm run build        # build production bundle into dist/
npm run preview      # preview production dist/ locally
```

## Deployment

Configured for root SPA hosting on **Vercel** via `vercel.json` (`rewrites` to `/index.html`) and default Vite root asset paths (`/favicon.svg`).
