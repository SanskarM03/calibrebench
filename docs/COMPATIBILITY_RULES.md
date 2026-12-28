# CalibreBench Compatibility & Fit-Validation Rules (`COMPATIBILITY_RULES.md`)

Deterministic validation rules evaluated by `src/engine/compatibility.ts` across `Build` and `Design` modes. Every rule resolves to one of three severities:

- **`ERROR`** — Physically impossible assembly, mechanical collision, or out-of-envelope enclosure; blocks valid export/build sign-off until fixed.
- **`WARNING`** — Sub-optimal tolerance, cosmetic clipping, or tight margin; allowed with explicit advisory warning.
- **`OK`** — Within mechanical and aesthetic tolerances.

> **Spec Verification Notice:** Representative showcase tolerances and aftermarket cavity dimensions are tagged **`[REP]`** below.

---

## 1. Case Inner Diameter vs. Movement Outer Diameter

| Silhouette / Caliber | Rule Condition | Severity | Diagnostic Message |
| --- | --- | --- | --- |
| **Round Automatic (`CB-216`)** | `caseInnerDiameterMm < movement.casingRingDiameterMm` (`29.36 mm` with spacer, `27.40 mm` bare body) | `ERROR` | Case housing is smaller than the caliber/spacer outer diameter (`27.40–29.36 mm`). |
| **Round Automatic (`CB-216`)** | `caseInnerDiameterMm > movement.casingRingDiameterMm + 1.5 mm` without custom spacer adapter | `WARNING` | Excessive lateral play (`>1.5 mm`); custom movement holder ring required. |
| **Round in Rectangular Brancard** | `movement.shape === "round"` paired with `"rectangular"` Brancard case where `caseInnerWidthMm < movement.diameterMm` | `ERROR` | Slim rectangular Brancard case cannot enclose a `27.40 mm` round automatic caliber. |
| **Slim Rectangular Quartz (`CB-Q02`)** | `caseInnerWidthMm < movement.widthMm + 0.6 mm` or `caseInnerLengthMm < movement.lengthMm + 0.6 mm` **`[REP]`** | `ERROR` | Rectangular quartz envelope (`18.0 × 21.0 mm` representative) exceeds inner case recess. |
| **Rectangular Quartz in Oversized Round Case** | `"rectangular"` caliber inside `>34 mm` round case without adapter ring | `WARNING` | Compact rectangular quartz requires a dedicated stepped adapter ring in round cases. |

---

## 2. Case Inner Height vs. Stack Height

Stack height formula:

```text
totalStackHeightMm = movement.heightMm + dial.thicknessMm + handStackClearanceMm
```

Default representative allowances **`[REP]`**:
- `dial.thicknessMm`: `0.40 mm` (standard brass/enamel dial)
- `handStackClearanceMm`: `1.50 mm` (3-hand mechanical stack) / `0.90 mm` (2-hand slim quartz) / `0.85 mm` (ultra-thin / 2-hand dress)
- Minimum crystal clearance buffer above highest hand/pinion tip: `0.26 mm` (`0.12 mm` ultra-thin / 2-hand)

| Condition | Severity | Diagnostic Message |
| --- | --- | --- |
| `totalStackHeightMm > case.innerHeightMm` | `ERROR` | Movement + dial + hand stack exceeds internal case height; hands will jam against crystal or rotor will bind on caseback. |
| `case.innerHeightMm - totalStackHeightMm < threshold` | `WARNING` | Tight vertical clearance; minor hand seating variance risks crystal rub. |
| `case.innerHeightMm - totalStackHeightMm >= threshold` | `OK` | Healthy vertical clearance between crystal underside and caseback. |

---

## 3. Dial Diameter & Rectangular Brancard Aspect Ratio

| Check | Rule Condition | Severity | Diagnostic Message |
| --- | --- | --- | --- |
| **Round Dial Outer Diameter (Standard `28.5 mm`)** | `Math.abs(dial.diameterMm - case.dialWindowMm) > 0.4 mm` | `ERROR` | Dial falls outside case dial seat tolerance (`±0.4 mm`). |
| **Round Dial Tolerance** | `Math.abs(dial.diameterMm - case.dialWindowMm) <= 0.4 mm` | `OK` | Proper seated tolerance (`28.5 mm` dial in `28.5–28.8 mm` seat; `36.0 mm` observatory dial). |
| **Rectangular Dial Geometry** | `dial.shape !== case.shape` | `ERROR` | Round dial cannot mount in a rectangular Brancard aperture (or vice versa). |
| **Rectangular Window Tolerance** | `Math.abs(dial.widthMm - case.dialWindowWidthMm) > 0.4 || Math.abs(dial.heightMm - case.dialWindowHeightMm) > 0.4` | `ERROR` | Rectangular dial profile mismatches Brancard case aperture. |

---

## 4. Hand Pinion Post Compatibility

Reference nominal pinion post sizes **`[REP]`**:
- **CB-Standard Family (`cb_std`):** Hour `1.50 mm` / Minute `0.89 mm` / Seconds `0.21 mm`
- **Quartz Family (`quartz`):** Hour `1.20 mm` / Minute `0.70 mm` / Seconds `null` (2-hand `CB-Q02`) or `0.17 mm` (`CB-Q10`)

| Condition | Severity | Diagnostic Message |
| --- | --- | --- |
| Selected `handPostFamily !== movement.handPostFamily` | `ERROR` | Hand post diameter mismatch (collets will split or spin loosely). |
| Seconds hand selected when `movement.handPostsMm.seconds === null` | `WARNING` | Selected 2-hand slim quartz profile has no seconds pinion post. |
| Longest hand `> case.rehautInnerRadiusMm` | `ERROR` | Hand tip strikes chapter ring / inner case rehaut. |

---

## 5. Lug Width vs. Strap / Bracelet Width

| Condition | Severity | Diagnostic Message |
| --- | --- | --- |
| `strap.widthMm === case.lugWidthMm` | `OK` | Exact lug-to-strap fit (`20 mm` round sports/dress, `19 mm` classic Brancard, `22 mm` observatory dome). |
| `Math.abs(strap.widthMm - case.lugWidthMm) === 1` | `WARNING` | `±1 mm` strap mismatch leaves visible spring-bar gap or pinches strap shoulders. |
| `Math.abs(strap.widthMm - case.lugWidthMm) >= 2` | `ERROR` | `≥2 mm` strap mismatch cannot mount safely on case spring bars. |

---

## 6. Bezel & Chapter Ring Gate

- Rotating dive bezel inserts (`bezel_dive_*`) and chapter rings (`ring_*`) only seat cleanly on compatible diver cases (`supportsBezel`, `supportsChapterRing`).
- 72-flute and ceramic tachymeter bezels match their dedicated fluted and chronograph silhouettes (`supportsFlutedBezel`, `supportsTachymeter`).

---

## 7. Design Aesthetics & Custom Dial Signature Safe-Zone Rules

Applied when a custom transparent PNG signature/logo or dial text is placed in `Design` mode:

| Condition | Severity | Diagnostic Message |
| --- | --- | --- |
| Signature center sits within center pinion keep-out zone (`< 20%` offset) | `WARNING` | Custom signature sits under hand collets and will be partially covered by hands. |
| Signature radial span reaches outer hour indices (`> 82%` span) | `WARNING` | Custom logo clips hour indices or chapter ring border. |
| Signature overlaps `3 o'clock` date aperture (`X > 26%, |Y| < 22%`) | `WARNING` | Custom signature overlaps the date window cutout. |
| Dial text vertical offset sits across center pinion (`|Y| < 16%`) | `WARNING` | Dial text crosses center hand collets. |
