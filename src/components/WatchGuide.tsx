/**
 * CalibreBench — Interactive Beginner Guide Tab (`WatchGuide`).
 *
 * Includes:
 * - Track 1: Watchmaking Fundamentals (7 interactive lessons)
 * - Track 2: Custom Watch Design & Fit Handbook (6 interactive lessons + live CaseCrossSectionSVG)
 * - Searchable Plain-English Horology Glossary
 * - Bench Poster Cheat Sheets + Copy Checklist
 * - Transparent Model Scope & Physics Breakdown
 * - Local persistence under `calibrebench_guide_v1`
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Code2,
  Compass,
  Copy,
  Download,
  FileText,
  GitBranch,
  HelpCircle,
  Info,
  Layers,
  Lightbulb,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react'
import {
  CHEAT_SHEETS_DATA,
  DOC_LESSONS,
  MODEL_SCOPE_DATA,
  type DeepLinkTarget,
  type DocLesson,
} from '../data/docsContent'
import {
  GLOSSARY_CATEGORY_META,
  GLOSSARY_ENTRIES,
  type GlossaryCategory,
} from '../data/glossary'
import { CATEGORY_LABELS } from '../data/nodeTemplates'
import {
  JSON_BLUEPRINT_SCHEMA_EXAMPLE,
  JSON_TROUBLESHOOTING_TABLE,
  NODE_GUIDE_ENTRIES,
  NODE_SCRATCH_STEPS,
} from '../data/nodeGuideContent'
import { SAMPLE_BLUEPRINTS } from '../data/sampleBlueprints'
import { SOCKET_META, type NodeCategory } from '../types/nodeGraph'
import { useWatchStore, type GuideSubTab } from '../store/watchStore'
import { renderInlineCode } from '../utils/inlineCode'
import { CaseCrossSectionSVG } from './CaseCrossSectionSVG'
import { useIs2DFallback } from './WebGLViewportGuard'

const GUIDE_STORAGE_KEY = 'calibrebench_guide_v1'

interface PersistedGuideProgress {
  completedLessonIds: string[]
  quizAnswers: Record<string, number>
  dismissedWelcome: boolean
}

function readGuideProgress(): PersistedGuideProgress {
  if (typeof window === 'undefined') {
    return { completedLessonIds: [], quizAnswers: {}, dismissedWelcome: false }
  }
  try {
    const raw = window.localStorage.getItem(GUIDE_STORAGE_KEY)
    if (!raw) {
      return { completedLessonIds: [], quizAnswers: {}, dismissedWelcome: false }
    }
    const parsed = JSON.parse(raw) as Partial<PersistedGuideProgress>
    return {
      completedLessonIds: Array.isArray(parsed.completedLessonIds)
        ? parsed.completedLessonIds
        : [],
      quizAnswers:
        parsed.quizAnswers && typeof parsed.quizAnswers === 'object'
          ? parsed.quizAnswers
          : {},
      dismissedWelcome: Boolean(parsed.dismissedWelcome),
    }
  } catch {
    return { completedLessonIds: [], quizAnswers: {}, dismissedWelcome: false }
  }
}

function writeGuideProgress(next: PersistedGuideProgress): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(GUIDE_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors
  }
}

// ---------------------------------------------------------------------------
// Interactive Lesson Mini-Widgets
// ---------------------------------------------------------------------------

function GearRatioExplorerWidget() {
  const [driverTeeth, setDriverTeeth] = useState(64)
  const [pinionTeeth, setPinionTeeth] = useState(8)
  const [angleRad, setAngleRad] = useState(0)
  const theme = useWatchStore((s) => s.theme)

  useEffect(() => {
    let rafId = 0
    let lastNow = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.08, (now - lastNow) / 1000)
      lastNow = now
      setAngleRad((a) => a + dt * 0.8)
      rafId = window.requestAnimationFrame(step)
    }
    rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  const ratio = Number((driverTeeth / pinionTeeth).toFixed(2))
  const r1 = 36 + (driverTeeth - 24) * 0.25
  const r2 = 16 + (pinionTeeth - 6) * 1.15
  const gap = r1 + r2 - 2
  const cx1 = 130
  const cx2 = cx1 + gap
  const cy = 78

  const gearPath = (teeth: number, r: number) => {
    const inner = r * 0.84
    const pts: string[] = []
    for (let i = 0; i < teeth; i += 1) {
      const a0 = (i / teeth) * Math.PI * 2
      const a1 = ((i + 0.25) / teeth) * Math.PI * 2
      const a2 = ((i + 0.4) / teeth) * Math.PI * 2
      const a3 = ((i + 0.6) / teeth) * Math.PI * 2
      const a4 = ((i + 0.75) / teeth) * Math.PI * 2
      pts.push(`${Math.cos(a0) * inner},${Math.sin(a0) * inner}`)
      pts.push(`${Math.cos(a1) * inner},${Math.sin(a1) * inner}`)
      pts.push(`${Math.cos(a2) * r},${Math.sin(a2) * r}`)
      pts.push(`${Math.cos(a3) * r},${Math.sin(a3) * r}`)
      pts.push(`${Math.cos(a4) * inner},${Math.sin(a4) * inner}`)
    }
    return `M ${pts.join(' L ')} Z`
  }

  return (
    <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--wl-text)]">
          Interactive Gear Ratio Explorer
        </span>
        <span className="rounded-full bg-[var(--wl-accent-tech)]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[var(--wl-accent-tech)]">
          {driverTeeth}T → {pinionTeeth}L = {ratio}:1 Speed Step-Up
        </span>
      </div>

      <svg
        viewBox="0 0 380 156"
        className="h-36 w-full rounded-lg border border-[var(--wl-border)]"
        style={{ backgroundColor: theme === 'dark' ? '#121417' : '#F8F8F8' }}
      >
        <g transform={`translate(${cx1}, ${cy}) rotate(${(angleRad * 180) / Math.PI})`}>
          <path d={gearPath(Math.min(36, Math.round(driverTeeth / 2)), r1)} fill="#E48850" fillOpacity="0.88" stroke="#181A1F" strokeWidth="1" />
          <circle r={r1 * 0.25} fill="#DA8C9C" />
        </g>
        <g transform={`translate(${cx2}, ${cy}) rotate(${(-angleRad * ratio * 180) / Math.PI})`}>
          <path d={gearPath(pinionTeeth, r2)} fill="#7CC4FA" fillOpacity="0.9" stroke="#181A1F" strokeWidth="1" />
          <circle r={r2 * 0.26} fill="#DA8C9C" />
        </g>
        <text x={cx1} y={142} textAnchor="middle" fill="#E48850" fontSize="10" fontWeight="600">
          Driver Wheel (1×)
        </text>
        <text x={cx2} y={142} textAnchor="middle" fill="#7CC4FA" fontSize="10" fontWeight="600">
          Driven Pinion ({ratio}× faster)
        </text>
      </svg>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-[11px]">
        <label className="space-y-1">
          <div className="flex justify-between">
            <span className="text-[var(--wl-text-muted)]">Driver Wheel Teeth</span>
            <span className="font-mono font-semibold text-[var(--wl-text)]">{driverTeeth}T</span>
          </div>
          <input
            type="range"
            min={24}
            max={96}
            step={4}
            value={driverTeeth}
            onChange={(ev) => setDriverTeeth(Number(ev.target.value))}
            className="w-full"
          />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between">
            <span className="text-[var(--wl-text-muted)]">Driven Pinion Leaves</span>
            <span className="font-mono font-semibold text-[var(--wl-text)]">{pinionTeeth}L</span>
          </div>
          <input
            type="range"
            min={6}
            max={16}
            step={1}
            value={pinionTeeth}
            onChange={(ev) => setPinionTeeth(Number(ev.target.value))}
            className="w-full"
          />
        </label>
      </div>
    </div>
  )
}

function BeatRateCompareWidget() {
  const [selectedRate, setSelectedRate] = useState<'18000' | '21600' | '25200' | '28800' | 'em'>('28800')
  const [elapsedSec, setElapsedSec] = useState(0)
  const theme = useWatchStore((s) => s.theme)

  useEffect(() => {
    let rafId = 0
    const start = performance.now()
    const tick = (now: number) => {
      setElapsedSec((now - start) / 1000)
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  const bps =
    selectedRate === 'em'
      ? 0
      : Number(selectedRate) / 3600
  const mechSecAngleDeg =
    selectedRate === 'em'
      ? ((elapsedSec * 6) % 360)
      : (((Math.floor(elapsedSec * bps) / bps) * 6) % 360)
  const quartzSecAngleDeg = ((Math.floor(elapsedSec) * 6) % 360)

  const rateLabel =
    selectedRate === 'em'
      ? 'EM-Glide (0 dB Continuous)'
      : `${Number(selectedRate).toLocaleString()} vph (${bps} ticks/sec)`

  return (
    <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--wl-text)]">
          Live Beat-Rate Sweep Comparison
        </span>
        <div className="flex flex-wrap gap-1">
          {(
            [
              ['18000', '18k'],
              ['21600', '21.6k'],
              ['25200', '25.2k'],
              ['28800', '28.8k'],
              ['em', 'EM-Glide'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedRate(id)}
              className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                selectedRate === id
                  ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/20 font-semibold text-[var(--wl-accent)]'
                  : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <svg
        viewBox="0 0 420 146"
        className="h-36 w-full rounded-lg border border-[var(--wl-border)]"
        style={{ backgroundColor: theme === 'dark' ? '#121417' : '#F8F8F8' }}
      >
        {/* Left Dial: Selected Sweep */}
        <g transform="translate(110, 66)">
          <circle r="46" fill={theme === 'dark' ? '#1A1D22' : '#FFFFFF'} stroke="#C8A96A" strokeWidth="1.5" />
          <g transform={`rotate(${mechSecAngleDeg})`}>
            <line x1="0" y1="10" x2="0" y2="-40" stroke="#7CC4FA" strokeWidth="2.2" strokeLinecap="round" />
          </g>
          <circle r="3.5" fill="#C8A96A" />
        </g>
        <text x="110" y="130" textAnchor="middle" fill="#7CC4FA" fontSize="10" fontWeight="600">
          {rateLabel}
        </text>

        {/* Right Dial: 1 Hz Quartz Reference */}
        <g transform="translate(310, 66)">
          <circle r="46" fill={theme === 'dark' ? '#1A1D22' : '#FFFFFF'} stroke="#64748B" strokeWidth="1.5" />
          <g transform={`rotate(${quartzSecAngleDeg})`}>
            <line x1="0" y1="10" x2="0" y2="-40" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
          </g>
          <circle r="3.5" fill="#10B981" />
        </g>
        <text x="310" y="130" textAnchor="middle" fill="#10B981" fontSize="10" fontWeight="600">
          Quartz Reference (1 Hz tick)
        </text>
      </svg>
    </div>
  )
}

function TimegrapherVisualizerWidget() {
  const [rateSecPerDay, setRateSecPerDay] = useState(8)
  const [beatErrorMs, setBeatErrorMs] = useState(0.8)
  const theme = useWatchStore((s) => s.theme)

  const slopePx = -rateSecPerDay * 0.95
  const splitPx = beatErrorMs * 11

  const dotsUpper: Array<{ x: number; y: number }> = []
  const dotsLower: Array<{ x: number; y: number }> = []
  for (let i = 0; i < 24; i += 1) {
    const x = 32 + i * 14
    const baseY = 78 + (i / 23 - 0.5) * slopePx
    dotsUpper.push({ x, y: baseY - splitPx / 2 })
    dotsLower.push({ x, y: baseY + splitPx / 2 })
  }

  return (
    <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--wl-text)]">
          Slope &amp; Beat-Error Trace Visualizer
        </span>
        <span className="font-mono text-[11px] text-[var(--wl-accent-tech)]">
          {rateSecPerDay >= 0 ? `+${rateSecPerDay}` : rateSecPerDay} s/d · {beatErrorMs.toFixed(1)} ms
        </span>
      </div>

      <svg
        viewBox="0 0 380 144"
        className="h-32 w-full rounded-lg border border-[var(--wl-border)]"
        style={{ backgroundColor: theme === 'dark' ? '#0B0E12' : '#F8FAFC' }}
      >
        <line x1="20" y1="78" x2="360" y2="78" stroke="rgba(148,155,168,0.28)" strokeDasharray="4 4" strokeWidth="1" />
        {dotsUpper.map((p, idx) => (
          <circle key={`u_${idx}`} cx={p.x} cy={p.y} r="2.2" fill="#7CC4FA" />
        ))}
        {dotsLower.map((p, idx) => (
          <circle key={`l_${idx}`} cx={p.x} cy={p.y} r="2.2" fill="#C8A96A" />
        ))}
        <text x="24" y="22" fill={rateSecPerDay > 2 ? '#F59E0B' : rateSecPerDay < -2 ? '#7CC4FA' : '#10B981'} fontSize="10" fontWeight="600">
          {rateSecPerDay > 2
            ? 'Sloping Up = Running Fast (+s/d)'
            : rateSecPerDay < -2
              ? 'Sloping Down = Running Slow (-s/d)'
              : 'Flat Horizontal = Near Zero Rate'}
        </text>
        <text x="24" y="130" fill={beatErrorMs <= 0.3 ? '#10B981' : '#F59E0B'} fontSize="10" fontWeight="600">
          {beatErrorMs <= 0.3
            ? 'Single Crisp Line = Balanced Tick / Tock (≤ 0.3 ms)'
            : `Split Parallel Lines (${beatErrorMs.toFixed(1)} ms Beat Error)`}
        </text>
      </svg>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-[11px]">
        <label className="space-y-1">
          <div className="flex justify-between">
            <span className="text-[var(--wl-text-muted)]">Rate (Slope)</span>
            <span className="font-mono font-semibold text-[var(--wl-text)]">
              {rateSecPerDay >= 0 ? `+${rateSecPerDay}` : rateSecPerDay} s/d
            </span>
          </div>
          <input
            type="range"
            min={-30}
            max={30}
            step={1}
            value={rateSecPerDay}
            onChange={(ev) => setRateSecPerDay(Number(ev.target.value))}
            className="w-full"
          />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between">
            <span className="text-[var(--wl-text-muted)]">Beat Error (Split)</span>
            <span className="font-mono font-semibold text-[var(--wl-text)]">
              {beatErrorMs.toFixed(1)} ms
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={2.0}
            step={0.1}
            value={beatErrorMs}
            onChange={(ev) => setBeatErrorMs(Number(ev.target.value))}
            className="w-full"
          />
        </label>
      </div>
    </div>
  )
}

const ANATOMY_PARTS: Array<{
  id: string
  label: string
  desc: string
  highlightRect: { x: number; y: number; w: number; h: number }
}> = [
  {
    id: 'crystal',
    label: 'Crystal',
    desc: 'Top transparent lens (sapphire or mineral glass) protecting the hands and dial.',
    highlightRect: { x: 132, y: 34, w: 156, h: 16 },
  },
  {
    id: 'bezel',
    label: 'Bezel',
    desc: 'Top outer frame locking the crystal down; fixed fluted/smooth ring or 60-minute rotating diver bezel.',
    highlightRect: { x: 108, y: 40, w: 204, h: 22 },
  },
  {
    id: 'rehaut',
    label: 'Rehaut / Chapter Ring',
    desc: 'Inner sloped wall or angled minute-track ring framing the dial beneath the crystal edge.',
    highlightRect: { x: 124, y: 52, w: 172, h: 20 },
  },
  {
    id: 'hands',
    label: 'Hands',
    desc: 'Hour, Minute, and optional Seconds pointers pressed onto stepped central movement posts.',
    highlightRect: { x: 156, y: 66, w: 108, h: 18 },
  },
  {
    id: 'dial',
    label: 'Dial',
    desc: 'The finished watch face plate (~0.4 mm thick) sitting directly above the movement top deck.',
    highlightRect: { x: 126, y: 80, w: 168, h: 16 },
  },
  {
    id: 'case',
    label: 'Mid-Case Body',
    desc: 'Machined housing containing the cylindrical/rectangular cavity and movement spacer wall.',
    highlightRect: { x: 96, y: 56, w: 228, h: 78 },
  },
  {
    id: 'crown',
    label: 'Crown & Stem',
    desc: 'Outer 3 o’clock knob coupled by a steel stem into Position 0 (Wind/Run), 1 (Date), and 2 (Hack).',
    highlightRect: { x: 318, y: 78, w: 38, h: 32 },
  },
  {
    id: 'lugs',
    label: 'Lugs',
    desc: 'Four curved corner horns bridging the watch case out toward the wrist strap.',
    highlightRect: { x: 64, y: 76, w: 46, h: 52 },
  },
  {
    id: 'spring_bar',
    label: 'Spring Bars',
    desc: 'Quick-compress steel pins anchored between lug holes to hold straps or steel bracelets safely.',
    highlightRect: { x: 66, y: 88, w: 26, h: 26 },
  },
  {
    id: 'strap',
    label: 'Strap / Bracelet',
    desc: 'Sized cleanly to Lug Width (19, 20, or 22 mm) so spring bars never rattle or pinch.',
    highlightRect: { x: 16, y: 82, w: 58, h: 38 },
  },
]

function WatchAnatomyWidget() {
  const [selectedId, setSelectedId] = useState<string>('crystal')
  const theme = useWatchStore((s) => s.theme)
  const active = ANATOMY_PARTS.find((p) => p.id === selectedId) ?? ANATOMY_PARTS[0]

  return (
    <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--wl-text)]">
          Interactive Watch Anatomy Cutaway (Click Any Part)
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ANATOMY_PARTS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelectedId(p.id)}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
              selectedId === p.id
                ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 font-semibold text-[var(--wl-accent-tech)]'
                : 'border-[var(--wl-border)] bg-[var(--wl-surface)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <svg
        viewBox="0 0 380 156"
        className="h-40 w-full rounded-lg border border-[var(--wl-border)]"
        style={{ backgroundColor: theme === 'dark' ? '#121417' : '#F8F8F8' }}
      >
        {/* Strap + Lugs Left */}
        <rect x="18" y="88" width="56" height="26" rx="4" fill="#4B3626" />
        <path d="M 68 82 L 106 72 L 106 124 L 68 118 Z" fill="#94A3B8" />
        <circle cx="78" cy="100" r="5" fill="#E2E8F0" stroke="#1E293B" strokeWidth="1" />

        {/* Case Housing */}
        <rect x="102" y="56" width="216" height="72" rx="8" fill="#64748B" fillOpacity="0.45" stroke="#94A3B8" strokeWidth="1.5" />
        {/* Bezel Rim */}
        <rect x="112" y="44" width="196" height="16" rx="3" fill="#CBD5E1" fillOpacity="0.7" />
        {/* Crystal */}
        <rect x="134" y="38" width="152" height="10" rx="4" fill="#7CC4FA" fillOpacity="0.35" stroke="#7CC4FA" strokeWidth="1.2" />
        {/* Rehaut */}
        <rect x="128" y="52" width="164" height="18" fill="none" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="3 2" />
        {/* Hands */}
        <line x1="164" y1="73" x2="256" y2="73" stroke="#E8EEF5" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="210" y1="70" x2="210" y2="85" stroke="#F06449" strokeWidth="3" />
        {/* Dial */}
        <rect x="130" y="82" width="160" height="8" rx="1" fill="#C8A96A" />
        {/* Movement block inside case */}
        <rect x="134" y="92" width="152" height="28" rx="2" fill="#334155" />
        {/* Crown & Stem */}
        <line x1="286" y1="96" x2="326" y2="96" stroke="#CBD5E1" strokeWidth="3" />
        <rect x="322" y="83" width="16" height="26" rx="3" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />

        {/* Active Highlight Ring */}
        <rect
          x={active.highlightRect.x}
          y={active.highlightRect.y}
          width={active.highlightRect.w}
          height={active.highlightRect.h}
          rx="5"
          fill="#7CC4FA"
          fillOpacity="0.16"
          stroke="#7CC4FA"
          strokeWidth="2"
          strokeDasharray="5 3"
        />
      </svg>

      <div className="rounded-lg border border-[var(--wl-accent-tech)]/40 bg-[var(--wl-accent-tech)]/10 px-3 py-2 text-xs text-[var(--wl-text)]">
        <strong className="text-[var(--wl-accent-tech)]">{active.label}:</strong> {active.desc}
      </div>
    </div>
  )
}

function LessonInteractiveDiagram({
  lesson,
  onNavigate,
}: {
  lesson: DocLesson
  onNavigate: (target: DeepLinkTarget) => void
}) {
  const theme = useWatchStore((s) => s.theme)

  switch (lesson.diagramType) {
    case 'gear_ratio_explorer':
      return <GearRatioExplorerWidget />
    case 'beat_rate_compare':
      return <BeatRateCompareWidget />
    case 'timegrapher_trace':
      return <TimegrapherVisualizerWidget />
    case 'watch_anatomy':
      return <WatchAnatomyWidget />
    case 'vertical_stack':
      return <CaseCrossSectionSVG />
    case 'four_systems':
      return (
        <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3.5">
          <div className="mb-2 text-xs font-semibold text-[var(--wl-text)]">
            Every Timepiece Follows This 4-Stage Pipeline
          </div>
          <svg
            viewBox="0 0 560 92"
            className="h-24 w-full rounded-lg border border-[var(--wl-border)]"
            style={{ backgroundColor: theme === 'dark' ? '#121417' : '#F8F8F8' }}
          >
            {[
              { x: 14, col: '#E75B55', title: '1. Energy', sub: 'Barrel / Cell' },
              { x: 152, col: '#E48850', title: '2. Train', sub: 'Gear / IC ÷2¹⁵' },
              { x: 290, col: '#4BAFA7', title: '3. Regulator', sub: 'Fork / Crystal / EM' },
              { x: 428, col: '#C8A96A', title: '4. Display', sub: 'H · M · S Hands' },
            ].map((b, idx) => (
              <g key={b.title}>
                <rect x={b.x} y="16" width="118" height="58" rx="8" fill={`${b.col}18`} stroke={b.col} strokeWidth="1.5" />
                <text x={b.x + 59} y="39" textAnchor="middle" fill={b.col} fontSize="11.5" fontWeight="700">
                  {b.title}
                </text>
                <text x={b.x + 59} y="56" textAnchor="middle" fill={theme === 'dark' ? '#949BA8' : '#4B5563'} fontSize="9.5">
                  {b.sub}
                </text>
                {idx < 3 && (
                  <path d={`M ${b.x + 120} 45 L ${b.x + 135} 45`} stroke="#7CC4FA" strokeWidth="2" markerEnd="url(#cb-arrow)" />
                )}
              </g>
            ))}
            <defs>
              <marker id="cb-arrow" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="#7CC4FA" />
              </marker>
            </defs>
          </svg>
        </div>
      )
    case 'power_winding':
      return (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
          <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-1">
            <div className="font-semibold text-[#E75B55]">Manual Crown Wind</div>
            <p className="text-[11px] text-[var(--wl-text-muted)]">
              Position 0 turns coil the barrel arbor directly while the click holds tension.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-1">
            <div className="font-semibold text-[#C8A96A]">Auto Wrist Rotor</div>
            <p className="text-[11px] text-[var(--wl-text-muted)]">
              Twin-Pawl Levers or dual Reversing Wheels rectify any swing into stored turns.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-1">
            <div className="font-semibold text-[#10B981]">Silver-Oxide Cell</div>
            <p className="text-[11px] text-[var(--wl-text-muted)]">
              Supplies ~1.55 V micro-pulses lasting ~3 to 5 years with zero winding.
            </p>
          </div>
        </div>
      )
    case 'three_architectures':
      return (
        <div className="space-y-2.5">
          <div className="overflow-x-auto rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface-alt)]">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b border-[var(--wl-border)] bg-[var(--wl-surface)] text-[10px] uppercase text-[var(--wl-text-muted)]">
                <tr>
                  <th className="px-3 py-2">Calibre</th>
                  <th className="px-3 py-2">Architecture</th>
                  <th className="px-3 py-2">Cadence</th>
                  <th className="px-3 py-2">Reserve</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wl-border)] text-[var(--wl-text)]">
                <tr><td className="px-3 py-1.5 font-semibold text-[#E48850]">CB-216</td><td className="px-3 py-1.5">Twin-Pawl Lever Auto</td><td className="px-3 py-1.5 font-mono">21,600 vph (3 Hz)</td><td className="px-3 py-1.5 font-mono">~41 h</td></tr>
                <tr><td className="px-3 py-1.5 font-semibold text-[#E75B55]">CB-252</td><td className="px-3 py-1.5">Twin-Barrel Dual-Impulse</td><td className="px-3 py-1.5 font-mono">25,200 vph (3.5 Hz)</td><td className="px-3 py-1.5 font-mono">~60 h</td></tr>
                <tr><td className="px-3 py-1.5 font-semibold text-[#7CC4FA]">CB-288</td><td className="px-3 py-1.5">Overcoil Hollow-Lattice</td><td className="px-3 py-1.5 font-mono">28,800 vph (4 Hz)</td><td className="px-3 py-1.5 font-mono">~70 h</td></tr>
                <tr><td className="px-3 py-1.5 font-semibold text-[#DDA08E]">CB-33U</td><td className="px-3 py-1.5">Ultra-Thin Peripheral 3.3 mm</td><td className="px-3 py-1.5 font-mono">28,800 vph (4 Hz)</td><td className="px-3 py-1.5 font-mono">~70 h</td></tr>
                <tr><td className="px-3 py-1.5 font-semibold text-[#34D399]">CB-Q10</td><td className="px-3 py-1.5">Quartz 32,768 Hz ÷ 2¹⁵</td><td className="px-3 py-1.5 font-mono">1 Hz step (60 bpm)</td><td className="px-3 py-1.5 font-mono">~5 yr cell</td></tr>
                <tr><td className="px-3 py-1.5 font-semibold text-[#F06449]">CB-HC5</td><td className="px-3 py-1.5">Hybrid Mech-Reset Chrono</td><td className="px-3 py-1.5 font-mono">1 Hz + 5 bps sweep</td><td className="px-3 py-1.5 font-mono">~3 yr cell</td></tr>
                <tr><td className="px-3 py-1.5 font-semibold text-[#38BDF8]">CB-EG72</td><td className="px-3 py-1.5">Triple-Mode EM-Glide</td><td className="px-3 py-1.5 font-mono">0 dB / 8 rps Glide</td><td className="px-3 py-1.5 font-mono">~72 h</td></tr>
              </tbody>
            </table>
          </div>
          {lesson.secondaryLinks && (
            <div className="flex flex-wrap gap-2">
              {lesson.secondaryLinks.map((lnk) => (
                <button
                  key={lnk.label}
                  type="button"
                  onClick={() => onNavigate(lnk)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--wl-accent-tech)]/50 bg-[var(--wl-accent-tech)]/12 px-2.5 py-1 text-[11px] font-semibold text-[var(--wl-accent-tech)] hover:brightness-110"
                >
                  {lnk.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    case 'jewels_oiling':
      return (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
          <div className="rounded-lg border border-[#7CC4FA]/40 bg-[#7CC4FA]/10 p-3 space-y-1">
            <div className="font-semibold text-[#7CC4FA]">Oiler A (Light Precision Oil)</div>
            <p className="text-[11px] text-[var(--wl-text-muted)]">
              For fast train pivots, exit pallet stones &amp; shock cap jewels. Minimizes drag so amplitude climbs cleanly.
            </p>
          </div>
          <div className="rounded-lg border border-[#C8A96A]/40 bg-[#C8A96A]/10 p-3 space-y-1">
            <div className="font-semibold text-[#C8A96A]">Oiler B (Heavy High-Load Grease)</div>
            <p className="text-[11px] text-[var(--wl-text-muted)]">
              For barrel arbors, keyless sliding clutches, and winding stems carrying heavy sliding forces.
            </p>
          </div>
        </div>
      )
    case 'fit_math':
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
          {CHEAT_SHEETS_DATA.fiveRuleFitMath.map((item) => (
            <div key={item.rule} className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-2.5">
              <div className="font-semibold text-[var(--wl-accent)]">{item.rule}</div>
              <div className="mt-0.5 font-mono text-[10.5px] text-[var(--wl-text)]">{item.formula}</div>
            </div>
          ))}
        </div>
      )
    case 'dial_safe_zones':
      return (
        <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3.5 space-y-2">
          <div className="text-xs font-semibold text-[var(--wl-text)]">
            Dial Custom Logo &amp; Index Safe Margins
          </div>
          <svg
            viewBox="0 0 240 156"
            className="h-36 w-full rounded-lg border border-[var(--wl-border)]"
            style={{ backgroundColor: theme === 'dark' ? '#121417' : '#F8F8F8' }}
          >
            <g transform="translate(120, 78)">
              <circle r="62" fill="#183A6B" stroke="#94A3B8" strokeWidth="1.5" />
              <circle r="48" fill="none" stroke="#10B981" strokeDasharray="4 3" strokeWidth="1.3" />
              <circle r="13" fill="none" stroke="#E75B55" strokeDasharray="3 2" strokeWidth="1.2" />
              <rect x="34" y="-7" width="16" height="14" rx="2" fill="#0F172A" stroke="#C8A96A" strokeWidth="1" />
              <rect x="-24" y="-34" width="48" height="16" rx="3" fill="#10B981" fillOpacity="0.22" stroke="#10B981" strokeWidth="1" />
              <text x="0" y="-23" textAnchor="middle" fill="#10B981" fontSize="8" fontWeight="700">SAFE LOGO</text>
              <circle r="3" fill="#E8EEF5" />
            </g>
          </svg>
        </div>
      )
    case 'wrist_proportions':
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
          {[
            { band: 'Slender (< 165 mm)', caseRef: '34–38 mm / 25.5 Brancard', lugRef: '18–19 mm lug' },
            { band: 'Medium (165–190 mm)', caseRef: '38–41 mm Sport / Dress', lugRef: '20 mm standard lug' },
            { band: 'Broad (> 190 mm)', caseRef: '40–47 mm Diver / Dome', lugRef: '20–22 mm wide strap' },
          ].map((r) => (
            <div key={r.band} className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-2.5 space-y-0.5">
              <div className="font-semibold text-[var(--wl-accent-tech)]">{r.band}</div>
              <div className="text-[11px] text-[var(--wl-text)]">{r.caseRef}</div>
              <div className="font-mono text-[10px] text-[var(--wl-text-muted)]">{r.lugRef}</div>
            </div>
          ))}
        </div>
      )
    case 'six_position_spread':
      return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-xs">
          {[
            { code: 'DU · Dial Up', rate: '+2 s/d', amp: '~276°', note: 'Flat baseline bench orientation' },
            { code: 'DD · Dial Down', rate: '+1 s/d', amp: '~272°', note: 'Checks upper cap jewel cleanliness' },
            { code: 'CU · Crown Up', rate: '-1 s/d', amp: '~241°', note: 'Natural ~30° gravity pivot drop' },
            { code: 'CD · Crown Down', rate: '+0 s/d', amp: '~239°', note: 'Matches arms hanging relaxed standing' },
            { code: 'CL · Crown Left', rate: '-2 s/d', amp: '~240°', note: '6h vertical resting orientation' },
            { code: 'CR · Crown Right', rate: '+1 s/d', amp: '~243°', note: 'Healthy spread = Max − Min ≤ 5 s/d' },
          ].map((pos) => (
            <div key={pos.code} className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-2.5 space-y-1">
              <div className="font-semibold text-[var(--wl-accent-tech)]">{pos.code}</div>
              <div className="flex items-center justify-between font-mono text-[11px] text-[var(--wl-text)]">
                <span>{pos.rate}</span>
                <span className="text-[var(--wl-accent)]">{pos.amp}</span>
              </div>
              <p className="text-[10px] text-[var(--wl-text-muted)]">{pos.note}</p>
            </div>
          ))}
        </div>
      )
    case 'water_resistance_seals':
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
          <div className="rounded-lg border border-[#7CC4FA]/40 bg-[#7CC4FA]/10 p-3 space-y-1">
            <div className="font-semibold text-[#7CC4FA]">1. Crystal Gasket</div>
            <p className="text-[11px] text-[var(--wl-text-muted)]">
              Compressed optical nylon ring wedging the ~9 Mohs sapphire lens securely inside the upper bezel rim.
            </p>
          </div>
          <div className="rounded-lg border border-[#C8A96A]/40 bg-[#C8A96A]/10 p-3 space-y-1">
            <div className="font-semibold text-[#C8A96A]">2. Crown Tube &amp; O-Rings</div>
            <p className="text-[11px] text-[var(--wl-text-muted)]">
              Dual greased rubber O-rings sealing the moving 3h winding stem (plus extra pusher rings on chronographs).
            </p>
          </div>
          <div className="rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 p-3 space-y-1">
            <div className="font-semibold text-[#10B981]">3. Caseback Seal Ring</div>
            <p className="text-[11px] text-[var(--wl-text-muted)]">
              Clean silicone-greased gasket compressed flush under the screwed steel or exhibition back.
            </p>
          </div>
        </div>
      )
    default:
      return null
  }
}

// ---------------------------------------------------------------------------
// Main Interactive Guide Component (`Guide` Tab)
// ---------------------------------------------------------------------------

export function WatchGuide() {
  const activeGuideSubTab = useWatchStore((s) => s.activeGuideSubTab)
  const activeGuideLessonId = useWatchStore((s) => s.activeGuideLessonId)
  const guideDismissedWelcome = useWatchStore((s) => s.guideDismissedWelcome)
  const setGuideSubTab = useWatchStore((s) => s.setGuideSubTab)
  const setActiveGuideLesson = useWatchStore((s) => s.setActiveGuideLesson)
  const jumpToGuideLink = useWatchStore((s) => s.jumpToGuideLink)
  const loadNodeGraphInBuilder = useWatchStore((s) => s.loadNodeGraphInBuilder)

  const [progress, setProgress] = useState<PersistedGuideProgress>(() => readGuideProgress())
  const [glossarySearch, setGlossarySearch] = useState('')
  const [glossaryCat, setGlossaryCat] = useState<'all' | GlossaryCategory>('all')
  const [mobileLessonsOpen, setMobileLessonsOpen] = useState(false)
  const [copiedChecklist, setCopiedChecklist] = useState(false)
  const [nodeCatFilter, setNodeCatFilter] = useState<'all' | NodeCategory>('all')
  const [openBlueprintJsonId, setOpenBlueprintJsonId] = useState<string | null>(null)
  const [copiedBlueprintId, setCopiedBlueprintId] = useState<string | null>(null)
  const [copiedSchemaExample, setCopiedSchemaExample] = useState(false)
  const contentScrollRef = useRef<HTMLDivElement | null>(null)
  const is2D = useIs2DFallback()
  const viewDim = is2D ? '2D' : '3D'

  useEffect(() => {
    writeGuideProgress({
      ...progress,
      dismissedWelcome: guideDismissedWelcome || progress.dismissedWelcome,
    })
  }, [progress, guideDismissedWelcome])

  const watchmakingLessons = useMemo(
    () => DOC_LESSONS.filter((l) => l.track === 'watchmaking'),
    [],
  )
  const designLessons = useMemo(
    () => DOC_LESSONS.filter((l) => l.track === 'design'),
    [],
  )

  const activeTrackLessons =
    activeGuideSubTab === 'design' ? designLessons : watchmakingLessons
  const currentLesson =
    activeTrackLessons.find((l) => l.id === activeGuideLessonId) ?? activeTrackLessons[0]

  useEffect(() => {
    if (
      (activeGuideSubTab === 'watchmaking' || activeGuideSubTab === 'design') &&
      currentLesson &&
      currentLesson.id !== activeGuideLessonId
    ) {
      setActiveGuideLesson(currentLesson.id, currentLesson.track)
    }
  }, [activeGuideSubTab, activeGuideLessonId, currentLesson, setActiveGuideLesson])

  const completedSet = useMemo(
    () => new Set(progress.completedLessonIds),
    [progress.completedLessonIds],
  )
  const trackCompletedCount = activeTrackLessons.filter((l) => completedSet.has(l.id)).length
  const currentIndex = activeTrackLessons.findIndex((l) => l.id === currentLesson.id)
  const prevLesson = currentIndex > 0 ? activeTrackLessons[currentIndex - 1] : null
  const nextLesson =
    currentIndex >= 0 && currentIndex < activeTrackLessons.length - 1
      ? activeTrackLessons[currentIndex + 1]
      : null

  const toggleLessonComplete = (lessonId: string) => {
    setProgress((prev) => {
      const exists = prev.completedLessonIds.includes(lessonId)
      return {
        ...prev,
        completedLessonIds: exists
          ? prev.completedLessonIds.filter((id) => id !== lessonId)
          : [...prev.completedLessonIds, lessonId],
      }
    })
  }

  const handleSelectQuizAnswer = (questionKey: string, optionIdx: number) => {
    setProgress((prev) => ({
      ...prev,
      quizAnswers: {
        ...prev.quizAnswers,
        [questionKey]: optionIdx,
      },
    }))
  }

  const handleCopyBlueprintJson = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedBlueprintId(id)
      window.setTimeout(() => setCopiedBlueprintId(null), 2000)
    } catch {
      // Ignore sandboxed clipboard denials
    }
  }

  const filteredNodesGuide = useMemo(
    () =>
      nodeCatFilter === 'all'
        ? NODE_GUIDE_ENTRIES
        : NODE_GUIDE_ENTRIES.filter((n) => n.category === nodeCatFilter),
    [nodeCatFilter],
  )

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase()
    return GLOSSARY_ENTRIES.filter((entry) => {
      if (glossaryCat !== 'all' && entry.category !== glossaryCat) return false
      if (!q) return true
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.shortDef.toLowerCase().includes(q) ||
        (entry.analogy?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [glossarySearch, glossaryCat])

  const handleCopyChecklist = async () => {
    const lines = [
      'CalibreBench — 5-Rule Fit Math & Diagnosis Checklist',
      '',
      ...CHEAT_SHEETS_DATA.fiveRuleFitMath.map((r) => `- ${r.rule}: ${r.formula}`),
      '',
      'Quick Symptom Diagnosis:',
      ...CHEAT_SHEETS_DATA.symptomsQuickDiagnosis.map(
        (s) => `- Symptom: ${s.symptom} | Fix: ${s.fix}`,
      ),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(lines)
      setCopiedChecklist(true)
      window.setTimeout(() => setCopiedChecklist(false), 2200)
    } catch {
      // Ignore sandboxed clipboard denials
    }
  }

  const selectLessonAndScroll = (lesson: DocLesson) => {
    setActiveGuideLesson(lesson.id, lesson.track)
    setMobileLessonsOpen(false)
    contentScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const SUB_PILLS: Array<{ id: GuideSubTab; label: string; icon: typeof BookOpen }> = [
    { id: 'watchmaking', label: `Watchmaking (${watchmakingLessons.length})`, icon: Compass },
    { id: 'design', label: `Custom Design (${designLessons.length})`, icon: Layers },
    { id: 'node_builder', label: 'Node Guide', icon: GitBranch },
    { id: 'glossary', label: `Glossary (${GLOSSARY_ENTRIES.length})`, icon: HelpCircle },
    { id: 'cheat_sheets', label: 'Cheat Sheets', icon: FileText },
    { id: 'model_scope', label: 'Model Scope', icon: Info },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--wl-bg)]">
      {/* Top Guide Navigation Sub-Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-2 sm:px-5">
        <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto pr-2">
          {SUB_PILLS.map(({ id, label, icon: Icon }) => {
            const active = activeGuideSubTab === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={(ev) => {
                  ev.currentTarget.blur()
                  setGuideSubTab(id)
                }}
                className={`wl-tab-pill inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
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

        <span className="hidden text-[11px] font-mono text-[var(--wl-text-muted)] lg:inline">
          Overall Progress: {completedSet.size}/{DOC_LESSONS.length} lessons completed
        </span>
      </div>

      {/* Main Stage */}
      {(activeGuideSubTab === 'watchmaking' || activeGuideSubTab === 'design') && (
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Mobile Lesson Selector Drawer Toggle */}
          <div className="shrink-0 border-b border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileLessonsOpen((v) => !v)}
              className="flex w-full items-center justify-between rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-2 text-xs font-semibold text-[var(--wl-text)]"
            >
              <span className="truncate">
                {String(currentLesson.order).padStart(2, '0')} · {currentLesson.title}
              </span>
              {mobileLessonsOpen ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[var(--wl-text-muted)]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-[var(--wl-text-muted)]" />
              )}
            </button>
            {mobileLessonsOpen && (
              <div className="wl-pop-in mt-2 max-h-60 space-y-1 overflow-y-auto rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)] p-2">
                {activeTrackLessons.map((lesson) => {
                  const done = completedSet.has(lesson.id)
                  const active = lesson.id === currentLesson.id
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => selectLessonAndScroll(lesson)}
                      className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs ${
                        active
                          ? 'bg-[var(--wl-accent)]/15 font-semibold text-[var(--wl-accent-text)]'
                          : 'text-[var(--wl-text)] hover:bg-[var(--wl-surface-alt)]'
                      }`}
                    >
                      <span className="truncate">
                        {String(lesson.order).padStart(2, '0')} · {lesson.title}
                      </span>
                      {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Desktop Left Lesson Sidebar */}
          <aside className="hidden lg:flex lg:w-[290px] shrink-0 flex-col border-r border-[var(--wl-border)] bg-[var(--wl-surface)] p-3.5">
            <div className="mb-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--wl-text)]">
                  {activeGuideSubTab === 'watchmaking'
                    ? 'Track 1 · Watchmaking'
                    : 'Track 2 · Custom Design'}
                </span>
                <span className="font-mono text-[11px] text-[var(--wl-accent-text)]">
                  {trackCompletedCount}/{activeTrackLessons.length}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--wl-border)]">
                <div
                  className="h-full rounded-full bg-[var(--wl-accent)]"
                  style={{
                    width: `${Math.round((trackCompletedCount / Math.max(1, activeTrackLessons.length)) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
              {activeTrackLessons.map((lesson) => {
                const done = completedSet.has(lesson.id)
                const active = lesson.id === currentLesson.id
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => selectLessonAndScroll(lesson)}
                    className={`w-full rounded-lg border p-2.5 text-left text-xs transition ${
                      active
                        ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/12'
                        : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] hover:border-[var(--wl-accent-tech)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`font-semibold leading-snug ${
                          active ? 'text-[var(--wl-accent-text)]' : 'text-[var(--wl-text)]'
                        }`}
                      >
                        {String(lesson.order).padStart(2, '0')} · {lesson.title}
                      </span>
                      {done && (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                      )}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-[var(--wl-text-muted)]">
                      <span>~{lesson.estMinutes} min read</span>
                      {done && <span className="text-[#10B981]">Done</span>}
                    </div>
                  </button>
                )
              })}
            </div>
          </aside>

          {/* Right Lesson Content & Interactive Widget Stage */}
          <div ref={contentScrollRef} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <div key={currentLesson.id} className="wl-view-enter mx-auto max-w-3xl space-y-5">
              {/* Header & Complete Toggle */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--wl-border)] pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--wl-accent-tech)]">
                    <span>
                      {currentLesson.track === 'watchmaking'
                        ? 'WATCHMAKING FUNDAMENTALS'
                        : 'CUSTOM DESIGN HANDBOOK'}
                    </span>
                    <span>·</span>
                    <span>
                      LESSON {currentLesson.order} OF {activeTrackLessons.length}
                    </span>
                    <span>·</span>
                    <span>~{currentLesson.estMinutes} MIN</span>
                  </div>
                  <h1 className="text-lg font-bold text-[var(--wl-text)] sm:text-xl">
                    {currentLesson.title}
                  </h1>
                  <p className="text-xs text-[var(--wl-text-muted)] sm:text-sm">
                    {currentLesson.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleLessonComplete(currentLesson.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    completedSet.has(currentLesson.id)
                      ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                      : 'border-[var(--wl-border)] bg-[var(--wl-surface)] text-[var(--wl-text)] hover:border-[var(--wl-accent)]'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  {completedSet.has(currentLesson.id) ? 'Completed' : 'Mark Completed'}
                </button>
              </div>

              {/* Plain-English Overview */}
              <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 text-xs leading-relaxed text-[var(--wl-text)] sm:text-[13px]">
                <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--wl-accent-tech)]">
                  In Plain English
                </div>
                {renderInlineCode(currentLesson.overview)}
              </div>

              {/* Everyday Analogy Box */}
              <div className="rounded-xl border border-[var(--wl-accent)]/40 bg-[var(--wl-accent)]/10 p-3.5 text-xs leading-relaxed text-[var(--wl-text)]">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-[var(--wl-accent-text)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Everyday Analogy
                </div>
                {renderInlineCode(currentLesson.analogy)}
              </div>

              {/* How It Works Step-by-Step */}
              <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--wl-text-muted)]">
                  How It Works Step-by-Step
                </h2>
                <ol className="space-y-2 text-xs leading-relaxed text-[var(--wl-text)] sm:text-[13px]">
                  {currentLesson.howItWorks.map((stepLine, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--wl-accent)]/18 font-mono text-[10px] font-bold text-[var(--wl-accent-text)]">
                        {idx + 1}
                      </span>
                      <span>{renderInlineCode(stepLine.replace(/^\d+\.\s+/, ''))}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Key Scannable Takeaways */}
              <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--wl-text-muted)]">
                  Key Takeaways
                </h2>
                <ul className="space-y-2 text-xs leading-relaxed text-[var(--wl-text)] sm:text-[13px]">
                  {currentLesson.keyPoints.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--wl-accent-tech)]" />
                      <span>{renderInlineCode(pt)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Typical Numbers Reference Grid */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {currentLesson.typicalNumbers.map((num) => (
                  <div
                    key={num.label}
                    className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-2 text-xs"
                  >
                    <div className="text-[10px] text-[var(--wl-text-muted)]">{num.label}</div>
                    <div className="mt-0.5 font-mono text-[11px] font-semibold text-[var(--wl-accent-tech)]">
                      {renderInlineCode(num.value)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Interactive SVG / Simulator Widget */}
              <LessonInteractiveDiagram
                lesson={currentLesson}
                onNavigate={jumpToGuideLink}
              />

              {/* Watchmaker Tip + Common Misconception */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                <div className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/8 p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-[#10B981]">
                    <Lightbulb className="h-3.5 w-3.5" />
                    Watchmaker Bench Tip
                  </div>
                  <p className="leading-relaxed text-[var(--wl-text)]">
                    {renderInlineCode(currentLesson.watchmakerTip)}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-500/35 bg-amber-500/8 p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-500">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Common Misconception
                  </div>
                  <p className="text-[var(--wl-text-muted)]">
                    <strong className="text-[var(--wl-text)]">Myth:</strong>{' '}
                    {renderInlineCode(currentLesson.commonMisconception.myth)}
                  </p>
                  <p className="text-[var(--wl-text)]">
                    <strong className="text-[#10B981]">Reality:</strong>{' '}
                    {renderInlineCode(currentLesson.commonMisconception.reality)}
                  </p>
                </div>
              </div>

              {/* Hands-On Deep-Link CTA */}
              {currentLesson.deepLink && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--wl-accent-tech)]/45 bg-[var(--wl-accent-tech)]/10 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--wl-text)]">
                    <Wrench className="h-4 w-4 text-[var(--wl-accent-tech)]" />
                    <span>See this live inside the CalibreBench simulator workspace:</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => jumpToGuideLink(currentLesson.deepLink!)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--wl-accent)] px-3 py-1.5 text-xs font-bold text-[#111317] hover:brightness-105"
                  >
                    <span>{currentLesson.deepLink.label.replace(/\b3D\b/g, viewDim)}</span>
                  </button>
                </div>
              )}

              {/* Quick Self-Check Quizzes */}
              {currentLesson.quizzes.length > 0 && (
                <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold uppercase tracking-wider text-[var(--wl-accent-text)]">
                      Self-Check Questions ({currentLesson.quizzes.length})
                    </div>
                  </div>
                  {currentLesson.quizzes.map((qItem, qIdx) => {
                    const qKey = `${currentLesson.id}::${qIdx}`
                    const pickedIdx = progress.quizAnswers[qKey]
                    const answered = pickedIdx !== undefined
                    return (
                      <div key={qKey} className="space-y-2 border-t border-[var(--wl-border)] pt-3 first:border-t-0 first:pt-0">
                        <p className="text-xs font-semibold text-[var(--wl-text)] sm:text-sm">
                          {qIdx + 1}. {renderInlineCode(qItem.question)}
                        </p>
                        <div className="grid grid-cols-1 gap-1.5">
                          {qItem.options.map((opt, idx) => {
                            const isPicked = pickedIdx === idx
                            const isCorrect = idx === qItem.correctIndex
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => handleSelectQuizAnswer(qKey, idx)}
                                className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                                  !answered
                                    ? 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text)] hover:border-[var(--wl-accent-tech)]'
                                    : isCorrect
                                      ? 'border-[#10B981] bg-[#10B981]/15 font-semibold text-[#10B981]'
                                      : isPicked
                                        ? 'border-[#E75B55] bg-[#E75B55]/15 text-[#E75B55]'
                                        : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text-muted)] opacity-65'
                                }`}
                              >
                                {renderInlineCode(opt)}
                              </button>
                            )
                          })}
                        </div>
                        {answered && (
                          <p className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-2 text-xs text-[var(--wl-text-muted)]">
                            <strong className="text-[var(--wl-text)]">Why:</strong>{' '}
                            {renderInlineCode(qItem.explanation)}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Prev / Next Navigation Footer */}
              <div className="flex items-center justify-between border-t border-[var(--wl-border)] pt-4">
                {prevLesson ? (
                  <button
                    type="button"
                    onClick={() => selectLessonAndScroll(prevLesson)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-1.5 text-xs font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent-tech)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span className="truncate max-w-[140px] sm:max-w-xs">{prevLesson.title}</span>
                  </button>
                ) : (
                  <span />
                )}

                {nextLesson ? (
                  <button
                    type="button"
                    onClick={() => selectLessonAndScroll(nextLesson)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 px-3 py-1.5 text-xs font-semibold text-[var(--wl-accent)] hover:bg-[var(--wl-accent)]/25"
                  >
                    <span className="truncate max-w-[140px] sm:max-w-xs">{nextLesson.title}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : activeGuideSubTab === 'watchmaking' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setGuideSubTab('design')
                      setActiveGuideLesson(designLessons[0].id, 'design')
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--wl-accent)] px-3 py-1.5 text-xs font-bold text-[#121417]"
                  >
                    Continue to Custom Design Handbook
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Node Builder Guide & Sample Blueprints Sub-View */}
      {activeGuideSubTab === 'node_builder' && (
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="wl-view-enter mx-auto max-w-5xl space-y-6">
            {/* Hero Intro */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--wl-accent-tech)]/40 bg-[var(--wl-surface)] p-4 sm:p-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[11px] font-mono font-semibold text-[var(--wl-accent-tech)]">
                  <GitBranch className="h-3.5 w-3.5" />
                  <span>VISUAL CALIBRE GRAPH HANDBOOK</span>
                </div>
                <h1 className="text-lg font-bold text-[var(--wl-text)] sm:text-xl">
                  {renderInlineCode('Node Builder Guide & Editable `.json` Blueprints')}
                </h1>
                <p className="max-w-2xl text-xs leading-relaxed text-[var(--wl-text-muted)]">
                  {renderInlineCode(
                    'Learn what each colour-coded socket carries, look up the 13 movement nodes or the 11 exterior design nodes, edit `.json` recipes two-way, or load blueprints directly into',
                  )}{' '}
                  <strong className="text-[var(--wl-text)]">Build → Node Builder</strong> and{' '}
                  <strong className="text-[var(--wl-text)]">Design → Exterior Nodes &amp; Code</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    useWatchStore.getState().setBuildSubMode('node_builder')
                    useWatchStore.getState().setActiveTab('build')
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--wl-accent)] px-3.5 py-2 text-xs font-bold text-[#111317] hover:brightness-105"
                >
                  <Play className="h-3.5 w-3.5" />
                  Open Movement Node Builder
                </button>
                <button
                  type="button"
                  onClick={() => {
                    useWatchStore.getState().setDesignSubMode('exterior_builder')
                    useWatchStore.getState().setActiveTab('design')
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--wl-accent-tech)]/50 bg-[var(--wl-accent-tech)]/12 px-3.5 py-2 text-xs font-bold text-[var(--wl-accent-tech)] hover:bg-[var(--wl-accent-tech)]/20"
                >
                  <Play className="h-3.5 w-3.5" />
                  Open Exterior Nodes &amp; Code →
                </button>
              </div>
            </div>

            {/* 1. Signal Wire Legend */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--wl-accent-text)]">
                1. Socket &amp; Wire Signal Colours (Only Matching Colours Connect)
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                {Object.values(SOCKET_META).map((sig) => (
                  <div
                    key={sig.type}
                    className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-bold text-[var(--wl-text)]">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: sig.colorHex }}
                        />
                        {sig.label} Signal
                      </span>
                      <span
                        className="rounded px-1.5 py-0.2 font-mono text-[9.5px] font-semibold uppercase"
                        style={{ backgroundColor: `${sig.colorHex}20`, color: sig.colorHex }}
                      >
                        {sig.type}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[var(--wl-text-muted)]">
                      {renderInlineCode(
                        sig.type === 'torque'
                          ? 'Mechanical rotational force straight from Mainspring Barrel → `Gear Stage.driveIn`.'
                          : sig.type === 'electric'
                            ? '1.55 V cell supply from Coin Battery → `Quartz IC & Stepper` or `Hybrid Chrono Deck.powerIn`.'
                            : sig.type === 'rotation'
                              ? 'Geared angular speed & winding flow between Winding Rotor, Gear Stages, or Regulator `trainIn`.'
                              : sig.type === 'timebase'
                                ? 'Regulated cadence leaving Balance, EM-Glide, Quartz IC, or Tourbillon → `Watch Output.timebaseIn`.'
                                : sig.type === 'chrono'
                                  ? 'Optional stopwatch control bus from Hybrid Chrono Deck → `Watch Output.chronoIn`.'
                                  : 'Physical case geometry & dial/hand styling from Case Silhouette & Dial & Hands → `caseIn` / `dialIn`.',
                      )}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Ready-to-Use Editable Sample .json Blueprints */}
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-bold tracking-wider text-[var(--wl-accent-tech)]">
                  2. EDITABLE {renderInlineCode('`.json`')} SAMPLE BLUEPRINTS (STATIC UNDER{' '}
                  <code className="normal-case rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--wl-accent-tech)]">
                    /blueprints/*.json
                  </code>
                  )
                </h2>
                <span className="text-[11px] text-[var(--wl-text-muted)]">
                  Download, tweak teeth or dial colours in any text editor, and re-import via Upload JSON!
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                {SAMPLE_BLUEPRINTS.map((bp) => {
                  const jsonString = JSON.stringify(bp.document, null, 2)
                  const previewOpen = openBlueprintJsonId === bp.id
                  return (
                    <div
                      key={bp.id}
                      className="flex flex-col justify-between rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 text-xs space-y-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded bg-[var(--wl-accent-tech)]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--wl-accent-tech)]">
                            {bp.architectureTag}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--wl-text-muted)]">
                            {bp.document.nodes.length} nodes
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[var(--wl-text)]">{bp.title}</h3>
                        <p className="text-[11px] leading-relaxed text-[var(--wl-text-muted)]">
                          {bp.subtitle}
                        </p>
                        <ul className="space-y-1 pt-0.5 text-[11px] text-[var(--wl-text)]">
                          {bp.highlights.map((h) => (
                            <li key={h} className="flex items-center gap-1.5">
                              <ShieldCheck className="h-3 w-3 shrink-0 text-[#10B981]" />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2 border-t border-[var(--wl-border)] pt-3">
                        <button
                          type="button"
                          onClick={() => loadNodeGraphInBuilder(bp.document)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--wl-accent)] px-3 py-1.5 text-xs font-bold text-[#121417] hover:brightness-105"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Load in Node Builder
                        </button>

                        <div className="grid grid-cols-3 gap-1.5 text-[10.5px]">
                          <a
                            href={bp.publicUrl}
                            download={bp.fileName}
                            className="inline-flex items-center justify-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1 font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
                          >
                            <Download className="h-3 w-3" />
                            .json
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyBlueprintJson(bp.id, jsonString)}
                            className="inline-flex items-center justify-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1 font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
                          >
                            {copiedBlueprintId === bp.id ? (
                              <>
                                <Check className="h-3 w-3 text-[#10B981]" />
                                <span className="text-[#10B981]">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenBlueprintJsonId(previewOpen ? null : bp.id)
                            }
                            className={`inline-flex items-center justify-center gap-1 rounded-md border px-2 py-1 font-medium ${
                              previewOpen
                                ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                                : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text)]'
                            }`}
                          >
                            <Code2 className="h-3 w-3" />
                            <span>JSON</span>
                          </button>
                        </div>

                        {previewOpen && (
                          <pre className="max-h-56 overflow-auto rounded-lg border border-[var(--wl-border)] bg-[var(--wl-bg)] p-2.5 font-mono text-[10px] leading-relaxed text-[var(--wl-text)]">
                            {jsonString}
                          </pre>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>

            {/* 3. How to Build a Watch From Scratch in 7 Steps */}
            <section className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#10B981]">
                3. Build a Calibre From Scratch in 7 Steps
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {NODE_SCRATCH_STEPS.map((st) => (
                  <div
                    key={st.step}
                    className="flex items-start gap-2.5 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 text-xs"
                  >
                    <span className="shrink-0 rounded bg-[var(--wl-accent)]/18 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--wl-accent)]">
                      {st.step}
                    </span>
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[var(--wl-text)]">{renderInlineCode(st.title)}</div>
                      <p className="text-[11px] leading-relaxed text-[var(--wl-text-muted)]">
                        {renderInlineCode(st.detail)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. All 13 Nodes Directory */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--wl-text)]">
                  4. All {NODE_GUIDE_ENTRIES.length} Node Blocks Reference
                </h2>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setNodeCatFilter('all')}
                    className={`rounded-full border px-2.5 py-0.5 font-medium ${
                      nodeCatFilter === 'all'
                        ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent)] font-semibold'
                        : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                    }`}
                  >
                    All ({NODE_GUIDE_ENTRIES.length})
                  </button>
                  {(Object.keys(CATEGORY_LABELS) as NodeCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNodeCatFilter(cat)}
                      className={`rounded-full border px-2.5 py-0.5 font-medium ${
                        nodeCatFilter === cat
                          ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent)] font-semibold'
                          : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                      }`}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                {filteredNodesGuide.map((node) => (
                  <div
                    key={node.kind}
                    className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[var(--wl-text)]">{node.title}</span>
                      <code className="rounded bg-[var(--wl-surface-alt)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--wl-accent-tech)]">
                        {node.kind}
                      </code>
                    </div>
                    <p className="text-[11.5px] leading-relaxed text-[var(--wl-text)]">
                      {node.purpose}
                    </p>
                    <div className="space-y-1 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-2 text-[10.5px]">
                      <div>
                        <strong className="text-[var(--wl-text)]">Inputs:</strong>{' '}
                        <span className="font-mono text-[var(--wl-text-muted)]">{renderInlineCode(node.inputsLabel)}</span>
                      </div>
                      <div>
                        <strong className="text-[var(--wl-text)]">Outputs:</strong>{' '}
                        <span className="font-mono text-[var(--wl-accent-text)]">{renderInlineCode(node.outputsLabel)}</span>
                      </div>
                      <div>
                        <strong className="text-[var(--wl-text)]">Controls:</strong>{' '}
                        <span className="text-[var(--wl-text-muted)]">{renderInlineCode(node.controlsSummary)}</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#10B981]">
                      <strong>Tip:</strong> {renderInlineCode(node.pairingTip)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* 5. .json Schema Format & Troubleshooting Matrix */}
            <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-2.5 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold tracking-wider text-[var(--wl-accent-text)]">
                    5. EDITABLE {renderInlineCode('`.json`')} RECIPE SCHEMA
                  </h2>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(JSON_BLUEPRINT_SCHEMA_EXAMPLE)
                        setCopiedSchemaExample(true)
                        window.setTimeout(() => setCopiedSchemaExample(false), 2000)
                      } catch {
                        // Ignore clipboard errors
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded border border-[var(--wl-border)] px-2 py-0.5 text-[10px] font-medium text-[var(--wl-text)]"
                  >
                    {copiedSchemaExample ? <Check className="h-3 w-3 text-[#10B981]" /> : <Copy className="h-3 w-3" />}
                    {copiedSchemaExample ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-lg border border-[var(--wl-border)] bg-[var(--wl-bg)] p-3 font-mono text-[10px] leading-relaxed text-[var(--wl-text)]">
                  {JSON_BLUEPRINT_SCHEMA_EXAMPLE}
                </pre>
              </div>

              <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-2.5 lg:col-span-7">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#E75B55]">
                  6. Common Validation &amp; JSON Import Errors
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="border-b border-[var(--wl-border)] text-[10px] uppercase text-[var(--wl-text-muted)]">
                      <tr>
                        <th className="py-1.5 pr-3">Symptom</th>
                        <th className="py-1.5 pr-3">Why It Happened</th>
                        <th className="py-1.5">Quick Fix</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--wl-border)]">
                      {JSON_TROUBLESHOOTING_TABLE.map((row) => (
                        <tr key={row.symptom}>
                          <td className="py-2 pr-3 font-semibold text-[var(--wl-text)]">{renderInlineCode(row.symptom)}</td>
                          <td className="py-2 pr-3 text-[var(--wl-text-muted)]">{renderInlineCode(row.cause)}</td>
                          <td className="py-2 text-[#10B981]">{renderInlineCode(row.fix)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Searchable Glossary Sub-View */}
      {activeGuideSubTab === 'glossary' && (
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-5xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--wl-text-muted)]" />
                <input
                  type="text"
                  value={glossarySearch}
                  onChange={(ev) => setGlossarySearch(ev.target.value)}
                  placeholder="Search watchmaking & fit terms (e.g., amplitude, bore, escapement)..."
                  className="w-full rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)] py-2 pr-3 pl-9 text-xs text-[var(--wl-text)] placeholder:text-[var(--wl-text-muted)] focus:border-[var(--wl-accent-tech)] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setGlossaryCat('all')}
                  className={`rounded-full border px-2.5 py-1 font-medium ${
                    glossaryCat === 'all'
                      ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent)] font-semibold'
                      : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                  }`}
                >
                  All ({GLOSSARY_ENTRIES.length})
                </button>
                {(Object.keys(GLOSSARY_CATEGORY_META) as GlossaryCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGlossaryCat(cat)}
                    className={`rounded-full border px-2.5 py-1 font-medium ${
                      glossaryCat === cat
                        ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent)] font-semibold'
                        : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                    }`}
                  >
                    {GLOSSARY_CATEGORY_META[cat].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredGlossary.map((entry) => {
                const cat = GLOSSARY_CATEGORY_META[entry.category]
                return (
                  <div
                    key={entry.id}
                    className="flex flex-col justify-between rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-3.5 text-xs space-y-2"
                  >
                    <div className="space-y-1.5">
                      <span
                        className="inline-block rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase"
                        style={{ backgroundColor: `${cat.colorHex}20`, color: cat.colorHex }}
                      >
                        {cat.label}
                      </span>
                      <h3 className="text-sm font-bold text-[var(--wl-text)]">{entry.term}</h3>
                      <p className="text-[11.5px] leading-relaxed text-[var(--wl-text)]">
                        {renderInlineCode(entry.shortDef)}
                      </p>
                      {entry.typicalRange && (
                        <div className="font-mono text-[10px] text-[var(--wl-accent-tech)]">
                          Range: {renderInlineCode(entry.typicalRange)}
                        </div>
                      )}
                      {entry.analogy && (
                        <p className="rounded-md bg-[var(--wl-surface-alt)] px-2 py-1.5 text-[10.5px] text-[var(--wl-text-muted)]">
                          <strong className="text-[var(--wl-accent-text)]">Analogy:</strong>{' '}
                          {renderInlineCode(entry.analogy)}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => useWatchStore.getState().openGuideLesson(entry.relatedLessonId)}
                      className="inline-flex items-center gap-1 pt-1 text-[11px] font-semibold text-[var(--wl-accent-tech)] hover:underline"
                    >
                      <span>Open related lesson</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quick Bench Cheat Sheets Sub-View */}
      {activeGuideSubTab === 'cheat_sheets' && (
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-5xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-base font-bold text-[var(--wl-text)]">
                  Bench Poster Cheat Sheets
                </h1>
                <p className="text-xs text-[var(--wl-text-muted)]">
                  Fast reference tables for energy architectures, custom fit formulas, and symptom troubleshooting.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyChecklist}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
              >
                {copiedChecklist ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <ClipboardCopy className="h-3.5 w-3.5 text-[var(--wl-accent)]" />}
                {copiedChecklist ? 'Copied Checklist!' : 'Copy Checklist'}
              </button>
            </div>

            {/* Card 1: Energy Flow Map */}
            <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--wl-accent)]">
                1. Energy Flow Comparison Map
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--wl-border)] text-[10px] uppercase text-[var(--wl-text-muted)]">
                    <tr>
                      <th className="py-2 pr-3">Stage</th>
                      <th className="py-2 pr-3">Mechanical</th>
                      <th className="py-2 pr-3">Quartz Stepper</th>
                      <th className="py-2">Silent EM-Glide</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--wl-border)] text-[11.5px]">
                    {CHEAT_SHEETS_DATA.energyFlowMap.map((row) => (
                      <tr key={row.step}>
                        <td className="py-2 pr-3 font-mono font-semibold text-[var(--wl-accent-tech)]">{row.step}</td>
                        <td className="py-2 pr-3 text-[var(--wl-text)]">{row.mech}</td>
                        <td className="py-2 pr-3 text-[var(--wl-text)]">{row.quartz}</td>
                        <td className="py-2 text-[var(--wl-text)]">{row.emGlide}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Card 2: 5-Rule Fit Math Checklist */}
            <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--wl-accent-tech)]">
                2. 5-Rule Fit Math Checklist
              </h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                {CHEAT_SHEETS_DATA.fiveRuleFitMath.map((item) => (
                  <div key={item.rule} className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3">
                    <div className="font-semibold text-[var(--wl-text)]">{item.rule}</div>
                    <div className="mt-1 font-mono text-[10.5px] text-[var(--wl-accent)]">{item.formula}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 3: Symptoms & Quick Diagnosis */}
            <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-4 space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#10B981]">
                3. Symptoms &amp; Quick Diagnosis Table
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--wl-border)] text-[10px] uppercase text-[var(--wl-text-muted)]">
                    <tr>
                      <th className="py-2 pr-3">Observed Symptom</th>
                      <th className="py-2 pr-3">Likely Root Cause</th>
                      <th className="py-2">CalibreBench Fix</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--wl-border)] text-[11.5px]">
                    {CHEAT_SHEETS_DATA.symptomsQuickDiagnosis.map((row) => (
                      <tr key={row.symptom}>
                        <td className="py-2 pr-3 font-medium text-[var(--wl-text)]">{row.symptom}</td>
                        <td className="py-2 pr-3 text-[var(--wl-text-muted)]">{row.cause}</td>
                        <td className="py-2 text-[#10B981]">{row.fix}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Honest Model Scope & Physics Transparency Sub-View */}
      {activeGuideSubTab === 'model_scope' && (
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-4xl space-y-5">
            <div>
              <h1 className="text-base font-bold text-[var(--wl-text)] sm:text-lg">
                Model Scope &amp; Physics Transparency
              </h1>
              <p className="mt-1 text-xs text-[var(--wl-text-muted)]">
                {renderInlineCode('CalibreBench separates exact mathematical horology models from clean-room representative simplifications (`~`).')}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[#10B981]/40 bg-[var(--wl-surface)] p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#10B981]">
                  <CheckCircle2 className="h-4 w-4" />
                  MODELLED FAITHFULLY
                </div>
                <div className="space-y-3 text-xs">
                  {MODEL_SCOPE_DATA.faithfulPrinciples.map((item) => (
                    <div key={item.title} className="space-y-0.5">
                      <div className="font-semibold text-[var(--wl-text)]">{renderInlineCode(item.title)}</div>
                      <p className="text-[11px] leading-relaxed text-[var(--wl-text-muted)]">
                        {renderInlineCode(item.detail)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--wl-accent)]/40 bg-[var(--wl-surface)] p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--wl-accent-text)]">
                  <Info className="h-4 w-4" />
                  Representative Simulation Simplifications (~)
                </div>
                <div className="space-y-3 text-xs">
                  {MODEL_SCOPE_DATA.representativeSimplifications.map((item) => (
                    <div key={item.title} className="space-y-0.5">
                      <div className="font-semibold text-[var(--wl-text)]">{renderInlineCode(item.title)}</div>
                      <p className="text-[11px] leading-relaxed text-[var(--wl-text-muted)]">
                        {renderInlineCode(item.detail)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default WatchGuide
