/**
 * Shared procedural CanvasTextures for CalibreBench 3D horology surfaces:
 * - Circular Perlage graining (mainplate recess)
 * - Côtes de Genève / Geneva stripes (train bridge, balance cock, rotor)
 * - Swiss Atelier Bench Mat (concentric mm sizing rings, crosshair ticks, title)
 */

import * as THREE from 'three'
import type { ThemeMode } from '../store/watchStore'

export function createPerlageTexture(theme: ThemeMode, isRealistic: boolean): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    ctx.fillStyle = isRealistic ? '#C2C8D0' : theme === 'dark' ? '#707680' : '#9CA3AF'
    ctx.fillRect(0, 0, size, size)

    const ringsX = 12
    const step = size / ringsX
    const r = step * 0.68

    for (let row = -1; row <= ringsX + 1; row += 1) {
      const offset = row % 2 === 0 ? 0 : step * 0.5
      for (let col = -1; col <= ringsX + 1; col += 1) {
        const cx = col * step + offset
        const cy = row * (step * 0.85)
        const grad = ctx.createRadialGradient(cx - r * 0.18, cy - r * 0.18, 2, cx, cy, r)
        grad.addColorStop(0, isRealistic ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.10)')
        grad.addColorStop(0.55, 'rgba(255,255,255,0.0)')
        grad.addColorStop(1, isRealistic ? 'rgba(20,24,30,0.22)' : 'rgba(0,0,0,0.08)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = isRealistic ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.05)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(1.5, 1.5)
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function createGenevaStripesTexture(
  theme: ThemeMode,
  isRealistic: boolean,
): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    ctx.fillStyle = isRealistic ? '#CBD1D9' : theme === 'dark' ? '#7E848E' : '#9AA0AA'
    ctx.fillRect(0, 0, size, size)

    const bandCount = 8
    const bandW = size / bandCount
    for (let i = 0; i < bandCount; i += 1) {
      const x = i * bandW
      const grad = ctx.createLinearGradient(x, 0, x + bandW, 0)
      const hi = isRealistic ? 'rgba(255,255,255,0.26)' : 'rgba(255,255,255,0.10)'
      const mid = 'rgba(255,255,255,0.0)'
      const lo = isRealistic ? 'rgba(18,22,28,0.22)' : 'rgba(0,0,0,0.08)'
      grad.addColorStop(0, lo)
      grad.addColorStop(0.28, hi)
      grad.addColorStop(0.62, mid)
      grad.addColorStop(1, lo)
      ctx.fillStyle = grad
      ctx.fillRect(x, 0, bandW, size)

      // Subtle diagonal brush lines inside each stripe
      ctx.strokeStyle = isRealistic ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)'
      ctx.lineWidth = 1
      for (let y = -size; y < size * 2; y += 6) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + bandW, y + bandW * 0.45)
        ctx.stroke()
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(0.06, 0.06)
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function createAtelierMatTexture(theme: ThemeMode): THREE.CanvasTexture {
  const size = 1024
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const dark = theme === 'dark'
    const bg = dark ? '#16201D' : '#F2F4F7'
    const grid = dark ? 'rgba(124, 196, 250, 0.06)' : 'rgba(37, 99, 235, 0.08)'
    const ring = dark ? 'rgba(200, 169, 106, 0.24)' : 'rgba(154, 123, 62, 0.28)'
    const labelColor = dark ? 'rgba(200, 169, 106, 0.55)' : 'rgba(68, 76, 92, 0.65)'

    ctx.fillStyle = bg
    ctx.fillRect(0, 0, size, size)

    // Subtle workbench vignette
    const vg = ctx.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size * 0.55)
    vg.addColorStop(0, dark ? 'rgba(38, 56, 48, 0.35)' : 'rgba(255, 255, 255, 0.55)')
    vg.addColorStop(1, dark ? 'rgba(12, 16, 15, 0.7)' : 'rgba(218, 224, 232, 0.5)')
    ctx.fillStyle = vg
    ctx.fillRect(0, 0, size, size)

    // Fine 5 mm technical grid (canvas covers ~90x90 mm mat)
    const mmToPx = size / 90
    ctx.strokeStyle = grid
    ctx.lineWidth = 1
    for (let mm = -45; mm <= 45; mm += 5) {
      const p = size / 2 + mm * mmToPx
      ctx.beginPath()
      ctx.moveTo(p, 0)
      ctx.lineTo(p, size)
      ctx.stroke()

      ctx.beginPath()
      ctx.moveTo(0, p)
      ctx.lineTo(size, p)
      ctx.stroke()
    }

    // Center crosshair ticks
    ctx.strokeStyle = dark ? 'rgba(124, 196, 250, 0.22)' : 'rgba(37, 99, 235, 0.25)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(size * 0.08, size / 2)
    ctx.lineTo(size * 0.92, size / 2)
    ctx.moveTo(size / 2, size * 0.08)
    ctx.lineTo(size / 2, size * 0.92)
    ctx.stroke()

    // Concentric 20 / 30 / 40 mm reference sizing rings
    const cx = size / 2
    const cy = size / 2
    ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    for (const diaMm of [20, 30, 40, 50]) {
      const rPx = (diaMm / 2) * mmToPx
      ctx.strokeStyle = ring
      ctx.lineWidth = diaMm === 40 ? 2 : 1.3
      ctx.setLineDash(diaMm === 30 ? [8, 6] : [])
      ctx.beginPath()
      ctx.arc(cx, cy, rPx, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])

      ctx.fillStyle = labelColor
      ctx.fillText(`${diaMm} mm`, cx + rPx * 0.72, cy + rPx * 0.72)
    }

    // Subtle atelier corner mark
    ctx.fillStyle = labelColor
    ctx.font = '700 20px Inter, -apple-system, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('CALIBREBENCH ATELIER · METRIC BENCH MAT', size * 0.06, size * 0.94)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
