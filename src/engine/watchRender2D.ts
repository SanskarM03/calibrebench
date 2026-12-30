/**
 * High-precision 2D mm-scale Canvas watch renderer & 1600x1000 Certificate PNG exporter.
 * Shared by Phase 4 Sub-View 3 (1:1 Wrist Fit Calibrator) and Sub-View 4 (Atelier Certificate).
 */

import { getAssemblyStepsForCaliber } from '../data/assemblySteps'
import { findCaliber, formatJewels } from '../data/calibers'
import {
  findBezel,
  findCase,
  findCaseFinish,
  findDial,
  findDialSize,
  findHandShape,
  findMovement,
  findStrap,
  type CaseCatalogId,
} from '../data/partsCatalog'
import { drawDialToCanvas } from './dialCompositor'
import { drawCustomExterior2D } from './exteriorRender2D'
import { computeGearPose, type BeatRateVph } from './kinematics'
import { getHandStyleColors } from '../components/gearGeometry'
import type { CompatibilityReport } from './compatibility'
import type {
  PositionCode,
  PositionTelemetry,
  PowerReserveSimResult,
} from './timegrapher'
import type { RecordedPositionEntry, WatchStoreState } from '../store/watchStore'

export interface WatchRender2DOptions {
  state: WatchStoreState
  loadedLogoImg: HTMLImageElement | null
  dialCanvas: HTMLCanvasElement
  compareCaseId?: string | null
  phaseSec?: number
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w * 0.45, h * 0.45)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.lineTo(x + w - rad, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad)
  ctx.lineTo(x + w, y + h - rad)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  ctx.lineTo(x + rad, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad)
  ctx.lineTo(x, y + rad)
  ctx.quadraticCurveTo(x, y, x + rad, y)
  ctx.closePath()
}

/**
 * Draws the user's exact Phase 3 watch centered at (0, 0) in 1 unit = 1 mm coordinates.
 */
export function renderWatchTopDown2D(
  ctx: CanvasRenderingContext2D,
  { state, loadedLogoImg, dialCanvas, compareCaseId, phaseSec }: WatchRender2DOptions,
): void {
  const ext = state.customExteriorSpec
  if (ext) {
    const bp = state.customBlueprint
    const movement = findMovement(state.design.movementId)
    const rawVph = bp ? bp.beatRateVph : movement.beatRateVph
    const normVph: BeatRateVph =
      rawVph === 28800 ? 28800 : rawVph === 25200 ? 25200 : 21600
    drawCustomExterior2D(ctx, ext, {
      dialCanvas,
      loadedLogoImg,
      phaseSec: phaseSec ?? state.phase,
      beatRateVph: normVph,
      engineType: bp ? bp.engineType : movement.engineType,
      lumeMode: state.design.lumeMode,
      viewSide: 'front',
    })
    if (compareCaseId) {
      const cmp = findCase(compareCaseId as CaseCatalogId)
      ctx.save()
      ctx.setLineDash([1.1, 0.9])
      ctx.strokeStyle = '#7CC4FA'
      ctx.lineWidth = 0.45
      if (cmp.shape === 'round') {
        const cr = (cmp.diameterMm ?? 38) / 2
        ctx.beginPath()
        ctx.arc(0, 0, cr, 0, Math.PI * 2)
        ctx.stroke()
        const cL2L = cmp.lugToLugMm / 2
        ctx.strokeRect(-cmp.lugWidthMm / 2 - 1.5, -cL2L, cmp.lugWidthMm + 3.0, cmp.lugToLugMm)
      } else {
        const cw = cmp.widthMm ?? 25.5
        const cl = cmp.lengthMm ?? 33.7
        ctx.strokeRect(-cw / 2, -cl / 2, cw, cl)
      }
      ctx.restore()
    }
    return
  }

  const d = state.design
  const bp = state.customBlueprint
  const caseItem = findCase(bp ? bp.caseId : d.caseId)
  const caseFinish = findCaseFinish(bp ? bp.caseFinish : d.caseFinish)
  const movement = findMovement(d.movementId)
  const derivedProfileId =
    caseItem.shape === 'rectangular'
      ? caseItem.id === 'case_rect_28'
        ? 'rect_21_6'
        : 'rect_19_6'
      : caseItem.id === 'case_observatory_47'
        ? 'round_36_0'
        : 'round_28_5'
  const dialSize = findDialSize(bp ? derivedProfileId : d.dialSizeProfile)
  const dialId = bp ? bp.dialId : d.dialId
  const indexStyle = bp ? bp.indexStyle : d.indexStyle
  const handShape = findHandShape(bp ? bp.handShape : d.handShape)
  const bezel = findBezel(bp ? 'bezel_smooth' : d.bezelId)
  const strap = findStrap(bp ? bp.strapId : d.strapId)
  const hColors = getHandStyleColors(bp ? bp.handFinish : state.handFinish)

  // Paint crisp dial canvas before stamping
  const isObservatory =
    caseItem.exteriorStyle === 'observatory_dome' ||
    Boolean(bp ? bp.hasTourbillon : movement.isOrbitalTourbillon)
  const dCtx = dialCanvas.getContext('2d')
  if (dCtx) {
    drawDialToCanvas(dCtx, dialCanvas.width, {
      dialId,
      shape: dialSize.shape,
      aspectRatio:
        dialSize.shape === 'rectangular'
          ? (dialSize.widthMm ?? 19.6) / (dialSize.heightMm ?? 24.4)
          : 1,
      indexStyle,
      showDateWindow: bp ? false : d.showDateWindow,
      lumeMode: d.lumeMode,
      showSafeZones: false,
      isObservatory,
      isAtelier160Caliber: bp ? bp.powerReserveHours >= 120 : movement.id === 'cb_160r',
      logoImage: loadedLogoImg,
      logoTransform: d.logoTransform,
      dialText: bp
        ? { ...d.dialText, line1: 'CALIBREBENCH', line2: bp.name.toUpperCase().slice(0, 20) }
        : d.dialText,
    })
  }

  const isRound = caseItem.shape === 'round'
  const halfL2L = caseItem.lugToLugMm / 2
  const lugHalfW = caseItem.lugWidthMm / 2
  const strapHalfW = strap.widthMm / 2

  ctx.save()

  // 1. Strap / Bracelet (12h top & 6h bottom emerging from lugs)
  const strapLen = 28
  for (const dir of [-1, 1]) {
    const startY = dir * (halfL2L - 1.2)
    const rectY = dir === -1 ? startY - strapLen : startY

    if (strap.material === 'steel' || strap.material === 'five_link') {
      const linkColor = caseFinish.hex
      ctx.fillStyle = linkColor
      drawRoundedRectPath(ctx, -strapHalfW, rectY, strap.widthMm, strapLen, 1.0)
      ctx.fill()

      // Polished center links + link articulation dividers
      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      if (strap.material === 'five_link') {
        ctx.fillRect(-strapHalfW * 0.42, rectY, strap.widthMm * 0.42, strapLen)
      } else {
        ctx.fillRect(-strapHalfW * 0.28, rectY, strap.widthMm * 0.28, strapLen)
      }
      ctx.strokeStyle = 'rgba(15, 20, 28, 0.35)'
      ctx.lineWidth = 0.25
      for (let s = 1; s <= 6; s += 1) {
        const yTick = startY + dir * (s * 4.2)
        ctx.beginPath()
        ctx.moveTo(-strapHalfW, yTick)
        ctx.lineTo(strapHalfW, yTick)
        ctx.stroke()
      }
    } else {
      ctx.fillStyle = strap.primaryHex
      drawRoundedRectPath(ctx, -strapHalfW, rectY, strap.widthMm, strapLen, 1.4)
      ctx.fill()

      // Twin stitching rows
      ctx.strokeStyle = strap.stitchHex
      ctx.lineWidth = 0.35
      ctx.setLineDash([1.1, 0.7])
      for (const sx of [-strapHalfW + 1.2, strapHalfW - 1.2]) {
        ctx.beginPath()
        ctx.moveTo(sx, startY)
        ctx.lineTo(sx, startY + dir * (strapLen - 2))
        ctx.stroke()
      }
      ctx.setLineDash([])
    }
  }

  // 2. Crown (+X 3 o'clock)
  const crownX = isRound ? (caseItem.diameterMm ?? 40) / 2 + 0.9 : (caseItem.widthMm ?? 25.5) / 2 + 0.85
  ctx.fillStyle = caseFinish.hex
  drawRoundedRectPath(ctx, crownX - 1.2, -1.65, 2.1, 3.3, 0.45)
  ctx.fill()
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'
  ctx.lineWidth = 0.22
  ctx.stroke()
  if (!isRound) {
    // Sapphire cabochon tip on Brancard crown
    ctx.beginPath()
    ctx.arc(crownX + 0.95, 0, 0.85, 0, Math.PI * 2)
    ctx.fillStyle = '#1D4ED8'
    ctx.fill()
  }

  // 3. Lugs & Case Housing
  if (isRound) {
    const outerR = (caseItem.diameterMm ?? 40) / 2
    const dialR = (caseItem.dialWindowMm ?? 28.5) / 2

    // 4 contoured lugs
    ctx.fillStyle = caseFinish.hex
    for (const zDir of [-1, 1]) {
      for (const xDir of [-1, 1]) {
        const lx = xDir > 0 ? lugHalfW : -lugHalfW - 2.35
        const ly = zDir < 0 ? -halfL2L : outerR - 2.5
        const lh = halfL2L - outerR + 2.5
        drawRoundedRectPath(ctx, lx, ly, 2.35, lh, 0.65)
        ctx.fill()
      }
    }

    // Crown guards on Diver cases + Helium Escape Valve + Chrono Pushers (CB-HC5)
    if (caseItem.supportsBezel) {
      for (const zDir of [-1, 1]) {
        ctx.fillStyle = caseFinish.hex
        drawRoundedRectPath(ctx, outerR - 1.2, zDir * 1.9 - 0.65, 2.2, 1.3, 0.4)
        ctx.fill()
      }
    }
    if (caseItem.exteriorStyle === 'chrono_panda') {
      for (const zSign of [-1, 1]) {
        ctx.save()
        ctx.translate(outerR * 0.87, zSign * outerR * 0.5)
        ctx.rotate((zSign * Math.PI) / 6)
        ctx.fillStyle = caseFinish.hex
        drawRoundedRectPath(ctx, -0.5, -1.0, 2.5, 2.0, 0.5)
        ctx.fill()
        ctx.restore()
      }
    }
    if (caseItem.exteriorStyle === 'scalloped_diver') {
      ctx.save()
      ctx.translate(-outerR * 0.85, -outerR * 0.5)
      ctx.rotate(Math.PI / 6)
      ctx.fillStyle = caseFinish.hex
      ctx.fillRect(-1.4, -1.1, 2.0, 2.2)
      ctx.restore()
    }

    // Case circle
    const caseGrad = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR)
    caseGrad.addColorStop(0, caseFinish.hex)
    caseGrad.addColorStop(0.5, '#FFFFFF55')
    caseGrad.addColorStop(1, caseFinish.hex)
    ctx.beginPath()
    ctx.arc(0, 0, outerR, 0, Math.PI * 2)
    ctx.fillStyle = caseFinish.hex
    ctx.fill()
    ctx.fillStyle = caseGrad
    ctx.globalAlpha = 0.28
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'
    ctx.lineWidth = 0.3
    ctx.stroke()

    // Bezel Ring
    if (
      (caseItem.supportsBezel && bezel.style === 'dive') ||
      (caseItem.supportsTachymeter && bezel.style === 'tachymeter')
    ) {
      ctx.beginPath()
      ctx.arc(0, 0, outerR - 0.45, 0, Math.PI * 2)
      ctx.fillStyle = bezel.insertHex
      ctx.fill()

      if (bezel.style === 'dive') {
        ctx.beginPath()
        ctx.arc(0, -(dialR + (outerR - dialR) * 0.48), 0.55, 0, Math.PI * 2)
        ctx.fillStyle = '#A7F3D0'
        ctx.fill()
      }

      const steps = bezel.style === 'tachymeter' ? 24 : 12
      ctx.strokeStyle = bezel.accentHex
      for (let i = bezel.style === 'tachymeter' ? 0 : 1; i < steps; i += 1) {
        const a = (i / steps) * Math.PI * 2 - Math.PI / 2
        const rIn = dialR + (outerR - dialR) * 0.25
        const rOut = dialR + (outerR - dialR) * 0.74
        ctx.lineWidth = i % 2 === 0 ? 0.32 : 0.18
        ctx.beginPath()
        ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn)
        ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut)
        ctx.stroke()
      }
    } else if (
      caseItem.exteriorStyle === 'fluted_classic' ||
      (bezel.style === 'fluted' && caseItem.supportsBezel)
    ) {
      ctx.beginPath()
      ctx.arc(0, 0, outerR - 0.35, 0, Math.PI * 2)
      ctx.strokeStyle = caseFinish.hex
      ctx.lineWidth = 1.6
      ctx.stroke()
    }

    // Round Dial Window
    ctx.save()
    ctx.beginPath()
    ctx.arc(0, 0, dialR, 0, Math.PI * 2)
    ctx.clip()

    // If Open-Heart, paint mini balance wheel first inside 6 o'clock hole
    if (dialId === 'open_heart_onyx') {
      ctx.fillStyle = '#181B20'
      ctx.fillRect(-dialR, -dialR, dialR * 2, dialR * 2)
      ctx.beginPath()
      ctx.arc(0, dialR * 0.59, dialR * 0.25, 0, Math.PI * 2)
      ctx.strokeStyle = '#C8A96A'
      ctx.lineWidth = 0.55
      ctx.stroke()
    }

    ctx.drawImage(dialCanvas, -dialR, -dialR, dialR * 2, dialR * 2)
    ctx.restore()

    // Subtle bezel inner step ring
    ctx.beginPath()
    ctx.arc(0, 0, dialR, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'
    ctx.lineWidth = 0.25
    ctx.stroke()
  } else {
    const w = caseItem.widthMm ?? 25.5
    const l = caseItem.lengthMm ?? 33.7
    const dw = caseItem.dialWindowWidthMm ?? 19.6
    const dh = caseItem.dialWindowHeightMm ?? 24.4

    // Extended Brancard rails + lug horns
    ctx.fillStyle = caseFinish.hex
    for (const xDir of [-1, 1]) {
      const bx = xDir > 0 ? w / 2 - 2.4 : -w / 2
      drawRoundedRectPath(ctx, bx, -halfL2L, 2.4, caseItem.lugToLugMm, 0.85)
      ctx.fill()
    }

    // Main Rectangular Brancard Case Box
    ctx.fillStyle = caseFinish.hex
    drawRoundedRectPath(ctx, -w / 2, -l / 2, w, l, 1.4)
    ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'
    ctx.lineWidth = 0.28
    ctx.stroke()

    // Stepped Inner Bezel Edge
    drawRoundedRectPath(ctx, -dw / 2 - 0.5, -dh / 2 - 0.5, dw + 1.0, dh + 1.0, 1.1)
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'
    ctx.lineWidth = 0.25
    ctx.stroke()

    // Rectangular Dial Face
    ctx.save()
    drawRoundedRectPath(ctx, -dw / 2, -dh / 2, dw, dh, 0.9)
    ctx.clip()
    ctx.drawImage(dialCanvas, -dw / 2, -dh / 2, dw, dh)
    ctx.restore()
  }

  // 4. Live Ticking Hands (or CB-OT4 4-Arm Orbital Stage)
  const calFor2D = findCaliber(movement.id)
  const activeTargetVph = bp ? bp.beatRateVph : movement.beatRateVph
  const activeVph: BeatRateVph =
    activeTargetVph === 28800
      ? 28800
      : activeTargetVph === 25200
        ? 25200
        : 21600
  const pose = computeGearPose({
    phase: phaseSec ?? state.phase,
    powerReservePct: state.powerReservePct,
    beatRateVph: activeVph,
    crownPosition: 0,
    isPlaying: true,
    speedMultiplier: 1,
    manualCrownAngleRad: 0,
    engineType: bp ? bp.engineType : calFor2D.engineType,
    chronoRunning: state.chronoRunning,
    chronoElapsedSeconds: state.chronoElapsedSeconds,
    amplitudeOverrideDeg: state.assembly.movementHealth.simulatedAmplitudeDeg,
  })

  if (bp ? bp.hasTourbillon : movement.isOrbitalTourbillon) {
    ctx.save()
    ctx.rotate(-pose.orbitalCarrierAngleRad)
    ctx.strokeStyle = '#DDA08E'
    ctx.lineWidth = 0.85
    ctx.beginPath()
    ctx.moveTo(-7.2, 0)
    ctx.lineTo(7.2, 0)
    ctx.moveTo(0, -7.2)
    ctx.lineTo(0, 7.2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(7.2, 0, 2.3, 0, Math.PI * 2)
    ctx.strokeStyle = '#E3C068'
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 7.2, 2.1, 0, Math.PI * 2)
    ctx.fillStyle = '#1D4ED8'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0, -7.2, 1.9, 0, Math.PI * 2)
    ctx.fillStyle = '#F8FAFC'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(-7.2, 0, 2.6, 0, Math.PI * 2)
    ctx.fillStyle = '#0F172A'
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  const drawBlade = (
    angRad: number,
    lenMm: number,
    baseW: number,
    tailMm: number,
    bodyColor: string,
    lumeColor?: string,
  ) => {
    ctx.save()
    ctx.rotate(angRad)
    ctx.fillStyle = bodyColor
    ctx.beginPath()
    ctx.moveTo(-baseW * 0.4, tailMm)
    ctx.lineTo(-baseW * 0.52, 0)
    ctx.lineTo(-baseW * 0.18, -lenMm * 0.92)
    ctx.lineTo(0, -lenMm)
    ctx.lineTo(baseW * 0.18, -lenMm * 0.92)
    ctx.lineTo(baseW * 0.52, 0)
    ctx.lineTo(baseW * 0.4, tailMm)
    ctx.closePath()
    ctx.fill()

    if (lumeColor) {
      ctx.fillStyle = lumeColor
      ctx.fillRect(-baseW * 0.16, -lenMm * 0.78, baseW * 0.32, lenMm * 0.56)
    }
    ctx.restore()
  }

  const wf =
    handShape.id === 'dauphine'
      ? 1.15
      : handShape.id === 'baton'
        ? 0.75
        : 0.98

  const shouldHideMainHands = Boolean((bp ? bp.hasTourbillon : movement.isOrbitalTourbillon) && isRound)
  if (!shouldHideMainHands) {
    // Subdial hands for Panda Chrono (3h 24h, 6h 1Hz sec, 9h 60m chrono)
    if (isRound && (dialId === 'panda_chrono_white' || (bp ? bp.hasChrono : movement.id === 'cb_hc5'))) {
      const subR = ((caseItem.dialWindowMm ?? 28.5) / 2) * 0.44
      const drawSub = (sx: number, sy: number, ang: number, col: string) => {
        ctx.save()
        ctx.translate(sx, sy)
        ctx.rotate(ang)
        ctx.strokeStyle = col
        ctx.lineWidth = 0.24
        ctx.beginPath()
        ctx.moveTo(0, 0.4)
        ctx.lineTo(0, -2.2)
        ctx.stroke()
        ctx.restore()
      }
      drawSub(subR, 0, pose.hourWheelAngleRad * 0.5, '#E2E8F0')
      drawSub(0, subR, pose.quartzSecondsAngleRad, '#F06449')
      drawSub(-subR, 0, pose.chronoMinutesAngleRad, '#E2E8F0')
    }

    // 72h Power Reserve Fan Needle on Frosted Drift EM-Glide
    if (isRound && (dialId === 'frosted_drift' || (bp ? bp.isSpringDrive : movement.id === 'cb_eg72'))) {
      const rOff = ((caseItem.dialWindowMm ?? 28.5) / 2) * 0.34
      const pct = Math.max(0, Math.min(1, state.powerReservePct / 100))
      ctx.save()
      ctx.translate(-rOff, rOff)
      ctx.rotate(-0.9 + pct * 1.8)
      ctx.strokeStyle = '#1E3A8A'
      ctx.lineWidth = 0.26
      ctx.beginPath()
      ctx.moveTo(0, 0.3)
      ctx.lineTo(0, -2.1)
      ctx.stroke()
      ctx.restore()
    }

    drawBlade(
      pose.hourWheelAngleRad,
      handShape.hourLengthMm,
      0.95 * wf,
      1.3,
      hColors.hourMinuteBody,
      hColors.lumeInlay,
    )
    drawBlade(
      pose.centerWheelAngleRad,
      handShape.minuteLengthMm,
      0.68 * wf,
      1.7,
      hColors.hourMinuteBody,
      hColors.lumeInlay,
    )

    const showSec = Boolean(
      bp
        ? bp.showSecondsHand
        : movement.handPostsMm.seconds !== null && d.showSecondsHand,
    )
    if (showSec) {
      const engineForSec = bp ? bp.engineType : movement.engineType
      const secAng =
        engineForSec === 'meca_quartz'
          ? pose.chronoSecondsAngleRad
          : engineForSec === 'quartz' || (!bp && movement.id === 'cb_q02')
            ? pose.quartzSecondsAngleRad
            : pose.fourthWheelAngleRad
      ctx.save()
      ctx.rotate(secAng)
      ctx.strokeStyle = hColors.secondsShaft
      ctx.lineWidth = 0.24
      ctx.beginPath()
      ctx.moveTo(0, 2.2)
      ctx.lineTo(0, -handShape.secondsLengthMm * 0.65)
      ctx.stroke()
      ctx.strokeStyle = hColors.secondsTip
      ctx.lineWidth = 0.26
      ctx.beginPath()
      ctx.moveTo(0, -handShape.secondsLengthMm * 0.65)
      ctx.lineTo(0, -handShape.secondsLengthMm)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(0, 2.3, 0.42, 0, Math.PI * 2)
      ctx.strokeStyle = hColors.secondsShaft
      ctx.lineWidth = 0.16
      ctx.stroke()
      ctx.restore()
    }

    // Center pinion nut
    ctx.beginPath()
    ctx.arc(0, 0, 0.48, 0, Math.PI * 2)
    ctx.fillStyle = showSec ? hColors.capColor : hColors.hourMinuteBody
    ctx.fill()
  }

  // Optional 2.5x Date Magnifier Lens Indicator over 3 o'clock Date Window
  if (d.showDateMagnifier && d.showDateWindow && isRound && !isObservatory) {
    const dR = (caseItem.dialWindowMm ?? 28.5) / 2
    ctx.save()
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)'
    ctx.fillStyle = 'rgba(241, 245, 249, 0.14)'
    ctx.lineWidth = 0.25
    drawRoundedRectPath(ctx, dR * 0.51 - 2.1, -1.5, 4.2, 3.0, 0.95)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // 5. Optional Dashed Comparison Ghost Silhouette
  if (compareCaseId) {
    const cmp = findCase(compareCaseId as CaseCatalogId)
    ctx.save()
    ctx.setLineDash([1.1, 0.9])
    ctx.strokeStyle = '#7CC4FA'
    ctx.lineWidth = 0.45
    if (cmp.shape === 'round') {
      const cr = (cmp.diameterMm ?? 38) / 2
      ctx.beginPath()
      ctx.arc(0, 0, cr, 0, Math.PI * 2)
      ctx.stroke()
      // Ghost lug-to-lug bracket lines
      const cL2L = cmp.lugToLugMm / 2
      ctx.strokeRect(-cmp.lugWidthMm / 2 - 1.5, -cL2L, cmp.lugWidthMm + 3.0, cmp.lugToLugMm)
    } else {
      const cw = cmp.widthMm ?? 25.5
      const cl = cmp.lengthMm ?? 33.7
      ctx.strokeRect(-cw / 2, -cl / 2, cw, cl)
    }
    ctx.restore()
  }

  ctx.restore()
}

/**
 * Renders an authentic Swiss Horology Atelier & Chronometer Dossier Certificate (1600x1000 PNG)
 * combining watch composite, mini timegrapher trace, 6-position table, BOM specs, and wrist fit.
 */
export function exportCertificatePng(opts: {
  state: WatchStoreState
  loadedLogoImg: HTMLImageElement | null
  compatibility: CompatibilityReport
  telemetry: PositionTelemetry
  recordedPositions: Partial<Record<PositionCode, RecordedPositionEntry>>
  powerSim: PowerReserveSimResult
  wristSpanMm: number
  wristFitRatioPct: number
  fitVerdict: string
  totalUsd: number
  totalInr: number
}): void {
  const {
    state,
    loadedLogoImg,
    compatibility,
    telemetry,
    recordedPositions,
    powerSim,
    wristSpanMm,
    wristFitRatioPct,
    fitVerdict,
    totalUsd,
    totalInr,
  } = opts

  const W = 1600
  const H = 1000
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const bp = state.customBlueprint
  const ext = state.customExteriorSpec
  const caseItem = findCase(bp ? bp.caseId : state.design.caseId)
  const caseFinish = findCaseFinish(bp ? bp.caseFinish : state.design.caseFinish)
  const movement = findMovement(state.design.movementId)
  const baseCalSpec = findCaliber(movement.id)
  const calSpec = bp
    ? {
        ...baseCalSpec,
        name: bp.name,
        shortName: 'CUSTOM-NODE',
        maison: 'CalibreBench Node Lab',
        jewels: bp.estimatedTotalParts > 150 ? 32 : 24,
        specName: 'Custom Node Specification',
        toleranceSecPerDay: bp.toleranceSecPerDay,
        reserveLabel: bp.batteryLifeYears ? `~${bp.batteryLifeYears} yr` : `~${bp.powerReserveHours} h reserve`,
      }
    : baseCalSpec
  const calSteps =
    movement.id !== 'cb_q02'
      ? getAssemblyStepsForCaliber(state.activeCaliberId)
      : []
  const dialMeta = findDial(bp ? bp.dialId : state.design.dialId)
  const handShape = findHandShape(bp ? bp.handShape : state.design.handShape)
  const strap = findStrap(bp ? bp.strapId : state.design.strapId)

  // Background & double luxury gold frame
  ctx.fillStyle = '#121417'
  ctx.fillRect(0, 0, W, H)

  ctx.strokeStyle = '#C8A96A'
  ctx.lineWidth = 3
  ctx.strokeRect(24, 24, W - 48, H - 48)
  ctx.strokeStyle = 'rgba(200, 169, 106, 0.35)'
  ctx.lineWidth = 1.2
  ctx.strokeRect(36, 36, W - 72, H - 72)

  // Header Crest
  const calTag = calSpec.shortName.replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase()
  const serialId = `CB-2026-${calTag}-${String((Math.round(state.phase * 13) % 9000) + 1000)}`
  ctx.fillStyle = '#C8A96A'
  ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText(`CALIBREBENCH ATELIER · ${calSpec.maison.toUpperCase()} TEST & BUILD DOSSIER`, 68, 78)

  ctx.fillStyle = '#E6E8EC'
  ctx.font = '600 38px "Cormorant Garamond", Georgia, serif'
  const brandTitle = 'CalibreBench'
  ctx.fillText(brandTitle, 68, 122)
  const brandWidth = ctx.measureText(brandTitle).width
  ctx.font = '700 28px Inter, -apple-system, sans-serif'
  ctx.fillText(` · ${ext ? ext.name : caseItem.name} Atelier Certificate`, 68 + brandWidth + 6, 122)

  ctx.fillStyle = '#949BA8'
  ctx.font = '500 15px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textAlign = 'right'
  ctx.fillText(`REF SERIAL: ${serialId}`, W - 68, 84)
  ctx.fillText(`ISSUED: ${new Date().toISOString().slice(0, 10)}`, W - 68, 112)
  ctx.textAlign = 'left'

  ctx.strokeStyle = '#2A2F38'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(68, 146)
  ctx.lineTo(W - 68, 146)
  ctx.stroke()

  // Left Showcase Panel: 2D Watch Render
  ctx.fillStyle = '#181B20'
  drawRoundedRectPath(ctx, 68, 174, 480, 680, 14)
  ctx.fill()
  ctx.strokeStyle = '#2A2F38'
  ctx.stroke()

  const dialCanvas = document.createElement('canvas')
  dialCanvas.width = 512
  dialCanvas.height = 512

  ctx.save()
  ctx.beginPath()
  ctx.rect(72, 178, 472, 560)
  ctx.clip()
  ctx.translate(308, 460)
  ctx.scale(6.2, 6.2)
  renderWatchTopDown2D(ctx, {
    state,
    loadedLogoImg,
    dialCanvas,
    phaseSec: state.phase,
  })
  ctx.restore()

  ctx.fillStyle = '#E6E8EC'
  ctx.font = '700 16px Inter, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(
    ext
      ? ext.case.shape === 'round'
        ? `Ø ${ext.case.widthMm.toFixed(1)} mm · L2L ${ext.case.lugToLugMm.toFixed(1)} mm · H ${ext.case.thicknessMm.toFixed(1)} mm`
        : `${ext.case.widthMm.toFixed(1)}×${(ext.case.lugToLugMm * 0.88).toFixed(1)} mm · L2L ${ext.case.lugToLugMm.toFixed(1)} mm · H ${ext.case.thicknessMm.toFixed(1)} mm`
      : caseItem.shape === 'round'
        ? `Ø ${caseItem.diameterMm} mm · L2L ${caseItem.lugToLugMm} mm · H ${caseItem.thicknessMm} mm`
        : `${caseItem.widthMm}×${caseItem.lengthMm} mm · L2L ${caseItem.lugToLugMm} mm · H ${caseItem.thicknessMm} mm`,
    308,
    774,
  )
  ctx.fillStyle = '#C8A96A'
  ctx.font = '600 14px ui-monospace, monospace'
  ctx.fillText(
    ext
      ? `${ext.case.finish} ${ext.case.shape} · ${ext.dial.texture} · Est. ~$${totalUsd} / ~₹${totalInr.toLocaleString('en-IN')}`
      : `${caseFinish.name} · ${dialMeta.name} · Est. ~$${totalUsd} / ~₹${totalInr.toLocaleString('en-IN')}`,
    308,
    804,
  )
  ctx.fillStyle = compatibility.errors === 0 || ext ? '#10B981' : '#E75B55'
  ctx.fillText(
    ext
      ? `✓ Custom Exterior Recipe Active (${ext.case.lugWidthMm}mm Lugs)`
      : compatibility.errors === 0
        ? `✓ Fit Check Verified (${compatibility.warnings} warnings)`
        : `! ${compatibility.errors} Fit Conflicts Flagged`,
    308,
    830,
  )
  ctx.textAlign = 'left'

  // Right Top: Mini Timegrapher Trace + Core Readouts
  ctx.fillStyle = '#181B20'
  drawRoundedRectPath(ctx, 578, 174, 954, 240, 14)
  ctx.fill()
  ctx.strokeStyle = '#2A2F38'
  ctx.stroke()

  ctx.fillStyle = '#7CC4FA'
  ctx.font = '700 14px ui-monospace, monospace'
  ctx.fillText('TIMEGRAPHER TELEMETRY & REGULATION TRACE (REP. MODEL)', 604, 206)

  // Mini oscilloscope box
  const sx = 604
  const sy = 224
  const sw = 440
  const sh = 166
  ctx.fillStyle = '#0D1117'
  drawRoundedRectPath(ctx, sx, sy, sw, sh, 8)
  ctx.fill()
  ctx.strokeStyle = '#1F2937'
  ctx.stroke()

  ctx.save()
  ctx.beginPath()
  ctx.rect(sx + 2, sy + 2, sw - 4, sh - 4)
  ctx.clip()
  // Baseline dashed line
  ctx.strokeStyle = 'rgba(148,155,168,0.22)'
  ctx.setLineDash([6, 6])
  ctx.beginPath()
  ctx.moveTo(sx, sy + sh / 2)
  ctx.lineTo(sx + sw, sy + sh / 2)
  ctx.stroke()
  ctx.setLineDash([])

  if (telemetry.isSpringDrive) {
    ctx.strokeStyle = '#38BDF8'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    for (let px = 0; px < sw; px += 4) {
      const wave = Math.sin(px * 0.08) * 6
      const py = sy + sh / 2 + wave
      if (px === 0) ctx.moveTo(sx + px, py)
      else ctx.lineTo(sx + px, py)
    }
    ctx.stroke()
  } else if (telemetry.isQuartz || telemetry.isMecaQuartz) {
    ctx.strokeStyle = '#34D399'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let px = 0; px < sw; px += 4) {
      const pulse = px % 88 === 12 ? -36 : px % 88 === 16 ? 14 : 0
      const py = sy + sh / 2 + pulse
      if (px === 0) ctx.moveTo(sx + px, py)
      else ctx.lineTo(sx + px, py)
    }
    ctx.stroke()
  } else {
    const clampedRate = Math.max(-45, Math.min(45, telemetry.rateSecPerDay))
    const baseCenterY = sy + sh / 2 - (clampedRate / 45) * (sh * 0.34)
    const slopeDy = -(clampedRate / 45) * (sh * 0.16)
    const gapPx = Math.min(34, telemetry.beatErrorMs * 12)
    for (let px = 12; px < sw - 12; px += 10) {
      const frac = px / sw - 0.5
      const baseY = Math.max(sy + 8, Math.min(sy + sh - 8, baseCenterY + frac * slopeDy))
      ctx.fillStyle = '#7CC4FA'
      ctx.fillRect(sx + px, baseY - gapPx / 2 - 1.5, 3, 3)
      ctx.fillStyle = '#E2BE72'
      ctx.fillRect(sx + px + 4, baseY + gapPx / 2 - 1.5, 3, 3)
    }
  }
  ctx.restore()

  // Timegrapher Metrics Grid beside Mini Scope (Never display mechanical Lift/Amp on Quartz or EM-Glide Drive)
  const metrics = telemetry.isSpringDrive
    ? [
        ['GLIDE PRECISION', `${telemetry.rateSecPerDay >= 0 ? '+' : ''}${telemetry.rateSecPerDay} s/d (EM-Glide)`],
        ['GLIDE WHEEL', `${telemetry.glideWheelRpm.toFixed(0)} RPM (8 rps)`],
        ['ACOUSTIC LEVEL', '0 dB Continuous Glide'],
        ['INDUCED / RES.', `~${telemetry.inducedPowerNw} nW · 72h Barrel`],
      ]
    : telemetry.isMecaQuartz
      ? [
          ['TIMEKEEPING RATE', '~+0.4 s/d (~+12 s/mo)'],
          ['CHRONO DRIVE', '5 bps Stepper (1/5 s)'],
          ['HAMMER RESET', '<0.02 s Instant Snap'],
          ['BATTERY EST.', calSpec.reserveLabel],
        ]
      : telemetry.isQuartz
        ? [
            ['DAILY RATE', '~+0.3 s/d'],
            ['MONTHLY DRIFT', `~+${telemetry.monthlyRateSec} s/mo`],
            ['TIMEBASE', '32,768 Hz → 1 Hz'],
            ['BATTERY EST.', calSpec.reserveLabel],
          ]
        : [
            ['REGULATED RATE', `${telemetry.rateSecPerDay >= 0 ? '+' : ''}${telemetry.rateSecPerDay} s/d (${telemetry.position})`],
            ['BEAT ERROR', `${telemetry.beatErrorMs.toFixed(1)} ms`],
            ['AMPLITUDE', `${telemetry.amplitudeDeg}° (Lift ${telemetry.liftAngleDeg}°)`],
            ['BPH / OILING', `${telemetry.beatRateVph.toLocaleString()} vph · ${state.assembly.movementHealth.oilingQualityPct}% Oil`],
          ]

  metrics.forEach(([k, v], i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const mx = 1070 + col * 225
    const my = 236 + row * 78
    ctx.fillStyle = '#21252C'
    drawRoundedRectPath(ctx, mx, my, 210, 64, 8)
    ctx.fill()
    ctx.fillStyle = '#949BA8'
    ctx.font = '600 12px Inter, sans-serif'
    ctx.fillText(k, mx + 14, my + 24)
    ctx.fillStyle = '#E6E8EC'
    ctx.font = '700 18px ui-monospace, monospace'
    ctx.fillText(v, mx + 14, my + 50)
  })

  // Right Middle: Build Health, BOM, 6-Pos & Wrist Fit Cards
  ctx.fillStyle = '#181B20'
  drawRoundedRectPath(ctx, 578, 434, 466, 420, 14)
  ctx.fill()
  ctx.strokeStyle = '#2A2F38'
  ctx.stroke()

  ctx.fillStyle = '#C8A96A'
  ctx.font = '700 14px ui-monospace, monospace'
  ctx.fillText('MOVEMENT & DESIGN SPECIFICATIONS', 604, 466)

  const specLines: Array<[string, string]> = [
    ['Calibre', bp ? `${bp.name} · Ø ${bp.estimatedDiameterMm}×${bp.estimatedHeightMm} mm` : `${calSpec.shortName} · ${formatJewels(calSpec.jewels)}`],
    ['Spec Class', `${calSpec.specName} (${calSpec.toleranceSecPerDay.min}/${calSpec.toleranceSecPerDay.max >= 0 ? '+' : ''}${calSpec.toleranceSecPerDay.max} s/d)`],
    ['Case & Finish', ext ? `${ext.name} (${ext.case.shape} · ${ext.case.finish})` : `${caseItem.name} (${caseFinish.name})`],
    ['Dial / Index', ext ? `${ext.dial.texture} (${ext.indices.style})` : `${dialMeta.name} (${bp ? bp.indexStyle : state.design.indexStyle})`],
    ['Hands', ext ? `${ext.hands.style}${ext.hands.showSeconds ? ' · Sweep' : ' · 2-Hand'}` : `${handShape.name} (${bp ? bp.handFinish : state.handFinish})`],
    ['Strap', ext ? `${ext.strap.type.replace('_', ' ')} (${ext.strap.widthMm}mm)` : strap.name],
    ['Custom Sign.', ext ? `${ext.branding.line1 || 'Custom Exterior Code'}` : bp ? `Node Recipe (${bp.estimatedTotalParts} parts)` : state.design.logoDataUrl ? `PNG (${state.design.logoTransform.tint})` : state.design.dialText.line1 || 'Standard'],
    [
      'Build Bench',
      bp
        ? `Node Builder Graph (${bp.stages.length} gear stages · ${bp.totalReductionRatio}:1)`
        : state.assembly.installedPartIds.length > 0 && calSteps.length > 0
          ? `${state.assembly.installedPartIds.length}/${calSteps.length} parts · ${state.assembly.mistakesCount} mistakes`
          : 'Default Studio Reference',
    ],
    [
      'Wrist Fit (1:1)',
      `${wristFitRatioPct}% on ${state.timegrapher.wristCircumferenceMm}mm (~${wristSpanMm}mm · ${fitVerdict.slice(0, 14)})`,
    ],
  ]

  specLines.forEach(([label, val], idx) => {
    const ry = 502 + idx * 37
    ctx.fillStyle = '#949BA8'
    ctx.font = '500 13px Inter, sans-serif'
    ctx.fillText(label, 604, ry)
    ctx.fillStyle = '#E6E8EC'
    ctx.font = '600 13px Inter, sans-serif'
    ctx.fillText(val.slice(0, 36), 735, ry)
  })

  // Right Middle Column 2: 6-Position Matrix + 48h Sim Verdict
  ctx.fillStyle = '#181B20'
  drawRoundedRectPath(ctx, 1064, 434, 468, 420, 14)
  ctx.fill()
  ctx.strokeStyle = '#2A2F38'
  ctx.stroke()

  const horizonLabel = `${powerSim.horizonHours}H`
  ctx.fillStyle = '#C8A96A'
  ctx.font = '700 14px ui-monospace, monospace'
  ctx.fillText(`6-POSITION & ${horizonLabel} RESERVE SUMMARY`, 1090, 466)

  const posCodes: PositionCode[] = ['DU', 'DD', 'CU', 'CD', 'CL', 'CR']
  posCodes.forEach((p, idx) => {
    const rec = recordedPositions[p]
    const ry = 504 + idx * 38
    ctx.fillStyle = '#21252C'
    drawRoundedRectPath(ctx, 1090, ry - 20, 416, 30, 6)
    ctx.fill()

    ctx.fillStyle = '#7CC4FA'
    ctx.font = '700 13px ui-monospace, monospace'
    ctx.fillText(p, 1104, ry)

    ctx.fillStyle = '#E6E8EC'
    ctx.font = '600 13px ui-monospace, monospace'
    if (telemetry.isSpringDrive) {
      ctx.fillText('~+0.3 s/d · 0 dB Silent Glide', 1152, ry)
    } else if (telemetry.isQuartz || telemetry.isMecaQuartz) {
      ctx.fillText(
        telemetry.isMecaQuartz
          ? '~+0.4 s/d · 1 Hz + 5 bps Chrono'
          : '~+0.3 s/d · Quartz 1 Hz Pulse',
        1152,
        ry,
      )
    } else if (rec) {
      ctx.fillText(
        `${rec.rateSecPerDay >= 0 ? '+' : ''}${rec.rateSecPerDay} s/d   ·   ${rec.beatErrorMs.toFixed(1)} ms   ·   ${rec.amplitudeDeg}°`,
        1152,
        ry,
      )
    } else {
      ctx.fillStyle = '#6B7280'
      ctx.fillText('Not recorded yet', 1152, ry)
    }
  })

  // Multi-Day Reserve Box
  ctx.fillStyle = '#21252C'
  drawRoundedRectPath(ctx, 1090, 740, 416, 92, 8)
  ctx.fill()
  ctx.fillStyle = '#C8A96A'
  ctx.font = '700 13px ui-monospace, monospace'
  ctx.fillText(`${horizonLabel} WEAR SIMULATION (${state.timegrapher.activityPreset.toUpperCase()})`, 1106, 768)
  ctx.fillStyle = '#E6E8EC'
  ctx.font = '600 14px Inter, sans-serif'
  ctx.fillText(
    powerSim.isQuartz
      ? `Continuous crystal output (${calSpec.reserveLabel})`
      : powerSim.survived48h
        ? `Survived ${horizonLabel} · End reserve ${powerSim.endReservePct}% · Drift ${powerSim.totalDriftSec >= 0 ? '+' : ''}${powerSim.totalDriftSec} s`
        : `Stopped at Hour ${powerSim.stoppedAtHour} · Needs daily wrist motion or winding`,
    1106,
    798,
  )

  // Footer Stamp
  ctx.fillStyle = '#949BA8'
  ctx.font = '500 13px Inter, sans-serif'
  ctx.fillText(
    'CalibreBench Simulator · Deterministic Kinematics · Clean-Room Procedural Assets · Approximate Showcase Curves (~)',
    68,
    928,
  )

  ctx.beginPath()
  ctx.arc(W - 140, 916, 40, 0, Math.PI * 2)
  ctx.strokeStyle = '#C8A96A'
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.fillStyle = '#C8A96A'
  ctx.font = '700 9.5px ui-monospace, monospace'
  ctx.textAlign = 'center'
  ctx.fillText('INSPECTED', W - 140, 911)
  ctx.fillText('CALIBREBENCH', W - 140, 926)

  const url = canvas.toDataURL('image/png')
  const link = document.createElement('a')
  link.href = url
  link.download = `calibrebench-certificate-${ext ? 'custom-exterior' : caseItem.id}.png`
  link.click()
}
