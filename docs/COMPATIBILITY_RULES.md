# WatchLab Compatibility & Fit-Validation Rules (`COMPATIBILITY_RULES.md`)

Deterministic validation rules evaluated by `src/engine/compatibility.ts` across `Build` and `Design` modes. Every rule resolves to one of three severities:

- **`ERROR`** — Physically impossible assembly, mechanical collision, or out-of-envelope enclosure; blocks valid export/build sign-off until fixed.
- **`WARNING`** — Sub-optimal tolerance, cosmetic clipping, or tight margin; allowed with explicit advisory warning.
- **`OK`** — Within mechanical and aesthetic tolerances.

> **Spec Verification Notice:** Assumed dimensions (such as exact aftermarket case inner cavity heights, Tank quartz envelope/hand posts, and nominal NH35 stem-plane tolerances) are explicitly tagged **`[ASSUMED]`** below so they can be locked against vendor CAD/datasheets before Phase 3.

---

## 1. Case Inner Diameter vs. Movement Outer Diameter

| Silhouette / Caliber | Rule Condition | Severity | Diagnostic Message |
| --- | --- | --- | --- |
| **Round Automatic (NH35)** | `caseInnerDiameterMm < movement.casingRingDiameterMm` (`29.36 mm` with spacer, `27.40 mm` bare body) | `ERROR` | Case housing is smaller than the caliber/spacer outer diameter (`27.40–29.36 mm`). |
| **Round Automatic (NH35)** | `caseInnerDiameterMm > movement.casingRingDiameterMm + 1.5 mm` without custom spacer adapter | `WARNING` | Excessive lateral play (`>1.5 mm`); custom movement holder ring required. |
| **Round in Rectangular Tank** | `movement.silhouetteFamily === "round_automatic"` paired with `"rectangular_tank"` case where `caseInnerWidthMm < 29.36 mm` | `ERROR` | Slim rectangular Tank case cannot enclose a `27.40 mm` round NH35 caliber. |
| **Rectangular Tank Quartz** | `caseInnerWidthMm < movement.widthMm + 0.6 mm` or `caseInnerLengthMm < movement.lengthMm + 0.6 mm` **`[ASSUMED]`** | `ERROR` | Tank movement envelope (`15.15 × 18.20 mm` assumed) exceeds inner case recess. |
| **Tank Quartz in Oversized Round Case** | `"rectangular_tank"` caliber inside `>34 mm` round case without adapter ring | `WARNING` | Compact Tank quartz requires a dedicated stepped adapter ring in round diver/dress cases. |

---

## 2. Case Inner Height vs. Stack Height

Stack height formula:

```text
totalStackHeightMm = movement.heightMm + dial.thicknessMm + handStackClearanceMm
```

Default assumed allowances **`[ASSUMED]`**:
- `dial.thicknessMm`: `0.40 mm` (standard brass/enamel dial)
- `handStackClearanceMm`: `1.60 mm` (NH35 3-hand stack) / `1.05 mm` (Tank 2-hand stack)
- Minimum crystal clearance buffer above highest hand/pinion tip: `0.35 mm`

| Condition | Severity | Diagnostic Message |
| --- | --- | --- |
| `totalStackHeightMm > case.innerCrystalToCasebackMm` | `ERROR` | Movement + dial + hand stack exceeds internal case height; hands will jam against crystal or rotor will bind on caseback. |
| `case.innerCrystalToCasebackMm - totalStackHeightMm < 0.35 mm` | `WARNING` | Tight vertical clearance (`<0.35 mm`); minor hand seating variance risks crystal rub. |
| `case.innerCrystalToCasebackMm - totalStackHeightMm >= 0.35 mm` | `OK` | Healthy vertical clearance between crystal underside and caseback. |

---

## 3. Dial Diameter & Rectangular Tank Aspect Ratio

| Check | Rule Condition | Severity | Diagnostic Message |
| --- | --- | --- | --- |
| **Round Dial Outer Diameter (NH35 standard `28.5 mm`)** | `dial.diameterMm < case.rehautOpeningMm + 0.3 mm` | `ERROR` | Dial falls short of rehaut/bezel lip, exposing raw movement edge gap. |
| **Round Dial Outer Diameter** | `dial.diameterMm > case.dialSeatDiameterMm` | `ERROR` | Dial exceeds case dial-seat bore and cannot sit flat. |
| **Round Dial Tolerance** | `0 <= case.dialSeatDiameterMm - dial.diameterMm <= 0.4 mm` | `OK` | Proper seated tolerance (`28.5 mm` dial in `28.5–28.9 mm` NH35 seat). |
| **Tank Dial Geometry** | `dial.shape !== case.dialWindowShape` | `ERROR` | Round dial cannot mount in a rectangular Tank aperture (or vice versa). |
| **Tank Aspect Ratio** | `Math.abs((dial.widthMm / dial.heightMm) - (case.apertureWidthMm / case.apertureHeightMm)) > 0.08` **`[ASSUMED]`** | `WARNING` | Tank dial aspect ratio diverges from case aperture by `>8%`, distorting chapter track margins. |

---

## 4. Hand Pinion Post Compatibility

Reference nominal pinion post sizes (verify vendor tolerance tables before Phase 3):
- **NH35 Family (`[ASSUMED]` nominal spec):** Hour `1.50 mm` / Minute `0.89 mm` / Seconds `0.21 mm`
- **Tank Quartz Family (`[ASSUMED]` placeholder):** Hour `1.20 mm` / Minute `0.70 mm` / Seconds `null` (2-hand dress; 3rd-hand post absent)

| Condition | Severity | Diagnostic Message |
| --- | --- | --- |
| Any selected hand hole size differs from `movement.handPinionPostSizesMm[slot]` by `>0.02 mm` | `ERROR` | Hand post diameter mismatch (`hours/minutes/seconds` will either split collet or spin loosely). |
| Seconds hand selected when `movement.handPinionPostSizesMm.seconds === null` | `ERROR` | Selected 2-hand Tank quartz profile has no seconds pinion post. |
| Hand length `> case.rehautInnerRadiusMm - 0.3 mm` | `ERROR` | Hand tip collides with chapter ring / inner case wall. |
| Hand length `> case.rehautInnerRadiusMm - 0.8 mm` | `WARNING` | Narrow radial tip clearance (`<0.8 mm`); inspect sweep angle in 3D view. |

---

## 5. Lug Width vs. Strap / Bracelet Width

| Condition | Severity | Diagnostic Message |
| --- | --- | --- |
| `strap.widthMm === case.lugWidthMm` | `OK` | Exact lug-to-strap fit (e.g., `20 mm` round sports, `18 mm` dress, `16–18 mm` Tank). |
| `Math.abs(strap.widthMm - case.lugWidthMm) === 1` | `WARNING` | `±1 mm` strap mismatch leaves visible spring-bar gap or pinches strap shoulders. |
| `Math.abs(strap.widthMm - case.lugWidthMm) >= 2` | `ERROR` | `≥2 mm` strap mismatch cannot mount safely on case spring bars. |

---

## 6. Crown & Stem Alignment

- Reference stem plane from dial seat:
  - **NH35:** `~2.30 mm` (`2.20–2.40 mm` nominal range **`[ASSUMED]`**)
  - **Tank Quartz:** `~1.15 mm` (**`[ASSUMED]`** placeholder)

| Condition | Severity | Diagnostic Message |
| --- | --- | --- |
| `Math.abs(case.crownTubeCenterOffsetMm - expectedStemHeightMm) > 0.35 mm` | `ERROR` | Crown tube height misaligned with movement stem plane (`>0.35 mm`), bending stem and binding keyless works. |
| `0.15 mm < Math.abs(case.crownTubeCenterOffsetMm - expectedStemHeightMm) <= 0.35 mm` | `WARNING` | Marginal stem misalignment (`0.15–0.35 mm`); check spacer seating height. |
| `Math.abs(...) <= 0.15 mm` | `OK` | Stem centered within case tube tolerance. |

---

## 7. Design Aesthetics & Custom Dial Signature Safe-Zone Rules

Applied when a custom transparent PNG signature/logo is placed on the dial in `Design` mode:

| Condition | Severity | Diagnostic Message |
| --- | --- | --- |
| Signature bounding box overlaps center pinion keep-out zone (`r < 2.2 mm` round, or `r < 1.8 mm` Tank **`[ASSUMED]`**) | `WARNING` | Custom signature sits under hand collets and will be partially occluded by hands. |
| Signature bounding box extends beyond outer safe margin (`r > dial.radiusMm - 3.2 mm` round, or within `2.4 mm` of Tank index track **`[ASSUMED]`**) | `WARNING` | Custom logo clips hour indices or chapter ring border. |
| Signature overlaps `3 o'clock` date aperture (`NH35` date-enabled dial: `x ∈ [6.2, 11.4] mm, |y| < 2.2 mm` **`[ASSUMED]`**) | `WARNING` | Custom signature overlaps the date window cutout. |
| Uploaded image is non-square/opaque with solid background alpha `>98%` across corners | `WARNING` | Non-transparent PNG background detected; recommend transparent PNG for clean dial printing. |
