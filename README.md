# CalibreBench

**CalibreBench** is an interactive browser-based 3D watchmaking simulator spanning 4 unified workspaces (**Learn**, **Build**, **Design**, and **Test**) backed by a deterministic horological kinematics engine, procedural Web Audio synthesizer, and a single synchronized Zustand state store.

> **Disclaimer:** Simplified gear-train tooth ratios, acoustic positional deltas, wrist-span averages, and non-NH35 case/movement cavity dimensions are representative horological models (`~`) built for interactive education and showcase simulation.

## Tech Stack

- **UI & State:** React 19, TypeScript, Tailwind CSS v4, Zustand
- **3D Rendering & Fallbacks:** Vite, React Three Fiber (`@react-three/fiber`), `@react-three/drei`, Three.js, plus automatic HTML5 2D Canvas fallbacks
- **Audio & Optics:** Procedural Web Audio API tick/tock and escapement synthesizer (muted by default), custom 2D dial/certificate canvas compositor

## 4 Connected Modules

1. **Learn (`MovementLab`)** — Explore live deterministic gear-train kinematics (`21,600`, `25,200`, `28,800 vph`, `1 Hz` quartz, `5 bps` chrono, and `8 rps` Spring Drive), layer cutaways, Dark/Light workbench themes, Educational Color-Coded vs. Realistic PBR finishes, and interactive part callouts.
2. **Build (`AssemblyBench`)** — Step-by-step guided, bench, and expert assembly with tool validation, viscosity-specific ruby oiling (`9010` / `HP1300`), screw fastening animations, live *"What Went Wrong?"* amplitude/rate diagnostics, and replay mode.
3. **Design (`CustomStudio`)** — Custom round, diver, fluted, ultra-thin, and rectangular Tank configurator with deterministic millimeter fit validation, live 1024×1024 PNG signature upload & metallic foil tinting, curved dial text, Night Lume check, and exhibition caseback view.
4. **Test (`TestSuite`)** — Acoustic simulated Timegrapher oscilloscope, 6-position testing & Balance Cock regulation, 48-hour / 7-day power-reserve wear simulator, ISO ID-1 credit-card calibrated 1:1 wrist fit studio, and downloadable `1600×1000` Atelier Certificate PNG + JSON Dossier.

## Included Calibers (10)

1. **Seiko NH35 / NH35A** — Bidirectional Magic Lever automatic (`21,600 vph / 3 Hz`, ~41 h reserve)
2. **Omega Calibre 8900** — Twin-barrel Co-Axial Master Chronometer (`25,200 vph / 3.5 Hz`, Si14 hairspring, ~60 h)
3. **Rolex Calibre 3235** — Reversing wheels, Blue Parachrom Breguet overcoil & Chronergy escapement (`28,800 vph / 4 Hz`, ~70 h)
4. **Jaeger-LeCoultre Calibre 899** — Ultra-thin manufacture (`~3.3 mm`, `28,800 vph / 4 Hz`, 22k peripheral rotor, ~70 h)
5. **F.P. Journe Calibre 1300.3** — 18k rose gold mainplate & bridges, off-center 22k guilloché rotor (`21,600 vph`, ~160 h / 7-day reserve)
6. **Jacob & Co. Calibre JCAM11 (Astronomia)** — Blued titanium celestial plate, 4-arm orbital carrier with 60s flying tourbillon, globe, diamond & differential mini-dial (`21,600 vph`, ~60 h)
7. **Compact Dress Quartz** — Slim 2-hand rectangular `1 Hz` quartz reference (~3 yr cell)
8. **Seiko Quartz Calibre 7N42** — Pure electronic `32,768 Hz → 1 Hz` Lavet stepper, coin battery, green PCB, crystal canister & copper coil
9. **Seiko Meca-Quartz Calibre VK63** — Dual-tier electronic base + mechanical `5 bps` sweep chronograph deck with heart-shaped reset cams (`<0.02 s` snap-reset)
10. **Grand Seiko Spring Drive Calibre 9R65** — `~72 h` mainspring barrel, `8 rps (480 RPM)` Glide Wheel, Tri-Synchro copper stator & flex IC (`0 dB` continuous sweep)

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
