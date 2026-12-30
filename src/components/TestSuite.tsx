/**
 * CalibreBench — Phase 4: Test Lab (Timegrapher, 48h Power Reserve, 1:1 Wrist Fit & Certificate).
 *
 * All four sub-views share the unified Zustand store (`src/store/watchStore.ts`),
 * link back to Build diagnostics & Design parts, handle both mechanical (CB-216/28.8k)
 * and CB-Q02 Slim Rectangular Quartz seamlessly, and honor Dark & Light workbench themes.
 */

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import {
  Activity,
  Award,
  BatteryCharging,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  CreditCard,
  Download,
  Info,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Save,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
  Watch,
  Wrench,
  X,
} from 'lucide-react'
import { getAssemblyStepsForCaliber } from '../data/assemblySteps'
import { findCaliber, formatJewels } from '../data/calibers'
import {
  CASE_CATALOG,
  findBezel,
  findCase,
  findCaseFinish,
  findChapterRing,
  findDial,
  findHandShape,
  findMovement,
  findStrap,
} from '../data/partsCatalog'
import { evaluateDesignCompatibility } from '../engine/compatibility'
import type { BeatRateVph } from '../engine/kinematics'
import {
  ALL_POSITIONS,
  computePositionTelemetry,
  POSITION_META,
  simulate48Hours,
  type ActivityKind,
  type ActivityPresetId,
  type PositionTelemetry,
  type TestSubTab,
  type WristSkinTone,
} from '../engine/timegrapher'
import {
  exportCertificatePng,
  renderWatchTopDown2D,
} from '../engine/watchRender2D'
import {
  deriveFaultAdjustedBaseline,
  useWatchStore,
} from '../store/watchStore'
import { InfoTip } from './InfoTip'

const SUB_TABS: Array<{ id: TestSubTab; label: string; icon: typeof Activity }> = [
  { id: 'timegrapher', label: 'Timegrapher', icon: Activity },
  { id: 'power_reserve', label: 'Wear & Reserve', icon: BatteryCharging },
  { id: 'wrist_fit', label: '1:1 Wrist Fit', icon: Ruler },
  { id: 'certificate', label: 'Certificate & Export', icon: Award },
]

const SKIN_TONE_PALETTES: Array<{
  id: WristSkinTone
  label: string
  base: string
  shadow: string
  highlight: string
}> = [
  { id: 'fair', label: 'Fair', base: '#F2CEB8', shadow: '#D2A68C', highlight: '#FADFCC' },
  { id: 'light', label: 'Light', base: '#E4B89A', shadow: '#C08F6E', highlight: '#F0CCB2' },
  { id: 'medium', label: 'Medium', base: '#C9956E', shadow: '#A16E4A', highlight: '#D8AA86' },
  { id: 'tan', label: 'Tan', base: '#A6724C', shadow: '#7D5131', highlight: '#B9855F' },
  { id: 'deep', label: 'Deep', base: '#6F4831', shadow: '#4B2E1E', highlight: '#855A40' },
]

const DISPLAY_PPI_PRESETS: Array<{ label: string; pxPerMm: number }> = [
  { label: 'Standard CSS (~96 PPI)', pxPerMm: 3.78 },
  { label: 'MacBook 14" (~113 PPI)', pxPerMm: 4.45 },
  { label: '15.6" 1080p (~141 PPI)', pxPerMm: 5.56 },
  { label: '24" Desktop (~92 PPI)', pxPerMm: 3.62 },
  { label: 'Mobile (~157 PPI)', pxPerMm: 6.2 },
]

const ACTIVITY_META: Record<
  ActivityKind,
  { label: string; color: string; bgAlpha: string; chargeText: string }
> = {
  sleep: { label: 'Sleep / Off', color: '#64748B', bgAlpha: 'rgba(100,116,139,0.14)', chargeText: '0%/h' },
  desk: { label: 'Desk', color: '#7CC4FA', bgAlpha: 'rgba(124,196,250,0.14)', chargeText: '~+1.8%/h' },
  walk: { label: 'Walk', color: '#C8A96A', bgAlpha: 'rgba(200,169,106,0.16)', chargeText: '~+5.8%/h' },
  active: { label: 'Active', color: '#10B981', bgAlpha: 'rgba(16,185,129,0.16)', chargeText: '~+9.5%/h' },
}

const COMPARE_CASE_OPTIONS = [
  { id: '', label: 'None (Current Only)' },
  ...CASE_CATALOG.map((c) => ({
    id: c.id,
    label:
      c.shape === 'round'
        ? `${c.name} (Ø ${c.diameterMm} · L2L ${c.lugToLugMm})`
        : `${c.name} (L2L ${c.lugToLugMm})`,
  })),
]

function rateToneClass(
  rate: number,
  isQuartz: boolean,
  tol: { min: number; max: number } = { min: -20, max: 40 },
): string {
  if (isQuartz) return 'text-[#10B981]'
  if (rate >= tol.min && rate <= tol.max) {
    return Math.abs(rate) <= 6 ? 'text-[#10B981]' : 'text-amber-400'
  }
  return 'text-[#E75B55]'
}

function beatErrorToneClass(be: number, isQuartz: boolean): string {
  if (isQuartz) return 'text-[#10B981]'
  if (be <= 0.4) return 'text-[#10B981]'
  if (be <= 0.9) return 'text-amber-400'
  return 'text-[#E75B55]'
}

function amplitudeToneClass(amp: number, isQuartz: boolean, isStopped: boolean): string {
  if (isQuartz) return 'text-[var(--wl-accent-tech)]'
  if (isStopped || amp < 220) return 'text-[#E75B55]'
  if (amp < 260) return 'text-amber-400'
  return 'text-[#10B981]'
}

function getFitVerdictInfo(ratioPct: number): {
  title: string
  detail: string
  toneClass: string
} {
  if (ratioPct < 68) {
    return {
      title: 'Classic Dress / Vintage Proportion',
      detail: 'Substantial skin border frames the lugs cleanly under shirt cuffs.',
      toneClass: 'text-[#7CC4FA]',
    }
  }
  if (ratioPct <= 85) {
    return {
      title: 'Balanced Daily Fit',
      detail: 'Ideal lug-to-wrist coverage with comfortable strap wrap and zero overhang.',
      toneClass: 'text-[#10B981]',
    }
  }
  if (ratioPct <= 94) {
    return {
      title: 'Bold / Sporty Wrist Presence',
      detail: 'Fills most of the top wrist span cleanly with strong modern presence.',
      toneClass: 'text-amber-400',
    }
  }
  return {
    title: 'Likely Lug Overhang — Consider Smaller Case',
    detail: 'Lug-to-lug span reaches/exceeds top wrist width; strap may flare straight down.',
    toneClass: 'text-[#E75B55]',
  }
}

/**
 * Phosphor-style scrolling Timegrapher Oscilloscope Canvas.
 */
function TimegrapherScopeCanvas({
  telemetry,
  windowSec,
}: {
  telemetry: PositionTelemetry
  windowSec: 10 | 30 | 60
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const samplesRef = useRef<
    Array<{ xFrac: number; yTick: number; yTock: number; jitter: number }>
  >([])
  const latestTelemetryRef = useRef(telemetry)
  latestTelemetryRef.current = telemetry

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0

    // Seed clean initial horizontal trace history so scope is never empty on load
    if (samplesRef.current.length === 0) {
      for (let i = 0; i < 110; i += 1) {
        samplesRef.current.push({
          xFrac: i / 110,
          yTick: 0,
          yTock: 0,
          jitter: (Math.sin(i * 1.7) * 0.5) * telemetry.jitterMs,
        })
      }
    }

    const render = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000)
      lastTime = now
      const t = latestTelemetryRef.current

      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      if (
        canvas.width !== Math.round(rect.width * dpr) ||
        canvas.height !== Math.round(rect.height * dpr)
      ) {
        canvas.width = Math.max(1, Math.round(rect.width * dpr))
        canvas.height = Math.max(1, Math.round(rect.height * dpr))
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const w = rect.width
      const h = rect.height
      const speedPxPerSec = w / Math.max(6, windowSec * 0.45)

      accumulator += dt
      const sampleStepSec =
        t.isQuartz || t.isMecaQuartz || t.isSpringDrive
          ? 0.05
          : 1 / (t.beatRateVph === 28800 ? 8 : t.beatRateVph === 25200 ? 7 : 6)
      while (accumulator >= sampleStepSec) {
        accumulator -= sampleStepSec
        const shiftFrac = (speedPxPerSec * sampleStepSec) / Math.max(120, w)
        for (const pt of samplesRef.current) {
          pt.xFrac -= shiftFrac
        }
        while (samplesRef.current.length > 0 && samplesRef.current[0].xFrac < -0.05) {
          samplesRef.current.shift()
        }

        const jitter = (Math.random() * 2 - 1) * t.jitterMs
        samplesRef.current.push({
          xFrac: 0.96,
          yTick: t.beatErrorMs * 0.5,
          yTock: -t.beatErrorMs * 0.5,
          jitter,
        })
      }

      ctx.save()
      ctx.scale(dpr, dpr)

      // Dark phosphor background even in Light mode for authentic optical contrast
      ctx.fillStyle = '#0D1117'
      ctx.fillRect(0, 0, w, h)

      // Crisp oscilloscope grid
      ctx.strokeStyle = '#1F2937'
      ctx.lineWidth = 1
      const cols = 8
      const rows = 4
      for (let c = 1; c < cols; c += 1) {
        const x = (c / cols) * w
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      for (let r = 1; r < rows; r += 1) {
        const y = (r / rows) * h
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }

      // Zero rate centerline
      ctx.setLineDash([6, 6])
      ctx.strokeStyle = 'rgba(148, 155, 168, 0.35)'
      ctx.beginPath()
      ctx.moveTo(0, h / 2)
      ctx.lineTo(w, h / 2)
      ctx.stroke()
      ctx.setLineDash([])

      if (t.isSpringDrive) {
        // Triple-Mode EM Regulator 0 dB Silent Continuous Electromagnetic Brake Waveform
        const phase = useWatchStore.getState().phase
        ctx.strokeStyle = '#38BDF8'
        ctx.lineWidth = 2.4
        ctx.beginPath()
        for (let px = 0; px <= w; px += 2) {
          const timeAtPx = phase - ((w - px) / w) * 2.5
          const env = Math.sin(timeAtPx * Math.PI * 16) * (h * 0.14)
          const carrier = Math.sin(timeAtPx * Math.PI * 48) * 3.5
          const py = h * 0.5 + env + carrier
          if (px === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.stroke()
        ctx.fillStyle = '#38BDF8'
        ctx.font = '600 11px ui-monospace, monospace'
        ctx.textAlign = 'center'
        ctx.fillText(
          `EM-REGULATOR 0 dB SILENT GLIDE · ${t.glideWheelRpm.toFixed(0)} RPM GLIDE WHEEL · ~${t.inducedPowerNw} nW`,
          w / 2,
          26,
        )
      } else if (t.isMecaQuartz) {
        // CB-HC5 Hybrid Chrono: 1 Hz bottom trace + 5 bps chrono overlay + hammer snap spike
        const storeNow = useWatchStore.getState()
        const phase = storeNow.phase
        const chronoRunningNow = storeNow.chronoRunning
        const chronoSecNow = storeNow.chronoElapsedSeconds
        const resetAge = storeNow.chronoResetAtMs
          ? (Date.now() - storeNow.chronoResetAtMs) / 1000
          : 99

        ctx.strokeStyle = '#34D399'
        ctx.lineWidth = 2
        ctx.beginPath()
        for (let px = 0; px <= w; px += 2) {
          const secTime = phase - ((w - px) / w) * 5.0
          const frac = secTime - Math.floor(secTime)
          let ampY = 0
          if (frac < 0.04) ampY = -h * 0.2 * (1 - frac / 0.04)
          else if (frac < 0.08) ampY = h * 0.09 * (1 - (frac - 0.04) / 0.04)
          const py = h * 0.7 + ampY
          if (px === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.stroke()

        // Top 5-bps Chrono channel (or hammer reset snap spike)
        ctx.strokeStyle = resetAge < 0.6 ? '#F06449' : chronoRunningNow ? '#E2BE72' : '#475569'
        ctx.lineWidth = 2
        ctx.beginPath()
        for (let px = 0; px <= w; px += 2) {
          let ampY = 0
          if (resetAge < 0.6) {
            const centerPx = w * 0.75
            if (Math.abs(px - centerPx) < 12) ampY = -h * 0.26 * (1 - Math.abs(px - centerPx) / 12)
          } else if (chronoRunningNow) {
            const stepTime = (chronoSecNow - ((w - px) / w) * 5.0) * 5
            const frac = stepTime - Math.floor(stepTime)
            if (frac < 0.14) ampY = -h * 0.18 * (1 - frac / 0.14)
          }
          const py = h * 0.28 + ampY
          if (px === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.stroke()

        ctx.fillStyle = resetAge < 0.6 ? '#F06449' : '#E2BE72'
        ctx.font = '600 10px ui-monospace, monospace'
        ctx.textAlign = 'left'
        ctx.fillText(
          resetAge < 0.6
            ? 'CHRONO CH2: <0.02s MECHANICAL HEART-CAM SNAP!'
            : chronoRunningNow
              ? 'CHRONO CH2: 5 bps (1/5-sec Stepper Active)'
              : 'CHRONO CH2: STANDBY (Click 2h Start)',
          72,
          20,
        )
        ctx.fillStyle = '#34D399'
        ctx.fillText('TIME CH1: 1 Hz Stepper Quartz Pulse', 72, h - 22)
      } else if (t.isQuartz) {
        // Crisp 1 Hz Quartz Pulse Oscilloscope
        const phase = useWatchStore.getState().phase
        ctx.strokeStyle = '#34D399'
        ctx.lineWidth = 2
        ctx.beginPath()
        for (let px = 0; px <= w; px += 2) {
          const secTime = phase - ((w - px) / w) * 6.0
          const frac = secTime - Math.floor(secTime)
          let ampY = 0
          if (frac < 0.04) ampY = -h * 0.32 * (1 - frac / 0.04)
          else if (frac < 0.08) ampY = h * 0.14 * (1 - (frac - 0.04) / 0.04)
          const py = h * 0.52 + ampY
          if (px === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.stroke()
      } else if (t.isStopped) {
        ctx.fillStyle = '#E75B55'
        ctx.font = '600 13px ui-monospace, monospace'
        ctx.textAlign = 'center'
        ctx.fillText('NO ACOUSTIC SIGNAL — MAINSPRING STOPPED OR BLOCKED', w / 2, h / 2 - 12)
      } else {
        // Diagonal Timegrapher Dot-Trace centered cleanly at 0 s/d (h / 2)
        // +s/d plots above/sloping upward from center; -s/d plots below/sloping downward (clamped ±45 s/d)
        const clampedRate = Math.max(-45, Math.min(45, t.rateSecPerDay))
        const baseCenterY = h / 2 - (clampedRate / 45) * (h * 0.36)
        const slopeDy = -(clampedRate / 45) * (h * 0.14)
        const msToPx = 18
        const singleAligned = t.beatErrorMs <= 0.15

        for (let i = 0; i < samplesRef.current.length; i += 1) {
          const pt = samplesRef.current[i]
          const px = pt.xFrac * w
          const yCenter = Math.max(
            12,
            Math.min(h - 12, baseCenterY + (pt.xFrac - 0.5) * slopeDy),
          )
          const spread = (t.beatErrorMs * msToPx) / 2
          const jitterPx = pt.jitter * 14

          // Tick stream
          ctx.fillStyle = singleAligned ? '#34D399' : '#7CC4FA'
          ctx.fillRect(px - 1.5, yCenter - spread + jitterPx - 1.5, 3, 3)

          // Tock stream
          ctx.fillStyle = singleAligned ? '#34D399' : '#E2BE72'
          ctx.fillRect(px + 1.5, yCenter + spread + jitterPx - 1.5, 3, 3)
        }
      }

      // Corner scale labels
      ctx.fillStyle = 'rgba(148, 155, 168, 0.72)'
      ctx.font = '500 10px ui-monospace, monospace'
      ctx.textAlign = 'left'
      ctx.fillText(`+45 s/d`, 8, 14)
      ctx.fillText(`0 s/d`, 8, h / 2 - 5)
      ctx.fillText(`-45 s/d`, 8, h - 7)
      ctx.textAlign = 'right'
      ctx.fillText(
        `${windowSec}s sweep · ${
          t.isSpringDrive
            ? '0 dB 8 rps'
            : t.isMecaQuartz
              ? '1 Hz + 5 bps'
              : t.isQuartz
                ? '1 Hz Quartz'
                : `${t.beatRateVph.toLocaleString()} vph`
        }`,
        w - 8,
        14,
      )

      ctx.restore()
      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)
    return () => window.cancelAnimationFrame(rafId)
  }, [windowSec])

  return (
    <canvas
      ref={canvasRef}
      className="h-56 w-full rounded-lg border border-[#2A2F38] bg-[#0D1117] sm:h-64"
    />
  )
}

/**
 * Miniature interactive Balance Cock & Regulator Arm SVG synced to sliders.
 */
function BalanceRegulatorSvg({
  regulatorOffsetSecPerDay,
  studOffsetMs,
  disabled,
}: {
  regulatorOffsetSecPerDay: number
  studOffsetMs: number
  disabled: boolean
}) {
  // Rotating the balance-cock index regulator toward + advances rate (+s/d)
  const regAngleDeg = -regulatorOffsetSecPerDay * 0.75
  const studAngleDeg = studOffsetMs * 14

  return (
    <svg
      viewBox="0 0 240 130"
      className={`h-28 w-full rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] ${
        disabled ? 'opacity-45' : ''
      }`}
    >
      {/* Balance wheel rim outline */}
      <circle cx="120" cy="68" r="46" fill="none" stroke="#C8A96A" strokeWidth="2.2" opacity="0.45" />
      <circle cx="120" cy="68" r="24" fill="none" stroke="#7CC4FA" strokeWidth="1" strokeDasharray="3 3" opacity="0.55" />

      {/* +/- Scale Arc */}
      <text x="58" y="25" fill="#E75B55" fontSize="11" fontWeight="700">-</text>
      <text x="174" y="25" fill="#10B981" fontSize="11" fontWeight="700">+</text>
      <path d="M 74 28 A 56 56 0 0 1 166 28" fill="none" stroke="#949BA8" strokeWidth="1.4" strokeDasharray="2 4" />

      {/* Balance Cock bridge silhouette */}
      <path
        d="M 15 56 Q 62 42 110 52 A 16 16 0 1 1 110 84 Q 62 92 15 78 Z"
        fill="rgba(148,155,168,0.22)"
        stroke="#949BA8"
        strokeWidth="1.4"
      />

      {/* Beat Error Stud Carrier */}
      <g transform={`translate(120, 68) rotate(${studAngleDeg})`}>
        <rect x="-4" y="-56" width="8" height="24" rx="2" fill="#E2BE72" opacity="0.9" />
        <circle cx="0" cy="-48" r="3" fill="#121417" />
      </g>

      {/* Rate Regulator Pointer Arm (+ / -) */}
      <g transform={`translate(120, 68) rotate(${regAngleDeg})`}>
        <polygon points="-3,-16 3,-16 1.5,-54 -1.5,-54" fill="#7CC4FA" />
        <circle cx="0" cy="-24" r="4" fill="#1E293B" stroke="#7CC4FA" strokeWidth="1.2" />
      </g>

      {/* Spring-Jewel Shock Mount Synthetic Ruby Cap Jewel */}
      <circle cx="120" cy="68" r="8" fill="#DA8C9C" stroke="#E2BE72" strokeWidth="1.6" />
      <circle cx="120" cy="68" r="3" fill="#FCE7F3" opacity="0.7" />
    </svg>
  )
}

export function TestSuite() {
  const [copiedSummary, setCopiedSummary] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [calibratorOpen, setCalibratorOpen] = useState(false)
  const [loadedLogoImg, setLoadedLogoImg] = useState<HTMLImageElement | null>(null)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [overlayPos, setOverlayPos] = useState({ x: 0, y: 0, scale: 1 })

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const wristCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const certThumbCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const offscreenDialRef = useRef<HTMLCanvasElement | null>(null)

  const state = useWatchStore()
  const {
    theme,
    design,
    assembly,
    customBlueprint,
    customExteriorSpec,
    customExteriorTitle,
    timegrapher,
    soundEnabled,
    powerReservePct,
    handFinish,
    chronoRunning,
    chronoElapsedSeconds,
    setActiveTab,
    clearCustomBlueprint,
    clearCustomExteriorSpec,
    toggleSound,
    toggleChrono,
    resetChrono,
    setBeatRateVph,
    windMainspring,
    setTestSubTab,
    setTestPosition,
    setLiftAngle,
    adjustRegulator,
    adjustStud,
    setTimegrapherWindowSec,
    setReserveHorizonHours,
    recordCurrentPosition,
    runAllSixPositions,
    applyRegulationToMovement,
    autoRegulateMovement,
    resetRegulation,
    setActivityPreset,
    toggleScheduleHour,
    setSimHour,
    setSimPlaying,
    setSimSpeed,
    setWristSpecs,
    setScreenPxPerMm,
    setCompareSilhouette,
  } = state

  // Global RAF heartbeat driving audio ticks, beat-error asymmetry, live wrist hands, and 48h sim playhead
  useEffect(() => {
    let rafId = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000)
      last = now
      useWatchStore.getState().tickSimulation(dt)
      rafId = window.requestAnimationFrame(step)
    }
    rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  // Decode uploaded PNG logo once cleanly
  useEffect(() => {
    if (!design.logoDataUrl) {
      setLoadedLogoImg(null)
      return
    }
    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (!cancelled) setLoadedLogoImg(img)
    }
    img.src = design.logoDataUrl
    return () => {
      cancelled = true
    }
  }, [design.logoDataUrl])

  // Optional live camera lifecycle (NEVER runs until cameraTryOnOpen becomes true)
  useEffect(() => {
    const stopStream = () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop()
        }
        streamRef.current = null
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null
      }
    }

    if (!timegrapher.cameraTryOnOpen) {
      stopStream()
      setCameraError(null)
      return
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live camera API is unavailable in this browser environment.')
      return
    }

    let cancelled = false
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((stream) => {
        if (cancelled) {
          for (const t of stream.getTracks()) t.stop()
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError(
            'Camera permission declined or no webcam detected. Your calibrated 1:1 wrist studio remains ready.',
          )
        }
      })

    return () => {
      cancelled = true
      stopStream()
    }
  }, [timegrapher.cameraTryOnOpen])

  const bp = customBlueprint
  const caseItem = findCase(bp ? bp.caseId : design.caseId)
  const caseFinish = findCaseFinish(bp ? bp.caseFinish : design.caseFinish)
  const movement = findMovement(design.movementId)
  const dialMeta = findDial(bp ? bp.dialId : design.dialId)
  const handShape = findHandShape(bp ? bp.handShape : design.handShape)
  const bezel = findBezel(bp ? 'bezel_smooth' : design.bezelId)
  const chapterRing = findChapterRing(bp ? 'ring_none' : design.chapterRingId)
  const strap = findStrap(bp ? bp.strapId : design.strapId)
  const baseCalSpec = findCaliber(movement.id)
  const calSpec = bp
    ? {
        ...baseCalSpec,
        id: baseCalSpec.id,
        name: bp.name,
        shortName: 'Node Build',
        specName: 'Custom Node Specification',
        powerReserveHours: bp.powerReserveHours,
        reserveLabel: bp.batteryLifeYears ? `~${bp.batteryLifeYears} yr` : `~${bp.powerReserveHours} h reserve`,
        windingType: bp.windingType,
        liftAngleDeg: bp.liftAngleDeg,
        toleranceSecPerDay: bp.toleranceSecPerDay,
        jewels: bp.estimatedTotalParts > 150 ? 32 : 24,
      }
    : baseCalSpec
  const calSteps =
    movement.id !== 'cb_q02'
      ? getAssemblyStepsForCaliber(state.activeCaliberId)
      : []

  const activeTargetVph = bp ? bp.beatRateVph : movement.beatRateVph
  const activeVph: BeatRateVph =
    activeTargetVph === 28800
      ? 28800
      : activeTargetVph === 25200
        ? 25200
        : activeTargetVph === 21600
          ? 21600
          : state.beatRateVph

  const base = useMemo(
    () => deriveFaultAdjustedBaseline(state),
    [
      assembly.diagnostics,
      assembly.installedPartIds.length,
      assembly.movementHealth.oilingQualityPct,
      assembly.movementHealth.simulatedAmplitudeDeg,
      assembly.movementHealth.isOperational,
    ],
  )

  const telemetry = useMemo(
    () =>
      computePositionTelemetry({
        movementId: movement.id,
        customBlueprint: bp,
        beatRateVph: activeVph,
        oilingQualityPct: bp ? 100 : base.oilingQualityPct,
        hasUnresolvedFaults: bp ? false : base.hasUnresolvedFaults,
        baseRateSecPerDay: bp ? 1.5 : base.baseRate,
        baseBeatErrorMs: bp ? 0.1 : base.baseBeatError,
        baseMaxAmplitudeDeg: bp ? 280 : base.baseMaxAmp,
        isOperational: bp ? true : base.isOperational,
        installedPartCount: bp ? 0 : assembly.installedPartIds.length,
        powerReservePct,
        position: timegrapher.position,
        liftAngleDeg: timegrapher.liftAngleDeg,
        regulatorOffsetSecPerDay: timegrapher.regulatorOffsetSecPerDay,
        studOffsetMs: timegrapher.studOffsetMs,
      }),
    [
      movement.id,
      bp,
      activeVph,
      base,
      assembly.installedPartIds.length,
      powerReservePct,
      timegrapher.position,
      timegrapher.liftAngleDeg,
      timegrapher.regulatorOffsetSecPerDay,
      timegrapher.studOffsetMs,
    ],
  )

  const compatibility = useMemo(
    () =>
      evaluateDesignCompatibility({
        caseId: caseItem.id,
        movementId: design.movementId,
        dialId: dialMeta.id,
        dialSizeProfile:
          caseItem.shape === 'rectangular'
            ? caseItem.id === 'case_rect_28'
              ? 'rect_21_6'
              : 'rect_19_6'
            : caseItem.id === 'case_observatory_47'
              ? 'round_36_0'
              : bp
                ? 'round_28_5'
                : design.dialSizeProfile,
        indexStyle: bp ? bp.indexStyle : design.indexStyle,
        showDateWindow: bp ? false : design.showDateWindow,
        handShape: handShape.id,
        handPostFamily: bp ? bp.handPostFamily : design.handPostFamily,
        showSecondsHand: bp ? bp.showSecondsHand : design.showSecondsHand,
        bezelId: bezel.id,
        chapterRingId: chapterRing.id,
        strapId: strap.id,
        logoDataUrl: design.logoDataUrl,
        logoTransform: design.logoTransform,
        dialText: design.dialText,
      }),
    [design, bp, caseItem.id, caseItem.shape, dialMeta.id, handShape.id, bezel.id, chapterRing.id, strap.id],
  )

  const powerSim = useMemo(
    () =>
      simulate48Hours({
        movementId: movement.id,
        customBlueprint: bp,
        beatRateVph: activeVph,
        startReservePct: powerReservePct,
        baseRateSecPerDay: telemetry.rateSecPerDay,
        maxAmplitudeDeg: bp ? 280 : base.baseMaxAmp,
        hourlySchedule: timegrapher.hourlySchedule,
        horizonHours: timegrapher.reserveHorizonHours,
      }),
    [
      movement.id,
      bp,
      activeVph,
      powerReservePct,
      telemetry.rateSecPerDay,
      base.baseMaxAmp,
      timegrapher.hourlySchedule,
      timegrapher.reserveHorizonHours,
    ],
  )

  const simHorizon = powerSim.horizonHours
  const currentSimPoint =
    powerSim.hours[Math.min(simHorizon, Math.max(0, Math.round(timegrapher.simHour)))] ??
    powerSim.hours[0]

  // 6-Position spread math
  const sixPosSpread = useMemo(() => {
    const entries = ALL_POSITIONS.map((p) => timegrapher.recordedPositions[p]).filter(
      (e): e is NonNullable<typeof e> => Boolean(e),
    )
    if (entries.length < 2) return null
    const rates = entries.map((e) => e.rateSecPerDay)
    const max = Math.max(...rates)
    const min = Math.min(...rates)
    return Number((max - min).toFixed(1))
  }, [timegrapher.recordedPositions])

  // 1:1 Wrist Fit Math
  const ext = customExteriorSpec
  const activeCaseName = ext ? `${ext.name} (${ext.case.shape})` : caseItem.name
  const activeCaseWidthMm = ext ? ext.case.widthMm : (caseItem.diameterMm ?? caseItem.widthMm ?? 38)
  const activeCaseLengthMm = ext
    ? ext.case.shape === 'round'
      ? ext.case.widthMm
      : Number((ext.case.lugToLugMm * 0.88).toFixed(1))
    : (caseItem.diameterMm ?? caseItem.lengthMm ?? 38)
  const activeLugToLugMm = ext ? ext.case.lugToLugMm : caseItem.lugToLugMm
  const activeThicknessMm = ext ? ext.case.thicknessMm : caseItem.thicknessMm
  const activeLugWidthMm = ext ? ext.case.lugWidthMm : caseItem.lugWidthMm
  const activeStrapWidthMm = ext ? ext.strap.widthMm : strap.widthMm
  const activeDialName = ext ? `${ext.dial.texture} (${ext.indices.style})` : dialMeta.name
  const activeStrapName = ext ? `${ext.strap.type.replace('_', ' ')} (${ext.strap.widthMm} mm)` : strap.name

  const derivedSpanMm = Number((timegrapher.wristCircumferenceMm * 0.345).toFixed(1))
  const wristSpanMm = timegrapher.wristWidthOverrideMm ?? derivedSpanMm
  const wristFitRatioPct = Math.round((activeLugToLugMm / Math.max(25, wristSpanMm)) * 100)
  const fitVerdict = getFitVerdictInfo(wristFitRatioPct)

  const totalUsd = ext
    ? movement.priceUsd + 195
    : caseItem.priceUsd +
      movement.priceUsd +
      dialMeta.priceUsd +
      handShape.priceUsd +
      (caseItem.supportsBezel ? bezel.priceUsd : 0) +
      (caseItem.supportsChapterRing ? chapterRing.priceUsd : 0) +
      strap.priceUsd
  const totalInr = ext
    ? movement.priceInr + 16200
    : caseItem.priceInr +
      movement.priceInr +
      dialMeta.priceInr +
      handShape.priceInr +
      (caseItem.supportsBezel ? bezel.priceInr : 0) +
      (caseItem.supportsChapterRing ? chapterRing.priceInr : 0) +
      strap.priceInr

  // Render 1:1 Watch-on-Wrist Canvas + optional translucent overlay on webcam
  useEffect(() => {
    if (timegrapher.testSubTab !== 'wrist_fit') return
    const canvas = wristCanvasRef.current
    if (!canvas) return
    if (!offscreenDialRef.current) {
      offscreenDialRef.current = document.createElement('canvas')
      offscreenDialRef.current.width = 512
      offscreenDialRef.current.height = 512
    }

    let rafId = 0
    const drawFrame = () => {
      const s = useWatchStore.getState()
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      if (
        canvas.width !== Math.round(rect.width * dpr) ||
        canvas.height !== Math.round(rect.height * dpr)
      ) {
        canvas.width = Math.max(1, Math.round(rect.width * dpr))
        canvas.height = Math.max(1, Math.round(rect.height * dpr))
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const w = rect.width
      const h = rect.height

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, w, h)

      const isCamera = s.timegrapher.cameraTryOnOpen && !cameraError
      if (!isCamera) {
        ctx.fillStyle = s.theme === 'dark' ? '#121417' : '#F8F8F8'
        ctx.fillRect(0, 0, w, h)
      }

      const spanMm =
        s.timegrapher.wristWidthOverrideMm ??
        Number((s.timegrapher.wristCircumferenceMm * 0.345).toFixed(1))

      // Calculate effective pixels-per-mm (Real 1:1 vs Fit Screen so mobile never clips!)
      const activeCase = findCase(s.customBlueprint ? s.customBlueprint.caseId : s.design.caseId)
      const sExt = s.customExteriorSpec
      const activeL2LMm = sExt ? sExt.case.lugToLugMm : activeCase.lugToLugMm
      const neededSpanMm = Math.max(spanMm + 16, activeL2LMm + 34)
      const maxFitScale = Math.min((w - 28) / neededSpanMm, (h - 32) / neededSpanMm)
      const pxPerMm =
        s.timegrapher.wristZoomMode === 'real_scale'
          ? s.timegrapher.screenPxPerMm
          : Math.max(2.0, maxFitScale)

      const skin =
        SKIN_TONE_PALETTES.find((p) => p.id === s.timegrapher.wristSkinTone) ??
        SKIN_TONE_PALETTES[2]

      const rulerBarH = 34
      const viewH = Math.max(80, h - rulerBarH)

      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, w, viewH)
      ctx.clip()

      if (!isCamera) {
        // Horizontal Anatomical Wrist & Forearm Silhouette (sized cleanly in pxPerMm!)
        const halfSpanPx = (spanMm * pxPerMm) / 2
        const forearmLeftPx = w * 0.04
        const forearmRightPx = w * 0.96
        const cy = viewH * 0.5

        // Gentle forearm taper + wrist bone contour
        const wristGrad = ctx.createLinearGradient(0, cy - halfSpanPx * 1.15, 0, cy + halfSpanPx * 1.15)
        wristGrad.addColorStop(0, skin.shadow)
        wristGrad.addColorStop(0.28, skin.base)
        wristGrad.addColorStop(0.5, skin.highlight)
        wristGrad.addColorStop(0.75, skin.base)
        wristGrad.addColorStop(1, skin.shadow)

        ctx.fillStyle = wristGrad
        ctx.beginPath()
        ctx.moveTo(forearmLeftPx, cy - halfSpanPx * 1.16)
        ctx.bezierCurveTo(w * 0.32, cy - halfSpanPx * 1.02, w * 0.65, cy - halfSpanPx, forearmRightPx, cy - halfSpanPx * 0.96)
        ctx.lineTo(forearmRightPx, cy + halfSpanPx * 0.96)
        ctx.bezierCurveTo(w * 0.65, cy + halfSpanPx, w * 0.32, cy + halfSpanPx * 1.02, forearmLeftPx, cy + halfSpanPx * 1.16)
        ctx.closePath()
        ctx.fill()

        ctx.strokeStyle = 'rgba(0,0,0,0.22)'
        ctx.lineWidth = 1.5
        ctx.stroke()

        // Wrist top span bracket markers
        ctx.strokeStyle = '#7CC4FA'
        ctx.setLineDash([4, 4])
        ctx.beginPath()
        ctx.moveTo(w * 0.14, cy - halfSpanPx)
        ctx.lineTo(w * 0.86, cy - halfSpanPx)
        ctx.moveTo(w * 0.14, cy + halfSpanPx)
        ctx.lineTo(w * 0.86, cy + halfSpanPx)
        ctx.stroke()
        ctx.setLineDash([])
      }

      // Draw Watch Centered at 1:1 (or Fit Scale) above the dedicated bottom ruler lane
      ctx.save()
      if (isCamera) {
        ctx.translate(w / 2 + overlayPos.x, viewH / 2 + overlayPos.y)
        ctx.scale(pxPerMm * overlayPos.scale, pxPerMm * overlayPos.scale)
      } else {
        ctx.translate(w / 2, viewH / 2)
        ctx.scale(pxPerMm, pxPerMm)
      }

      if (offscreenDialRef.current) {
        renderWatchTopDown2D(ctx, {
          state: s,
          loadedLogoImg,
          dialCanvas: offscreenDialRef.current,
          compareCaseId: s.timegrapher.compareSilhouetteId,
          phaseSec: s.phase,
        })
      }
      ctx.restore()
      ctx.restore()

      // Dedicated opaque bottom millimeter ruler strip cleanly outside strap clipping zone
      ctx.fillStyle = s.theme === 'dark' ? '#121417' : '#F8F8F8'
      ctx.fillRect(0, h - rulerBarH, w, rulerBarH)
      ctx.strokeStyle = s.theme === 'dark' ? '#2A2F38' : '#E2E5E9'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, h - rulerBarH)
      ctx.lineTo(w, h - rulerBarH)
      ctx.stroke()

      const tickTop = h - rulerBarH
      ctx.strokeStyle = s.theme === 'dark' ? 'rgba(148,155,168,0.6)' : 'rgba(68,68,68,0.55)'
      ctx.fillStyle = s.theme === 'dark' ? '#949BA8' : '#444444'
      ctx.font = '600 10px ui-monospace, monospace'
      ctx.textAlign = 'center'
      for (let mm = -50; mm <= 50; mm += 5) {
        const rx = w / 2 + mm * pxPerMm
        if (rx < 14 || rx > w - 30) continue
        const major = mm % 10 === 0
        ctx.beginPath()
        ctx.moveTo(rx, tickTop)
        ctx.lineTo(rx, tickTop + (major ? 8 : 4))
        ctx.stroke()
        if (major) {
          ctx.fillText(`${mm > 0 ? `+${mm}` : mm}`, rx, h - 9)
        }
      }
      ctx.fillStyle = s.theme === 'dark' ? '#C8A96A' : '#7A540E'
      ctx.textAlign = 'right'
      ctx.fillText('mm', w - 6, h - 9)

      ctx.restore()
      rafId = window.requestAnimationFrame(drawFrame)
    }

    rafId = window.requestAnimationFrame(drawFrame)
    return () => window.cancelAnimationFrame(rafId)
  }, [timegrapher.testSubTab, loadedLogoImg, cameraError, overlayPos])

  // Paint Certificate Thumbnail Watch Canvas
  useEffect(() => {
    if (timegrapher.testSubTab !== 'certificate') return
    const canvas = certThumbCanvasRef.current
    if (!canvas) return
    if (!offscreenDialRef.current) {
      offscreenDialRef.current = document.createElement('canvas')
      offscreenDialRef.current.width = 512
      offscreenDialRef.current.height = 512
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const size = 280
    const dpr = window.devicePixelRatio || 1
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.fillStyle = theme === 'dark' ? '#121417' : '#F4F6F9'
    ctx.fillRect(0, 0, size, size)
    ctx.translate(size / 2, size / 2)
    ctx.scale(3.15, 3.15)
    renderWatchTopDown2D(ctx, {
      state,
      loadedLogoImg,
      dialCanvas: offscreenDialRef.current,
      phaseSec: state.phase,
    })
    ctx.restore()
  }, [timegrapher.testSubTab, theme, loadedLogoImg, state])

  const handleSaveRegulation = () => {
    applyRegulationToMovement()
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2600)
  }

  const handleChartScrub = (ev: ReactMouseEvent<SVGSVGElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect()
    const frac = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width))
    setSimHour(Number((frac * simHorizon).toFixed(1)))
  }

  const handleExportDossierJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      generator: 'CalibreBench Chronometer & Build Dossier',
      notes: 'Simulated horological curves, cavity specs & wrist proportions are representative (~)',
      buildBench: {
        caliber: calSpec.name,
        specName: calSpec.specName,
        mode: assembly.buildMode,
        preset: assembly.buildPreset,
        installedSteps: assembly.installedPartIds.length,
        totalStepsForCaliber: calSteps.length,
        mistakes: assembly.mistakesCount,
        elapsedSeconds: assembly.elapsedSeconds,
        movementHealth: assembly.movementHealth,
        unresolvedDiagnostics: assembly.diagnostics.filter((d) => !d.resolved),
      },
      design: {
        case: ext ? ext.case : caseItem,
        caseFinish: ext ? ext.case.finish : caseFinish.id,
        movement: bp ? { id: bp.id, name: bp.name, engineType: bp.engineType, diameterMm: bp.estimatedDiameterMm, heightMm: bp.estimatedHeightMm } : movement,
        dial: ext ? ext.dial : dialMeta,
        indexStyle: ext ? ext.indices.style : bp ? bp.indexStyle : design.indexStyle,
        hands: ext
          ? ext.hands
          : { shape: handShape, finish: bp ? bp.handFinish : handFinish, showSeconds: bp ? bp.showSecondsHand : design.showSecondsHand },
        bezel: ext ? ext.bezel : caseItem.supportsBezel ? bezel : null,
        chapterRing: ext ? null : caseItem.supportsChapterRing ? chapterRing : null,
        strap: ext ? ext.strap : strap,
        estimatedCost: { usdApprox: totalUsd, inrApprox: totalInr },
        compatibility: bp || ext ? { ...compatibility, customNodeBuild: Boolean(bp), customExterior: Boolean(ext) } : compatibility,
      },
      customExteriorSpec: ext ?? null,
      customNodeBlueprint: bp
        ? {
            name: bp.name,
            totalReductionRatio: bp.totalReductionRatio,
            stages: bp.stages,
            generatedCode: bp.generatedCode,
          }
        : null,
      testLab: {
        telemetry,
        liftAngleDeg: timegrapher.liftAngleDeg,
        recordedPositions: timegrapher.recordedPositions,
        sixPosDeltaSecPerDay: sixPosSpread,
        powerReserveSim: powerSim,
        wristFit: {
          circumferenceMm: timegrapher.wristCircumferenceMm,
          estimatedSpanMm: wristSpanMm,
          lugToLugMm: activeLugToLugMm,
          fitRatioPct: wristFitRatioPct,
          verdict: fitVerdict.title,
          calibratedPxPerMm: timegrapher.screenPxPerMm,
        },
      },
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `calibrebench-dossier-${ext ? 'custom-exterior' : caseItem.id}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const hasMechanicalEscapement = telemetry.engineType === 'mechanical'
  const isNonMechanicalScope = !hasMechanicalEscapement
  const chronoM = Math.floor(chronoElapsedSeconds / 60)
  const chronoS = Math.floor(chronoElapsedSeconds % 60)
  const chronoF = Math.floor((chronoElapsedSeconds * 5) % 5) * 2

  const handleCopySummary = async () => {
    const rateLine = telemetry.isSpringDrive
      ? `EM-Glide Triple-Mode Regulator (${telemetry.rateSecPerDay >= 0 ? '+' : ''}${telemetry.rateSecPerDay} s/d · 0 dB Silent · 480 RPM Glide)`
      : telemetry.isMecaQuartz
        ? `Hybrid Mechanical Chrono 1 Hz + 5 bps (${calSpec.reserveLabel})`
        : telemetry.isQuartz
          ? `Quartz 1 Hz (~+0.3 s/d · ${calSpec.reserveLabel})`
          : `${telemetry.rateSecPerDay >= 0 ? '+' : ''}${telemetry.rateSecPerDay} s/d · Beat Err ${telemetry.beatErrorMs.toFixed(1)} ms · Amp ${telemetry.amplitudeDeg}° (Lift ${telemetry.liftAngleDeg}°)`
    const summary = [
      `CalibreBench Atelier Build Summary`,
      `Watch: ${activeCaseName} (${ext ? ext.case.finish : caseFinish.name}) · ${activeDialName} · ${activeStrapName}`,
      `Calibre: ${calSpec.name} (${calSpec.specName}) · Build Oiling: ${assembly.movementHealth.oilingQualityPct}%`,
      `Timegrapher: ${rateLine}`,
      `${simHorizon}h Wear Reserve: ${powerSim.isQuartz ? '~3 yr cell' : powerSim.survived48h ? `Survived (${powerSim.endReservePct}% remaining)` : `Stopped at ${powerSim.stoppedAtHour}h`}`,
      `1:1 Wrist Fit: ${wristFitRatioPct}% (${fitVerdict.title}) on ${timegrapher.wristCircumferenceMm} mm wrist (~${wristSpanMm} mm top span)`,
      `Compatibility: ${compatibility.errors === 0 ? `All Clear (${compatibility.warnings} warnings)` : `${compatibility.errors} errors`}`,
    ].join('\n')
    try {
      await navigator.clipboard.writeText(summary)
      setCopiedSummary(true)
      window.setTimeout(() => setCopiedSummary(false), 2400)
    } catch {
      // Ignore clipboard denials in sandboxed previews
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--wl-bg)]">
      {/* Persistent Context Strip & Sub-Tab Switcher */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-2 sm:px-5">
        <div className="flex flex-wrap items-center gap-1">
          {SUB_TABS.map(({ id, label, icon: Icon }) => {
            const active = timegrapher.testSubTab === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={(ev) => {
                  ev.currentTarget.blur()
                  setTestSubTab(id)
                }}
                className={`wl-tab-pill inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                  active
                    ? 'border-[var(--wl-accent-text)] bg-[var(--wl-accent)]/18 text-[var(--wl-accent-text)] font-semibold'
                    : 'border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        {/* Active Built Watch Telemetry Context + Custom Node Build Badge + Sound Toggle */}
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {bp && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C8A96A] bg-[#C8A96A]/15 px-2.5 py-0.5 font-semibold text-[var(--wl-accent-text)]">
              <Sparkles className="h-3 w-3" />
              <span>Custom Node Build: {bp.name}</span>
              <button
                type="button"
                onClick={clearCustomBlueprint}
                className="ml-1 inline-flex items-center gap-0.5 rounded bg-[var(--wl-surface)] px-1.5 py-0.2 text-[10px] font-medium text-[var(--wl-text)] hover:text-[#E75B55]"
              >
                <X className="h-2.5 w-2.5" />
                Clear Custom Build
              </button>
            </div>
          )}

          {ext && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#7CC4FA] bg-[#7CC4FA]/15 px-2.5 py-0.5 font-semibold text-[var(--wl-accent-tech)]">
              <Sparkles className="h-3 w-3" />
              <span>Custom Exterior: {customExteriorTitle ?? ext.name}</span>
              <button
                type="button"
                onClick={clearCustomExteriorSpec}
                className="ml-1 inline-flex items-center gap-0.5 rounded bg-[var(--wl-surface)] px-1.5 py-0.2 text-[10px] font-medium text-[var(--wl-text)] hover:text-[#E75B55]"
              >
                <X className="h-2.5 w-2.5" />
                Clear
              </button>
            </div>
          )}

          <div className="hidden md:flex items-center gap-2 rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-1 font-mono text-[var(--wl-text)]">
            <Watch className="h-3.5 w-3.5 text-[var(--wl-accent)]" />
            <span className="font-semibold">{activeCaseName}</span>
            <span className="text-[var(--wl-text-muted)]">·</span>
            <span className="text-[var(--wl-accent-tech)]">{calSpec.name}</span>
            <span className="text-[var(--wl-text-muted)]">·</span>
            <span>Oil {bp ? 100 : base.oilingQualityPct}%</span>
            <span className="text-[var(--wl-text-muted)]">·</span>
            <span className={rateToneClass(telemetry.rateSecPerDay, telemetry.isQuartz || telemetry.isMecaQuartz, calSpec.toleranceSecPerDay)}>
              {telemetry.isSpringDrive
                ? '0 dB EM-Glide Drive'
                : telemetry.isMecaQuartz
                  ? '1 Hz + 5 bps Chrono'
                  : telemetry.isQuartz
                    ? '1 Hz Quartz'
                    : `${telemetry.rateSecPerDay >= 0 ? '+' : ''}${telemetry.rateSecPerDay} s/d`}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleSound}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-medium transition ${
              soundEnabled
                ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent)]'
                : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {soundEnabled ? 'Sound On' : 'Sound Off'}
          </button>
        </div>
      </div>

      {/* Main Scrollable Content Area */}
      <div className="wl-scroll-pane min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
        <div key={timegrapher.testSubTab} className="wl-view-enter">
        {/* ================================================================ */}
        {/* SUB-VIEW 1: INTERACTIVE SIMULATED TIMEGRAPHER                    */}
        {/* ================================================================ */}
        {timegrapher.testSubTab === 'timegrapher' && (
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Left 7 Columns: Live Oscilloscope + Telemetry Readout Cards + 6-Position Table */}
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[var(--wl-text)]">
                      {telemetry.isSpringDrive
                        ? 'Triple-Mode Electromagnetic Glide Oscilloscope'
                        : telemetry.isMecaQuartz
                          ? 'Hybrid Chrono Dual-Channel Tester'
                          : telemetry.isQuartz
                            ? 'Quartz Stepping Pulse Oscilloscope'
                            : 'Live Acoustic Timegrapher'}
                    </h2>
                    <p className="text-[11px] text-[var(--wl-text-muted)]">
                      {telemetry.isSpringDrive
                        ? 'Zero escapement ticks (0 dB silent). 8 rps Glide Wheel induces ~25 nW under 32,768 Hz brake control.'
                        : telemetry.isMecaQuartz
                          ? 'CH1 monitors 1 Hz stepping base · CH2 tests 5-bps chrono sweep & <0.02 s heart-cam reset hammer.'
                          : telemetry.isQuartz
                            ? `Quartz Calibre — 1 Hz stepping impulse (${calSpec.reserveLabel}). No balance wheel or regulator.`
                            : 'Horizontal trace = 0 s/d · Sloping up = fast · Parallel separation = beat error (ms)'}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-0.5 text-[10px] text-[var(--wl-text-muted)]">
                    <Info className="h-3 w-3 text-[var(--wl-accent-tech)]" />
                    Simulated acoustic engine — no microphone required
                  </span>
                </div>

                <TimegrapherScopeCanvas
                  telemetry={telemetry}
                  windowSec={timegrapher.timegrapherWindowSec}
                />

                {/* 4 Primary Readout Cards (Hide mechanical Amplitude & Lift on Quartz & EM-Glide Drive!) */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--wl-text-muted)]">
                      Rate
                    </div>
                    <div className={`mt-1 font-mono text-xl font-bold ${rateToneClass(telemetry.rateSecPerDay, isNonMechanicalScope, calSpec.toleranceSecPerDay)}`}>
                      {telemetry.isStopped
                        ? '0.0'
                        : `${telemetry.rateSecPerDay >= 0 ? '+' : ''}${telemetry.rateSecPerDay}`}
                      <span className="ml-1 text-xs font-medium">s/d</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--wl-text-muted)]">
                      {telemetry.isSpringDrive
                        ? 'Crystal-locked ~±1 s/d'
                        : isNonMechanicalScope
                          ? `~+${telemetry.monthlyRateSec} s/month`
                          : `Pos: ${POSITION_META[telemetry.position].label}`}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-2.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--wl-text-muted)]">
                      <span>{telemetry.isSpringDrive ? 'Acoustics' : isNonMechanicalScope ? 'Drive Mode' : 'Beat Error'}</span>
                      {hasMechanicalEscapement && <InfoTip termId="beat_error" />}
                    </div>
                    <div className={`mt-1 font-mono text-xl font-bold ${beatErrorToneClass(telemetry.beatErrorMs, isNonMechanicalScope)}`}>
                      {telemetry.isSpringDrive
                        ? '0 dB'
                        : telemetry.isMecaQuartz
                          ? '5 bps'
                          : telemetry.isQuartz
                            ? 'N/A'
                            : telemetry.beatErrorMs.toFixed(1)}
                      {hasMechanicalEscapement && <span className="ml-1 text-xs font-medium">ms</span>}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--wl-text-muted)]">
                      {telemetry.isSpringDrive
                        ? 'Silent electromagnetic brake'
                        : telemetry.isMecaQuartz
                          ? '1/5s chrono + <0.02s snap'
                          : telemetry.isQuartz
                            ? '1 Hz rotary stepper pulse'
                            : telemetry.beatErrorMs <= 0.4
                              ? 'Balanced pallet symmetry'
                              : 'Off-beat — adjust stud'}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-2.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--wl-text-muted)]">
                      <span>{telemetry.isSpringDrive ? 'Glide Wheel' : isNonMechanicalScope ? 'Cell Reserve' : 'Amplitude'}</span>
                      {hasMechanicalEscapement && <InfoTip termId="amplitude" />}
                    </div>
                    <div className={`mt-1 font-mono text-xl font-bold ${amplitudeToneClass(telemetry.amplitudeDeg, isNonMechanicalScope, telemetry.isStopped)}`}>
                      {telemetry.isSpringDrive
                        ? `${telemetry.glideWheelRpm.toFixed(0)} RPM`
                        : isNonMechanicalScope
                          ? calSpec.reserveLabel
                          : telemetry.isStopped
                            ? '0°'
                            : `${telemetry.amplitudeDeg}°`}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--wl-text-muted)]">
                      {telemetry.isSpringDrive
                        ? `8 rps · ~${telemetry.inducedPowerNw} nW stator`
                        : isNonMechanicalScope
                          ? 'No mechanical balance wheel'
                          : `Reserve ${Math.round(powerReservePct)}% · Oil ${base.oilingQualityPct}%`}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-2.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--wl-text-muted)]">
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <span className="truncate">{hasMechanicalEscapement ? 'BPH / Lift' : 'Crystal Ref'}</span>
                        {hasMechanicalEscapement && <InfoTip termId="lift_angle" />}
                      </span>
                      {hasMechanicalEscapement && (
                        <button
                          type="button"
                          onClick={() =>
                            setBeatRateVph(
                              activeVph === 21600
                                ? 25200
                                : activeVph === 25200
                                  ? 28800
                                  : 21600,
                            )
                          }
                          className="shrink-0 rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--wl-accent-tech)] hover:border-[var(--wl-accent-tech)]"
                        >
                          Swap
                        </button>
                      )}
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--wl-text)]">
                      {isNonMechanicalScope
                        ? '32,768 Hz'
                        : `${(telemetry.beatRateVph / 1000).toFixed(1)}k`}
                      {hasMechanicalEscapement && (
                        <span className="ml-1.5 text-xs text-[var(--wl-accent-text)]">
                          /{timegrapher.liftAngleDeg}°
                        </span>
                      )}
                    </div>
                    {hasMechanicalEscapement && (
                      <div className="mt-1 flex items-center gap-1.5">
                        <input
                          type="range"
                          min={40}
                          max={60}
                          value={timegrapher.liftAngleDeg}
                          onChange={(ev) => setLiftAngle(Number(ev.target.value))}
                          className="w-full accent-[var(--wl-accent-tech)]"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {hasMechanicalEscapement && (
                  <p className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-1.5 text-[11px] text-[var(--wl-text-muted)]">
                    <Info className="mr-1.5 inline h-3.5 w-3.5 text-[var(--wl-accent-tech)]" />
                    Lift angle ({timegrapher.liftAngleDeg}°, {calSpec.shortName} ref {calSpec.liftAngleDeg}°) only affects amplitude readout, never rate or beat error. Target spec: {calSpec.specName} ({calSpec.toleranceSecPerDay.min >= 0 ? `+${calSpec.toleranceSecPerDay.min}` : calSpec.toleranceSecPerDay.min} to +{calSpec.toleranceSecPerDay.max} s/d).
                  </p>
                )}

                {base.hasUnresolvedFaults && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                    <span>
                      Active Assembly Faults ({assembly.diagnostics.filter((d) => !d.resolved).length}) are increasing positional spread &amp; trace scatter.
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('build')}
                      className="inline-flex items-center gap-1 rounded bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-[#121417]"
                    >
                      <Wrench className="h-3 w-3" />
                      Fix in Build Bench
                    </button>
                  </div>
                )}
              </div>

              {/* 6-Position Testing Matrix */}
              <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--wl-text)]">
                      6-Position Testing Matrix
                    </h3>
                    <p className="text-[11px] text-[var(--wl-text-muted)]">
                      Measure gravity delta across Dial Up/Down and 4 Crown orientations (~rep. curves)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={recordCurrentPosition}
                      className="rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-1 text-[11px] font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent-tech)]"
                    >
                      Record {timegrapher.position}
                    </button>
                    <button
                      type="button"
                      onClick={runAllSixPositions}
                      className="inline-flex items-center gap-1 rounded-md bg-[var(--wl-accent)] px-2.5 py-1 text-[11px] font-semibold text-[#121417] hover:brightness-105"
                    >
                      <Sparkles className="h-3 w-3" />
                      Sweep All 6 Positions
                    </button>
                  </div>
                </div>

                {/* Orientation Switcher */}
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                  {ALL_POSITIONS.map((p) => {
                    const meta = POSITION_META[p]
                    const active = timegrapher.position === p
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setTestPosition(p)}
                        className={`rounded-lg border p-2 text-center transition ${
                          active
                            ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                            : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                        }`}
                      >
                        <div className="font-mono text-xs font-bold">{p}</div>
                        <div className="truncate text-[10px]">{meta.label}</div>
                      </button>
                    )
                  })}
                </div>

                {/* 6-Row Table + Delta Verdict */}
                <div className="overflow-hidden rounded-lg border border-[var(--wl-border)] text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-[var(--wl-surface-alt)] text-[10px] uppercase text-[var(--wl-text-muted)]">
                      <tr>
                        <th className="px-3 py-2">Position</th>
                        <th className="px-3 py-2">Rate</th>
                        <th className="px-3 py-2">Beat Error</th>
                        <th className="px-3 py-2 text-right">Amplitude</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--wl-border)]">
                      {ALL_POSITIONS.map((p) => {
                        const rec = timegrapher.recordedPositions[p]
                        const meta = POSITION_META[p]
                        return (
                          <tr key={p} className={timegrapher.position === p ? 'bg-[var(--wl-accent-tech)]/5' : ''}>
                            <td className="px-3 py-1.5 font-medium text-[var(--wl-text)]">
                              <span className="mr-1.5 font-mono text-[11px] font-bold text-[var(--wl-accent)]">
                                {p}
                              </span>
                              <span className="text-[11px] text-[var(--wl-text-muted)]">{meta.label}</span>
                            </td>
                            <td className="px-3 py-1.5 font-mono">
                              {isNonMechanicalScope ? (
                                <span className="text-[#10B981]">~+0.3 s/d</span>
                              ) : rec ? (
                                <span className={rateToneClass(rec.rateSecPerDay, false, calSpec.toleranceSecPerDay)}>
                                  {rec.rateSecPerDay >= 0 ? '+' : ''}
                                  {rec.rateSecPerDay} s/d
                                </span>
                              ) : (
                                <span className="text-[var(--wl-text-muted)]">—</span>
                              )}
                            </td>
                            <td className="px-3 py-1.5 font-mono">
                              {isNonMechanicalScope ? (
                                '—'
                              ) : rec ? (
                                `${rec.beatErrorMs.toFixed(1)} ms`
                              ) : (
                                <span className="text-[var(--wl-text-muted)]">—</span>
                              )}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono">
                              {telemetry.isSpringDrive ? (
                                '0 dB · 480 RPM'
                              ) : isNonMechanicalScope ? (
                                telemetry.isMecaQuartz ? '1 Hz + 5 bps' : 'Quartz 1 Hz'
                              ) : rec ? (
                                `${rec.amplitudeDeg}°`
                              ) : (
                                <span className="text-[var(--wl-text-muted)]">—</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {hasMechanicalEscapement && sixPosSpread !== null && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[var(--wl-text-muted)]">
                        Delta (Max - Min)
                        <InfoTip termId="positional_delta" />
                        :
                      </span>
                      <strong className="font-mono text-[var(--wl-text)]">{sixPosSpread} s/d</strong>
                      <span className="text-[10px] text-[var(--wl-text-muted)]">
                        (~≤5 s chronometer · ≤10 s daily)
                      </span>
                    </div>
                    <span
                      className={`font-semibold ${
                        !base.hasUnresolvedFaults &&
                        telemetry.rateSecPerDay >= calSpec.toleranceSecPerDay.min &&
                        telemetry.rateSecPerDay <= calSpec.toleranceSecPerDay.max &&
                        sixPosSpread <= 6
                          ? 'text-[#10B981]'
                          : !base.hasUnresolvedFaults &&
                              telemetry.rateSecPerDay >= calSpec.toleranceSecPerDay.min &&
                              telemetry.rateSecPerDay <= calSpec.toleranceSecPerDay.max
                            ? 'text-[var(--wl-accent-tech)]'
                            : 'text-amber-400'
                      }`}
                    >
                      {base.hasUnresolvedFaults
                        ? 'Needs re-oiling / service in Build'
                        : telemetry.rateSecPerDay >= calSpec.toleranceSecPerDay.min &&
                            telemetry.rateSecPerDay <= calSpec.toleranceSecPerDay.max
                          ? `Passes ${calSpec.specName} (${calSpec.toleranceSecPerDay.min >= 0 ? `+${calSpec.toleranceSecPerDay.min}` : calSpec.toleranceSecPerDay.min}/+${calSpec.toleranceSecPerDay.max} s/d)`
                          : `Outside ${calSpec.specName} — regulate DU arm`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right 5 Columns: Balance Cock Regulator & Capture Window */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-[var(--wl-accent)]" />
                    <h3 className="text-sm font-bold text-[var(--wl-text)]">
                      Index Arm / Balance Cock Regulation
                    </h3>
                  </div>
                  {savedNotice && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-semibold text-[#10B981]">
                      <Check className="h-3 w-3" />
                      Saved
                    </span>
                  )}
                </div>

                <BalanceRegulatorSvg
                  regulatorOffsetSecPerDay={timegrapher.regulatorOffsetSecPerDay}
                  studOffsetMs={timegrapher.studOffsetMs}
                  disabled={isNonMechanicalScope}
                />

                {telemetry.isMecaQuartz ? (
                  <div className="space-y-3 rounded-lg border border-[var(--wl-accent-tech)]/40 bg-[var(--wl-accent-tech)]/10 p-3 text-xs text-[var(--wl-text)]">
                    <div className="flex items-center justify-between">
                      <strong>CB-HC5 Chrono Stress Test (5 bps + Hammer Reset)</strong>
                      <span className="font-mono font-bold text-[var(--wl-accent-tech)]">
                        {String(chronoM).padStart(2, '0')}:{String(chronoS).padStart(2, '0')}.{chronoF}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={toggleChrono}
                        className={`rounded-md border px-3 py-2 font-semibold transition ${
                          chronoRunning
                            ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                            : 'border-[var(--wl-accent)] bg-[var(--wl-accent)] text-[#121417]'
                        }`}
                      >
                        {chronoRunning ? '2h: Stop Chrono' : '2h: Start Chrono'}
                      </button>
                      <button
                        type="button"
                        onClick={resetChrono}
                        className="rounded-md border border-[#F06449]/60 bg-[#F06449]/20 px-3 py-2 font-semibold text-[#F06449] hover:bg-[#F06449]/30"
                      >
                        4h: Hammer Snap (&lt;0.02s)
                      </button>
                    </div>
                    <p className="text-[11px] text-[var(--wl-text-muted)]">
                      32,768 Hz crystal-locked timebase + upper mechanical heart-cam hammer deck. Zero manual balance regulator screw required.
                    </p>
                  </div>
                ) : telemetry.isSpringDrive ? (
                  <div className="space-y-2 rounded-lg border border-sky-500/40 bg-sky-500/10 p-3 text-xs text-[var(--wl-text)]">
                    <strong>Triple-Mode EM Regulator (CB-EG72):</strong>
                    <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                      <div className="rounded bg-[var(--wl-surface)] p-2">1. Mainspring: ~72h Torque</div>
                      <div className="rounded bg-[var(--wl-surface)] p-2">2. Glide Wheel: 480 RPM (8 rps)</div>
                      <div className="rounded bg-[var(--wl-surface)] p-2">3. Stator Coil: ~25 nW</div>
                      <div className="rounded bg-[var(--wl-surface)] p-2">4. Ref Crystal: 32,768 Hz</div>
                    </div>
                    <p className="text-[11px] text-[var(--wl-text-muted)]">
                      Speed is closed-loop locked by the 32,768 Hz IC brake — zero hairspring index arm, zero lift angle, 0 dB silent glide.
                    </p>
                  </div>
                ) : telemetry.isQuartz ? (
                  <div className="rounded-lg border border-[var(--wl-accent-tech)]/40 bg-[var(--wl-accent-tech)]/10 p-3 text-xs text-[var(--wl-text)]">
                    <strong>{calSpec.shortName.replace(/\s+Quartz$/i, '')} Quartz Active ({calSpec.reserveLabel}):</strong> Quartz frequency is crystal-locked at 32,768 Hz divided down to 1 Hz — mechanical regulator arm, beat-error stud, and lift angle are inactive.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--wl-text)]">
                          Rate Regulator Arm (+/- s/d)
                          <InfoTip termId="index_arm" />
                        </span>
                        <span className="font-mono font-semibold text-[var(--wl-accent-tech)]">
                          {timegrapher.regulatorOffsetSecPerDay >= 0 ? '+' : ''}
                          {timegrapher.regulatorOffsetSecPerDay} s/d
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-45}
                        max={45}
                        step={0.5}
                        value={timegrapher.regulatorOffsetSecPerDay}
                        onChange={(ev) => adjustRegulator(Number(ev.target.value))}
                        className="w-full accent-[var(--wl-accent)]"
                      />
                      <div className="flex justify-between text-[10px] text-[var(--wl-text-muted)]">
                        <span>-45 s/d (Slow)</span>
                        <span>0</span>
                        <span>+45 s/d (Fast)</span>
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--wl-text)]">
                          Beat Error Stud Carrier (+/- ms)
                          <InfoTip termId="stud_carrier" />
                        </span>
                        <span className="font-mono font-semibold text-[var(--wl-accent)]">
                          {timegrapher.studOffsetMs >= 0 ? '+' : ''}
                          {timegrapher.studOffsetMs.toFixed(1)} ms
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-2.0}
                        max={2.0}
                        step={0.1}
                        value={timegrapher.studOffsetMs}
                        onChange={(ev) => adjustStud(Number(ev.target.value))}
                        className="w-full accent-[var(--wl-accent)]"
                      />
                      <p className="mt-1 text-[10px] text-[var(--wl-text-muted)]">
                        Turn Sound On above to hear uneven tick-tock asymmetry vanish as Beat Error approaches 0.0 ms.
                      </p>
                    </div>

                    <div>
                      <span className="mb-1 block text-[11px] text-[var(--wl-text-muted)]">
                        Capture Sweep Window
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {([10, 30, 60] as const).map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => setTimegrapherWindowSec(sec)}
                            className={`rounded border py-1 font-mono text-xs transition ${
                              timegrapher.timegrapherWindowSec === sec
                                ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)] font-semibold'
                                : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={handleSaveRegulation}
                        className="inline-flex items-center justify-center gap-1 rounded-md bg-[var(--wl-accent)] px-2.5 py-2 text-xs font-semibold text-[#121417] hover:brightness-105"
                      >
                        <Save className="h-3.5 w-3.5" />
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={autoRegulateMovement}
                        className="inline-flex items-center justify-center gap-1 rounded-md border border-[var(--wl-accent-tech)]/50 bg-[var(--wl-accent-tech)]/12 px-2 py-2 text-xs font-semibold text-[var(--wl-accent-tech)] hover:bg-[var(--wl-accent-tech)]/20"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Auto-Reg
                      </button>
                      <button
                        type="button"
                        onClick={resetRegulation}
                        className="inline-flex items-center justify-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-2 text-xs font-medium text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset
                      </button>
                    </div>
                  </div>
                )}

                <div className="border-t border-[var(--wl-border)] pt-2.5 text-[11px] text-[var(--wl-text-muted)] flex items-center justify-between">
                  <span>Synced Calibre Health:</span>
                  <span className="font-mono font-semibold text-[var(--wl-text)]">
                    {telemetry.isSpringDrive
                      ? `0 dB EM-Regulator · +${telemetry.rateSecPerDay} s/d`
                      : isNonMechanicalScope
                        ? `Crystal Locked · ${calSpec.reserveLabel}`
                        : `${assembly.movementHealth.simulatedRateSecPerDay >= 0 ? '+' : ''}${assembly.movementHealth.simulatedRateSecPerDay} s/d · ${assembly.movementHealth.simulatedBeatErrorMs.toFixed(1)} ms`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* SUB-VIEW 2: 48-HOUR WRIST-MOTION & POWER RESERVE SIMULATOR       */}
        {/* ================================================================ */}
        {timegrapher.testSubTab === 'power_reserve' && (
          <div className="mx-auto max-w-6xl space-y-4">
            <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--wl-text)]">
                    {powerSim.isQuartz
                      ? `${calSpec.shortName}: ${calSpec.reserveLabel} Silver-Oxide Projection`
                      : `${simHorizon}-Hour (${simHorizon === 168 ? '7-Day' : '2-Day'}) Wrist-Motion & ${calSpec.shortName} Power Reserve (~Rep. Curves)`}
                    <InfoTip termId="isochronism" />
                  </h2>
                  <p className="text-[11px] text-[var(--wl-text-muted)]">
                    {powerSim.isQuartz
                      ? `${calSpec.name} tracks crystal timekeeping (${calSpec.reserveLabel}) rather than mechanical mainspring unwinding.`
                      : calSpec.windingType === 'manual'
                        ? `${calSpec.shortName} is Manual-Wind Only (~${calSpec.powerReserveHours} h dual-barrel) — wrist motion adds 0% auto wind.`
                        : `Nominal reserve: ${calSpec.reserveLabel.replace(/\s*reserve$/i, '')}. Click hourly tiles below to test wrist-motion charging over ${simHorizon === 168 ? '7 days' : '48 hours'}.`}
                  </p>
                </div>

                {!powerSim.isQuartz && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setReserveHorizonHours(48)}
                        className={`rounded px-2 py-0.5 font-mono transition ${
                          simHorizon === 48
                            ? 'bg-[var(--wl-accent-tech)] font-semibold text-[#121417]'
                            : 'text-[var(--wl-text-muted)]'
                        }`}
                      >
                        48h
                      </button>
                      <button
                        type="button"
                        onClick={() => setReserveHorizonHours(168)}
                        className={`rounded px-2 py-0.5 font-mono transition ${
                          simHorizon === 168
                            ? 'bg-[var(--wl-accent-tech)] font-semibold text-[#121417]'
                            : 'text-[var(--wl-text-muted)]'
                        }`}
                      >
                        7-Day (168h)
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => windMainspring(15)}
                      className="rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-1 text-[11px] font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
                    >
                      Wind +10 Turns
                    </button>
                    <button
                      type="button"
                      onClick={() => windMainspring(100)}
                      className="rounded-md bg-[var(--wl-accent)] px-2.5 py-1 text-[11px] font-semibold text-[#121417] hover:brightness-105"
                    >
                      Wind Full (100%)
                    </button>
                  </div>
                )}
              </div>

              {!powerSim.isQuartz && (
                <>
                  {/* 4 Activity Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        ['desk_work', 'Desk Work'],
                        ['active_day', 'Active Day'],
                        ['commute_walk', 'Commute & Walk'],
                        ['nightstand', 'Off-Wrist Nightstand'],
                      ] as Array<[ActivityPresetId, string]>
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActivityPreset(id)}
                        className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                          timegrapher.activityPreset === id
                            ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)] font-semibold'
                            : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Clickable 24-Hour Routine Tiles */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-[var(--wl-text-muted)]">
                        24-Hour Daily Routine (repeats Day 2 · click any hour to cycle activity)
                      </span>
                      <div className="flex flex-wrap items-center gap-3 text-[10px]">
                        {(['sleep', 'desk', 'walk', 'active'] as ActivityKind[]).map((k) => (
                          <span key={k} className="inline-flex items-center gap-1">
                            <span
                              className="h-2.5 w-2.5 rounded-sm"
                              style={{ backgroundColor: ACTIVITY_META[k].color }}
                            />
                            {ACTIVITY_META[k].label} ({ACTIVITY_META[k].chargeText})
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-8 gap-1 sm:grid-cols-12 md:grid-cols-[repeat(24,minmax(0,1fr))]">
                      {timegrapher.hourlySchedule.map((act, hr) => (
                        <button
                          key={hr}
                          type="button"
                          onClick={() => toggleScheduleHour(hr)}
                          title={`Hour ${String(hr).padStart(2, '0')}:00 — ${ACTIVITY_META[act].label}`}
                          className="flex flex-col items-center rounded border border-black/15 py-1 text-[9px] font-mono font-semibold text-white transition hover:scale-105"
                          style={{ backgroundColor: ACTIVITY_META[act].color }}
                        >
                          <span>{String(hr).padStart(2, '0')}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Dual-Metric SVG Chart (48h Mechanical Reserve + Amplitude OR 3-Year Quartz) */}
              <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-2">
                {!powerSim.isQuartz && (
                  <div className="flex flex-wrap items-center justify-end gap-4 text-[10.5px] font-medium">
                    <span className="inline-flex items-center gap-1.5 text-[var(--wl-accent-text)]">
                      <span className="inline-block h-0.5 w-4 rounded bg-[#C8A96A]" />
                      Power Reserve (%)
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[var(--wl-accent-tech)]">
                      <span className="inline-block h-0 w-4 border-t-2 border-dashed border-[#7CC4FA]" />
                      Amplitude (°)
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#E75B55]">
                      <span className="inline-block h-3 w-0.5 bg-[#E75B55]" />
                      Playhead
                    </span>
                  </div>
                )}
                {powerSim.isQuartz ? (
                  <svg viewBox="0 0 800 240" className="h-56 w-full">
                    <line x1="50" y1="200" x2="760" y2="200" stroke="var(--wl-border)" strokeWidth="1" />
                    <line x1="50" y1="30" x2="50" y2="200" stroke="var(--wl-border)" strokeWidth="1" />
                    <text x="12" y="38" fill="var(--wl-text-muted)" fontSize="11">1.55V</text>
                    <text x="12" y="198" fill="var(--wl-text-muted)" fontSize="11">1.35V</text>
                    <text x="54" y="220" fill="var(--wl-text-muted)" fontSize="11">0 mo</text>
                    <text x="390" y="220" fill="var(--wl-text-muted)" fontSize="11">
                      {calSpec.id === 'cb_q10' ? '30 mo' : '18 mo'}
                    </text>
                    <text x="735" y="220" fill="var(--wl-text-muted)" fontSize="11">
                      {calSpec.id === 'cb_q10' ? '60 mo' : '36 mo'}
                    </text>
                    <path
                      d="M 50 42 Q 520 50 760 155"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="3"
                    />
                    <path
                      d="M 50 180 L 760 110"
                      fill="none"
                      stroke="#7CC4FA"
                      strokeDasharray="6 4"
                      strokeWidth="2.2"
                    />
                    <g>
                      <rect
                        x="62"
                        y="10"
                        width="386"
                        height="22"
                        rx="5"
                        fill={theme === 'dark' ? '#121417' : '#F8F8F8'}
                        stroke="var(--wl-border)"
                        strokeWidth="1"
                      />
                      <line x1="72" y1="21" x2="86" y2="21" stroke="#10B981" strokeWidth="2.8" />
                      <text x="93" y="25" fill="#10B981" fontSize="11.5" fontWeight="600">
                        Silver-Oxide Cell Voltage Curve ({calSpec.reserveLabel} Est.)
                      </text>
                    </g>
                    <g>
                      <rect
                        x="62"
                        y="94"
                        width="414"
                        height="22"
                        rx="5"
                        fill={theme === 'dark' ? '#121417' : '#F8F8F8'}
                        stroke="var(--wl-border)"
                        strokeWidth="1"
                      />
                      <line
                        x1="72"
                        y1="105"
                        x2="86"
                        y2="105"
                        stroke="#7CC4FA"
                        strokeDasharray="4 2"
                        strokeWidth="2.2"
                      />
                      <text x="93" y="109" fill="#7CC4FA" fontSize="11" fontWeight="500">
                        Cumulative ~+0.3 s/day (~+9 s/mo) Linear Drift Envelope
                      </text>
                    </g>
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 800 240"
                    onClick={handleChartScrub}
                    className="h-56 w-full cursor-pointer select-none"
                  >
                    {/* Subtle Activity Columns */}
                    {powerSim.hours.slice(0, simHorizon).map((pt) => {
                      const x = 50 + (pt.hour / simHorizon) * 700
                      const colW = 700 / simHorizon
                      return (
                        <rect
                          key={`bg_${pt.hour}`}
                          x={x}
                          y={24}
                          width={colW}
                          height={176}
                          fill={ACTIVITY_META[pt.activity].bgAlpha}
                        />
                      )
                    })}

                    {/* Grid Lines */}
                    {[0, 25, 50, 75, 100].map((pct) => {
                      const y = 200 - (pct / 100) * 176
                      return (
                        <g key={pct}>
                          <line x1="50" y1={y} x2="750" y2={y} stroke="var(--wl-border)" strokeWidth="1" />
                          <text x="10" y={y + 4} fill="var(--wl-text-muted)" fontSize="10">
                            {pct}%
                          </text>
                        </g>
                      )
                    })}

                    {(simHorizon === 168
                      ? [0, 24, 48, 72, 96, 120, 144, 168]
                      : [0, 12, 24, 36, 48]
                    ).map((hr) => {
                      const x = 50 + (hr / simHorizon) * 700
                      return (
                        <text key={hr} x={x - 10} y="220" fill="var(--wl-text-muted)" fontSize="10">
                          {simHorizon === 168 ? `D${Math.floor(hr / 24) + 1}` : `${hr}h`}
                        </text>
                      )
                    })}

                    {/* Amplitude Curve (Dashed Ice Blue, 140..300 deg) */}
                    <polyline
                      fill="none"
                      stroke="#7CC4FA"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                      points={powerSim.hours
                        .map((pt) => {
                          const x = 50 + (pt.hour / simHorizon) * 700
                          const ampFrac = pt.isStopped
                            ? 0
                            : Math.max(0, Math.min(1, (pt.amplitudeDeg - 130) / 170))
                          const y = 200 - ampFrac * 176
                          return `${x},${y}`
                        })
                        .join(' ')}
                    />

                    {/* Power Reserve % Curve (Warm Brass) */}
                    <polyline
                      fill="none"
                      stroke="#C8A96A"
                      strokeWidth="3"
                      points={powerSim.hours
                        .map((pt) => {
                          const x = 50 + (pt.hour / simHorizon) * 700
                          const y = 200 - (pt.powerReservePct / 100) * 176
                          return `${x},${y}`
                        })
                        .join(' ')}
                    />

                    {/* Interactive Playhead Cursor */}
                    <line
                      x1={50 + (timegrapher.simHour / simHorizon) * 700}
                      y1={20}
                      x2={50 + (timegrapher.simHour / simHorizon) * 700}
                      y2={204}
                      stroke="#E75B55"
                      strokeWidth="2"
                    />
                  </svg>
                )}

                {!powerSim.isQuartz && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSimPlaying(!timegrapher.simPlaying)}
                        className="inline-flex items-center gap-1 rounded bg-[var(--wl-accent)] px-2.5 py-1 font-semibold text-[#121417]"
                      >
                        {timegrapher.simPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        {timegrapher.simPlaying ? 'Pause' : `Simulate ${simHorizon === 168 ? '7d' : '48h'}`}
                      </button>
                      {([1, 100, 1000] as const).map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => setSimSpeed(spd)}
                          className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                            timegrapher.simSpeed === spd
                              ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                              : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                          }`}
                        >
                          {spd}×
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-1 items-center gap-2 max-w-sm">
                      <span className="font-mono text-[11px] text-[var(--wl-text-muted)]">Scrub</span>
                      <input
                        type="range"
                        min={0}
                        max={simHorizon}
                        step={0.5}
                        value={timegrapher.simHour}
                        onChange={(ev) => setSimHour(Number(ev.target.value))}
                        className="w-full accent-[var(--wl-accent)]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Live Readout Cards */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3">
                  <div className="text-[10px] uppercase text-[var(--wl-text-muted)]">Simulated Time</div>
                  <div className="mt-1 font-mono text-base font-bold text-[var(--wl-text)]">
                    {powerSim.isQuartz
                      ? 'Quartz Continuous'
                      : `Day ${Math.floor(currentSimPoint.hour / 24) + 1} · ${String(currentSimPoint.hour % 24).padStart(2, '0')}:00`}
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3">
                  <div className="text-[10px] uppercase text-[var(--wl-text-muted)]">
                    {powerSim.isQuartz ? 'Battery Cell' : 'Reserve Left'}
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-[var(--wl-accent)]">
                    {powerSim.isQuartz
                      ? calSpec.reserveLabel
                      : `~${currentSimPoint.powerReservePct}% · ${currentSimPoint.barrelTurns} turns`}
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3">
                  <div className="text-[10px] uppercase text-[var(--wl-text-muted)]">
                    {telemetry.isMecaQuartz
                      ? 'Hybrid Cell State'
                      : telemetry.isQuartz
                        ? 'Power Cell State'
                        : 'Mainspring State'}
                  </div>
                  <div
                    className={`mt-1 font-mono text-base font-bold ${
                      currentSimPoint.isStopped ? 'text-[#E75B55]' : 'text-[#10B981]'
                    }`}
                  >
                    {powerSim.isQuartz
                      ? telemetry.isMecaQuartz
                        ? '1 Hz + 5 bps Chrono'
                        : currentSimPoint.isStopped
                          ? 'Depleted'
                          : 'Active · 1 Hz pulse'
                      : currentSimPoint.isStopped
                        ? 'Stopped'
                        : telemetry.isSpringDrive
                          ? 'Gliding (0 dB)'
                          : `Running (${currentSimPoint.amplitudeDeg}°)`}
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3">
                  <div className="text-[10px] uppercase text-[var(--wl-text-muted)]">
                    {simHorizon}h Cumulative Drift
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-[var(--wl-accent-tech)]">
                    {currentSimPoint.cumulativeDriftSec >= 0 ? '+' : ''}
                    {currentSimPoint.cumulativeDriftSec} s
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* SUB-VIEW 3: TRUE-TO-SCALE 1:1 WRIST FIT CALIBRATOR               */}
        {/* ================================================================ */}
        {timegrapher.testSubTab === 'wrist_fit' && (
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Left 7 Columns: 1:1 Wrist Viewport + Optional Camera Overlay */}
            <div className="space-y-3 lg:col-span-7">
              <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setWristSpecs({
                          zoomMode:
                            timegrapher.wristZoomMode === 'real_scale'
                              ? 'fit_viewport'
                              : 'real_scale',
                        })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                        timegrapher.wristZoomMode === 'real_scale'
                          ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent)]'
                          : 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                      }`}
                    >
                      {timegrapher.wristZoomMode === 'real_scale' ? (
                        <>
                          <Maximize2 className="h-3.5 w-3.5" /> 1:1 Real Scale ({timegrapher.screenPxPerMm.toFixed(2)} px/mm)
                        </>
                      ) : (
                        <>
                          <Minimize2 className="h-3.5 w-3.5" /> Fit Viewport Mode
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setCalibratorOpen((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-1 text-[11px] font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
                    >
                      <CreditCard className="h-3.5 w-3.5 text-[var(--wl-accent)]" />
                      {calibratorOpen ? 'Hide Card Calibrator' : 'Calibrate Screen PPI'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setWristSpecs({ cameraTryOnOpen: !timegrapher.cameraTryOnOpen })
                    }
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                      timegrapher.cameraTryOnOpen
                        ? 'border-[#E75B55]/60 bg-[#E75B55]/15 text-[#E75B55]'
                        : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    {timegrapher.cameraTryOnOpen ? 'Close Camera' : 'Try Live Camera (Optional)'}
                  </button>
                </div>

                {/* Step 1: Collapsible ISO ID-1 Credit Card Calibrator (85.60 x 53.98 mm) */}
                {calibratorOpen && (
                  <div className="rounded-lg border border-[var(--wl-accent)]/40 bg-[var(--wl-surface-alt)] p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--wl-text)]">
                        ISO ID-1 Card Match (85.60 × 53.98 mm)
                      </span>
                      <span className="font-mono text-[var(--wl-accent)]">
                        {timegrapher.screenPxPerMm.toFixed(2)} px/mm (~{Math.round(timegrapher.screenPxPerMm * 25.4)} PPI)
                      </span>
                    </div>

                    <input
                      type="range"
                      min={2.2}
                      max={7.5}
                      step={0.02}
                      value={timegrapher.screenPxPerMm}
                      onChange={(ev) => setScreenPxPerMm(Number(ev.target.value))}
                      className="w-full accent-[var(--wl-accent)]"
                    />

                    <div className="overflow-x-auto pb-1">
                      <div
                        className="flex flex-col justify-between rounded-lg border-2 border-dashed border-[var(--wl-accent)] bg-gradient-to-br from-[#1A202C] to-[#2D3748] p-3 text-[#E6E8EC] shadow-inner"
                        style={{
                          width: `${Math.round(85.6 * timegrapher.screenPxPerMm)}px`,
                          height: `${Math.round(53.98 * timegrapher.screenPxPerMm)}px`,
                          minWidth: '188px',
                        }}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="text-[var(--wl-accent)]">ISO 7810 ID-1</span>
                          <span>85.60 × 53.98 mm</span>
                        </div>
                        <div className="text-[10px] text-slate-300">
                          Hold any bank/ID card against this outline and drag slider until edges match.
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {DISPLAY_PPI_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => setScreenPxPerMm(p.pxPerMm)}
                          className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-0.5 text-[10px] text-[var(--wl-text-muted)] hover:border-[var(--wl-accent-tech)] hover:text-[var(--wl-text)]"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Calibrated Wrist / Optional Live Camera Container */}
                <div className="relative h-80 w-full overflow-hidden rounded-lg border border-[var(--wl-border)] sm:h-96">
                  {!timegrapher.cameraTryOnOpen && (
                    <>
                      <div className="pointer-events-none absolute top-0 inset-x-0 z-20 h-6 bg-gradient-to-b from-[var(--wl-bg)] to-transparent" />
                      <div className="pointer-events-none absolute bottom-[34px] inset-x-0 z-20 h-7 bg-gradient-to-t from-[var(--wl-bg)] to-transparent" />
                    </>
                  )}

                  {timegrapher.cameraTryOnOpen && !cameraError && (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}

                  {timegrapher.cameraTryOnOpen && cameraError ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 bg-[var(--wl-surface-alt)] p-6 text-center text-xs">
                      <Camera className="h-8 w-8 text-[var(--wl-text-muted)]" />
                      <p className="max-w-sm text-[var(--wl-text-muted)]">{cameraError}</p>
                      <button
                        type="button"
                        onClick={() => setWristSpecs({ cameraTryOnOpen: false })}
                        className="rounded-md bg-[var(--wl-accent)] px-3 py-1.5 font-semibold text-[#121417]"
                      >
                        Return to Calibrated Wrist
                      </button>
                    </div>
                  ) : (
                    <canvas
                      ref={wristCanvasRef}
                      onMouseDown={(ev) => {
                        if (!timegrapher.cameraTryOnOpen) return
                        const startX = ev.clientX
                        const startY = ev.clientY
                        const orig = { ...overlayPos }
                        const onMove = (mv: MouseEvent) => {
                          setOverlayPos({
                            ...orig,
                            x: orig.x + (mv.clientX - startX),
                            y: orig.y + (mv.clientY - startY),
                          })
                        }
                        const onUp = () => {
                          window.removeEventListener('mousemove', onMove)
                          window.removeEventListener('mouseup', onUp)
                        }
                        window.addEventListener('mousemove', onMove)
                        window.addEventListener('mouseup', onUp)
                      }}
                      className={`relative z-10 block h-full w-full ${
                        timegrapher.cameraTryOnOpen ? 'cursor-move' : ''
                      }`}
                    />
                  )}

                  {!timegrapher.cameraTryOnOpen && (
                    <>
                      <div className="pointer-events-none absolute top-0 inset-x-0 z-20 h-6 bg-gradient-to-b from-[var(--wl-bg)] to-transparent" />
                      <div className="pointer-events-none absolute bottom-[34px] inset-x-0 z-20 h-7 bg-gradient-to-t from-[var(--wl-bg)] to-transparent" />
                    </>
                  )}

                  {timegrapher.cameraTryOnOpen && !cameraError && (
                    <div className="absolute bottom-2 right-2 z-20 flex items-center gap-1 rounded bg-black/70 px-2 py-1 text-[10px] text-white backdrop-blur">
                      <span>Drag watch · Scale:</span>
                      <input
                        type="range"
                        min={0.6}
                        max={1.8}
                        step={0.05}
                        value={overlayPos.scale}
                        onChange={(ev) =>
                          setOverlayPos((o) => ({ ...o, scale: Number(ev.target.value) }))
                        }
                        className="w-20 accent-[#C8A96A]"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Wrist Controls, Compare Ghost & Fit Verdict */}
            <div className="space-y-3 lg:col-span-5">
              <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-3.5 text-xs">
                <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--wl-text)]">
                  Wrist Dimensions &amp; Proportions
                  <InfoTip termId="lug_to_lug" />
                </h3>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-medium text-[var(--wl-text)]">Wrist Circumference</span>
                    <span className="font-mono font-semibold text-[var(--wl-accent)]">
                      {timegrapher.wristCircumferenceMm} mm (~{(timegrapher.wristCircumferenceMm / 25.4).toFixed(1)}&quot;)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={135}
                    max={210}
                    step={1}
                    value={timegrapher.wristCircumferenceMm}
                    onChange={(ev) => setWristSpecs({ circumferenceMm: Number(ev.target.value) })}
                    className="w-full accent-[var(--wl-accent)]"
                  />
                  <div className="flex justify-between text-[10px] text-[var(--wl-text-muted)]">
                    <span>135 mm (Slender)</span>
                    <span>165 mm</span>
                    <span>210 mm (Broad)</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-2">
                  <div>
                    <div className="font-medium text-[var(--wl-text)]">
                      Estimated Top Wrist Span (~0.345 ratio)
                    </div>
                    <div className="font-mono text-[11px] text-[var(--wl-accent-tech)]">
                      ~{wristSpanMm} mm across flat wrist top
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={38}
                      max={75}
                      step={0.5}
                      value={timegrapher.wristWidthOverrideMm ?? derivedSpanMm}
                      onChange={(ev) => {
                        const v = Number(ev.target.value)
                        setWristSpecs({ widthOverrideMm: Number.isFinite(v) ? v : null })
                      }}
                      className="w-16 rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] px-1.5 py-1 font-mono text-[11px] text-[var(--wl-text)]"
                    />
                    {timegrapher.wristWidthOverrideMm !== null && (
                      <button
                        type="button"
                        onClick={() => setWristSpecs({ widthOverrideMm: null })}
                        title="Reset auto ratio"
                        className="rounded border border-[var(--wl-border)] p-1 text-[var(--wl-text-muted)]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Skin Tone Selector */}
                <div>
                  <span className="mb-1.5 block text-[11px] font-medium text-[var(--wl-text-muted)]">
                    Wrist Skin Tone
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SKIN_TONE_PALETTES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setWristSpecs({ skinTone: t.id })}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] ${
                          timegrapher.wristSkinTone === t.id
                            ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-text)] font-semibold'
                            : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-black/20"
                          style={{ backgroundColor: t.base }}
                        />
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Compare Silhouette Ghost Overlay */}
                <div>
                  <span className="mb-1 block text-[11px] font-medium text-[var(--wl-text-muted)]">
                    Compare Silhouette Ghost Overlay
                  </span>
                  <select
                    value={timegrapher.compareSilhouetteId ?? ''}
                    onChange={(ev) => setCompareSilhouette(ev.target.value || null)}
                    className="w-full rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-1.5 text-xs text-[var(--wl-text)]"
                  >
                    {COMPARE_CASE_OPTIONS.map((opt) => (
                      <option key={opt.id || 'none'} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Fit Verdict Card */}
                <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--wl-text-muted)]">Lug-to-Lug / Wrist Span</span>
                    <span className={`font-mono text-base font-bold ${fitVerdict.toneClass}`}>
                      ~{wristFitRatioPct}%
                    </span>
                  </div>
                  <div className={`font-bold ${fitVerdict.toneClass}`}>{fitVerdict.title}</div>
                  <p className="text-[11px] text-[var(--wl-text-muted)]">{fitVerdict.detail}</p>
                  <div className="grid grid-cols-2 gap-1.5 border-t border-[var(--wl-border)] pt-2 font-mono text-[10px] text-[var(--wl-text)]">
                    <div>
                      Case:{' '}
                      {ext
                        ? ext.case.shape === 'round'
                          ? `Ø ${activeCaseWidthMm.toFixed(1)} mm`
                          : `${activeCaseWidthMm.toFixed(1)}×${activeCaseLengthMm.toFixed(1)} mm`
                        : caseItem.shape === 'round'
                          ? `Ø ${caseItem.diameterMm} mm`
                          : `${caseItem.widthMm}×${caseItem.lengthMm} mm`}
                    </div>
                    <div className="whitespace-nowrap">Lug-to-Lug: {activeLugToLugMm} mm</div>
                    <div className="whitespace-nowrap">Thickness: {activeThicknessMm} mm</div>
                    <div className="whitespace-nowrap">
                      Strap: {activeStrapWidthMm} mm · Lugs: {activeLugWidthMm} mm
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* SUB-VIEW 4: ATELIER BUILD & CHRONOMETER CERTIFICATE              */}
        {/* ================================================================ */}
        {timegrapher.testSubTab === 'certificate' && (
          <div className="mx-auto max-w-5xl space-y-4">
            <div className="rounded-xl border-2 border-[var(--wl-accent)]/60 bg-[var(--wl-surface)] p-5 shadow-xl space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--wl-border)] pb-3">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--wl-accent)]">
                    CalibreBench Atelier · Official Build &amp; Regulation Dossier
                  </span>
                  <h2 className="mt-0.5 text-lg font-bold text-[var(--wl-text)]">
                    {activeCaseName} · {activeDialName}
                  </h2>
                  <p className="text-xs text-[var(--wl-text-muted)]">
                    Aggregates Learn, Build ({assembly.installedPartIds.length}/{calSteps.length || '16'}), Design &amp; Test Lab telemetry ({calSpec.shortName})
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      exportCertificatePng({
                        state,
                        loadedLogoImg,
                        compatibility,
                        telemetry,
                        recordedPositions: timegrapher.recordedPositions,
                        powerSim,
                        wristSpanMm,
                        wristFitRatioPct,
                        fitVerdict: fitVerdict.title,
                        totalUsd,
                        totalInr,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-md bg-[var(--wl-accent)] px-3 py-1.5 text-xs font-semibold text-[#121417] hover:brightness-105"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Certificate (PNG)
                  </button>
                  <button
                    type="button"
                    onClick={handleExportDossierJson}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-1.5 text-xs font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Full Dossier (JSON)
                  </button>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-1.5 text-xs font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent-tech)]"
                  >
                    {copiedSummary ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" /> Copied!
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="h-3.5 w-3.5" /> Copy Summary
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                {/* Watch Thumbnail */}
                <div className="flex flex-col items-center justify-center rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 md:col-span-4">
                  <canvas
                    ref={certThumbCanvasRef}
                    className="h-[240px] w-[240px] rounded-md"
                  />
                  <div className="mt-2 text-center font-mono text-[11px] font-semibold text-[var(--wl-accent-text)]">
                    ~${totalUsd} / ~₹{totalInr.toLocaleString('en-IN')}
                  </div>
                </div>

                {/* Aggregated Specification Grid */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-8 text-xs">
                  <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-semibold text-[var(--wl-accent-text)]">
                      <Layers className="h-3.5 w-3.5" /> Build Bench Health (Assembly Bench)
                    </div>
                    <p className="text-[var(--wl-text-muted)]">
                      Calibre: <strong className="text-[var(--wl-text)]">{calSpec.shortName} ({formatJewels(calSpec.jewels)})</strong> · Steps:{' '}
                      <strong className="text-[var(--wl-text)]">
                        {assembly.installedPartIds.length}/{calSteps.length || 16}
                      </strong>
                    </p>
                    <p className="text-[var(--wl-text-muted)]">
                      Oiling Quality: <strong className="text-[#10B981]">{assembly.movementHealth.oilingQualityPct}%</strong> · Mistakes:{' '}
                      <strong className="text-[var(--wl-text)]">{assembly.mistakesCount}</strong>
                    </p>
                    <p className="text-[var(--wl-text-muted)]">
                      Diagnostics:{' '}
                      <strong className="text-[var(--wl-text)]">
                        {assembly.diagnostics.filter((d) => !d.resolved).length} open
                      </strong>
                    </p>
                  </div>

                  <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-semibold text-[var(--wl-accent-tech)]">
                      <Watch className="h-3.5 w-3.5" /> {ext ? 'Exterior Node Code (Design Studio)' : bp ? 'Custom Node Recipe (Node Builder)' : 'Custom Design & Fit (Design Studio)'}
                    </div>
                    <p className="text-[var(--wl-text-muted)]">
                      Calibre: <strong className="text-[var(--wl-text)]">{calSpec.name}</strong>
                    </p>
                    <p className="text-[var(--wl-text-muted)]">
                      Exterior: <strong className="text-[var(--wl-text)]">{ext ? `${ext.case.finish} · ${ext.case.shape}` : caseFinish.name}</strong> ·{' '}
                      <strong className="text-[var(--wl-text)] whitespace-nowrap">{activeStrapName}</strong>
                    </p>
                    <p className="text-[var(--wl-text-muted)]">
                      {ext ? (
                        <>
                          Specs:{' '}
                          <strong className="whitespace-nowrap text-[var(--wl-accent-tech)]">
                            {activeCaseWidthMm} mm · L2L {activeLugToLugMm} mm · {ext.crystal.style}
                          </strong>
                        </>
                      ) : bp ? (
                        <>
                          Gear Stages:{' '}
                          <strong className="whitespace-nowrap text-[#10B981]">
                            {bp.stages.length} ({bp.totalReductionRatio}:1 · Ø {bp.estimatedDiameterMm}×{bp.estimatedHeightMm} mm)
                          </strong>
                        </>
                      ) : (
                        <>
                          Fit Engine:{' '}
                          <strong className={compatibility.errors === 0 ? 'text-[#10B981]' : 'text-[#E75B55]'}>
                            {compatibility.errors === 0
                              ? `All Clear (${compatibility.warnings} warnings)`
                              : `${compatibility.errors} Errors`}
                          </strong>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-semibold text-[var(--wl-accent)]">
                      <Clock className="h-3.5 w-3.5" /> Timegrapher &amp; {simHorizon}h Sim
                    </div>
                    <p className="text-[var(--wl-text-muted)]">
                      Rate:{' '}
                      <strong className={rateToneClass(telemetry.rateSecPerDay, isNonMechanicalScope, calSpec.toleranceSecPerDay)}>
                        {telemetry.isSpringDrive
                          ? `~+${telemetry.rateSecPerDay} s/d · 0 dB Silent · 480 RPM`
                          : isNonMechanicalScope
                            ? telemetry.isMecaQuartz
                              ? '1 Hz + 5 bps (~+0.4 s/d)'
                              : `1 Hz (~+0.3 s/d · ${calSpec.reserveLabel})`
                            : `${telemetry.rateSecPerDay >= 0 ? '+' : ''}${telemetry.rateSecPerDay} s/d · ${telemetry.beatErrorMs.toFixed(1)} ms · ${telemetry.amplitudeDeg}°`}
                      </strong>
                    </p>
                    <p className="text-[var(--wl-text-muted)]">
                      6-Pos Delta:{' '}
                      <strong className="text-[var(--wl-text)]">
                        {isNonMechanicalScope
                          ? telemetry.isSpringDrive
                            ? '0 dB (EM-Regulator Locked)'
                            : 'N/A (Quartz)'
                          : sixPosSpread !== null
                            ? `${sixPosSpread} s/d`
                            : 'Run sweep in Timegrapher'}
                      </strong>
                    </p>
                    <p className="text-[var(--wl-text-muted)]">
                      {simHorizon}h Sim:{' '}
                      <strong className="text-[var(--wl-text)]">
                        {powerSim.isQuartz
                          ? `Continuous (${calSpec.reserveLabel})`
                          : powerSim.survived48h
                            ? `Survived (${powerSim.endReservePct}% left)`
                            : `Stopped at Hour ${powerSim.stoppedAtHour}`}
                      </strong>
                    </p>
                  </div>

                  <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-semibold text-[var(--wl-accent-tech)]">
                      <Ruler className="h-3.5 w-3.5" /> 1:1 Wrist Fit Verdict
                    </div>
                    <p className="text-[var(--wl-text-muted)]">
                      Wrist: <strong className="text-[var(--wl-text)]">{timegrapher.wristCircumferenceMm} mm</strong> (top span ~{wristSpanMm} mm)
                    </p>
                    <p className="text-[var(--wl-text-muted)]">
                      Coverage: <strong className={fitVerdict.toneClass}>~{wristFitRatioPct}% L2L/Span</strong>
                    </p>
                    <p className={`font-semibold ${fitVerdict.toneClass}`}>{fitVerdict.title}</p>
                  </div>
                </div>
              </div>

              {bp && (
                <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--wl-accent-tech)]">
                    <span>Compiled Node Graph Recipe ({bp.name})</span>
                    <span className="font-mono text-[10px] text-[var(--wl-text-muted)]">
                      {bp.stages.length} stage(s) · {bp.totalReductionRatio}:1
                    </span>
                  </div>
                  <pre className="max-h-40 overflow-auto rounded border border-[var(--wl-border)] bg-[var(--wl-bg)] p-2 font-mono text-[10px] text-[var(--wl-text)]">
                    {bp.generatedCode}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  )
}

export default TestSuite
