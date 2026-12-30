/**
 * Pure HTML5 2D Top-Down Millimeter-Scale Renderer for `CustomExteriorSpec`.
 * Shared between:
 * - `ExteriorBuilder` 2D fallback (`?render=2d` or WebGL loss)
 * - `Test -> 1:1 Wrist Fit` calibrator & `1600x1000` Certificate PNG export (`watchRender2D.ts`)
 *
 * Zero React or Three.js dependencies so `TestSuite` never pulls Three.js chunks unnecessarily.
 */

import { computeGearPose, type BeatRateVph } from './kinematics'
import { drawCustomExteriorDial } from './dialCompositor'
import type { CustomExteriorSpec, ExteriorCaseShape } from '../types/exteriorGraph'

function traceRoundedRect(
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

export function traceExteriorSilhouettePath(
  ctx: CanvasRenderingContext2D,
  shape: ExteriorCaseShape,
  halfW: number,
  halfL: number,
  cornerRadius: number,
): void {
  ctx.beginPath()
  if (shape === 'round') {
    ctx.arc(0, 0, halfW, 0, Math.PI * 2)
    ctx.closePath()
    return
  }

  if (shape === 'octagonal') {
    const ch = Math.max(halfW * 0.22, Math.min(halfW * 0.52, (0.28 + cornerRadius * 0.24) * halfW))
    const hL = Math.max(halfW, halfL * 0.92)
    ctx.moveTo(-halfW + ch, -hL)
    ctx.lineTo(halfW - ch, -hL)
    ctx.lineTo(halfW, -hL + ch)
    ctx.lineTo(halfW, hL - ch)
    ctx.lineTo(halfW - ch, hL)
    ctx.lineTo(-halfW + ch, hL)
    ctx.lineTo(-halfW, hL - ch)
    ctx.lineTo(-halfW, -hL + ch)
    ctx.closePath()
    return
  }

  if (shape === 'tonneau') {
    const topW = halfW * 0.72
    const sideCurve = halfW * (0.14 + cornerRadius * 0.14)
    ctx.moveTo(-topW, -halfL)
    ctx.quadraticCurveTo(0, -halfL - 1.4, topW, -halfL)
    ctx.quadraticCurveTo(halfW + sideCurve, 0, topW, halfL)
    ctx.quadraticCurveTo(0, halfL + 1.4, -topW, halfL)
    ctx.quadraticCurveTo(-halfW - sideCurve, 0, -topW, -halfL)
    ctx.closePath()
    return
  }

  if (shape === 'cushion') {
    const r = Math.max(2.5, (0.26 + cornerRadius * 0.42) * halfW)
    const bulge = halfW * 0.08
    const hL = Math.max(halfW, halfL * 0.94)
    ctx.moveTo(-halfW + r, -hL)
    ctx.quadraticCurveTo(0, -hL - bulge, halfW - r, -hL)
    ctx.quadraticCurveTo(halfW, -hL, halfW, -hL + r)
    ctx.quadraticCurveTo(halfW + bulge, 0, halfW, hL - r)
    ctx.quadraticCurveTo(halfW, hL, halfW - r, hL)
    ctx.quadraticCurveTo(0, hL + bulge, -halfW + r, hL)
    ctx.quadraticCurveTo(-halfW, hL, -halfW, hL - r)
    ctx.quadraticCurveTo(-halfW - bulge, 0, -halfW, -hL + r)
    ctx.quadraticCurveTo(-halfW, -hL, -halfW + r, -hL)
    ctx.closePath()
    return
  }

  // brancard
  const brR = Math.max(1.2, (0.08 + cornerRadius * 0.28) * halfW)
  traceRoundedRect(ctx, -halfW, -halfL, halfW * 2, halfL * 2, brR)
}

export function drawCustomExterior2D(
  ctx: CanvasRenderingContext2D,
  spec: CustomExteriorSpec,
  options: {
    dialCanvas: HTMLCanvasElement
    loadedLogoImg: HTMLImageElement | null
    phaseSec: number
    beatRateVph?: BeatRateVph
    engineType?: 'mechanical' | 'quartz' | 'meca_quartz' | 'spring_drive'
    lumeMode?: boolean
    viewSide?: 'front' | 'caseback'
    compareGhost?: boolean
  },
): void {
  const { case: cSpec, bezel, crown, dial, indices, hands, strap } = spec
  const halfW = cSpec.widthMm / 2
  const halfCaseL =
    cSpec.shape === 'round'
      ? halfW
      : cSpec.shape === 'brancard' || cSpec.shape === 'tonneau'
        ? cSpec.lugToLugMm * 0.44
        : halfW * 1.02
  const halfL2L = cSpec.lugToLugMm / 2
  const dialHalfW =
    cSpec.shape === 'round'
      ? Math.max(8.5, halfW * (0.72 / Math.max(0.75, bezel.widthScale * 0.92)))
      : halfW * 0.78
  const dialHalfH =
    cSpec.shape === 'round'
      ? dialHalfW
      : Math.max(dialHalfW, halfCaseL * 0.8)

  // Paint normalized dial canvas synchronously cleanly
  const dCtx = options.dialCanvas.getContext('2d')
  if (dCtx) {
    drawCustomExteriorDial(dCtx, options.dialCanvas.width, spec, {
      lumeMode: Boolean(options.lumeMode),
      logoImage: options.loadedLogoImg,
    })
  }

  ctx.save()
  if (options.compareGhost) {
    ctx.globalAlpha = 0.28
  }

  // 1. Strap / Bracelet emerging cleanly at 12h & 6h
  const strapW = strap.widthMm
  const tipW = Math.max(12, strapW - strap.taperMm)
  const strapLen = 27
  const isBracelet = strap.type === 'bracelet_3link' || strap.type === 'bracelet_5link'

  for (const dir of [-1, 1]) {
    const y0 = dir * (halfL2L - 1.4)
    const y1 = y0 + dir * strapLen
    ctx.beginPath()
    ctx.moveTo(-strapW / 2, y0)
    ctx.lineTo(strapW / 2, y0)
    ctx.lineTo(tipW / 2, y1)
    ctx.lineTo(-tipW / 2, y1)
    ctx.closePath()
    ctx.fillStyle = isBracelet ? strap.colorHex : strap.colorHex
    ctx.fill()

    if (isBracelet) {
      ctx.fillStyle = strap.secondaryHex
      if (strap.type === 'bracelet_5link') {
        for (const frac of [-0.14, 0, 0.14]) {
          ctx.fillRect(strapW * frac - strapW * 0.055, Math.min(y0, y1), strapW * 0.11, strapLen)
        }
      } else {
        ctx.fillRect(-strapW * 0.15, Math.min(y0, y1), strapW * 0.3, strapLen)
      }
      ctx.strokeStyle = 'rgba(15,20,28,0.34)'
      ctx.lineWidth = 0.28
      for (let s = 1; s <= 6; s += 1) {
        const ly = y0 + dir * (s * 4.2)
        ctx.beginPath()
        ctx.moveTo(-strapW / 2, ly)
        ctx.lineTo(strapW / 2, ly)
        ctx.stroke()
      }
    } else if (strap.showStitching) {
      ctx.strokeStyle = strap.stitchHex
      ctx.lineWidth = 0.34
      ctx.setLineDash([1.1, 0.7])
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(side * (strapW / 2 - 1.15), y0)
        ctx.lineTo(side * (tipW / 2 - 1.1), y1 - dir * 1.8)
        ctx.stroke()
      }
      ctx.setLineDash([])
    }
  }

  // 2. Crown (+X 3 o'clock)
  const crownR = 1.45 * crown.diameterScale
  const crownX = halfW + 0.75
  ctx.fillStyle = crown.colorHex
  traceRoundedRect(ctx, crownX - 1.1, -crownR, 2.0 * crown.diameterScale, crownR * 2, 0.45)
  ctx.fill()
  ctx.strokeStyle = 'rgba(0,0,0,0.32)'
  ctx.lineWidth = 0.22
  ctx.stroke()
  if (crown.style === 'octagonal_cabochon') {
    ctx.beginPath()
    ctx.arc(crownX + 0.9 * crown.diameterScale, 0, crownR * 0.52, 0, Math.PI * 2)
    ctx.fillStyle = crown.cabochonHex || '#1D4ED8'
    ctx.fill()
  }

  // 3. Lugs
  const lugHalfW = cSpec.lugWidthMm / 2
  ctx.fillStyle = cSpec.metalHex
  for (const zDir of [-1, 1]) {
    if (cSpec.lugStyle === 'integrated') {
      const lx = -lugHalfW - 0.6
      const ly = zDir < 0 ? -halfL2L : halfCaseL * 0.68
      const lh = halfL2L - halfCaseL * 0.68
      traceRoundedRect(ctx, lx, ly, (lugHalfW + 0.6) * 2, lh, 0.7)
      ctx.fill()
    } else {
      for (const xDir of [-1, 1]) {
        const hornW = cSpec.lugStyle === 'stepped_brancard' ? 2.2 : 2.45
        const lx = xDir > 0 ? lugHalfW : -lugHalfW - hornW
        const ly = zDir < 0 ? -halfL2L : halfCaseL - 2.6
        const lh = Math.max(2.6, halfL2L - halfCaseL + 2.6)
        traceRoundedRect(ctx, lx, ly, hornW, lh, 0.65)
        ctx.fill()
      }
    }
  }
  if (cSpec.lugStyle === 'crown_guard') {
    for (const zSign of [-1, 1]) {
      traceRoundedRect(ctx, halfW - 1.2, zSign * 1.9 - 0.6, 2.2, 1.2, 0.35)
      ctx.fill()
    }
  }

  // 4. Case Silhouette
  traceExteriorSilhouettePath(ctx, cSpec.shape, halfW, halfCaseL, cSpec.cornerRadius)
  ctx.fillStyle = cSpec.metalHex
  ctx.fill()
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'
  ctx.lineWidth = 0.28
  ctx.stroke()

  // 5. Bezel Ring / Fluting / Dive Insert
  if (options.viewSide !== 'caseback') {
    const bezelOuterW = halfW * 0.95
    const bezelOuterL = halfCaseL * 0.95
    traceExteriorSilhouettePath(ctx, cSpec.shape, bezelOuterW, bezelOuterL, cSpec.cornerRadius)
    ctx.fillStyle =
      bezel.style === 'dive_60' || bezel.style === 'tachymeter'
        ? bezel.insertColorHex
        : bezel.colorHex
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'
    ctx.lineWidth = 0.25
    ctx.stroke()

    if ((bezel.style === 'fluted' || bezel.style === 'coin_edge') && cSpec.shape === 'round') {
      const fCount = Math.min(72, Math.max(24, bezel.fluteCount))
      for (let i = 0; i < fCount; i += 1) {
        const a = (i / fCount) * Math.PI * 2
        ctx.beginPath()
        ctx.moveTo(Math.cos(a) * dialHalfW, Math.sin(a) * dialHalfW)
        ctx.lineTo(Math.cos(a) * bezelOuterW, Math.sin(a) * bezelOuterW)
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.32)' : 'rgba(0,0,0,0.32)'
        ctx.lineWidth = 0.22
        ctx.stroke()
      }
    }

    if (bezel.style === 'dive_60' || bezel.style === 'tachymeter') {
      const rMid = (dialHalfW + bezelOuterW) / 2
      const tickN = bezel.style === 'dive_60' ? 12 : 24
      for (let i = 0; i < tickN; i += 1) {
        const a = (i / tickN) * Math.PI * 2 - Math.PI / 2
        if (i === 0 && bezel.lumePip) {
          ctx.beginPath()
          ctx.arc(Math.cos(a) * rMid, Math.sin(a) * rMid, 0.52, 0, Math.PI * 2)
          ctx.fillStyle = '#A7F3D0'
          ctx.fill()
        } else {
          ctx.beginPath()
          ctx.moveTo(Math.cos(a) * (rMid - 0.5), Math.sin(a) * (rMid - 0.5))
          ctx.lineTo(Math.cos(a) * (rMid + 0.5), Math.sin(a) * (rMid + 0.5))
          ctx.strokeStyle = bezel.markerHex || '#F8FAFC'
          ctx.lineWidth = i % 2 === 0 ? 0.36 : 0.2
          ctx.stroke()
        }
      }
    }

    // 6. Clipped Normalized Dial Artwork
    ctx.save()
    traceExteriorSilhouettePath(ctx, cSpec.shape, dialHalfW, dialHalfH, cSpec.cornerRadius)
    ctx.clip()
    ctx.drawImage(options.dialCanvas, -dialHalfW, -dialHalfH, dialHalfW * 2, dialHalfH * 2)
    ctx.restore()

    // Rehaut inner border ring
    traceExteriorSilhouettePath(ctx, cSpec.shape, dialHalfW, dialHalfH, cSpec.cornerRadius)
    ctx.strokeStyle = dial.rehautHex
    ctx.lineWidth = 0.42
    ctx.stroke()

    // Magnifier bubble (if 3h date + magnifier)
    if (indices.dateWindow === '3h' && indices.dateMagnifier) {
      ctx.save()
      traceRoundedRect(ctx, dialHalfW * 0.42, -1.55, 3.0, 3.1, 0.55)
      ctx.fillStyle = 'rgba(255,255,255,0.18)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'
      ctx.lineWidth = 0.2
      ctx.stroke()
      ctx.restore()
    }

    // 7. Live Watch Hands
    if (!options.compareGhost) {
      const pose = computeGearPose({
        phase: options.phaseSec,
        powerReservePct: 90,
        beatRateVph: options.beatRateVph ?? 21600,
        crownPosition: 0,
        isPlaying: true,
        speedMultiplier: 1,
        manualCrownAngleRad: 0,
        steppedEscapement: (options.engineType ?? 'mechanical') === 'mechanical',
        rotorAngleRad: 0,
        engineType: options.engineType ?? 'mechanical',
      })
      const handColor = options.lumeMode && hands.showLume ? hands.lumeHex : hands.hourMinHex
      const draw2DHand = (ang: number, len: number, width: number, col: string) => {
        ctx.save()
        ctx.rotate(ang)
        ctx.beginPath()
        ctx.moveTo(0, 1.3)
        ctx.lineTo(-width * 0.55, 0)
        ctx.lineTo(0, -len)
        ctx.lineTo(width * 0.55, 0)
        ctx.closePath()
        ctx.fillStyle = col
        ctx.fill()
        ctx.restore()
      }
      const wScale = hands.widthScale
      draw2DHand(pose.hourWheelAngleRad, dialHalfW * 0.54, 0.9 * wScale, handColor)
      draw2DHand(pose.centerWheelAngleRad, dialHalfW * 0.84, 0.62 * wScale, handColor)
      if (hands.showSeconds) {
        const secA =
          options.engineType === 'quartz'
            ? pose.quartzSecondsAngleRad
            : options.engineType === 'meca_quartz'
              ? pose.chronoSecondsAngleRad
              : pose.fourthWheelAngleRad
        draw2DHand(secA, dialHalfW * 0.9, 0.24 * wScale, hands.secondsHex)
        if (hands.counterpoise !== 'none') {
          ctx.save()
          ctx.rotate(secA)
          ctx.beginPath()
          ctx.arc(0, 2.2, 0.42, 0, Math.PI * 2)
          ctx.fillStyle = hands.secondsHex
          ctx.fill()
          ctx.restore()
        }
      }
      ctx.beginPath()
      ctx.arc(0, 0, 0.55, 0, Math.PI * 2)
      ctx.fillStyle = handColor
      ctx.fill()
    }
  } else {
    // Exhibition Caseback Indicator
    traceExteriorSilhouettePath(ctx, cSpec.shape, dialHalfW, dialHalfH, cSpec.cornerRadius)
    ctx.fillStyle = 'rgba(20, 24, 30, 0.82)'
    ctx.fill()
    ctx.fillStyle = '#C8A96A'
    ctx.font = '600 1.7px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`EXHIBITION · ${spec.name.toUpperCase().slice(0, 18)}`, 0, 0.6)
  }

  ctx.restore()
}
