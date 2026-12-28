/**
 * Deterministic Fit-Validation Engine implementing docs/COMPATIBILITY_RULES.md.
 * Pure TypeScript (zero React, zero Three.js imports).
 */

import {
  findBezel,
  findCase,
  findChapterRing,
  findDial,
  findDialSize,
  findHandShape,
  findMovement,
  findStrap,
  type BezelCatalogId,
  type CaseCatalogId,
  type ChapterRingId,
  type DialFinishId,
  type DialIndexStyle,
  type DialSizeProfileId,
  type HandPostSpecId,
  type HandShapeId,
  type MovementCatalogId,
  type StrapCatalogId,
} from '../data/partsCatalog'

export type CompatibilitySeverity = 'error' | 'warning' | 'ok'
export type DesignStepId =
  | 'case'
  | 'movement'
  | 'dial'
  | 'logo'
  | 'hands'
  | 'bezel'
  | 'strap'

export interface CompatibilityRuleResult {
  id: string
  severity: CompatibilitySeverity
  pair: [DesignStepId, DesignStepId]
  title: string
  detail: string
  actualValue: string
  limitValue: string
  fixHint: string
}

export interface CompatibilityReport {
  results: CompatibilityRuleResult[]
  errors: number
  warnings: number
  overallStatus: CompatibilitySeverity
  conflictSteps: Record<DesignStepId, CompatibilitySeverity>
}

export interface DesignValidationInput {
  caseId: CaseCatalogId
  movementId: MovementCatalogId
  dialId: DialFinishId
  dialSizeProfile: DialSizeProfileId
  indexStyle: DialIndexStyle
  showDateWindow: boolean
  handShape: HandShapeId
  handPostFamily: HandPostSpecId
  showSecondsHand: boolean
  bezelId: BezelCatalogId
  chapterRingId: ChapterRingId
  strapId: StrapCatalogId
  logoDataUrl: string | null
  logoTransform: {
    x: number // -100 .. 100
    y: number // -100 .. 100
    scale: number // 15 .. 150
    rotation: number
    opacity: number
  }
  dialText: {
    line1: string
    line2: string
    yOffset: number
  }
}

function elevateSeverity(
  current: CompatibilitySeverity,
  incoming: CompatibilitySeverity,
): CompatibilitySeverity {
  if (current === 'error' || incoming === 'error') return 'error'
  if (current === 'warning' || incoming === 'warning') return 'warning'
  return 'ok'
}

export function evaluateDesignCompatibility(
  input: DesignValidationInput,
): CompatibilityReport {
  const c = findCase(input.caseId)
  const m = findMovement(input.movementId)
  const d = findDial(input.dialId)
  const dSize = findDialSize(input.dialSizeProfile)
  const h = findHandShape(input.handShape)
  const bezel = findBezel(input.bezelId)
  const ring = findChapterRing(input.chapterRingId)
  const strap = findStrap(input.strapId)

  const results: CompatibilityRuleResult[] = []

  // 1. Movement vs. Case Cavity Fit
  if (m.shape === 'round' && c.shape === 'rectangular') {
    const mDia = m.diameterMm ?? 27.4
    const cW = c.cavityWidthMm ?? 21.2
    const deficit = (mDia - cW).toFixed(1)
    results.push({
      id: 'case_movement_cavity',
      severity: 'error',
      pair: ['case', 'movement'],
      title: 'Caliber Exceeds Rectangular Cavity Width',
      detail: `${m.name} (Ø ${mDia.toFixed(1)} mm) exceeds ${c.name} cavity width (${cW.toFixed(1)} mm) by ${deficit} mm.`,
      actualValue: `Ø ${mDia.toFixed(1)} mm`,
      limitValue: `≤ ${cW.toFixed(1)} mm width`,
      fixHint: 'Switch to CB-Q02 Slim Rectangular Quartz or select a Round 36/40 mm case.',
    })
  } else if (m.shape === 'rectangular' && c.shape === 'round') {
    const mW = m.widthMm ?? 18.0
    const mL = m.lengthMm ?? 21.0
    const diag = Math.hypot(mW, mL)
    const cDia = c.cavityDiameterMm ?? 28.4
    results.push({
      id: 'case_movement_cavity',
      severity: diag > cDia ? 'error' : 'warning',
      pair: ['case', 'movement'],
      title:
        diag > cDia
          ? 'Rectangular Movement Diagonal Exceeds Round Cavity'
          : 'Rectangular Caliber Needs Round Spacer Ring',
      detail:
        diag > cDia
          ? `${mW.toFixed(1)} × ${mL.toFixed(1)} mm diagonal (${diag.toFixed(1)} mm) exceeds Ø ${cDia.toFixed(1)} mm cavity.`
          : `${m.name} (${mW.toFixed(1)} × ${mL.toFixed(1)} mm) requires a custom stepped spacer ring inside ${c.name}.`,
      actualValue: `${mW.toFixed(1)}×${mL.toFixed(1)} mm`,
      limitValue: `Ø ${cDia.toFixed(1)} mm cavity`,
      fixHint: 'Pair CB-Q02 Slim Rectangular Quartz with a Brancard case, or choose CB-216 for Round.',
    })
  } else if (m.shape === 'round' && c.shape === 'round') {
    const mDia = m.diameterMm ?? 27.4
    const cDia = c.cavityDiameterMm ?? 28.4
    if (mDia + 0.5 > cDia) {
      results.push({
        id: 'case_movement_cavity',
        severity: 'error',
        pair: ['case', 'movement'],
        title: 'Round Movement Too Wide for Case Cavity',
        detail: `${m.name} (Ø ${mDia.toFixed(1)} mm + spacer) cannot seat in Ø ${cDia.toFixed(1)} mm cavity.`,
        actualValue: `Ø ${mDia.toFixed(1)} mm`,
        limitValue: `≤ ${(cDia - 0.5).toFixed(1)} mm`,
        fixHint: 'Choose Round Diver / Field 40 mm (29.2 mm cavity).',
      })
    } else if (cDia - mDia > 5.5) {
      results.push({
        id: 'case_movement_cavity',
        severity: 'warning',
        pair: ['case', 'movement'],
        title: 'Adapter Spacer Ring Required',
        detail: `${(cDia - mDia).toFixed(1)} mm radial slack between Ø ${mDia.toFixed(1)} mm movement and Ø ${cDia.toFixed(1)} mm cavity.`,
        actualValue: `Ø ${mDia.toFixed(1)} mm`,
        limitValue: `Ø ${cDia.toFixed(1)} mm cavity`,
        fixHint: 'Include a custom plastic/brass movement spacer ring.',
      })
    } else {
      results.push({
        id: 'case_movement_cavity',
        severity: 'ok',
        pair: ['case', 'movement'],
        title: 'Movement Cavity Fit Verified',
        detail: `${m.name} seats cleanly inside ${c.name} with ${(cDia - mDia).toFixed(1)} mm spacer clearance.`,
        actualValue: `Ø ${mDia.toFixed(1)} mm`,
        limitValue: `Ø ${cDia.toFixed(1)} mm cavity`,
        fixHint: 'No change needed.',
      })
    }
  } else {
    const mW = m.widthMm ?? 18.0
    const mL = m.lengthMm ?? 21.0
    const cW = c.cavityWidthMm ?? 21.2
    const cL = c.cavityLengthMm ?? 26.8
    const okFit = mW + 0.6 <= cW && mL + 0.6 <= cL
    results.push({
      id: 'case_movement_cavity',
      severity: okFit ? 'ok' : 'error',
      pair: ['case', 'movement'],
      title: okFit ? 'Brancard Cavity Fit Verified' : 'Quartz Module Exceeds Brancard Cavity',
      detail: `${mW.toFixed(1)} × ${mL.toFixed(1)} mm movement vs ${cW.toFixed(1)} × ${cL.toFixed(1)} mm inner recess.`,
      actualValue: `${mW.toFixed(1)}×${mL.toFixed(1)} mm`,
      limitValue: `${cW.toFixed(1)}×${cL.toFixed(1)} mm`,
      fixHint: okFit ? 'No change needed.' : 'Select Brancard Large 28 mm case.',
    })
  }

  // 2. Vertical Stack Height Clearance
  const dialThicknessMm = 0.4
  const isSlimDressPinion =
    m.handPostFamily === 'quartz' ||
    !m.isMechanical ||
    m.isUltraThin ||
    !m.hasCenterSeconds ||
    m.id === 'cb_288'
  const handStackClearanceMm =
    m.handPostFamily === 'quartz' || !m.isMechanical ? 0.9 : isSlimDressPinion ? 0.85 : 1.5
  const totalStackMm = Number(
    (m.heightMm + dialThicknessMm + handStackClearanceMm).toFixed(2),
  )
  const clearanceMm = Number((c.innerHeightMm - totalStackMm).toFixed(2))
  const tightWarningThreshold = m.isUltraThin || !m.hasCenterSeconds ? 0.12 : 0.26

  if (totalStackMm > c.innerHeightMm) {
    results.push({
      id: 'stack_height',
      severity: 'error',
      pair: ['case', 'movement'],
      title: 'Vertical Stack Height Exceeds Case Cavity',
      detail: `Movement (${m.heightMm.toFixed(2)}) + dial (0.40) + hands (${handStackClearanceMm.toFixed(2)}) = ${totalStackMm.toFixed(2)} mm overflows ${c.innerHeightMm.toFixed(2)} mm cavity by ${Math.abs(clearanceMm).toFixed(2)} mm.`,
      actualValue: `${totalStackMm.toFixed(2)} mm stack`,
      limitValue: `≤ ${c.innerHeightMm.toFixed(2)} mm`,
      fixHint: 'Select a deeper case or switch to CB-Q10 Slim Quartz (2.60 mm) / CB-33U Ultra-Thin (3.30 mm).',
    })
  } else if (clearanceMm < tightWarningThreshold) {
    results.push({
      id: 'stack_height',
      severity: 'warning',
      pair: ['case', 'movement'],
      title: 'Tight Crystal Clearance',
      detail: `Only ${clearanceMm.toFixed(2)} mm clearance remains below crystal.`,
      actualValue: `${totalStackMm.toFixed(2)} mm stack`,
      limitValue: `${c.innerHeightMm.toFixed(2)} mm inner`,
      fixHint: 'Press hands carefully parallel to prevent underside crystal rub.',
    })
  } else {
    results.push({
      id: 'stack_height',
      severity: 'ok',
      pair: ['case', 'movement'],
      title: 'Vertical Stack Clearance Healthy',
      detail: `${totalStackMm.toFixed(2)} mm total stack leaves ${clearanceMm.toFixed(2)} mm clear under sapphire crystal.`,
      actualValue: `${totalStackMm.toFixed(2)} mm`,
      limitValue: `${c.innerHeightMm.toFixed(2)} mm inner`,
      fixHint: 'No change needed.',
    })
  }

  // 3. Dial Shape, Diameter & Open-Heart Compatibility
  if (dSize.shape !== c.shape) {
    results.push({
      id: 'dial_shape_fit',
      severity: 'error',
      pair: ['case', 'dial'],
      title: 'Dial Geometry Mismatches Case Window',
      detail: `${dSize.label} (${dSize.shape}) cannot seat inside ${c.name} (${c.shape} aperture).`,
      actualValue: dSize.label,
      limitValue: c.shape === 'round' ? 'Round 28.5 mm' : `${c.dialWindowWidthMm}×${c.dialWindowHeightMm} mm`,
      fixHint: 'Match dial profile shape to the selected case silhouette.',
    })
  } else if (c.shape === 'round') {
    const dDia = dSize.diameterMm ?? 28.5
    const winDia = c.dialWindowMm ?? 28.5
    const diff = Math.abs(dDia - winDia)
    results.push({
      id: 'dial_shape_fit',
      severity: diff > 0.4 ? 'error' : 'ok',
      pair: ['case', 'dial'],
      title: diff > 0.4 ? 'Dial Diameter Out of Tolerance' : 'Dial Diameter Tolerance Verified',
      detail: `${dDia.toFixed(1)} mm dial vs ${winDia.toFixed(1)} mm case dial seat (±0.4 mm tolerance).`,
      actualValue: `${dDia.toFixed(1)} mm`,
      limitValue: `${winDia.toFixed(1)} ± 0.4 mm`,
      fixHint: diff > 0.4 ? 'Choose Round 28.5 mm dial profile.' : 'No change needed.',
    })
  } else {
    const dw = dSize.widthMm ?? 19.6
    const dh = dSize.heightMm ?? 24.4
    const cw = c.dialWindowWidthMm ?? 19.6
    const ch = c.dialWindowHeightMm ?? 24.4
    const err = Math.abs(dw - cw) > 0.4 || Math.abs(dh - ch) > 0.4
    results.push({
      id: 'dial_shape_fit',
      severity: err ? 'error' : 'ok',
      pair: ['case', 'dial'],
      title: err ? 'Brancard Dial Size Mismatch' : 'Brancard Dial Aperture Verified',
      detail: `${dw.toFixed(1)} × ${dh.toFixed(1)} mm dial vs ${cw.toFixed(1)} × ${ch.toFixed(1)} mm Brancard aperture.`,
      actualValue: `${dw.toFixed(1)}×${dh.toFixed(1)} mm`,
      limitValue: `${cw.toFixed(1)}×${ch.toFixed(1)} mm`,
      fixHint: err
        ? `Select the ${cw.toFixed(1)} × ${ch.toFixed(1)} mm dial profile for ${c.name}.`
        : 'No change needed.',
    })
  }

  if (d.id === 'open_heart_onyx' && (!m.isMechanical || !m.isAutomatic || c.shape !== 'round')) {
    results.push({
      id: 'open_heart_req',
      severity: 'error',
      pair: ['movement', 'dial'],
      title: 'Open-Heart Aperture Requires Round Automatic',
      detail: `Open-Heart Onyx frames the 6 o'clock oscillating balance wheel and cannot pair with ${m.name} / ${c.shape} case.`,
      actualValue: `${d.name} + ${m.name}`,
      limitValue: 'Round Automatic caliber',
      fixHint: 'Pair Open-Heart Onyx with CB-216 / High-Beat Auto inside a Round case.',
    })
  }

  // 4. Hand Pinion Post Compatibility & Sweep Radius
  if (input.handPostFamily !== m.handPostFamily) {
    const selPosts = input.handPostFamily === 'cb_std' ? '1.50 / 0.89 mm' : '1.20 / 0.70 mm'
    const selFamilyLabel = input.handPostFamily === 'cb_std' ? 'CB-Standard' : 'Quartz'
    const targetFamilyLabel = m.handPostFamily === 'cb_std' ? 'CB-Standard' : 'Quartz'
    const movPosts = `${m.handPostsMm.hour.toFixed(2)} / ${m.handPostsMm.minute.toFixed(2)} mm`
    results.push({
      id: 'hand_pinion_fit',
      severity: 'error',
      pair: ['movement', 'hands'],
      title: 'Hand Pinion Bore Mismatch',
      detail: `${m.name} uses ${movPosts} posts vs. selected ${selFamilyLabel} (${selPosts}) hands — collets will split or spin loosely.`,
      actualValue: selPosts,
      limitValue: movPosts,
      fixHint: `Switch hand post specification to ${targetFamilyLabel} (${movPosts}).`,
    })
  } else if (input.showSecondsHand && m.handPostsMm.seconds === null) {
    results.push({
      id: 'hand_pinion_fit',
      severity: 'warning',
      pair: ['movement', 'hands'],
      title: 'Seconds Hand Enabled on 2-Hand Caliber',
      detail: `${m.name} has no seconds pinion post (2-hand dress architecture).`,
      actualValue: '3-hand stack',
      limitValue: '2-hand (Hour + Min only)',
      fixHint: 'Toggle Seconds Hand OFF for clean 2-hand Brancard proportions.',
    })
  } else {
    const maxRadius =
      c.shape === 'rectangular'
        ? Math.min((c.dialWindowWidthMm ?? 19.6) * 0.5, c.rehautInnerRadiusMm)
        : c.rehautInnerRadiusMm
    const longestHand = input.showSecondsHand
      ? Math.max(h.minuteLengthMm, h.secondsLengthMm)
      : h.minuteLengthMm

    if (longestHand > maxRadius) {
      results.push({
        id: 'hand_pinion_fit',
        severity: 'error',
        pair: ['case', 'hands'],
        title: 'Hand Length Strikes Case Rehaut',
        detail: `${h.name} (${longestHand.toFixed(1)} mm) exceeds ${c.name} half-aperture (${maxRadius.toFixed(1)} mm).`,
        actualValue: `${longestHand.toFixed(1)} mm`,
        limitValue: `≤ ${maxRadius.toFixed(1)} mm`,
        fixHint: 'Select Dress Dauphine hands or disable the sweep seconds hand.',
      })
    } else {
      results.push({
        id: 'hand_pinion_fit',
        severity: 'ok',
        pair: ['movement', 'hands'],
        title: 'Hand Pinion & Sweep Radius Verified',
        detail: `${m.handPostsMm.hour.toFixed(2)}/${m.handPostsMm.minute.toFixed(2)} mm collets match; ${(maxRadius - longestHand).toFixed(1)} mm tip clearance.`,
        actualValue: `${longestHand.toFixed(1)} mm`,
        limitValue: `≤ ${maxRadius.toFixed(1)} mm`,
        fixHint: 'No change needed.',
      })
    }
  }

  // 5. Lug Width vs. Strap Width
  const lugDiff = Math.abs(strap.widthMm - c.lugWidthMm)
  if (lugDiff >= 2) {
    results.push({
      id: 'lug_strap_fit',
      severity: 'error',
      pair: ['case', 'strap'],
      title: 'Strap Width Incompatible With Lugs',
      detail: `${strap.widthMm} mm strap cannot mount safely onto ${c.lugWidthMm} mm lugs (${lugDiff} mm mismatch).`,
      actualValue: `${strap.widthMm} mm strap`,
      limitValue: `${c.lugWidthMm} mm lugs`,
      fixHint: `Pick a ${c.lugWidthMm} mm strap.`,
    })
  } else if (lugDiff === 1) {
    results.push({
      id: 'lug_strap_fit',
      severity: 'warning',
      pair: ['case', 'strap'],
      title: '±1 mm Lug-to-Strap Gap / Pinch',
      detail: `${strap.widthMm} mm strap on ${c.lugWidthMm} mm lugs leaves a 1 mm spring-bar gap or pinches strap shoulders.`,
      actualValue: `${strap.widthMm} mm`,
      limitValue: `${c.lugWidthMm} mm`,
      fixHint: `Switch to a matching ${c.lugWidthMm} mm strap for flush lug fit.`,
    })
  } else {
    results.push({
      id: 'lug_strap_fit',
      severity: 'ok',
      pair: ['case', 'strap'],
      title: 'Lug-to-Strap Fit Exact',
      detail: `${strap.widthMm} mm strap seats flush between ${c.lugWidthMm} mm lugs.`,
      actualValue: `${strap.widthMm} mm`,
      limitValue: `${c.lugWidthMm} mm`,
      fixHint: 'No change needed.',
    })
  }

  // 6. Bezel / Chapter Ring Gate
  const bezelAllowedOnCase =
    c.supportsBezel ||
    bezel.id === 'bezel_smooth' ||
    (Boolean(c.supportsFlutedBezel) && bezel.id === 'bezel_fluted') ||
    (Boolean(c.supportsTachymeter) && bezel.id === 'bezel_tachymeter')

  if (!bezelAllowedOnCase) {
    results.push({
      id: 'bezel_gate',
      severity: 'warning',
      pair: ['case', 'bezel'],
      title: 'Bezel Ring Incompatible With Case',
      detail: `${c.name} uses a fixed integrated bezel; ${bezel.name} does not fit this case profile.`,
      actualValue: bezel.name,
      limitValue: c.supportsTachymeter ? 'Ceramic Tachymeter / Smooth' : 'Fixed Integrated Bezel',
      fixHint: 'Switch to Smooth Polished Bezel or match case style.',
    })
  } else if (!c.supportsChapterRing && ring.id !== 'ring_none') {
    results.push({
      id: 'bezel_gate',
      severity: 'warning',
      pair: ['case', 'bezel'],
      title: 'Chapter Ring Requires Diver Rehaut',
      detail: `${c.name} has no removable chapter-ring seat for ${ring.name}.`,
      actualValue: ring.name,
      limitValue: 'Clean Rehaut (None)',
      fixHint: 'Set Chapter Ring to None or select Round Diver 40 / 41 mm.',
    })
  }

  // 7. Custom Signature Safe-Zone & Date Window Checks
  const hasLogo = Boolean(input.logoDataUrl)
  const hasText = Boolean(input.dialText.line1.trim() || input.dialText.line2.trim())

  if (hasLogo) {
    const { x, y, scale } = input.logoTransform
    const radiusReach = Math.hypot(x, y) + scale * 0.24
    const centerDist = Math.hypot(x, y)
    if (centerDist < 20) {
      results.push({
        id: 'signature_safezone_center',
        severity: 'warning',
        pair: ['logo', 'hands'],
        title: 'Custom Logo Near Center Pinion',
        detail: `Logo center (${x}%, ${y}%) sits inside the central hand-collet zone and will be partially covered by hands.`,
        actualValue: `${centerDist.toFixed(0)}% radial offset`,
        limitValue: '≥ 22% from center',
        fixHint: 'Slide Y toward -45% (12 o’clock) or +45% (6 o’clock).',
      })
    } else if (radiusReach > 82) {
      results.push({
        id: 'signature_safezone_outer',
        severity: 'warning',
        pair: ['logo', 'dial'],
        title: 'Custom Logo Clips Index Track',
        detail: `Scaled logo reaches outer hour indices (${radiusReach.toFixed(0)}% radial span > 82% safe margin).`,
        actualValue: `${radiusReach.toFixed(0)}% span`,
        limitValue: '≤ 82% safe zone',
        fixHint: 'Reduce Scale or move logo closer toward the 12/6 o’clock centerline.',
      })
    }
    if (
      input.showDateWindow &&
      c.shape === 'round' &&
      input.indexStyle !== 'sterile' &&
      x > 26 &&
      Math.abs(y) < 22
    ) {
      results.push({
        id: 'signature_date_overlap',
        severity: 'warning',
        pair: ['logo', 'dial'],
        title: 'Custom Logo Overlaps 3 o’clock Date Window',
        detail: 'Signature bounding box enters the 3 o’clock date aperture.',
        actualValue: `X=${x}%, Y=${y}%`,
        limitValue: 'Avoid X > 26%, |Y| < 22%',
        fixHint: 'Center X near 0% or hide the date window.',
      })
    }
  } else if (hasText && Math.abs(input.dialText.yOffset) < 16) {
    results.push({
      id: 'signature_text_pinion',
      severity: 'warning',
      pair: ['logo', 'hands'],
      title: 'Custom Text Crosses Center Pinion',
      detail: 'Dial text Y offset sits directly beneath hand collets.',
      actualValue: `Y=${input.dialText.yOffset}%`,
      limitValue: '|Y| ≥ 18%',
      fixHint: 'Shift Dial Text Y offset above -25% or below +25%.',
    })
  }

  if (input.showDateWindow && m.shape === 'rectangular') {
    results.push({
      id: 'date_quartz_note',
      severity: 'warning',
      pair: ['movement', 'dial'],
      title: 'Date Aperture Inactive on 2-Hand Quartz',
      detail: `${m.name} is configured as a dateless 2-hand dress caliber.`,
      actualValue: 'Date ON',
      limitValue: 'No-Date Dial',
      fixHint: 'Turn Date Window OFF for clean Brancard symmetry.',
    })
  }

  const conflictSteps: Record<DesignStepId, CompatibilitySeverity> = {
    case: 'ok',
    movement: 'ok',
    dial: 'ok',
    logo: 'ok',
    hands: 'ok',
    bezel: 'ok',
    strap: 'ok',
  }

  let errors = 0
  let warnings = 0
  for (const r of results) {
    if (r.severity === 'error') errors += 1
    if (r.severity === 'warning') warnings += 1
    conflictSteps[r.pair[0]] = elevateSeverity(conflictSteps[r.pair[0]], r.severity)
    conflictSteps[r.pair[1]] = elevateSeverity(conflictSteps[r.pair[1]], r.severity)
  }

  const overallStatus: CompatibilitySeverity =
    errors > 0 ? 'error' : warnings > 0 ? 'warning' : 'ok'

  return {
    results,
    errors,
    warnings,
    overallStatus,
    conflictSteps,
  }
}
