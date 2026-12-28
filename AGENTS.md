# WatchLab Engineering Rules (`AGENTS.md`)

All AI coding sessions and contributors working in `watchlab/` must follow these standing rules:

1. **Kinematics over rigid-body physics**
   - Never use a rigid-body physics engine (Rapier, Matter.js, Cannon, Ammo, etc.) to drive gear tooth collisions or escapement motion.
   - Derive all gear, pallet fork, balance wheel, and hand rotations deterministically from a single master clock (`phase` variable) and exact gear-train ratio math in `src/engine/kinematics.ts` so teeth never desync during slow motion, pausing, single-step ticks, or backward scrubbing.

2. **Clean-room engineering**
   - Treat external websites purely as UX and behavioral references.
   - Never copy proprietary source bundles, meshes, textures, or GPL-licensed code into this repository.
   - Generate gears, bridges, watch cases, and dial textures procedurally or from verified permissive (`MIT` / `Apache-2.0`) math patterns.

3. **Single shared state (`src/store/watchStore.ts`)**
   - All four modes (`Learn`, `Build`, `Design`, `Test`) must read and mutate one unified Zustand store (`src/store/watchStore.ts`).
   - Assembly completion, jewel oiling status, regulated rate/beat error, caliber selection, dial/case customization, and custom PNG signature transforms must persist seamlessly when switching tabs.

4. **Build verification**
   - After any code changes in Phase 1+, run both `npx tsc --noEmit` and `npm run build` and verify zero errors before finishing.

5. **Responsive & cross-browser performance**
   - Support desktop and mobile viewports (laptop trackpad gestures plus bounded touch orbit/zoom limits) with zero required backend.
   - Clean up procedural Three.js geometries, materials, and textures on unmount/replacement to prevent WebGL memory leaks.

6. **Spec-first workflow**
   - Read `docs/REFERENCE.md`, `docs/CALIBER_NH35.json`, and `docs/COMPATIBILITY_RULES.md` before modifying simulation logic, adding parts, or introducing new calibers.
