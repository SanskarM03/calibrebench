/**
 * Live 1024x1024 Offscreen HTML5 2D Canvas Dial & Signature Compositor.
 *
 * Generates procedural dial finishes (sunburst, lacquer, satin, waffle guilloché,
 * enamel, matte, open-heart aperture), crisp indices, date cutout, uploaded PNG logo
 * with offscreen `source-in` foil tint masking, curved arc text, and optional
 * ice-blue safe-zone alignment guides.
 */

import * as THREE from 'three'
import {
  findDial,
  type DialFinishId,
  type DialIndexStyle,
  type SilhouetteShape,
} from '../data/partsCatalog'
import type { CustomExteriorSpec } from '../types/exteriorGraph'

export type LogoFoilTint =
  | 'original'
  | 'gold_foil'
  | 'silver_foil'
  | 'rose_gold'
  | 'white'
  | 'matte_black'

export type DialTextFont = 'serif' | 'sans' | 'script' | 'mono'

export interface DialRenderParams {
  dialId: DialFinishId
  shape: SilhouetteShape
  aspectRatio: number // width / height (1 for round, ~0.8 for Brancard)
  indexStyle: DialIndexStyle
  showDateWindow: boolean
  lumeMode: boolean
  showSafeZones: boolean
  isObservatory?: boolean
  isAtelier160Caliber?: boolean
  logoImage: HTMLImageElement | null
  logoTransform: {
    x: number // -100 .. 100
    y: number // -100 .. 100
    scale: number // 15 .. 150
    rotation: number // -180 .. 180
    opacity: number // 20 .. 100
    tint: LogoFoilTint
  }
  dialText: {
    line1: string
    line2: string
    font: DialTextFont
    size: number // 18 .. 64
    color: string
    yOffset: number // -75 .. 75
    arc: number // -100 .. 100
  }
}

export const FOIL_TINT_HEX: Record<LogoFoilTint, string | null> = {
  original: null,
  gold_foil: '#E2BE72',
  silver_foil: '#E8EEF5',
  rose_gold: '#D59E8C',
  white: '#FFFFFF',
  matte_black: '#1A1D22',
}

function resolveFontFamily(font: DialTextFont): string {
  switch (font) {
    case 'serif':
      return 'Georgia, "Times New Roman", serif'
    case 'script':
      return '"Snell Roundhand", "Brush Script MT", cursive, serif'
    case 'mono':
      return 'ui-monospace, SFMono-Regular, Menlo, monospace'
    default:
      return 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'
  }
}

function isLightDial(baseHex: string): boolean {
  const c = baseHex.replace('#', '')
  const r = parseInt(c.slice(0, 2), 16)
  const g = parseInt(c.slice(2, 4), 16)
  const b = parseInt(c.slice(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 > 155
}

/**
 * Draws the complete composited watch dial onto any 2D canvas context.
 * Shared between the Three.js `CanvasTexture` and the 2D fallback / PNG snapshot export.
 */
export function drawDialToCanvas(
  ctx: CanvasRenderingContext2D,
  size: number,
  params: DialRenderParams,
  tintScratchCanvas?: HTMLCanvasElement,
): void {
  const dialMeta = findDial(params.dialId)
  const cx = size / 2
  const cy = size / 2
  const radius = size * 0.48
  const lightDial = isLightDial(dialMeta.baseHex)
  const inkColor = lightDial ? '#181A1F' : '#F2F4F7'
  const lumeColor = params.lumeMode ? '#A7F3D0' : '#E8EEF5'

  ctx.clearRect(0, 0, size, size)
  ctx.save()

  // 1. Base Dial Finish (paint edge-to-edge so normalized UVs never sample transparent/dark corners)
  if (dialMeta.textureKind === 'wave') {
    const grad = ctx.createRadialGradient(cx, cy, size * 0.02, cx, cy, size * 0.62)
    grad.addColorStop(0, dialMeta.accentHex)
    grad.addColorStop(0.55, dialMeta.baseHex)
    grad.addColorStop(1, '#081B38')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    // Laser-engraved undulating ocean waves
    ctx.lineWidth = 4.2
    for (let row = 0; row < 16; row += 1) {
      const yBase = (row / 15) * size
      ctx.beginPath()
      for (let x = 0; x <= size; x += 12) {
        const y = yBase + Math.sin((x / size) * Math.PI * 6 + (row % 2) * 0.7) * 14
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'
      ctx.stroke()
    }
  } else if (dialMeta.textureKind === 'guilloche') {
    ctx.fillStyle = dialMeta.baseHex
    ctx.fillRect(0, 0, size, size)
    const step = Math.round(size / 42)
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.fillStyle = '#F8FAFC'
        ctx.beginPath()
        ctx.moveTo(x + step / 2, y)
        ctx.lineTo(x + step, y + step / 2)
        ctx.lineTo(x + step / 2, y + step)
        ctx.lineTo(x, y + step / 2)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = 'rgba(148,163,184,0.34)'
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }
    // Signature sub-seconds ring (6h) + optional 160h five-day reserve sector (9h)
    ctx.strokeStyle = '#94A3B8'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(cx, cy + size * 0.255, size * 0.13, 0, Math.PI * 2)
    ctx.stroke()
    if (params.isAtelier160Caliber) {
      ctx.beginPath()
      ctx.arc(cx - size * 0.24, cy, size * 0.14, -Math.PI * 0.35, Math.PI * 0.35)
      ctx.strokeStyle = '#1D4ED8'
      ctx.lineWidth = 5
      ctx.stroke()
      ctx.fillStyle = '#181A1F'
      ctx.font = `700 ${Math.round(size * 0.024)}px Georgia, serif`
      ctx.textAlign = 'center'
      ctx.fillText('160h', cx - size * 0.21, cy + 4)
    }
  } else if (dialMeta.textureKind === 'mirror_cobalt') {
    const grad = ctx.createLinearGradient(0, 0, size, size)
    grad.addColorStop(0, '#1E3A8A')
    grad.addColorStop(0.35, '#2563EB')
    grad.addColorStop(0.55, '#93C5FD')
    grad.addColorStop(0.75, '#1D4ED8')
    grad.addColorStop(1, '#172554')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  } else if (dialMeta.textureKind === 'aventurine') {
    const grad = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.62)
    grad.addColorStop(0, '#172554')
    grad.addColorStop(0.55, dialMeta.baseHex)
    grad.addColorStop(1, '#040711')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    // Deterministic sparkling aventurine starlight particles
    for (let i = 0; i < 240; i += 1) {
      const rx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1
      const ry = ((Math.sin(i * 78.233) * 28411.17) % 1 + 1) % 1
      const sx = rx * size
      const sy = ry * size
      const sr = (i % 4 === 0 ? 2.6 : 1.4)
      ctx.beginPath()
      ctx.arc(sx, sy, sr, 0, Math.PI * 2)
      ctx.fillStyle =
        i % 7 === 0 ? '#E3C068' : i % 3 === 0 ? '#93C5FD' : '#FFFFFF'
      ctx.fill()
    }
  } else if (dialMeta.textureKind === 'lacquer') {
    const grad = ctx.createRadialGradient(cx, cy - size * 0.06, size * 0.02, cx, cy, size * 0.58)
    grad.addColorStop(0, dialMeta.accentHex)
    grad.addColorStop(0.58, dialMeta.baseHex)
    grad.addColorStop(1, '#2D070F')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  } else if (dialMeta.textureKind === 'sunburst') {
    const grad = ctx.createRadialGradient(cx, cy, size * 0.02, cx, cy, size * 0.62)
    grad.addColorStop(0, dialMeta.accentHex)
    grad.addColorStop(0.52, dialMeta.baseHex)
    grad.addColorStop(1, '#0C1824')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    ctx.save()
    ctx.translate(cx, cy)
    for (let i = 0; i < 240; i += 1) {
      const a = (i / 240) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.cos(a) * size * 0.72, Math.sin(a) * size * 0.72)
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.065)' : 'rgba(0,0,0,0.045)'
      ctx.lineWidth = 2.2
      ctx.stroke()
    }
    ctx.restore()
  } else if (dialMeta.textureKind === 'satin') {
    const grad = ctx.createLinearGradient(0, 0, size, size)
    grad.addColorStop(0, dialMeta.accentHex)
    grad.addColorStop(0.42, dialMeta.baseHex)
    grad.addColorStop(0.65, dialMeta.accentHex)
    grad.addColorStop(1, '#C5A66E')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    for (let x = 0; x < size; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(130,98,42,0.045)'
      ctx.fillRect(x, 0, 1.2, size)
    }
  } else if (dialMeta.textureKind === 'waffle') {
    ctx.fillStyle = dialMeta.baseHex
    ctx.fillRect(0, 0, size, size)
    const step = Math.round(size / 30)
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.fillStyle = dialMeta.accentHex
        ctx.fillRect(x + 2, y + 2, step - 6, step - 6)
        ctx.fillStyle = 'rgba(255,255,255,0.12)'
        ctx.fillRect(x + 2, y + 2, step - 6, 2)
        ctx.fillRect(x + 2, y + 2, 2, step - 6)
        ctx.fillStyle = 'rgba(0,0,0,0.28)'
        ctx.fillRect(x + step - 4, y + 2, 2, step - 4)
        ctx.fillRect(x + 2, y + step - 4, step - 4, 2)
      }
    }
  } else if (dialMeta.textureKind === 'panda_chrono') {
    const grad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.6)
    grad.addColorStop(0, '#FFFFFF')
    grad.addColorStop(0.65, '#ECEEF2')
    grad.addColorStop(1, '#D1D5DB')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    // Three contrasting matte-black chrono subdials at 3h (24h), 6h (1Hz small sec), 9h (60m chrono)
    const subs: Array<{ sx: number; sy: number; labels: [string, string, string, string] }> = [
      { sx: cx + size * 0.235, sy: cy, labels: ['24', '6', '12', '18'] },
      { sx: cx, sy: cy + size * 0.235, labels: ['60', '15', '30', '45'] },
      { sx: cx - size * 0.235, sy: cy, labels: ['60', '15', '30', '45'] },
    ]
    const subR = size * 0.145
    for (const sub of subs) {
      ctx.beginPath()
      ctx.arc(sub.sx, sub.sy, subR, 0, Math.PI * 2)
      ctx.fillStyle = '#14171D'
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = '#9CA3AF'
      ctx.stroke()

      // Concentric azurage grooves
      for (let rr = subR * 0.35; rr < subR * 0.9; rr += 8) {
        ctx.beginPath()
        ctx.arc(sub.sx, sub.sy, rr, 0, Math.PI * 2)
        ctx.lineWidth = 1
        ctx.strokeStyle = 'rgba(255,255,255,0.08)'
        ctx.stroke()
      }

      // Tick hashes + 4 cardinal numerals
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2
        ctx.beginPath()
        ctx.moveTo(sub.sx + Math.cos(a) * subR * 0.78, sub.sy + Math.sin(a) * subR * 0.78)
        ctx.lineTo(sub.sx + Math.cos(a) * subR * 0.92, sub.sy + Math.sin(a) * subR * 0.92)
        ctx.strokeStyle = '#E5E7EB'
        ctx.lineWidth = i % 3 === 0 ? 3 : 1.5
        ctx.stroke()
      }
      ctx.fillStyle = '#F8FAFC'
      ctx.font = `700 ${Math.round(size * 0.024)}px Inter, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(sub.labels[0], sub.sx, sub.sy - subR * 0.56)
      ctx.fillText(sub.labels[1], sub.sx + subR * 0.58, sub.sy)
      ctx.fillText(sub.labels[2], sub.sx, sub.sy + subR * 0.58)
      ctx.fillText(sub.labels[3], sub.sx - subR * 0.58, sub.sy)
    }
  } else if (dialMeta.textureKind === 'frosted_drift') {
    const grad = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.62)
    grad.addColorStop(0, '#FFFFFF')
    grad.addColorStop(0.65, '#F1F5F9')
    grad.addColorStop(1, '#DCE4EE')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    // Linear-frosted winter grain micro-texture
    for (let i = 0; i < 750; i += 1) {
      const rx = ((Math.sin(i * 17.31) * 43758.5453) % 1 + 1) % 1
      const ry = ((Math.sin(i * 53.77) * 28411.17) % 1 + 1) % 1
      const len = 10 + (i % 18)
      const ang = (i % 12) * 0.52
      ctx.beginPath()
      ctx.moveTo(rx * size, ry * size)
      ctx.lineTo(rx * size + Math.cos(ang) * len, ry * size + Math.sin(ang) * len)
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(148,163,184,0.16)'
      ctx.lineWidth = 1.8
      ctx.stroke()
    }

    // Signature 7–8 o'clock fan-shaped 72h Power Reserve sector
    const prX = cx - size * 0.21
    const prY = cy + size * 0.16
    const prR = size * 0.135
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(prX, prY)
    ctx.arc(prX, prY, prR, Math.PI * 0.85, Math.PI * 1.48)
    ctx.closePath()
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)'
    ctx.fill()
    ctx.strokeStyle = '#64748B'
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.fillStyle = '#1E293B'
    ctx.font = `700 ${Math.round(size * 0.02)}px ui-monospace, monospace`
    ctx.textAlign = 'center'
    ctx.fillText('72H', prX - prR * 0.45, prY - prR * 0.15)
    ctx.restore()
  } else if (dialMeta.textureKind === 'enamel') {
    const grad = ctx.createRadialGradient(cx, cy - size * 0.08, size * 0.04, cx, cy, size * 0.65)
    grad.addColorStop(0, '#FFFFFF')
    grad.addColorStop(0.65, dialMeta.baseHex)
    grad.addColorStop(1, '#DED8CD')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  } else if (dialMeta.textureKind === 'open_heart') {
    const grad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.62)
    grad.addColorStop(0, dialMeta.accentHex)
    grad.addColorStop(0.75, dialMeta.baseHex)
    grad.addColorStop(1, '#0E1014')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  } else {
    const grad = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.6)
    grad.addColorStop(0, dialMeta.accentHex)
    grad.addColorStop(0.7, dialMeta.baseHex)
    grad.addColorStop(1, '#101216')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }

  // Subtle lume dimming overlay in Lume Check mode
  if (params.lumeMode) {
    ctx.fillStyle = 'rgba(6, 10, 18, 0.52)'
    ctx.fillRect(0, 0, size, size)
  }

  // 2. Minute Track & Indices
  if (params.indexStyle !== 'sterile') {
    if (params.shape === 'rectangular') {
      const halfH = size * 0.435
      const halfW = size * 0.42
      const compX = 1 / Math.min(1, Math.max(0.68, params.aspectRatio))

      // Classic rectangular chemin-de-fer inner track
      ctx.strokeStyle = inkColor
      ctx.lineWidth = 3.5
      ctx.strokeRect(cx - halfW * 0.68, cy - halfH * 0.68, halfW * 1.36, halfH * 1.36)
      ctx.lineWidth = 1.8
      ctx.strokeRect(cx - halfW * 0.64, cy - halfH * 0.64, halfW * 1.28, halfH * 1.28)

      for (let i = 0; i < 60; i += 1) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2
        const cos = Math.cos(a)
        const sin = Math.sin(a)
        const scaleRect = Math.min(
          halfW / Math.max(0.001, Math.abs(cos)),
          halfH / Math.max(0.001, Math.abs(sin)),
        )
        const isHour = i % 5 === 0
        if (!isHour) {
          ctx.beginPath()
          ctx.moveTo(cx + cos * scaleRect * 0.64, cy + sin * scaleRect * 0.64)
          ctx.lineTo(cx + cos * scaleRect * 0.68, cy + sin * scaleRect * 0.68)
          ctx.strokeStyle = inkColor
          ctx.lineWidth = 2
          ctx.stroke()
          continue
        }

        const px = cx + cos * scaleRect * 0.86
        const py = cy + sin * scaleRect * 0.86
        const hourNum = i === 0 ? 12 : i / 5
        ctx.fillStyle = params.lumeMode ? lumeColor : inkColor
        ctx.font = `700 ${Math.round(size * (params.indexStyle === 'roman' ? 0.068 : 0.062))}px ${resolveFontFamily(params.indexStyle === 'roman' ? 'serif' : 'sans')}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        if (params.indexStyle === 'roman') {
          const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
          ctx.save()
          ctx.translate(px, py)
          ctx.scale(compX, 1)
          ctx.rotate(a + Math.PI / 2)
          ctx.fillText(romans[hourNum % 12], 0, 0)
          ctx.restore()
        } else if (params.indexStyle === 'arabic') {
          ctx.save()
          ctx.translate(px, py)
          ctx.scale(compX, 1)
          ctx.fillText(String(hourNum), 0, 0)
          ctx.restore()
        } else {
          ctx.save()
          ctx.translate(px, py)
          ctx.rotate(a + Math.PI / 2)
          ctx.fillRect(-6, -20, 12, 40)
          ctx.restore()
        }
      }
    } else {
      // Round dial outer minute ticks + hour markers
      for (let i = 0; i < 60; i += 1) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2
        const isMajor = i % 5 === 0
        const r1 = radius * (isMajor ? 0.90 : 0.93)
        const r2 = radius * 0.975
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2)
        ctx.strokeStyle = isMajor ? inkColor : `${inkColor}99`
        ctx.lineWidth = isMajor ? 4.5 : 2.2
        ctx.stroke()
      }

      const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
      for (let h = 0; h < 12; h += 1) {
        if (params.showDateWindow && h === 3) continue
        if (params.dialId === 'open_heart_onyx' && h === 6) continue

        const a = (h / 12) * Math.PI * 2 - Math.PI / 2
        const rPos = radius * 0.77

        if (params.indexStyle === 'baton') {
          ctx.save()
          ctx.translate(cx + Math.cos(a) * rPos, cy + Math.sin(a) * rPos)
          ctx.rotate(a + Math.PI / 2)
          ctx.fillStyle = '#D4AF63'
          ctx.fillRect(h === 0 ? -18 : -11, -36, h === 0 ? 36 : 22, 72)
          ctx.fillStyle = params.lumeMode ? lumeColor : '#F4F7FA'
          if (params.lumeMode) {
            ctx.shadowColor = '#7CC4FA'
            ctx.shadowBlur = 18
          }
          ctx.fillRect(h === 0 ? -12 : -6.5, -29, h === 0 ? 24 : 13, 58)
          ctx.restore()
        } else {
          const label = params.indexStyle === 'roman' ? romans[h] : String(h === 0 ? 12 : h)
          ctx.save()
          ctx.fillStyle = params.lumeMode ? lumeColor : inkColor
          if (params.lumeMode) {
            ctx.shadowColor = '#7CC4FA'
            ctx.shadowBlur = 14
          }
          ctx.font = `700 ${Math.round(size * 0.07)}px ${resolveFontFamily(params.indexStyle === 'roman' ? 'serif' : 'sans')}`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(label, cx + Math.cos(a) * rPos, cy + Math.sin(a) * rPos)
          ctx.restore()
        }
      }
    }
  }

  // 3. 3 o'clock Date Window Frame & Numeral
  if (params.showDateWindow) {
    const dx = cx + size * (params.shape === 'round' ? 0.255 : 0.265)
    const dy = cy
    const dw = size * 0.098
    const dh = size * 0.076
    ctx.fillStyle = '#F8FAFC'
    ctx.fillRect(dx - dw / 2, dy - dh / 2, dw, dh)
    ctx.strokeStyle = '#C8A96A'
    ctx.lineWidth = 5
    ctx.strokeRect(dx - dw / 2, dy - dh / 2, dw, dh)
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'
    ctx.lineWidth = 2
    ctx.strokeRect(dx - dw / 2 + 2.5, dy - dh / 2 + 2.5, dw - 5, dh - 5)
    ctx.fillStyle = '#181A1F'
    ctx.font = `700 ${Math.round(size * 0.046)}px ${resolveFontFamily('sans')}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('28', dx, dy + 1)
  }

  // 4. Custom Logo PNG with Optional Foil Tint Override
  if (params.logoImage && params.logoImage.complete && params.logoImage.naturalWidth > 0) {
    const { x, y, scale, rotation, opacity, tint } = params.logoTransform
    const targetX = cx + (x / 100) * (size * 0.34)
    const targetY = cy + (y / 100) * (size * 0.34)
    const maxDim = size * 0.28 * (scale / 100)
    const aspect = params.logoImage.naturalWidth / params.logoImage.naturalHeight
    const drawW = aspect >= 1 ? maxDim : maxDim * aspect
    const drawH = aspect >= 1 ? maxDim / aspect : maxDim

    const tintHex = FOIL_TINT_HEX[tint]
    let sourceToDraw: CanvasImageSource = params.logoImage

    if (tintHex) {
      const scratch = tintScratchCanvas ?? document.createElement('canvas')
      scratch.width = Math.max(64, Math.round(drawW * 2))
      scratch.height = Math.max(64, Math.round(drawH * 2))
      const sctx = scratch.getContext('2d')
      if (sctx) {
        sctx.clearRect(0, 0, scratch.width, scratch.height)
        sctx.drawImage(params.logoImage, 0, 0, scratch.width, scratch.height)
        sctx.globalCompositeOperation = 'source-in'
        sctx.fillStyle = tintHex
        sctx.fillRect(0, 0, scratch.width, scratch.height)
        sctx.globalCompositeOperation = 'source-over'
        sourceToDraw = scratch
      }
    }

    ctx.save()
    ctx.globalAlpha = Math.max(0.1, Math.min(1, opacity / 100))
    ctx.translate(targetX, targetY)
    ctx.rotate((rotation * Math.PI) / 180)
    ctx.drawImage(sourceToDraw, -drawW / 2, -drawH / 2, drawW, drawH)
    ctx.restore()
  }

  // 5. Custom 2-Line Dial Text (with Arc curvature support)
  const line1 = params.dialText.line1.trim()
  const line2 = params.dialText.line2.trim()
  if (line1 || line2) {
    const textY = cy + (params.dialText.yOffset / 100) * (size * 0.34)
    const fontFamily = resolveFontFamily(params.dialText.font)
    const fontSize = Math.round((params.dialText.size / 32) * (size * 0.036))

    const drawTextLine = (text: string, yPos: number, fSize: number) => {
      if (!text) return
      ctx.save()
      ctx.fillStyle = params.dialText.color || inkColor
      ctx.font = `600 ${fSize}px ${fontFamily}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      const arcVal = params.dialText.arc
      if (Math.abs(arcVal) < 4) {
        ctx.fillText(text, cx, yPos)
      } else {
        const sign = arcVal > 0 ? 1 : -1
        const arcRadius = size * (0.95 - (Math.abs(arcVal) / 100) * 0.68)
        const totalWidth = ctx.measureText(text).width
        const totalAngle = (totalWidth / arcRadius) * sign
        let cursorAngle = -totalAngle / 2
        const centerOriginY = yPos + sign * arcRadius

        for (const ch of text) {
          const cw = ctx.measureText(ch).width
          const stepAngle = (cw / arcRadius) * sign
          const midAngle = cursorAngle + stepAngle / 2
          ctx.save()
          ctx.translate(cx, centerOriginY)
          ctx.rotate(midAngle)
          ctx.translate(0, -sign * arcRadius)
          ctx.fillText(ch, 0, 0)
          ctx.restore()
          cursorAngle += stepAngle
        }
      }
      ctx.restore()
    }

    drawTextLine(line1, textY, fontSize)
    drawTextLine(line2, textY + fontSize * 1.25, Math.round(fontSize * 0.72))
  }

  // 6. Open-Heart 6 o'clock OR Observatory Panoramic Center Cutout
  if (params.isObservatory && params.shape === 'round') {
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.beginPath()
    ctx.arc(cx, cy, size * 0.41, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    ctx.beginPath()
    ctx.arc(cx, cy, size * 0.41, 0, Math.PI * 2)
    ctx.strokeStyle = '#E3C068'
    ctx.lineWidth = 6
    ctx.stroke()
  } else if (params.dialId === 'open_heart_onyx' && params.shape === 'round') {
    const holeX = cx
    const holeY = cy + size * 0.295 // 6 o'clock aligned directly over rotated balance wheel
    const holeR = size * 0.142

    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.beginPath()
    ctx.arc(holeX, holeY, holeR, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Chamfered gold/steel bezel ring around open-heart aperture
    ctx.beginPath()
    ctx.arc(holeX, holeY, holeR, 0, Math.PI * 2)
    ctx.strokeStyle = '#C8A96A'
    ctx.lineWidth = 6
    ctx.stroke()
  }

  // 7. Optional Safe-Zone Alignment Guides (dashed ice-blue)
  if (params.showSafeZones) {
    ctx.save()
    ctx.setLineDash([10, 8])
    ctx.strokeStyle = '#7CC4FA'
    ctx.lineWidth = 2.5

    // Center pinion keep-out zone
    ctx.beginPath()
    ctx.arc(cx, cy, size * 0.085, 0, Math.PI * 2)
    ctx.stroke()

    // Outer index safe boundary
    if (params.shape === 'round') {
      ctx.beginPath()
      ctx.arc(cx, cy, radius * 0.66, 0, Math.PI * 2)
      ctx.stroke()
    } else {
      const halfH = size * 0.28
      const halfW = halfH * Math.min(0.95, Math.max(0.68, params.aspectRatio))
      ctx.strokeRect(cx - halfW, cy - halfH, halfW * 2, halfH * 2)
    }

    // Date aperture safe zone
    if (params.showDateWindow && params.shape === 'round') {
      ctx.strokeStyle = '#F59E0B'
      ctx.strokeRect(cx + size * 0.195, cy - size * 0.055, size * 0.12, size * 0.11)
    }
    ctx.restore()
  }

  ctx.restore()
}

/**
 * Renders any user-defined `CustomExteriorSpec` dial directly onto a normalized 2D canvas.
 * Supports all 10 procedural textures, 6 index styles, 3h/6h date windows, and custom branding.
 */
export function drawCustomExteriorDial(
  ctx: CanvasRenderingContext2D,
  size: number,
  spec: CustomExteriorSpec,
  options: {
    lumeMode: boolean
    logoImage: HTMLImageElement | null
    tintScratchCanvas?: HTMLCanvasElement
  },
): void {
  const cx = size / 2
  const cy = size / 2
  const radius = size * 0.48
  const { dial, indices, branding, case: cSpec } = spec
  const shape: SilhouetteShape = cSpec.shape === 'brancard' ? 'rectangular' : 'round'
  const aspectRatio =
    cSpec.widthMm > 0 && cSpec.lugToLugMm > 0
      ? Math.min(1, Math.max(0.68, cSpec.widthMm / cSpec.lugToLugMm))
      : 0.78
  const lightDial = isLightDial(dial.primaryHex)
  const inkColor = indices.colorHex || (lightDial ? '#181A1F' : '#F2F4F7')
  const lumeColor = options.lumeMode ? indices.lumeHex || '#A7F3D0' : '#F4F7FA'
  const intensity = Math.max(0, Math.min(1, dial.patternIntensity))

  ctx.clearRect(0, 0, size, size)
  ctx.save()

  // 1. Procedural Texture Fill
  if (dial.texture === 'lacquer') {
    const grad = ctx.createRadialGradient(cx, cy - size * 0.06, size * 0.02, cx, cy, size * 0.6)
    grad.addColorStop(0, dial.secondaryHex)
    grad.addColorStop(0.58, dial.primaryHex)
    grad.addColorStop(1, '#0D0E12')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  } else if (dial.texture === 'sunburst') {
    const rad = ((dial.sunburstAngleDeg ?? 0) * Math.PI) / 180
    const grad = ctx.createRadialGradient(cx, cy, size * 0.02, cx, cy, size * 0.62)
    grad.addColorStop(0, dial.secondaryHex)
    grad.addColorStop(0.55, dial.primaryHex)
    grad.addColorStop(1, '#0B121C')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(rad)
    const rayCount = 180
    for (let i = 0; i < rayCount; i += 1) {
      const a = (i / rayCount) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.cos(a) * size * 0.72, Math.sin(a) * size * 0.72)
      ctx.strokeStyle =
        i % 2 === 0
          ? `rgba(255,255,255,${0.03 + intensity * 0.07})`
          : `rgba(0,0,0,${0.02 + intensity * 0.06})`
      ctx.lineWidth = 2.2
      ctx.stroke()
    }
    ctx.restore()
  } else if (dial.texture === 'waves') {
    const grad = ctx.createRadialGradient(cx, cy, size * 0.03, cx, cy, size * 0.62)
    grad.addColorStop(0, dial.secondaryHex)
    grad.addColorStop(0.6, dial.primaryHex)
    grad.addColorStop(1, '#071326')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    ctx.lineWidth = Math.max(2, size * 0.004)
    for (let row = 0; row < 15; row += 1) {
      const yBase = (row / 14) * size
      ctx.beginPath()
      for (let x = 0; x <= size; x += 14) {
        const y =
          yBase +
          Math.sin((x / size) * Math.PI * 6 + (row % 2) * 0.7) * (8 + intensity * 10)
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = `rgba(255,255,255,${0.05 + intensity * 0.12})`
      ctx.stroke()
    }
  } else if (dial.texture === 'waffle') {
    ctx.fillStyle = dial.primaryHex
    ctx.fillRect(0, 0, size, size)
    const step = Math.round(size / 26)
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.fillStyle = dial.secondaryHex
        ctx.globalAlpha = 0.25 + intensity * 0.55
        ctx.fillRect(x + 2, y + 2, step - 6, step - 6)
        ctx.globalAlpha = 1
        ctx.fillStyle = `rgba(255,255,255,${0.06 + intensity * 0.12})`
        ctx.fillRect(x + 2, y + 2, step - 6, 2)
        ctx.fillStyle = `rgba(0,0,0,${0.14 + intensity * 0.2})`
        ctx.fillRect(x + step - 4, y + 2, 2, step - 4)
      }
    }
  } else if (dial.texture === 'guilloche') {
    ctx.fillStyle = dial.primaryHex
    ctx.fillRect(0, 0, size, size)
    const step = Math.round(size / 36)
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.beginPath()
        ctx.moveTo(x + step / 2, y)
        ctx.lineTo(x + step, y + step / 2)
        ctx.lineTo(x + step / 2, y + step)
        ctx.lineTo(x, y + step / 2)
        ctx.closePath()
        ctx.strokeStyle = `rgba(255,255,255,${0.08 + intensity * 0.16})`
        ctx.lineWidth = 1.2
        ctx.stroke()
      }
    }
  } else if (dial.texture === 'frosted_drift') {
    const grad = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.62)
    grad.addColorStop(0, dial.secondaryHex)
    grad.addColorStop(0.65, dial.primaryHex)
    grad.addColorStop(1, dial.primaryHex)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
    const strokes = Math.round(350 + intensity * 400)
    for (let i = 0; i < strokes; i += 1) {
      const rx = ((Math.sin(i * 17.31) * 43758.5453) % 1 + 1) % 1
      const ry = ((Math.sin(i * 53.77) * 28411.17) % 1 + 1) % 1
      const len = 9 + (i % 16)
      const ang = (i % 12) * 0.52
      ctx.beginPath()
      ctx.moveTo(rx * size, ry * size)
      ctx.lineTo(rx * size + Math.cos(ang) * len, ry * size + Math.sin(ang) * len)
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(15,23,42,0.12)'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
  } else if (dial.texture === 'radial_vignette') {
    const grad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.54)
    grad.addColorStop(0, dial.secondaryHex)
    grad.addColorStop(0.55, dial.primaryHex)
    grad.addColorStop(1, '#090B0E')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  } else if (dial.texture === 'panda_subdials') {
    ctx.fillStyle = dial.primaryHex
    ctx.fillRect(0, 0, size, size)
    const subR = size * 0.145
    for (const [sx, sy] of [
      [cx + size * 0.235, cy],
      [cx, cy + size * 0.235],
      [cx - size * 0.235, cy],
    ]) {
      ctx.beginPath()
      ctx.arc(sx, sy, subR, 0, Math.PI * 2)
      ctx.fillStyle = dial.secondaryHex
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = inkColor
      ctx.stroke()
    }
  } else {
    // matte_grain & open_heart base
    const grad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.6)
    grad.addColorStop(0, dial.secondaryHex)
    grad.addColorStop(0.75, dial.primaryHex)
    grad.addColorStop(1, '#0D0F13')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }

  if (options.lumeMode) {
    ctx.fillStyle = 'rgba(6, 10, 18, 0.5)'
    ctx.fillRect(0, 0, size, size)
  }

  // 2. Chapter Track & Indices
  if (dial.showChapterTrack) {
    if (shape === 'rectangular') {
      const halfW = size * 0.42
      const halfH = size * 0.435
      ctx.strokeStyle = inkColor
      ctx.lineWidth = 3
      ctx.strokeRect(cx - halfW * 0.68, cy - halfH * 0.68, halfW * 1.36, halfH * 1.36)
    } else {
      for (let i = 0; i < 60; i += 1) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2
        const isMaj = i % 5 === 0
        const r1 = radius * (isMaj ? 0.89 : 0.925)
        const r2 = radius * 0.975
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2)
        ctx.strokeStyle = isMaj ? inkColor : `${inkColor}99`
        ctx.lineWidth = isMaj ? 4 : 2
        ctx.stroke()
      }
    }
  }

  if (indices.style !== 'sterile') {
    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    if (indices.style === 'sector') {
      ctx.beginPath()
      ctx.arc(cx, cy, radius * 0.66, 0, Math.PI * 2)
      ctx.strokeStyle = inkColor
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(cx - radius * 0.9, cy)
      ctx.lineTo(cx + radius * 0.9, cy)
      ctx.moveTo(cx, cy - radius * 0.9)
      ctx.lineTo(cx, cy + radius * 0.9)
      ctx.strokeStyle = `${inkColor}66`
      ctx.lineWidth = 2
      ctx.stroke()
    }

    for (let h = 0; h < 12; h += 1) {
      if (indices.dateWindow === '3h' && h === 3) continue
      if (indices.dateWindow === '6h' && h === 6) continue
      if (dial.texture === 'open_heart' && h === 6) continue

      const a = (h / 12) * Math.PI * 2 - Math.PI / 2
      let px = cx + Math.cos(a) * radius * 0.77
      let py = cy + Math.sin(a) * radius * 0.77
      if (shape === 'rectangular') {
        const halfH = size * 0.435
        const halfW = size * 0.42
        const cos = Math.cos(a)
        const sin = Math.sin(a)
        const sR = Math.min(
          halfW / Math.max(0.001, Math.abs(cos)),
          halfH / Math.max(0.001, Math.abs(sin)),
        )
        px = cx + cos * sR * 0.86
        py = cy + sin * sR * 0.86
      }

      const scale = Math.max(0.7, Math.min(1.3, indices.scale))
      if (indices.style === 'dive_dot') {
        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(a + Math.PI / 2)
        ctx.fillStyle = options.lumeMode || indices.lumeEnabled ? lumeColor : inkColor
        ctx.strokeStyle = inkColor
        ctx.lineWidth = 4
        if (h === 0) {
          ctx.beginPath()
          ctx.moveTo(0, -28 * scale)
          ctx.lineTo(22 * scale, 20 * scale)
          ctx.lineTo(-22 * scale, 20 * scale)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        } else if (h === 3 || h === 6 || h === 9) {
          ctx.fillRect(-10 * scale, -26 * scale, 20 * scale, 52 * scale)
          ctx.strokeRect(-10 * scale, -26 * scale, 20 * scale, 52 * scale)
        } else {
          ctx.beginPath()
          ctx.arc(0, 0, 18 * scale, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
        }
        ctx.restore()
      } else if (indices.style === 'baton' || indices.style === 'sector') {
        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(a + Math.PI / 2)
        ctx.fillStyle = inkColor
        const bw = (h === 0 ? 32 : 20) * scale
        const bh = 66 * scale
        ctx.fillRect(-bw / 2, -bh / 2, bw, bh)
        if (indices.lumeEnabled) {
          ctx.fillStyle = lumeColor
          ctx.fillRect(-bw * 0.3, -bh * 0.4, bw * 0.6, bh * 0.8)
        }
        ctx.restore()
      } else {
        const label = indices.style === 'roman' ? romans[h] : String(h === 0 ? 12 : h)
        ctx.save()
        ctx.translate(px, py)
        if (shape === 'rectangular') ctx.scale(1 / aspectRatio, 1)
        if (indices.style === 'roman' && shape === 'rectangular') ctx.rotate(a + Math.PI / 2)
        ctx.fillStyle = options.lumeMode && indices.lumeEnabled ? lumeColor : inkColor
        ctx.font = `700 ${Math.round(size * 0.066 * scale)}px ${resolveFontFamily(indices.style === 'roman' ? 'serif' : 'sans')}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(label, 0, 0)
        ctx.restore()
      }
    }
  }

  // 3. Date Window (3h or 6h)
  if (indices.dateWindow !== 'none') {
    const dx = indices.dateWindow === '3h' ? cx + size * 0.26 : cx
    const dy = indices.dateWindow === '6h' ? cy + size * 0.265 : cy
    const dw = size * 0.095
    const dh = size * 0.075
    ctx.fillStyle = '#F8FAFC'
    ctx.fillRect(dx - dw / 2, dy - dh / 2, dw, dh)
    ctx.strokeStyle = spec.case.accentMetalHex || '#C8A96A'
    ctx.lineWidth = 4.5
    ctx.strokeRect(dx - dw / 2, dy - dh / 2, dw, dh)
    ctx.fillStyle = '#181A1F'
    ctx.font = `700 ${Math.round(size * 0.044)}px ${resolveFontFamily('sans')}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('28', dx, dy + 1)
  }

  // 4. Uploaded PNG Logo
  if (options.logoImage && options.logoImage.complete && options.logoImage.naturalWidth > 0) {
    const maxDim = size * 0.19 * Math.max(0.6, Math.min(1.6, branding.size))
    const aspect = options.logoImage.naturalWidth / options.logoImage.naturalHeight
    const drawW = aspect >= 1 ? maxDim : maxDim * aspect
    const drawH = aspect >= 1 ? maxDim / aspect : maxDim
    const targetY = cy + (branding.yOffset / 100) * (size * 0.34) - size * 0.08
    ctx.save()
    ctx.drawImage(options.logoImage, cx - drawW / 2, targetY - drawH / 2, drawW, drawH)
    ctx.restore()
  }

  // 5. Branding Text (with optional curved arc)
  const l1 = branding.line1.trim()
  const l2 = branding.line2.trim()
  if (l1 || l2) {
    const textY = cy + (branding.yOffset / 100) * (size * 0.34)
    const fFamily = resolveFontFamily(branding.font)
    const baseSize = Math.round(size * 0.036 * Math.max(0.6, Math.min(1.6, branding.size)))
    const drawLine = (text: string, yPos: number, fSize: number) => {
      if (!text) return
      ctx.save()
      ctx.fillStyle = branding.colorHex || inkColor
      ctx.font = `600 ${fSize}px ${fFamily}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (Math.abs(branding.arc) < 4) {
        ctx.fillText(text, cx, yPos)
      } else {
        const sign = branding.arc > 0 ? 1 : -1
        const arcR = size * (0.95 - (Math.abs(branding.arc) / 100) * 0.68)
        const totalAngle = (ctx.measureText(text).width / arcR) * sign
        let cursor = -totalAngle / 2
        const originY = yPos + sign * arcR
        for (const ch of text) {
          const stepA = (ctx.measureText(ch).width / arcR) * sign
          ctx.save()
          ctx.translate(cx, originY)
          ctx.rotate(cursor + stepA / 2)
          ctx.translate(0, -sign * arcR)
          ctx.fillText(ch, 0, 0)
          ctx.restore()
          cursor += stepA
        }
      }
      ctx.restore()
    }
    drawLine(l1, textY, baseSize)
    drawLine(l2, textY + baseSize * 1.25, Math.round(baseSize * 0.72))
  }

  // 6. Open-Heart 6h Cutout
  if (dial.texture === 'open_heart' && shape === 'round') {
    const hx = cx
    const hy = cy + size * 0.295
    const hr = size * 0.14
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.beginPath()
    ctx.arc(hx, hy, hr, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.beginPath()
    ctx.arc(hx, hy, hr, 0, Math.PI * 2)
    ctx.strokeStyle = spec.case.accentMetalHex || '#C8A96A'
    ctx.lineWidth = 6
    ctx.stroke()
  }

  ctx.restore()
}

/**
 * Pooled Three.js CanvasTexture manager preventing WebGL texture leaks
 * and coalescing rapid slider updates to at most once per animation frame.
 */
export class DialTexturePool {
  public readonly canvas: HTMLCanvasElement
  public readonly scratchCanvas: HTMLCanvasElement
  public readonly texture: THREE.CanvasTexture
  private ctx: CanvasRenderingContext2D | null
  private rafId: number | null = null
  private pendingDraw: (() => void) | null = null

  constructor(size = 1024) {
    this.canvas = document.createElement('canvas')
    this.canvas.width = size
    this.canvas.height = size
    this.scratchCanvas = document.createElement('canvas')
    this.ctx = this.canvas.getContext('2d')

    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.texture.wrapS = THREE.ClampToEdgeWrapping
    this.texture.wrapT = THREE.ClampToEdgeWrapping
    this.texture.anisotropy = size >= 1024 ? 8 : 4
    this.texture.needsUpdate = true
  }

  public resize(size: number): void {
    if (this.canvas.width === size && this.canvas.height === size) return
    this.canvas.width = size
    this.canvas.height = size
    this.texture.anisotropy = size >= 1024 ? 8 : 4
    this.texture.needsUpdate = true
  }

  private scheduleFlush(): void {
    if (typeof window === 'undefined' || this.rafId !== null) return
    this.rafId = window.requestAnimationFrame(() => {
      this.rafId = null
      const fn = this.pendingDraw
      this.pendingDraw = null
      if (fn) {
        fn()
        this.texture.needsUpdate = true
      }
    })
  }

  public updateSync(params: DialRenderParams): void {
    if (!this.ctx) return
    drawDialToCanvas(this.ctx, this.canvas.width, params, this.scratchCanvas)
    this.texture.needsUpdate = true
  }

  public update(params: DialRenderParams): void {
    if (!this.ctx) return
    this.pendingDraw = () => {
      if (!this.ctx) return
      drawDialToCanvas(this.ctx, this.canvas.width, params, this.scratchCanvas)
    }
    this.scheduleFlush()
  }

  public updateExterior(
    spec: CustomExteriorSpec,
    options: { lumeMode: boolean; logoImage: HTMLImageElement | null },
    sync = false,
  ): void {
    if (!this.ctx) return
    if (sync) {
      drawCustomExteriorDial(this.ctx, this.canvas.width, spec, {
        ...options,
        tintScratchCanvas: this.scratchCanvas,
      })
      this.texture.needsUpdate = true
      return
    }
    this.pendingDraw = () => {
      if (!this.ctx) return
      drawCustomExteriorDial(this.ctx, this.canvas.width, spec, {
        ...options,
        tintScratchCanvas: this.scratchCanvas,
      })
    }
    this.scheduleFlush()
  }

  public dispose(): void {
    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.pendingDraw = null
    this.texture.dispose()
  }
}
