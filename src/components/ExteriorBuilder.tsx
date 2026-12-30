/**
 * CalibreBench — Exterior Node & Declarative Code Builder (`Design -> Exterior Nodes & Code`).
 *
 * Implements:
 * - Pure React + TypeScript + SVG Bezier node graph across 11 Exterior Nodes & 6 socket types
 * - Two-way synchronization between visual node cards and an editable syntax-highlighted JSON editor
 * - Strict runtime validation via `validateExteriorSpec()` + `evaluateExteriorGraph()` (zero eval)
 * - Touch-friendly Tap-to-Connect sockets, two-finger Pinch-to-Zoom, & mobile `Graph | Cards` mode
 * - 4 white-label starter exterior templates + JSON Import/Export + Apply to Design + Send to Test Lab ->
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type WheelEvent as ReactWheelEvent,
} from 'react'
import * as THREE from 'three'
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Focus,
  Maximize2,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import {
  autoArrangeExteriorGraph,
  buildExteriorGraphFromDesign,
  createExteriorNodeInstance,
  EXTERIOR_ADDABLE_KINDS,
  EXTERIOR_CATEGORY_LABELS,
  EXTERIOR_NODE_CATALOG,
  EXTERIOR_STARTER_TEMPLATES,
} from '../data/exteriorTemplates'
import { useIs2DFallback } from './WebGLViewportGuard'
import { DialTexturePool } from '../engine/dialCompositor'
import {
  applyExteriorSpecToGraph,
  evaluateExteriorGraph,
  isExteriorPortCompatible,
  serializeExteriorSpecCode,
  validateExteriorSpec,
} from '../engine/exteriorEvaluator'
import { tickAudioEngine } from '../engine/timegrapher'
import { useWatchStore } from '../store/watchStore'
import {
  EXTERIOR_SOCKET_META,
  type CustomExteriorSpec,
  type ExteriorBezelStyle,
  type ExteriorBrandingFont,
  type ExteriorCaseShape,
  type ExteriorClaspStyle,
  type ExteriorCounterpoiseStyle,
  type ExteriorCrownStyle,
  type ExteriorCrystalStyle,
  type ExteriorDateWindow,
  type ExteriorDiagnostic,
  type ExteriorDialTexture,
  type ExteriorEdge,
  type ExteriorFinishStyle,
  type ExteriorGraphDocument,
  type ExteriorHandStyle,
  type ExteriorIndexStyle,
  type ExteriorLugStyle,
  type ExteriorNode,
  type ExteriorNodeCategory,
  type ExteriorNodeConfigMap,
  type ExteriorNodeKind,
  type ExteriorPortDef,
  type ExteriorSocketType,
  type ExteriorStrapType,
} from '../types/exteriorGraph'
import { CustomExteriorViewport } from './CustomExteriorMesh'

const EXT_STORAGE_KEY = 'calibrebench_exterior_graph_v1'
const EXT_USER_EDITED_KEY = 'calibrebench_exterior_user_edited_v1'
const EXT_NODE_WIDTH = 252

type ExteriorViewMode = 'nodes_3d' | 'code_3d' | 'nodes_code' | 'focus_3d'

interface SocketPt {
  x: number
  y: number
}

interface WiringDraft {
  sourceNodeId: string
  sourcePortId: string
  sourceType: ExteriorSocketType
  cursorX: number
  cursorY: number
}

function extSocketKey(nodeId: string, dir: 'in' | 'out', portId: string): string {
  return `${nodeId}::${dir}::${portId}`
}

function estimateExtSocketPos(
  node: ExteriorNode,
  dir: 'in' | 'out',
  idx: number,
): SocketPt {
  return {
    x: node.position.x + (dir === 'in' ? 0 : EXT_NODE_WIDTH),
    y: node.position.y + (node.collapsed ? 20 : 50 + idx * 24),
  }
}

function loadInitialExteriorGraph(): ExteriorGraphDocument {
  if (typeof window !== 'undefined') {
    try {
      const userEdited = window.localStorage.getItem(EXT_USER_EDITED_KEY) === '1'
      const raw = window.localStorage.getItem(EXT_STORAGE_KEY)
      if (userEdited && raw) {
        const parsed = JSON.parse(raw) as Partial<ExteriorGraphDocument>
        if (
          parsed &&
          Array.isArray(parsed.nodes) &&
          Array.isArray(parsed.edges) &&
          parsed.nodes.every((n) => n && typeof n.kind === 'string' && n.kind in EXTERIOR_NODE_CATALOG)
        ) {
          return {
            version: 1,
            templateId: parsed.templateId || 'custom',
            nodes: parsed.nodes as ExteriorNode[],
            edges: parsed.edges as ExteriorEdge[],
          }
        }
      }
    } catch {
      // Fallback cleanly to active Quick Customiser build
    }
  }
  const st = useWatchStore.getState()
  return buildExteriorGraphFromDesign({
    design: st.design,
    handFinish: st.handFinish,
  })
}

/**
 * Pure regex-tokenized JSON syntax highlighter (zero third-party deps, zero eval).
 */
function highlightJsonLine(line: string, lineIdx: number, isDark: boolean): ReactNode {
  const tokenRe = /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?|[{}\[\],:])/g
  const parts: ReactNode[] = []
  let last = 0
  let match: RegExpExecArray | null
  let tokIdx = 0

  while ((match = tokenRe.exec(line)) !== null) {
    if (match.index > last) {
      parts.push(line.slice(last, match.index))
    }
    const token = match[0]
    let cls = isDark ? 'text-slate-300' : 'text-slate-700'
    if (token.startsWith('"')) {
      if (token.endsWith(':')) {
        cls = isDark ? 'text-[#7CC4FA]' : 'text-[#1D4ED8]'
      } else if (/^"#[0-9a-fA-F]{6}"$/.test(token)) {
        cls = isDark ? 'text-[#E2BE72] font-semibold' : 'text-[#9A7B3E] font-semibold'
      } else {
        cls = isDark ? 'text-emerald-300' : 'text-emerald-700'
      }
    } else if (/^(true|false|null)$/.test(token)) {
      cls = isDark ? 'text-amber-300' : 'text-amber-700'
    } else if (/^-?\d/.test(token)) {
      cls = isDark ? 'text-rose-300' : 'text-rose-700'
    } else {
      cls = isDark ? 'text-slate-500' : 'text-slate-400'
    }
    parts.push(
      <span key={`${lineIdx}_${tokIdx++}`} className={cls}>
        {token}
      </span>,
    )
    last = tokenRe.lastIndex
  }
  if (last < line.length) {
    parts.push(line.slice(last))
  }
  return parts.length > 0 ? parts : ' '
}

export function ExteriorBuilder() {
  const theme = useWatchStore((s) => s.theme)
  const is2DFallback = useIs2DFallback()
  const viewDim = is2DFallback ? '2D' : '3D'
  const qualityMode = useWatchStore((s) => s.qualityMode)
  const activeCaliberId = useWatchStore((s) => s.activeCaliberId)
  const customBlueprint = useWatchStore((s) => s.customBlueprint)
  const soundEnabled = useWatchStore((s) => s.soundEnabled)
  const isPlaying = useWatchStore((s) => s.isPlaying)
  const toggleSound = useWatchStore((s) => s.toggleSound)
  const sendExteriorSpecToTestLab = useWatchStore((s) => s.sendExteriorSpecToTestLab)
  const applyExteriorSpecToCustomizer = useWatchStore((s) => s.applyExteriorSpecToCustomizer)

  const [graph, setGraph] = useState<ExteriorGraphDocument>(() => loadInitialExteriorGraph())
  const [viewMode, setViewMode] = useState<ExteriorViewMode>('nodes_3d')
  const [mobileStageMode, setMobileStageMode] = useState<'graph' | 'cards'>('graph')
  const [previewViewSide, setPreviewViewSide] = useState<'front' | 'caseback'>('front')
  const [showCrystal, setShowCrystal] = useState(true)
  const [lumeMode, setLumeMode] = useState(false)

  const [pan, setPan] = useState({ x: 24, y: 24 })
  const [zoom, setZoom] = useState(0.78)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null)
  const [addMenuOpen, setAddMenuOpen] = useState(false)
  const [nodeSearch, setNodeSearch] = useState('')
  const [diagExpanded, setDiagExpanded] = useState(false)
  const [contextMenu, setContextMenu] = useState<{
    screenX: number
    screenY: number
    worldX: number
    worldY: number
  } | null>(null)

  const [wiringDraft, setWiringDraft] = useState<WiringDraft | null>(null)
  const [socketPositions, setSocketPositions] = useState<Record<string, SocketPt>>({})

  // Synchronized JSON Code Editor state
  const evaluation = useMemo(
    () => evaluateExteriorGraph(graph, activeCaliberId, customBlueprint),
    [graph, activeCaliberId, customBlueprint],
  )
  const { spec, codeJson, diagnostics, activeEdgeIds, brokenEdgeIds, nodeStatus, fitSummary } = evaluation

  const [codeDraft, setCodeDraft] = useState<string>(codeJson)
  const [codeErrors, setCodeErrors] = useState<ExteriorDiagnostic[]>([])
  const [isCodeDirty, setIsCodeDirty] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const [appliedToast, setAppliedToast] = useState<string | null>(null)

  // Three.js pooled DialTexturePool + Logo image loader + synchronous snapshot hook
  const [dialTexture, setDialTexture] = useState<THREE.CanvasTexture | null>(null)
  const [loadedLogoImg, setLoadedLogoImg] = useState<HTMLImageElement | null>(null)
  const texturePoolRef = useRef<DialTexturePool | null>(null)
  const captureSnapshotRef = useRef<(() => string | null) | null>(null)
  const latestSpecRef = useRef<CustomExteriorSpec>(spec)
  latestSpecRef.current = spec

  const canvasBoardRef = useRef<HTMLDivElement | null>(null)
  const worldRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const codeHighlightRef = useRef<HTMLPreElement | null>(null)
  const codeGutterRef = useRef<HTMLDivElement | null>(null)
  const codeTextareaRef = useRef<HTMLTextAreaElement | null>(null)

  const dragStateRef = useRef<
    | { kind: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
    | { kind: 'node'; nodeId: string; startX: number; startY: number; origX: number; origY: number }
    | null
  >(null)
  const userInteractedRef = useRef(false)
  const markExteriorUserEdited = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(EXT_USER_EDITED_KEY, '1')
      } catch {
        // Ignore storage denials
      }
    }
  }, [])
  const tapWireOriginRef = useRef<{ x: number; y: number } | null>(null)
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const pinchStateRef = useRef<{ dist: number; midX: number; midY: number } | null>(null)

  // Persist Exterior Graph cleanly to localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(EXT_STORAGE_KEY, JSON.stringify(graph))
    } catch {
      // Ignore storage quota errors
    }
  }, [graph])

  // Update Code Editor automatically whenever Node Graph changes (unless user is actively editing invalid code)
  useEffect(() => {
    if (!isCodeDirty) {
      setCodeDraft(codeJson)
      setCodeErrors([])
    }
  }, [codeJson, isCodeDirty])

  // Decode branding logo dataUrl cleanly
  useEffect(() => {
    const url = spec.branding.logoDataUrl
    if (!url) {
      setLoadedLogoImg(null)
      return
    }
    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (!cancelled) setLoadedLogoImg(img)
    }
    img.src = url
    return () => {
      cancelled = true
    }
  }, [spec.branding.logoDataUrl])

  // Pooled Three.js DialTexturePool lifecycle with quality scaling
  useEffect(() => {
    const pool = new DialTexturePool(qualityMode === 'eco' ? 512 : 1024)
    texturePoolRef.current = pool
    pool.updateExterior(latestSpecRef.current, { lumeMode, logoImage: loadedLogoImg }, true)
    setDialTexture(pool.texture)
    return () => {
      texturePoolRef.current = null
      pool.dispose()
    }
  }, [])

  useEffect(() => {
    const pool = texturePoolRef.current
    if (!pool) return
    pool.resize(qualityMode === 'eco' ? 512 : 1024)
    pool.updateExterior(spec, { lumeMode, logoImage: loadedLogoImg })
  }, [spec, lumeMode, loadedLogoImg, qualityMode])

  // Subtle ticking Web Audio feedback when Sound On + Mechanical
  const lastBeatRef = useRef(0)
  useEffect(() => {
    if (!soundEnabled || !isPlaying) return
    const timer = window.setInterval(() => {
      const st = useWatchStore.getState()
      const beatIdx = Math.floor(st.phase * 6)
      if (beatIdx !== lastBeatRef.current) {
        lastBeatRef.current = beatIdx
        tickAudioEngine.triggerBeat(beatIdx % 2 === 0 ? 'tick' : 'tock', st.beatRateVph, 0.72)
      }
    }, 80)
    return () => window.clearInterval(timer)
  }, [soundEnabled, isPlaying])

  // Apply validated JSON Code edits cleanly to Node Graph (two-way sync!)
  const tryApplyCodeText = useCallback((rawText: string, explicitClick = false) => {
    let parsed: unknown
    try {
      parsed = JSON.parse(rawText)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Syntax error'
      const posMatch = /position (\d+)/i.exec(msg)
      let lineHint = ''
      if (posMatch) {
        const lineNum = rawText.slice(0, Number(posMatch[1])).split('\n').length
        lineHint = ` (line ${lineNum})`
      }
      setCodeErrors([
        {
          id: 'json_syntax',
          severity: 'error',
          title: `JSON Syntax Error${lineHint}`,
          detail: msg,
        },
      ])
      return false
    }

    const { spec: validatedSpec, diagnostics: valDiags } = validateExteriorSpec(parsed)
    const hardErrors = valDiags.filter((d) => d.severity === 'error')
    if (!validatedSpec || hardErrors.length > 0) {
      setCodeErrors(hardErrors)
      return false
    }

    setCodeErrors([])
    markExteriorUserEdited()
    setGraph((prev) => applyExteriorSpecToGraph(prev, validatedSpec))
    setIsCodeDirty(false)
    if (explicitClick) {
      setAppliedToast(`Applied "${validatedSpec.name}" to nodes & ${viewDim} preview`)
      window.setTimeout(() => setAppliedToast(null), 2200)
    }
    return true
  }, [markExteriorUserEdited, viewDim])

  // Debounced auto-apply (~350 ms) while editing valid JSON in Code Editor
  useEffect(() => {
    if (!isCodeDirty) return
    const t = window.setTimeout(() => {
      tryApplyCodeText(codeDraft, false)
    }, 350)
    return () => window.clearTimeout(t)
  }, [codeDraft, isCodeDirty, tryApplyCodeText])

  // Measure actual DOM sockets in world-space for pixel-accurate Bezier wires
  const measureSockets = useCallback(() => {
    const worldEl = worldRef.current
    if (!worldEl || mobileStageMode === 'cards') return
    const worldRect = worldEl.getBoundingClientRect()
    const socketEls = worldEl.querySelectorAll<HTMLElement>('[data-socket]')
    const next: Record<string, SocketPt> = {}
    socketEls.forEach((el) => {
      const key = el.dataset.socket
      if (!key) return
      const r = el.getBoundingClientRect()
      next[key] = {
        x: (r.left + r.width / 2 - worldRect.left) / zoom,
        y: (r.top + r.height / 2 - worldRect.top) / zoom,
      }
    })
    setSocketPositions(next)
  }, [zoom, mobileStageMode])

  useLayoutEffect(() => {
    measureSockets()
  }, [graph.nodes, graph.edges, zoom, viewMode, mobileStageMode, measureSockets])

  const handleFitView = useCallback(() => {
    const board = canvasBoardRef.current
    const worldEl = worldRef.current
    if (!board || graph.nodes.length === 0) return
    const rect = board.getBoundingClientRect()
    if (rect.width < 40 || rect.height < 40) return

    const domHeights = new Map<string, { w: number; h: number }>()
    if (worldEl) {
      worldEl.querySelectorAll<HTMLElement>('[data-ext-node-id]').forEach((el) => {
        const nid = el.dataset.extNodeId
        if (nid) {
          domHeights.set(nid, {
            w: el.offsetWidth || EXT_NODE_WIDTH,
            h: el.offsetHeight || 220,
          })
        }
      })
    }

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const n of graph.nodes) {
      const dims = domHeights.get(n.id)
      const nw = dims?.w ?? EXT_NODE_WIDTH
      const nh = dims?.h ?? (n.collapsed ? 54 : 230)
      minX = Math.min(minX, n.position.x)
      minY = Math.min(minY, n.position.y)
      maxX = Math.max(maxX, n.position.x + nw)
      maxY = Math.max(maxY, n.position.y + nh)
    }
    const pad = 40
    const contentW = Math.max(280, maxX - minX + pad * 2)
    const contentH = Math.max(200, maxY - minY + pad * 2)
    const nextZoom = Math.max(0.36, Math.min(1.05, Math.min(rect.width / contentW, rect.height / contentH)))
    setZoom(Number(nextZoom.toFixed(2)))
    setPan({
      x: rect.width / 2 - ((minX + maxX) / 2) * nextZoom,
      y: rect.height / 2 - ((minY + maxY) / 2) * nextZoom,
    })
  }, [graph.nodes])

  // Auto-Fit cleanly on initial mount, template switches, layout changes, and container resize
  useEffect(() => {
    const board = canvasBoardRef.current
    if (!board || mobileStageMode === 'cards' || viewMode === 'code_3d' || viewMode === 'focus_3d') {
      return
    }
    let raf1 = 0
    let raf2 = 0
    const scheduleAutoFit = () => {
      if (userInteractedRef.current) return
      window.cancelAnimationFrame(raf1)
      window.cancelAnimationFrame(raf2)
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          handleFitView()
        })
      })
    }
    scheduleAutoFit()
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => scheduleAutoFit())
        : null
    ro?.observe(board)
    return () => {
      window.cancelAnimationFrame(raf1)
      window.cancelAnimationFrame(raf2)
      ro?.disconnect()
    }
  }, [viewMode, mobileStageMode, handleFitView])

  const handleAutoArrange = () => {
    userInteractedRef.current = false
    markExteriorUserEdited()
    setGraph((prev) => ({
      ...prev,
      nodes: autoArrangeExteriorGraph(prev),
    }))
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(handleFitView)
    })
  }

  const handleLoadTemplate = (templateId: string) => {
    const tpl = EXTERIOR_STARTER_TEMPLATES.find((t) => t.id === templateId)
    if (!tpl) return
    userInteractedRef.current = false
    markExteriorUserEdited()
    setIsCodeDirty(false)
    setCodeErrors([])
    setGraph(tpl.create())
    setSelectedNodeId(null)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(handleFitView)
    })
  }

  const handleSyncFromQuickCustomiser = () => {
    const st = useWatchStore.getState()
    userInteractedRef.current = false
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(EXT_USER_EDITED_KEY)
      } catch {
        // Ignore storage denials
      }
    }
    setIsCodeDirty(false)
    setCodeErrors([])
    setGraph(
      buildExteriorGraphFromDesign({
        design: st.design,
        handFinish: st.handFinish,
      }),
    )
    setSelectedNodeId(null)
    setAppliedToast('Synced from Quick Customiser')
    window.setTimeout(() => setAppliedToast(null), 2000)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(handleFitView)
    })
  }

  const handleAddNode = (kind: ExteriorNodeKind, worldPos?: { x: number; y: number }) => {
    const board = canvasBoardRef.current
    const fallback = board
      ? {
          x: (board.clientWidth * 0.42 - pan.x) / zoom + ((graph.nodes.length * 22) % 90),
          y: (board.clientHeight * 0.34 - pan.y) / zoom + ((graph.nodes.length * 20) % 90),
        }
      : { x: 240, y: 120 }
    const inst = createExteriorNodeInstance(kind, worldPos ?? fallback)
    markExteriorUserEdited()
    setIsCodeDirty(false)
    setGraph((prev) => ({ ...prev, nodes: [...prev.nodes, inst] }))
    setSelectedNodeId(inst.id)
    setAddMenuOpen(false)
    setContextMenu(null)
  }

  const updateNodeConfig = <K extends ExteriorNodeKind>(
    nodeId: string,
    partial: Partial<ExteriorNodeConfigMap[K]>,
  ) => {
    markExteriorUserEdited()
    setIsCodeDirty(false)
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.id === nodeId ? { ...n, config: { ...n.config, ...partial } } : n,
      ),
    }))
  }

  const deleteNode = (nodeId: string) => {
    setIsCodeDirty(false)
    setGraph((prev) => {
      const target = prev.nodes.find((n) => n.id === nodeId)
      if (!target || EXTERIOR_NODE_CATALOG[target.kind].nonDeletable) return prev
      return {
        ...prev,
        nodes: prev.nodes.filter((n) => n.id !== nodeId),
        edges: prev.edges.filter((e) => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId),
      }
    })
  }

  const toggleNodeCollapse = (nodeId: string) => {
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.id === nodeId ? { ...n, collapsed: !n.collapsed } : n,
      ),
    }))
  }

  const removeEdge = (edgeId: string) => {
    setIsCodeDirty(false)
    setGraph((prev) => ({
      ...prev,
      edges: prev.edges.filter((e) => e.id !== edgeId),
    }))
  }

  const completeWiring = (targetNodeId: string, targetPortId: string) => {
    if (!wiringDraft) return
    if (wiringDraft.sourceNodeId === targetNodeId) {
      setWiringDraft(null)
      return
    }
    setIsCodeDirty(false)
    const eid = `ext_${wiringDraft.sourceNodeId}_${wiringDraft.sourcePortId}__${targetNodeId}_${targetPortId}_${Date.now().toString(36)}`
    setGraph((prev) => ({
      ...prev,
      edges: [
        ...prev.edges.filter((e) => !(e.targetNodeId === targetNodeId && e.targetPortId === targetPortId)),
        {
          id: eid,
          sourceNodeId: wiringDraft.sourceNodeId,
          sourcePortId: wiringDraft.sourcePortId,
          targetNodeId,
          targetPortId,
        },
      ],
    }))
    setWiringDraft(null)
  }

  // Board coordinates + Pan/Node drag + Pinch-to-Zoom + Tap-to-Connect lifecycle
  const clientToWorld = useCallback(
    (clientX: number, clientY: number): SocketPt => {
      const rect = canvasBoardRef.current?.getBoundingClientRect()
      if (!rect) return { x: 0, y: 0 }
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      }
    },
    [pan.x, pan.y, zoom],
  )

  useEffect(() => {
    const onMove = (ev: PointerEvent) => {
      const d = dragStateRef.current
      if (d?.kind === 'pan') {
        userInteractedRef.current = true
        setPan({
          x: d.origPanX + (ev.clientX - d.startX),
          y: d.origPanY + (ev.clientY - d.startY),
        })
      } else if (d?.kind === 'node') {
        userInteractedRef.current = true
        markExteriorUserEdited()
        const dx = (ev.clientX - d.startX) / zoom
        const dy = (ev.clientY - d.startY) / zoom
        setGraph((prev) => ({
          ...prev,
          nodes: prev.nodes.map((n) =>
            n.id === d.nodeId ? { ...n, position: { x: d.origX + dx, y: d.origY + dy } } : n,
          ),
        }))
      }
      if (wiringDraft) {
        const pt = clientToWorld(ev.clientX, ev.clientY)
        setWiringDraft((prev) => (prev ? { ...prev, cursorX: pt.x, cursorY: pt.y } : null))
      }
    }
    const onUp = (ev: PointerEvent) => {
      dragStateRef.current = null
      activePointersRef.current.delete(ev.pointerId)
      if (activePointersRef.current.size < 2) pinchStateRef.current = null
      if (wiringDraft) {
        const origin = tapWireOriginRef.current
        const isCleanTap =
          origin !== null &&
          Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) < 8
        tapWireOriginRef.current = null
        if (!isCleanTap) setWiringDraft(null)
      }
    }
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        tapWireOriginRef.current = null
        setWiringDraft(null)
      }
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [zoom, wiringDraft, clientToWorld])

  const handleBoardPointerDown = (ev: ReactPointerEvent<HTMLDivElement>) => {
    if (contextMenu) setContextMenu(null)
    if (addMenuOpen) setAddMenuOpen(false)
    activePointersRef.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values())
      pinchStateRef.current = {
        dist: Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
      }
      dragStateRef.current = null
      return
    }
    if (wiringDraft && !(ev.target as HTMLElement).closest('[data-socket]')) {
      tapWireOriginRef.current = null
      setWiringDraft(null)
    }
    if (ev.button !== 0 && ev.button !== 1 && ev.pointerType === 'mouse') return
    dragStateRef.current = {
      kind: 'pan',
      startX: ev.clientX,
      startY: ev.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    }
  }

  const handleBoardPointerMove = (ev: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(ev.pointerId)) {
      activePointersRef.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    }
    if (activePointersRef.current.size === 2 && pinchStateRef.current) {
      userInteractedRef.current = true
      const rect = canvasBoardRef.current?.getBoundingClientRect()
      if (!rect) return
      const pts = Array.from(activePointersRef.current.values())
      const nextDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y))
      const nextMidX = (pts[0].x + pts[1].x) / 2
      const nextMidY = (pts[0].y + pts[1].y) / 2
      const scaleFactor = nextDist / pinchStateRef.current.dist
      const nextZoom = Math.max(0.42, Math.min(1.6, Number((zoom * scaleFactor).toFixed(3))))
      const lx = nextMidX - rect.left
      const ly = nextMidY - rect.top
      const wx = (lx - pan.x) / zoom
      const wy = (ly - pan.y) / zoom
      setZoom(Number(nextZoom.toFixed(2)))
      setPan({
        x: lx - wx * nextZoom + (nextMidX - pinchStateRef.current.midX),
        y: ly - wy * nextZoom + (nextMidY - pinchStateRef.current.midY),
      })
      pinchStateRef.current = { dist: nextDist, midX: nextMidX, midY: nextMidY }
    }
  }

  const handleBoardWheel = (ev: ReactWheelEvent<HTMLDivElement>) => {
    const rect = canvasBoardRef.current?.getBoundingClientRect()
    if (!rect) return
    const nextZoom = Math.max(0.42, Math.min(1.6, zoom - ev.deltaY * 0.001))
    if (Math.abs(nextZoom - zoom) < 0.001) return
    userInteractedRef.current = true
    const mx = ev.clientX - rect.left
    const my = ev.clientY - rect.top
    const wx = (mx - pan.x) / zoom
    const wy = (my - pan.y) / zoom
    setZoom(Number(nextZoom.toFixed(2)))
    setPan({ x: mx - wx * nextZoom, y: my - wy * nextZoom })
  }

  const handleBoardContextMenu = (ev: ReactMouseEvent<HTMLDivElement>) => {
    ev.preventDefault()
    const rect = canvasBoardRef.current?.getBoundingClientRect()
    if (!rect) return
    const pt = clientToWorld(ev.clientX, ev.clientY)
    setContextMenu({
      screenX: Math.min(rect.width - 240, Math.max(8, ev.clientX - rect.left)),
      screenY: Math.min(rect.height - 260, Math.max(8, ev.clientY - rect.top)),
      worldX: pt.x,
      worldY: pt.y,
    })
  }

  const focusNode = (nodeId?: string) => {
    if (!nodeId) return
    const node = graph.nodes.find((n) => n.id === nodeId)
    const board = canvasBoardRef.current
    if (!node || !board) return
    setSelectedNodeId(nodeId)
    setPan({
      x: board.clientWidth / 2 - (node.position.x + EXT_NODE_WIDTH / 2) * zoom,
      y: board.clientHeight / 2 - (node.position.y + 90) * zoom,
    })
  }

  const handleExportJson = () => {
    const payload = {
      type: 'calibrebench_exterior_recipe',
      graph,
      compiledSpec: spec,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `calibrebench-exterior-${graph.templateId || 'custom'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportJsonFile = (file?: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const txt = String(reader.result ?? '')
      if (!txt.trim()) {
        setImportError('Import failed: File is empty.')
        return
      }
      let parsed: unknown
      try {
        parsed = JSON.parse(txt)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Syntax error'
        setImportError(`Invalid JSON syntax: ${msg}. Existing exterior untouched.`)
        return
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setImportError('Import failed: Expected a JSON exterior recipe or spec object.')
        return
      }
      const obj = parsed as Record<string, unknown>

      // Accept either wrapped `{ graph, compiledSpec }`, direct `ExteriorGraphDocument`, or direct `CustomExteriorSpec`
      const graphObj =
        obj.graph && typeof obj.graph === 'object' ? (obj.graph as Record<string, unknown>) : obj
      if (Array.isArray(graphObj.nodes) && Array.isArray(graphObj.edges)) {
        const validKinds = new Set(Object.keys(EXTERIOR_NODE_CATALOG))
        for (const n of graphObj.nodes as Array<Record<string, unknown>>) {
          if (!n || typeof n.kind !== 'string' || !validKinds.has(n.kind)) {
            setImportError(`Import failed: Unknown exterior node kind "${String(n?.kind)}".`)
            return
          }
        }
        setIsCodeDirty(false)
        setGraph({
          version: 1,
          templateId: typeof graphObj.templateId === 'string' ? graphObj.templateId : 'imported',
          nodes: graphObj.nodes as ExteriorNode[],
          edges: graphObj.edges as ExteriorEdge[],
        })
        setImportError(null)
        window.setTimeout(handleFitView, 35)
        return
      }

      // Direct CustomExteriorSpec JSON
      const { spec: valSpec, diagnostics: valDiags } = validateExteriorSpec(obj)
      if (valSpec && !valDiags.some((d) => d.severity === 'error')) {
        setIsCodeDirty(false)
        setGraph((prev) => applyExteriorSpecToGraph(prev, valSpec))
        setImportError(null)
        return
      }

      setImportError(
        valDiags[0]?.detail || 'Import failed: Unrecognized Exterior JSON recipe structure.',
      )
    }
    reader.readAsText(file)
  }

  const handleUploadBrandingLogo = (nodeId: string, file?: File | null) => {
    if (!file || !file.type.startsWith('image/')) return
    if (file.size > 2 * 1024 * 1024) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateNodeConfig<'dial_branding'>(nodeId, { logoDataUrl: reader.result })
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSnapshotPng = () => {
    const url =
      captureSnapshotRef.current?.() ??
      texturePoolRef.current?.canvas.toDataURL('image/png') ??
      null
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = `calibrebench-exterior-${spec.case.shape}.png`
    a.click()
  }

  const handleCodeTabKey = (ev: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (ev.key === 'Tab') {
      ev.preventDefault()
      const el = ev.currentTarget
      const start = el.selectionStart
      const end = el.selectionEnd
      const next = `${codeDraft.slice(0, start)}  ${codeDraft.slice(end)}`
      setCodeDraft(next)
      setIsCodeDirty(true)
      window.requestAnimationFrame(() => {
        el.selectionStart = start + 2
        el.selectionEnd = start + 2
      })
    }
  }

  const filteredAddable = useMemo(() => {
    const q = nodeSearch.trim().toLowerCase()
    if (!q) return EXTERIOR_ADDABLE_KINDS
    return EXTERIOR_ADDABLE_KINDS.filter((k) => {
      const def = EXTERIOR_NODE_CATALOG[k]
      return (
        def.title.toLowerCase().includes(q) ||
        def.subtitle.toLowerCase().includes(q) ||
        EXTERIOR_CATEGORY_LABELS[def.category].toLowerCase().includes(q)
      )
    })
  }, [nodeSearch])

  const groupedAddable = useMemo(() => {
    const cats: ExteriorNodeCategory[] = ['color', 'casework', 'dial', 'hands_strap']
    return cats
      .map((cat) => ({
        category: cat,
        label: EXTERIOR_CATEGORY_LABELS[cat],
        kinds: filteredAddable.filter((k) => EXTERIOR_NODE_CATALOG[k].category === cat),
      }))
      .filter((g) => g.kinds.length > 0)
  }, [filteredAddable])

  const activeEdgeSet = useMemo(() => new Set(activeEdgeIds), [activeEdgeIds])
  const brokenEdgeSet = useMemo(() => new Set(brokenEdgeIds), [brokenEdgeIds])
  const nodeById = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph.nodes])

  const getSocketPoint = (node: ExteriorNode, dir: 'in' | 'out', portId: string): SocketPt => {
    const m = socketPositions[extSocketKey(node.id, dir, portId)]
    if (m) return m
    const def = EXTERIOR_NODE_CATALOG[node.kind]
    const list = dir === 'in' ? def.inputs : def.outputs
    return estimateExtSocketPos(node, dir, Math.max(0, list.findIndex((p) => p.id === portId)))
  }

  const canvasBg = theme === 'dark' ? '#0E1014' : '#F1F3F5'
  const dotCol = theme === 'dark' ? 'rgba(148,155,168,0.22)' : 'rgba(100,116,139,0.24)'
  const errCount = diagnostics.filter((d) => d.severity === 'error').length
  const warnCount = diagnostics.filter((d) => d.severity === 'warning').length
  const codeLines = useMemo(() => codeDraft.split('\n'), [codeDraft])

  const showNodesPane = viewMode === 'nodes_3d' || viewMode === 'nodes_code'
  const showCodePane = viewMode === 'code_3d' || viewMode === 'nodes_code'
  const show3DPane = viewMode !== 'nodes_code'

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--wl-bg)]">
      {/* Action Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-1.5">
        <div className="relative flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAddMenuOpen((v) => !v)}
            className="wl-tap-target inline-flex items-center gap-1 rounded-md bg-[var(--wl-accent)] px-2.5 py-1 text-[11px] font-semibold text-[#121417] hover:brightness-105"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Node
          </button>

          {addMenuOpen && (
            <div className="wl-scroll-pane absolute top-full left-0 z-40 mt-1.5 w-72 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-2.5 shadow-2xl">
              <div className="mb-2 flex items-center gap-1.5 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1">
                <Search className="h-3.5 w-3.5 text-[var(--wl-text-muted)]" />
                <input
                  type="text"
                  value={nodeSearch}
                  onChange={(ev) => setNodeSearch(ev.target.value)}
                  placeholder="Search exterior nodes..."
                  className="w-full bg-transparent text-xs text-[var(--wl-text)] outline-none"
                />
              </div>
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {groupedAddable.map((grp) => (
                  <div key={grp.category}>
                    <div className="mb-1 px-1 text-[10px] font-bold uppercase tracking-wider text-[var(--wl-text-muted)]">
                      {grp.label}
                    </div>
                    <div className="space-y-1">
                      {grp.kinds.map((k) => {
                        const def = EXTERIOR_NODE_CATALOG[k]
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => handleAddNode(k)}
                            className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left hover:bg-[var(--wl-surface-alt)]"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--wl-text)]">
                                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: def.headerHex }} />
                                {def.title}
                              </div>
                              <div className="truncate text-[10px] text-[var(--wl-text-muted)]">{def.subtitle}</div>
                            </div>
                            <Plus className="h-3 w-3 shrink-0 text-[var(--wl-text-muted)]" />
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Starter Exterior Templates + Quick Customiser Sync */}
          <div className="no-scrollbar flex max-w-[44vw] items-center gap-1 overflow-x-auto pr-2">
            <button
              type="button"
              onClick={handleSyncFromQuickCustomiser}
              title="Sync live case, dial, bezel, hands, and strap from Quick Customiser"
              className={`wl-tab-pill whitespace-nowrap rounded-md border px-2 py-1 text-[10px] font-semibold ${
                graph.templateId === 'quick_customiser_sync'
                  ? 'border-[var(--wl-accent-text)] bg-[var(--wl-accent)]/18 text-[var(--wl-accent-text)]'
                  : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
              }`}
            >
              Sync Quick Customiser
            </button>
            {EXTERIOR_STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleLoadTemplate(tpl.id)}
                className={`wl-tab-pill whitespace-nowrap rounded-md border px-2 py-1 text-[10px] font-medium ${
                  graph.templateId === tpl.id
                    ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)] font-semibold'
                    : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                }`}
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right Toolbar: View Switchers, Fit, Export/Import & Test Lab Handoff */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {showNodesPane && (
            <div className="inline-flex rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-0.5 lg:hidden">
              {(['graph', 'cards'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMobileStageMode(m)}
                  className={`wl-tab-pill rounded px-2 py-0.5 font-medium capitalize ${
                    mobileStageMode === m
                      ? 'bg-[var(--wl-accent-tech)] font-semibold text-white'
                      : 'text-[var(--wl-text-muted)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          )}

          <div className="inline-flex rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-0.5">
            {(
              [
                ['nodes_3d', `Nodes + ${viewDim}`],
                ['code_3d', `Code + ${viewDim}`],
                ['nodes_code', 'Nodes + Code'],
                ['focus_3d', `${viewDim} Focus`],
              ] as Array<[ExteriorViewMode, string]>
            ).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  userInteractedRef.current = false
                  setViewMode(m)
                }}
                className={`wl-tab-pill rounded px-2 py-0.5 font-medium ${
                  viewMode === m
                    ? 'bg-[var(--wl-accent)] font-semibold text-[#111317]'
                    : 'text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {showNodesPane && mobileStageMode === 'graph' && (
            <>
              <button
                type="button"
                onClick={handleAutoArrange}
                title="Auto-Arrange exterior nodes"
                className="inline-flex items-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1 font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent-tech)]"
              >
                <Wand2 className="h-3 w-3 text-[var(--wl-accent-tech)]" />
                <span className="hidden xl:inline">Arrange</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  userInteractedRef.current = false
                  handleFitView()
                }}
                title="Fit nodes cleanly"
                className="inline-flex items-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1 font-medium text-[var(--wl-text)]"
              >
                <Maximize2 className="h-3 w-3" />
              </button>
              <div className="hidden items-center rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] sm:inline-flex">
                <button
                  type="button"
                  onClick={() => {
                    userInteractedRef.current = true
                    setZoom((z) => Math.max(0.36, Number((z - 0.1).toFixed(2))))
                  }}
                  className="px-1.5 py-1 text-[var(--wl-text-muted)]"
                  aria-label="Zoom out exterior graph"
                >
                  <ZoomOut className="h-3 w-3" />
                </button>
                <span className="px-1 font-mono text-[10px] text-[var(--wl-text)]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => {
                    userInteractedRef.current = true
                    setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))
                  }}
                  className="px-1.5 py-1 text-[var(--wl-text-muted)]"
                  aria-label="Zoom in exterior graph"
                >
                  <ZoomIn className="h-3 w-3" />
                </button>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={handleExportJson}
            title="Export Exterior JSON"
            className="rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-1.5 text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
          >
            <Download className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Import Exterior JSON"
            className="rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-1.5 text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
          >
            <Upload className="h-3 w-3" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(ev) => {
              handleImportJsonFile(ev.target.files?.[0])
              ev.target.value = ''
            }}
          />

          <button
            type="button"
            onClick={() => {
              applyExteriorSpecToCustomizer(spec)
              setAppliedToast(`Synced "${spec.name}"`)
              window.setTimeout(() => setAppliedToast(null), 2000)
            }}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--wl-accent-tech)]/50 bg-[var(--wl-accent-tech)]/12 px-2 py-1 font-semibold text-[var(--wl-accent-tech)] hover:brightness-110"
          >
            <Sparkles className="h-3 w-3" />
            <span className="hidden sm:inline">Apply to Design</span>
          </button>

          <button
            type="button"
            onClick={() => sendExteriorSpecToTestLab(spec, spec.name)}
            className="wl-tap-target inline-flex items-center gap-1 rounded-md bg-[#10B981] px-2.5 py-1 font-semibold text-[#0B1117] hover:brightness-105"
          >
            <Send className="h-3 w-3" />
            <span>Send to Test Lab →</span>
          </button>
        </div>
      </div>

      {/* Main Split Body */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Pane A: Visual Exterior Node Graph (or Mobile Card Stack) */}
        {showNodesPane && (
          <div
            ref={canvasBoardRef}
            onPointerDown={mobileStageMode === 'cards' ? undefined : handleBoardPointerDown}
            onPointerMove={mobileStageMode === 'cards' ? undefined : handleBoardPointerMove}
            onWheel={mobileStageMode === 'cards' ? undefined : handleBoardWheel}
            onContextMenu={mobileStageMode === 'cards' ? undefined : handleBoardContextMenu}
            style={
              mobileStageMode === 'cards'
                ? { backgroundColor: canvasBg }
                : {
                    backgroundColor: canvasBg,
                    backgroundImage: `radial-gradient(${dotCol} 1.25px, transparent 1.25px)`,
                    backgroundSize: `${22 * zoom}px ${22 * zoom}px`,
                    backgroundPosition: `${pan.x}px ${pan.y}px`,
                  }
            }
            className={`relative min-h-[36svh] lg:min-h-[300px] ${
              mobileStageMode === 'cards'
                ? 'wl-scroll-pane overflow-y-auto p-3'
                : 'wl-touch-stage overflow-hidden'
            } ${viewMode === 'nodes_code' ? 'flex-1 lg:flex-[52]' : 'flex-[58]'}`}
          >
            <div
              ref={worldRef}
              style={
                mobileStageMode === 'cards'
                  ? undefined
                  : {
                      transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                      transformOrigin: '0 0',
                    }
              }
              className={
                mobileStageMode === 'cards'
                  ? 'mx-auto flex w-full max-w-xl flex-col gap-3 pb-14'
                  : 'absolute top-0 left-0 h-0 w-0'
              }
            >
              {/* SVG Bezier Wires */}
              {mobileStageMode === 'graph' && (
                <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width={1} height={1}>
                  {graph.edges.map((edge) => {
                    const src = nodeById.get(edge.sourceNodeId)
                    const dst = nodeById.get(edge.targetNodeId)
                    if (!src || !dst) return null
                    const p1 = getSocketPoint(src, 'out', edge.sourcePortId)
                    const p2 = getSocketPoint(dst, 'in', edge.targetPortId)
                    const ctrl = Math.max(48, Math.abs(p2.x - p1.x) * 0.45)
                    const d = `M ${p1.x} ${p1.y} C ${p1.x + ctrl} ${p1.y}, ${p2.x - ctrl} ${p2.y}, ${p2.x} ${p2.y}`
                    const srcPort = EXTERIOR_NODE_CATALOG[src.kind].outputs.find((p) => p.id === edge.sourcePortId)
                    const col = srcPort ? EXTERIOR_SOCKET_META[srcPort.socketType].colorHex : '#949BA8'
                    const isBroken = brokenEdgeSet.has(edge.id)
                    const hovered = hoveredEdgeId === edge.id
                    return (
                      <g
                        key={edge.id}
                        onMouseEnter={() => setHoveredEdgeId(edge.id)}
                        onMouseLeave={() => setHoveredEdgeId((h) => (h === edge.id ? null : h))}
                      >
                        <path
                          d={d}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={18}
                          className="pointer-events-auto cursor-pointer"
                          onClick={(ev) => {
                            ev.stopPropagation()
                            if (ev.altKey) removeEdge(edge.id)
                          }}
                        />
                        <path
                          d={d}
                          fill="none"
                          stroke={isBroken ? '#E75B55' : col}
                          strokeWidth={hovered ? 4 : 2.5}
                          strokeDasharray={isBroken ? '7 5' : undefined}
                          strokeOpacity={hovered ? 1 : 0.88}
                        />
                        {isPlaying && !isBroken && activeEdgeSet.has(edge.id) && (
                          <circle r={3.6} fill="#FFFFFF" stroke={col} strokeWidth={1.5}>
                            <animateMotion dur="1.7s" repeatCount="indefinite" path={d} />
                          </circle>
                        )}
                        {hovered && (
                          <g
                            transform={`translate(${(p1.x + p2.x) / 2}, ${(p1.y + p2.y) / 2})`}
                            className="pointer-events-auto cursor-pointer"
                            onClick={(ev) => {
                              ev.stopPropagation()
                              removeEdge(edge.id)
                            }}
                          >
                            <circle r={10} fill="#181A1F" stroke="#E75B55" strokeWidth={1.5} />
                            <text textAnchor="middle" dominantBaseline="central" fill="#FCA5A5" fontSize={12} fontWeight={700}>
                              ×
                            </text>
                          </g>
                        )}
                      </g>
                    )
                  })}
                  {wiringDraft && (() => {
                    const src = nodeById.get(wiringDraft.sourceNodeId)
                    if (!src) return null
                    const p1 = getSocketPoint(src, 'out', wiringDraft.sourcePortId)
                    const p2 = { x: wiringDraft.cursorX, y: wiringDraft.cursorY }
                    const ctrl = Math.max(48, Math.abs(p2.x - p1.x) * 0.45)
                    return (
                      <path
                        d={`M ${p1.x} ${p1.y} C ${p1.x + ctrl} ${p1.y}, ${p2.x - ctrl} ${p2.y}, ${p2.x} ${p2.y}`}
                        fill="none"
                        stroke={EXTERIOR_SOCKET_META[wiringDraft.sourceType].colorHex}
                        strokeWidth={3}
                        strokeDasharray="6 4"
                      />
                    )
                  })()}
                </svg>
              )}

              {/* Node Cards */}
              {graph.nodes.map((node) => {
                const def = EXTERIOR_NODE_CATALOG[node.kind]
                const stat = nodeStatus[node.id] ?? 'ok'
                const isSel = selectedNodeId === node.id
                return (
                  <div
                    key={node.id}
                    data-ext-node-id={node.id}
                    style={
                      mobileStageMode === 'cards'
                        ? undefined
                        : { left: node.position.x, top: node.position.y, width: EXT_NODE_WIDTH }
                    }
                    onPointerDown={(ev) => {
                      ev.stopPropagation()
                      setSelectedNodeId(node.id)
                    }}
                    className={`${mobileStageMode === 'cards' ? 'w-full' : 'absolute'} rounded-xl border bg-[var(--wl-surface)] shadow-xl ${
                      stat === 'error'
                        ? 'border-[#E75B55] ring-1 ring-[#E75B55]/50'
                        : stat === 'warning'
                          ? 'border-amber-400/80'
                          : isSel
                            ? 'border-[var(--wl-accent-tech)]'
                            : 'border-[var(--wl-border)]'
                    }`}
                  >
                    <div
                      onPointerDown={(ev) => {
                        if ((ev.target as HTMLElement).closest('button')) return
                        ev.stopPropagation()
                        dragStateRef.current = {
                          kind: 'node',
                          nodeId: node.id,
                          startX: ev.clientX,
                          startY: ev.clientY,
                          origX: node.position.x,
                          origY: node.position.y,
                        }
                      }}
                      style={{ backgroundColor: def.headerHex }}
                      className="flex cursor-grab items-center justify-between gap-1.5 rounded-t-[10px] px-2.5 py-1.5 text-white active:cursor-grabbing"
                    >
                      <span className="truncate text-[11px] font-bold">{def.title}</span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => toggleNodeCollapse(node.id)}
                          className="rounded p-0.5 hover:bg-black/20"
                          aria-label="Toggle collapse exterior node"
                        >
                          {node.collapsed ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
                        </button>
                        {!def.nonDeletable && (
                          <button
                            type="button"
                            onClick={() => deleteNode(node.id)}
                            className="rounded p-0.5 hover:bg-black/25"
                            aria-label="Delete exterior node"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5 px-3 py-2 text-[11px]">
                      {def.inputs.map((port: ExteriorPortDef) => {
                        const compat = wiringDraft
                          ? isExteriorPortCompatible(wiringDraft.sourceType, port) &&
                            wiringDraft.sourceNodeId !== node.id
                          : null
                        const sCol = EXTERIOR_SOCKET_META[port.socketType].colorHex
                        const incEdge = graph.edges.find(
                          (e) => e.targetNodeId === node.id && e.targetPortId === port.id,
                        )
                        const srcNode = incEdge ? nodeById.get(incEdge.sourceNodeId) : null
                        return (
                          <div
                            key={port.id}
                            className={`relative flex items-center gap-2 ${
                              wiringDraft && compat === false ? 'opacity-30' : ''
                            }`}
                          >
                            <button
                              type="button"
                              data-socket={extSocketKey(node.id, 'in', port.id)}
                              onPointerUp={(ev) => {
                                ev.stopPropagation()
                                completeWiring(node.id, port.id)
                              }}
                              onClick={(ev) => {
                                ev.stopPropagation()
                                if (wiringDraft) completeWiring(node.id, port.id)
                              }}
                              style={{
                                borderColor: sCol,
                                backgroundColor: incEdge ? sCol : '#121417',
                              }}
                              className={`-ml-5 h-4 w-4 shrink-0 rounded-full border-2 ${
                                compat ? 'scale-125 ring-2 ring-white' : ''
                              }`}
                            />
                            <span className="truncate text-[var(--wl-text)]">{port.label}</span>
                            {mobileStageMode === 'cards' && incEdge && srcNode && (
                              <button
                                type="button"
                                onClick={() => removeEdge(incEdge.id)}
                                className="ml-auto rounded bg-[var(--wl-surface-alt)] px-1.5 py-0.5 text-[9px] text-[var(--wl-accent-tech)]"
                              >
                                ← {EXTERIOR_NODE_CATALOG[srcNode.kind].title} ×
                              </button>
                            )}
                          </div>
                        )
                      })}

                      {def.outputs.map((port: ExteriorPortDef) => {
                        const sCol = EXTERIOR_SOCKET_META[port.socketType].colorHex
                        const isConn = graph.edges.some(
                          (e) => e.sourceNodeId === node.id && e.sourcePortId === port.id,
                        )
                        const isTapActive =
                          wiringDraft?.sourceNodeId === node.id &&
                          wiringDraft?.sourcePortId === port.id
                        return (
                          <div key={port.id} className="relative flex items-center justify-end gap-2">
                            <span className="truncate text-[10px] text-[var(--wl-text-muted)]">{port.label}</span>
                            <button
                              type="button"
                              data-socket={extSocketKey(node.id, 'out', port.id)}
                              onPointerDown={(ev) => {
                                ev.stopPropagation()
                                if (isTapActive) {
                                  tapWireOriginRef.current = null
                                  setWiringDraft(null)
                                  return
                                }
                                tapWireOriginRef.current = { x: ev.clientX, y: ev.clientY }
                                const pt = clientToWorld(ev.clientX, ev.clientY)
                                setWiringDraft({
                                  sourceNodeId: node.id,
                                  sourcePortId: port.id,
                                  sourceType: port.socketType,
                                  cursorX: pt.x,
                                  cursorY: pt.y,
                                })
                              }}
                              style={{
                                borderColor: sCol,
                                backgroundColor: isConn || isTapActive ? sCol : '#121417',
                              }}
                              className={`-mr-5 h-4 w-4 shrink-0 cursor-crosshair rounded-full border-2 ${
                                isTapActive ? 'scale-125 ring-2 ring-white' : ''
                              }`}
                            />
                          </div>
                        )
                      })}

                      {!node.collapsed && (
                        <div className="mt-1.5 space-y-2 border-t border-[var(--wl-border)] pt-2 text-[10px]">
                          {node.kind === 'color_swatch' && (() => {
                            const c = node.config as ExteriorNodeConfigMap['color_swatch']
                            return (
                              <>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1">
                                    <input
                                      type="color"
                                      value={c.hex}
                                      onChange={(ev) => updateNodeConfig<'color_swatch'>(node.id, { hex: ev.target.value.toUpperCase() })}
                                      className="h-4 w-4 shrink-0 cursor-pointer border-0 bg-transparent p-0"
                                    />
                                    <span className="font-mono text-[9.5px]">{c.hex}</span>
                                  </label>
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1">
                                    <input
                                      type="color"
                                      value={c.accentHex}
                                      onChange={(ev) => updateNodeConfig<'color_swatch'>(node.id, { accentHex: ev.target.value.toUpperCase() })}
                                      className="h-4 w-4 shrink-0 cursor-pointer border-0 bg-transparent p-0"
                                    />
                                    <span className="font-mono text-[9.5px]">{c.accentHex}</span>
                                  </label>
                                </div>
                                <select
                                  value={c.finish}
                                  onChange={(ev) => updateNodeConfig<'color_swatch'>(node.id, { finish: ev.target.value as ExteriorFinishStyle })}
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  <option value="brushed">Brushed Metal</option>
                                  <option value="polished">Mirror Polished</option>
                                  <option value="satin">Soft Satin</option>
                                  <option value="matte_pvd">Matte PVD</option>
                                  <option value="ceramic">Gloss Ceramic</option>
                                </select>
                              </>
                            )
                          })()}

                          {node.kind === 'two_tone_gradient' && (() => {
                            const c = node.config as ExteriorNodeConfigMap['two_tone_gradient']
                            return (
                              <>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1">
                                    <input
                                      type="color"
                                      value={c.primaryHex}
                                      onChange={(ev) => updateNodeConfig<'two_tone_gradient'>(node.id, { primaryHex: ev.target.value.toUpperCase() })}
                                      className="h-4 w-4 border-0 bg-transparent p-0"
                                    />
                                    <span className="font-mono">{c.primaryHex}</span>
                                  </label>
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1">
                                    <input
                                      type="color"
                                      value={c.secondaryHex}
                                      onChange={(ev) => updateNodeConfig<'two_tone_gradient'>(node.id, { secondaryHex: ev.target.value.toUpperCase() })}
                                      className="h-4 w-4 border-0 bg-transparent p-0"
                                    />
                                    <span className="font-mono">{c.secondaryHex}</span>
                                  </label>
                                </div>
                                <select
                                  value={c.radialMode}
                                  onChange={(ev) => updateNodeConfig<'two_tone_gradient'>(node.id, { radialMode: ev.target.value as 'radial' | 'linear' | 'vignette' })}
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1"
                                >
                                  <option value="radial">Radial Glow</option>
                                  <option value="vignette">Outer Vignette</option>
                                  <option value="linear">Linear Sweep</option>
                                </select>
                              </>
                            )
                          })()}

                          {node.kind === 'case_builder' && (() => {
                            const c = node.config as ExteriorNodeConfigMap['case_builder']
                            return (
                              <>
                                <select
                                  value={c.shape}
                                  onChange={(ev) => updateNodeConfig<'case_builder'>(node.id, { shape: ev.target.value as ExteriorCaseShape })}
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1"
                                >
                                  <option value="round">Round Classic</option>
                                  <option value="cushion">Cushion Pillow</option>
                                  <option value="octagonal">Octagonal Sport</option>
                                  <option value="brancard">Rectangular Brancard</option>
                                  <option value="tonneau">Curved Tonneau</option>
                                </select>
                                <div>
                                  <div className="flex justify-between text-[var(--wl-text-muted)]">
                                    <span>Width · L2L</span>
                                    <span className="font-mono text-[var(--wl-text)]">{c.widthMm}×{c.lugToLugMm} mm</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={24}
                                    max={47}
                                    step={0.5}
                                    value={c.widthMm}
                                    onChange={(ev) => updateNodeConfig<'case_builder'>(node.id, { widthMm: Number(ev.target.value) })}
                                    className="w-full"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <div>
                                    <div className="flex justify-between text-[var(--wl-text-muted)]">
                                      <span>Thick</span>
                                      <span className="font-mono text-[var(--wl-text)]">{c.thicknessMm}mm</span>
                                    </div>
                                    <input
                                      type="range"
                                      min={6}
                                      max={18}
                                      step={0.2}
                                      value={c.thicknessMm}
                                      onChange={(ev) => updateNodeConfig<'case_builder'>(node.id, { thicknessMm: Number(ev.target.value) })}
                                      className="w-full"
                                    />
                                  </div>
                                  <div>
                                    <div className="flex justify-between text-[var(--wl-text-muted)]">
                                      <span>Lugs</span>
                                      <span className="font-mono text-[var(--wl-text)]">{c.lugWidthMm}mm</span>
                                    </div>
                                    <input
                                      type="range"
                                      min={16}
                                      max={24}
                                      step={1}
                                      value={c.lugWidthMm}
                                      onChange={(ev) => updateNodeConfig<'case_builder'>(node.id, { lugWidthMm: Number(ev.target.value) })}
                                      className="w-full"
                                    />
                                  </div>
                                </div>
                                <select
                                  value={c.lugStyle}
                                  onChange={(ev) => updateNodeConfig<'case_builder'>(node.id, { lugStyle: ev.target.value as ExteriorLugStyle })}
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1"
                                >
                                  <option value="tapered">Tapered Lugs</option>
                                  <option value="lyre">Twisted Lyre Lugs</option>
                                  <option value="crown_guard">Crown-Guard Horns</option>
                                  <option value="stepped_brancard">Stepped Brancards</option>
                                  <option value="integrated">Integrated End Lugs</option>
                                </select>
                              </>
                            )
                          })()}

                          {node.kind === 'bezel_crown' && (() => {
                            const c = node.config as ExteriorNodeConfigMap['bezel_crown']
                            return (
                              <>
                                <select
                                  value={c.bezelStyle}
                                  onChange={(ev) => updateNodeConfig<'bezel_crown'>(node.id, { bezelStyle: ev.target.value as ExteriorBezelStyle })}
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1"
                                >
                                  <option value="smooth">Smooth Polished</option>
                                  <option value="stepped">Stepped Bevel</option>
                                  <option value="fluted">Fluted Prism</option>
                                  <option value="coin_edge">Coin-Edge Notched</option>
                                  <option value="dive_60">Dive 60-Min Insert</option>
                                  <option value="tachymeter">Tachymeter Scale</option>
                                </select>
                                {c.bezelStyle === 'fluted' && (
                                  <div>
                                    <div className="flex justify-between text-[var(--wl-text-muted)]">
                                      <span>Flute Count</span>
                                      <span className="font-mono text-[var(--wl-text)]">{c.fluteCount}</span>
                                    </div>
                                    <input
                                      type="range"
                                      min={24}
                                      max={96}
                                      step={6}
                                      value={c.fluteCount}
                                      onChange={(ev) => updateNodeConfig<'bezel_crown'>(node.id, { fluteCount: Number(ev.target.value) })}
                                      className="w-full"
                                    />
                                  </div>
                                )}
                                <div className="grid grid-cols-2 gap-1.5">
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-0.5">
                                    <input
                                      type="color"
                                      value={c.bezelHex}
                                      onChange={(ev) => updateNodeConfig<'bezel_crown'>(node.id, { bezelHex: ev.target.value.toUpperCase() })}
                                      className="h-3.5 w-3.5 border-0 bg-transparent p-0"
                                    />
                                    <span>Bezel</span>
                                  </label>
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-0.5">
                                    <input
                                      type="color"
                                      value={c.insertHex}
                                      onChange={(ev) => updateNodeConfig<'bezel_crown'>(node.id, { insertHex: ev.target.value.toUpperCase() })}
                                      className="h-3.5 w-3.5 border-0 bg-transparent p-0"
                                    />
                                    <span>Insert</span>
                                  </label>
                                </div>
                                <select
                                  value={c.crownStyle}
                                  onChange={(ev) => updateNodeConfig<'bezel_crown'>(node.id, { crownStyle: ev.target.value as ExteriorCrownStyle })}
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1"
                                >
                                  <option value="fluted">Crown: Fluted Classic</option>
                                  <option value="screw_down">Crown: Screw-Down Diver</option>
                                  <option value="octagonal_cabochon">Crown: Octagonal Gem</option>
                                  <option value="slim_dress">Crown: Slim Dress</option>
                                </select>
                              </>
                            )
                          })()}

                          {node.kind === 'dial_surface' && (() => {
                            const c = node.config as ExteriorNodeConfigMap['dial_surface']
                            return (
                              <>
                                <select
                                  value={c.texture}
                                  onChange={(ev) => updateNodeConfig<'dial_surface'>(node.id, { texture: ev.target.value as ExteriorDialTexture })}
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1"
                                >
                                  <option value="lacquer">Radial Lacquer</option>
                                  <option value="sunburst">Sunburst Brushed</option>
                                  <option value="guilloche">Guilloché Diamond</option>
                                  <option value="waves">Engraved Ocean Waves</option>
                                  <option value="waffle">Tapisserie Waffle</option>
                                  <option value="frosted_drift">Frosted Drift Grain</option>
                                  <option value="radial_vignette">Fumé Vignette</option>
                                  <option value="open_heart">Open-Heart 6h Cutout</option>
                                  <option value="panda_subdials">Panda Tri-Register</option>
                                  <option value="matte_grain">Matte Low-Glare</option>
                                </select>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-0.5">
                                    <input
                                      type="color"
                                      value={c.primaryHex}
                                      onChange={(ev) => updateNodeConfig<'dial_surface'>(node.id, { primaryHex: ev.target.value.toUpperCase() })}
                                      className="h-3.5 w-3.5 border-0 bg-transparent p-0"
                                    />
                                    <span>Primary</span>
                                  </label>
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-0.5">
                                    <input
                                      type="color"
                                      value={c.secondaryHex}
                                      onChange={(ev) => updateNodeConfig<'dial_surface'>(node.id, { secondaryHex: ev.target.value.toUpperCase() })}
                                      className="h-3.5 w-3.5 border-0 bg-transparent p-0"
                                    />
                                    <span>Accent</span>
                                  </label>
                                </div>
                                <div>
                                  <div className="flex justify-between text-[var(--wl-text-muted)]">
                                    <span>Texture · Gloss</span>
                                    <span className="font-mono text-[var(--wl-text)]">{Math.round(c.glossiness * 100)}%</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0}
                                    max={1}
                                    step={0.05}
                                    value={c.glossiness}
                                    onChange={(ev) => updateNodeConfig<'dial_surface'>(node.id, { glossiness: Number(ev.target.value) })}
                                    className="w-full"
                                  />
                                </div>
                              </>
                            )
                          })()}

                          {node.kind === 'indices_date' && (() => {
                            const c = node.config as ExteriorNodeConfigMap['indices_date']
                            return (
                              <>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <select
                                    value={c.style}
                                    onChange={(ev) => updateNodeConfig<'indices_date'>(node.id, { style: ev.target.value as ExteriorIndexStyle })}
                                    className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1 py-1"
                                  >
                                    <option value="baton">Baton</option>
                                    <option value="roman">Roman</option>
                                    <option value="arabic">Arabic</option>
                                    <option value="dive_dot">Dive Dots</option>
                                    <option value="sector">Sector Lines</option>
                                    <option value="sterile">Sterile</option>
                                  </select>
                                  <select
                                    value={c.dateWindow}
                                    onChange={(ev) => updateNodeConfig<'indices_date'>(node.id, { dateWindow: ev.target.value as ExteriorDateWindow })}
                                    className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1 py-1"
                                  >
                                    <option value="none">No Date</option>
                                    <option value="3h">Date 3h</option>
                                    <option value="6h">Date 6h</option>
                                  </select>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <label className="flex items-center gap-1 text-[var(--wl-text)]">
                                    <input
                                      type="checkbox"
                                      checked={c.lumeEnabled}
                                      onChange={(ev) => updateNodeConfig<'indices_date'>(node.id, { lumeEnabled: ev.target.checked })}
                                      className="accent-[var(--wl-accent)]"
                                    />
                                    Lume Markers
                                  </label>
                                  <input
                                    type="color"
                                    value={c.colorHex}
                                    onChange={(ev) => updateNodeConfig<'indices_date'>(node.id, { colorHex: ev.target.value.toUpperCase() })}
                                    className="h-4 w-6 border-0 bg-transparent p-0"
                                  />
                                </div>
                              </>
                            )
                          })()}

                          {node.kind === 'dial_branding' && (() => {
                            const c = node.config as ExteriorNodeConfigMap['dial_branding']
                            return (
                              <>
                                <input
                                  type="text"
                                  value={c.line1}
                                  onChange={(ev) => updateNodeConfig<'dial_branding'>(node.id, { line1: ev.target.value })}
                                  placeholder="Line 1 (e.g. CALIBREBENCH)"
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1"
                                />
                                <input
                                  type="text"
                                  value={c.line2}
                                  onChange={(ev) => updateNodeConfig<'dial_branding'>(node.id, { line2: ev.target.value })}
                                  placeholder="Line 2"
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1"
                                />
                                <div className="grid grid-cols-2 gap-1.5">
                                  <select
                                    value={c.font}
                                    onChange={(ev) => updateNodeConfig<'dial_branding'>(node.id, { font: ev.target.value as ExteriorBrandingFont })}
                                    className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1 py-1"
                                  >
                                    <option value="serif">Serif</option>
                                    <option value="sans">Sans</option>
                                    <option value="script">Script</option>
                                    <option value="mono">Mono</option>
                                  </select>
                                  <label className="cursor-pointer rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-center hover:border-[var(--wl-accent-tech)]">
                                    {c.logoDataUrl ? 'Replace PNG' : '+ PNG Logo'}
                                    <input
                                      type="file"
                                      accept="image/png,image/webp,image/jpeg"
                                      className="hidden"
                                      onChange={(ev) => {
                                        handleUploadBrandingLogo(node.id, ev.target.files?.[0])
                                        ev.target.value = ''
                                      }}
                                    />
                                  </label>
                                </div>
                              </>
                            )
                          })()}

                          {node.kind === 'hands_designer' && (() => {
                            const c = node.config as ExteriorNodeConfigMap['hands_designer']
                            return (
                              <>
                                <select
                                  value={c.style}
                                  onChange={(ev) => updateNodeConfig<'hands_designer'>(node.id, { style: ev.target.value as ExteriorHandStyle })}
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1"
                                >
                                  <option value="sword">Sword</option>
                                  <option value="baton">Baton</option>
                                  <option value="dauphine">Dauphine</option>
                                  <option value="leaf">Leaf</option>
                                  <option value="ring_pointer">Ring-Pointer</option>
                                  <option value="alpha">Alpha</option>
                                </select>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-0.5">
                                    <input
                                      type="color"
                                      value={c.hourMinHex}
                                      onChange={(ev) => updateNodeConfig<'hands_designer'>(node.id, { hourMinHex: ev.target.value.toUpperCase() })}
                                      className="h-3.5 w-3.5 border-0 bg-transparent p-0"
                                    />
                                    <span>H/M</span>
                                  </label>
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-0.5">
                                    <input
                                      type="color"
                                      value={c.secondsHex}
                                      onChange={(ev) => updateNodeConfig<'hands_designer'>(node.id, { secondsHex: ev.target.value.toUpperCase() })}
                                      className="h-3.5 w-3.5 border-0 bg-transparent p-0"
                                    />
                                    <span>Seconds</span>
                                  </label>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <label className="flex items-center gap-1 text-[var(--wl-text)]">
                                    <input
                                      type="checkbox"
                                      checked={c.showSeconds}
                                      onChange={(ev) => updateNodeConfig<'hands_designer'>(node.id, { showSeconds: ev.target.checked })}
                                      className="accent-[var(--wl-accent)]"
                                    />
                                    3-Hand Sweep
                                  </label>
                                  <select
                                    value={c.counterpoise}
                                    onChange={(ev) => updateNodeConfig<'hands_designer'>(node.id, { counterpoise: ev.target.value as ExteriorCounterpoiseStyle })}
                                    className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1 py-0.5"
                                  >
                                    <option value="circle">Circle Tail</option>
                                    <option value="taper">Taper Tail</option>
                                    <option value="spade">Spade Tail</option>
                                    <option value="none">No Tail</option>
                                  </select>
                                </div>
                              </>
                            )
                          })()}

                          {node.kind === 'strap_clasp' && (() => {
                            const c = node.config as ExteriorNodeConfigMap['strap_clasp']
                            return (
                              <>
                                <select
                                  value={c.type}
                                  onChange={(ev) => updateNodeConfig<'strap_clasp'>(node.id, { type: ev.target.value as ExteriorStrapType })}
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1"
                                >
                                  <option value="leather">Stitched Leather</option>
                                  <option value="suede">Matte Suede</option>
                                  <option value="canvas">Ribbed Canvas</option>
                                  <option value="bracelet_3link">3-Link Bracelet</option>
                                  <option value="bracelet_5link">5-Link Bracelet</option>
                                  <option value="smooth_rubber">Smooth Elastomer</option>
                                </select>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <div>
                                    <div className="flex justify-between text-[var(--wl-text-muted)]">
                                      <span>Width</span>
                                      <span className="font-mono text-[var(--wl-text)]">{c.widthMm}mm</span>
                                    </div>
                                    <input
                                      type="range"
                                      min={16}
                                      max={24}
                                      step={1}
                                      value={c.widthMm}
                                      onChange={(ev) => updateNodeConfig<'strap_clasp'>(node.id, { widthMm: Number(ev.target.value) })}
                                      className="w-full"
                                    />
                                  </div>
                                  <select
                                    value={c.claspStyle}
                                    onChange={(ev) => updateNodeConfig<'strap_clasp'>(node.id, { claspStyle: ev.target.value as ExteriorClaspStyle })}
                                    className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1 py-1 self-end"
                                  >
                                    <option value="tang">Tang Clasp</option>
                                    <option value="butterfly">Butterfly</option>
                                    <option value="deployant">Deployant</option>
                                  </select>
                                </div>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-0.5">
                                    <input
                                      type="color"
                                      value={c.colorHex}
                                      onChange={(ev) => updateNodeConfig<'strap_clasp'>(node.id, { colorHex: ev.target.value.toUpperCase() })}
                                      className="h-3.5 w-3.5 border-0 bg-transparent p-0"
                                    />
                                    <span>Primary</span>
                                  </label>
                                  <label className="flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-0.5">
                                    <input
                                      type="color"
                                      value={c.stitchHex}
                                      onChange={(ev) => updateNodeConfig<'strap_clasp'>(node.id, { stitchHex: ev.target.value.toUpperCase() })}
                                      className="h-3.5 w-3.5 border-0 bg-transparent p-0"
                                    />
                                    <span>Stitch</span>
                                  </label>
                                </div>
                              </>
                            )
                          })()}

                          {node.kind === 'sapphire_crystal' && (() => {
                            const c = node.config as ExteriorNodeConfigMap['sapphire_crystal']
                            return (
                              <>
                                <select
                                  value={c.style}
                                  onChange={(ev) => updateNodeConfig<'sapphire_crystal'>(node.id, { style: ev.target.value as ExteriorCrystalStyle })}
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1"
                                >
                                  <option value="flat">Flat Sapphire</option>
                                  <option value="domed">Domed Sapphire</option>
                                  <option value="box_dome">Box-Dome Vintage</option>
                                </select>
                                <div>
                                  <div className="flex justify-between text-[var(--wl-text-muted)]">
                                    <span>Dome Height</span>
                                    <span className="font-mono text-[var(--wl-text)]">{c.domeHeightMm.toFixed(1)} mm</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0}
                                    max={4}
                                    step={0.1}
                                    value={c.domeHeightMm}
                                    onChange={(ev) => updateNodeConfig<'sapphire_crystal'>(node.id, { domeHeightMm: Number(ev.target.value) })}
                                    className="w-full"
                                  />
                                </div>
                              </>
                            )
                          })()}

                          {node.kind === 'exterior_output' && (() => {
                            const c = node.config as ExteriorNodeConfigMap['exterior_output']
                            return (
                              <div className="space-y-1.5">
                                <input
                                  type="text"
                                  value={c.name}
                                  onChange={(ev) => updateNodeConfig<'exterior_output'>(node.id, { name: ev.target.value })}
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1 font-semibold"
                                  placeholder="Exterior Design Title"
                                />
                                <div className="grid grid-cols-2 gap-1 font-mono text-[9.5px] text-[var(--wl-text-muted)]">
                                  <span>{spec.case.widthMm}×{spec.case.lugToLugMm}mm</span>
                                  <span>H {spec.case.thicknessMm}mm</span>
                                  <span>Cavity {fitSummary.estimatedInnerWidthMm}mm</span>
                                  <span className="text-[var(--wl-accent-text)]">~${fitSummary.estimatedUsd}</span>
                                </div>
                                <div
                                  className={`rounded px-2 py-1 font-mono font-semibold ${
                                    errCount > 0
                                      ? 'bg-[#E75B55]/15 text-[#E75B55]'
                                      : warnCount > 0
                                        ? 'bg-amber-500/15 text-amber-400'
                                        : 'bg-[#10B981]/15 text-[#10B981]'
                                  }`}
                                >
                                  {errCount > 0
                                    ? `${errCount} Fit Conflict(s)`
                                    : warnCount > 0
                                      ? `${warnCount} Warning(s)`
                                      : '✓ Verified Fit'}
                                </div>
                              </div>
                            )
                          })()}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {contextMenu && (
              <div
                style={{ left: contextMenu.screenX, top: contextMenu.screenY }}
                onPointerDown={(ev) => ev.stopPropagation()}
                className="absolute z-40 w-60 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-2 shadow-2xl"
              >
                <div className="mb-1.5 flex items-center gap-1.5 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1">
                  <Search className="h-3 w-3 text-[var(--wl-text-muted)]" />
                  <input
                    type="text"
                    value={nodeSearch}
                    onChange={(ev) => setNodeSearch(ev.target.value)}
                    placeholder="Quick add node..."
                    className="w-full bg-transparent text-[11px] outline-none"
                  />
                </div>
                <div className="max-h-56 space-y-1 overflow-y-auto">
                  {filteredAddable.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleAddNode(k, { x: contextMenu.worldX, y: contextMenu.worldY })}
                      className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-[11px] hover:bg-[var(--wl-surface-alt)]"
                    >
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: EXTERIOR_NODE_CATALOG[k].headerHex }} />
                      <span>{EXTERIOR_NODE_CATALOG[k].title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Socket Wire Colour Legend */}
            <div className="pointer-events-none absolute top-2.5 left-2.5 hidden flex-wrap gap-1.5 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)]/88 px-2 py-1 text-[9.5px] backdrop-blur xl:flex">
              {Object.values(EXTERIOR_SOCKET_META).map((s) => (
                <span key={s.type} className="inline-flex items-center gap-1 text-[var(--wl-text-muted)]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.colorHex }} />
                  {s.label}
                </span>
              ))}
            </div>

            {importError && (
              <div className="wl-pop-in absolute top-3 right-3 z-40 flex max-w-sm items-start gap-2 rounded-lg border border-[#E75B55] bg-[var(--wl-surface)]/95 px-3 py-2 text-xs text-[#E75B55] shadow-xl">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="flex-1">{importError}</span>
                <button type="button" onClick={() => setImportError(null)} aria-label="Dismiss error">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Bottom Diagnostics Pill */}
            <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-20 flex flex-col items-start gap-1.5">
              {diagExpanded && diagnostics.length > 0 && (
                <div className="wl-scroll-pane pointer-events-auto max-h-48 w-full max-w-xl space-y-1.5 overflow-y-auto rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/95 p-2.5 shadow-xl backdrop-blur">
                  {diagnostics.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => focusNode(d.nodeId)}
                      className={`block w-full rounded-lg border p-2 text-left text-[11px] ${
                        d.severity === 'error'
                          ? 'border-[#E75B55]/60 bg-[#E75B55]/10 text-[#FCA5A5]'
                          : 'border-amber-500/45 bg-amber-500/10 text-amber-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold">
                        <span>{d.title}</span>
                        {d.nodeId && (
                          <span className="inline-flex items-center gap-1 text-[9.5px]">
                            <Focus className="h-2.5 w-2.5" /> Focus
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[10px] opacity-90">{d.detail}</p>
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setDiagExpanded((v) => !v)}
                className={`pointer-events-auto inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold shadow backdrop-blur ${
                  errCount > 0
                    ? 'border-[#E75B55] bg-[#181A1F]/92 text-[#FCA5A5]'
                    : warnCount > 0
                      ? 'border-amber-400/70 bg-[#181A1F]/92 text-amber-300'
                      : 'border-[#10B981]/60 bg-[#181A1F]/92 text-[#10B981]'
                }`}
              >
                {errCount > 0 ? (
                  <>
                    <XCircle className="h-3.5 w-3.5 text-[#E75B55]" />
                    <span>{errCount} Error(s)</span>
                  </>
                ) : warnCount > 0 ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                    <span>{warnCount} Warning(s)</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>Exterior Valid · {spec.case.widthMm}×{spec.case.lugToLugMm} mm</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Pane B: Lightweight Declarative JSON Schema Code Editor */}
        {showCodePane && (
          <div
            className={`flex min-h-[300px] flex-col border-t border-[var(--wl-border)] bg-[var(--wl-surface)] lg:border-t-0 ${
              showNodesPane ? 'lg:border-l lg:flex-[48]' : 'lg:flex-[56]'
            }`}
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-2 text-xs">
              <div className="flex items-center gap-2">
                <Code2 className="h-3.5 w-3.5 text-[var(--wl-accent-tech)]" />
                <span className="font-bold text-[var(--wl-text)]">Declarative Exterior JSON</span>
                {codeErrors.length > 0 ? (
                  <span className="rounded bg-[#E75B55]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#E75B55]">
                    {codeErrors.length} Schema Error
                  </span>
                ) : (
                  <span className="rounded bg-[#10B981]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#10B981]">
                    Synced Two-Way
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const pretty = JSON.stringify(JSON.parse(codeDraft), null, 2)
                      setCodeDraft(pretty)
                    } catch {
                      // Leave draft untouched on syntax error
                    }
                  }}
                  className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-1 font-medium hover:border-[var(--wl-accent-tech)]"
                >
                  Format
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(codeDraft)
                      setCopiedCode(true)
                      window.setTimeout(() => setCopiedCode(false), 1800)
                    } catch {
                      // Ignore clipboard denial
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-1 font-medium"
                >
                  {copiedCode ? <Check className="h-3 w-3 text-[#10B981]" /> : <Copy className="h-3 w-3" />}
                  {copiedCode ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCodeDraft(serializeExteriorSpecCode(spec))
                    setCodeErrors([])
                    setIsCodeDirty(false)
                  }}
                  className="inline-flex items-center gap-1 rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-1 font-medium"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => tryApplyCodeText(codeDraft, true)}
                  className="rounded bg-[var(--wl-accent)] px-2.5 py-1 font-bold text-[#121417] hover:brightness-105"
                >
                  Apply
                </button>
              </div>
            </div>

            {codeErrors.length > 0 && (
              <div className="shrink-0 space-y-1 border-b border-[#E75B55]/40 bg-[#E75B55]/10 px-3 py-2 text-[11px] text-[#E75B55]">
                {codeErrors.map((e) => (
                  <div key={e.id}>
                    <strong>{e.title}:</strong> {e.detail}
                  </div>
                ))}
              </div>
            )}

            {/* Line-Numbered Syntax-Highlighted Editor (Matched typography mobile 16px / desktop 12px) */}
            <div className="relative flex min-h-0 flex-1 overflow-hidden bg-[var(--wl-bg)] font-mono text-[16px] leading-[1.5] md:text-[12px] md:leading-[1.55]">
              <div
                ref={codeGutterRef}
                aria-hidden="true"
                className="select-none overflow-hidden border-r border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-3 text-right text-[16px] leading-[1.5] md:text-[12px] md:leading-[1.55] text-[var(--wl-text-muted)]"
              >
                {codeLines.map((_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>

              <div className="relative min-w-0 flex-1 overflow-hidden">
                <pre
                  ref={codeHighlightRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre p-3 font-mono text-[16px] leading-[1.5] md:text-[12px] md:leading-[1.55]"
                >
                  {codeLines.map((line, idx) => (
                    <div key={idx}>{highlightJsonLine(line, idx, theme === 'dark')}</div>
                  ))}
                </pre>

                <textarea
                  ref={codeTextareaRef}
                  value={codeDraft}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoComplete="off"
                  autoCorrect="off"
                  onKeyDown={handleCodeTabKey}
                  onScroll={(ev) => {
                    if (codeHighlightRef.current) {
                      codeHighlightRef.current.scrollTop = ev.currentTarget.scrollTop
                      codeHighlightRef.current.scrollLeft = ev.currentTarget.scrollLeft
                    }
                    if (codeGutterRef.current) {
                      codeGutterRef.current.scrollTop = ev.currentTarget.scrollTop
                    }
                  }}
                  onChange={(ev) => {
                    setCodeDraft(ev.target.value)
                    setIsCodeDirty(true)
                  }}
                  className="wl-scroll-pane relative z-10 h-full w-full resize-none overflow-auto bg-transparent p-3 font-mono text-[16px] leading-[1.5] md:text-[12px] md:leading-[1.55] text-transparent caret-[var(--wl-accent)] outline-none selection:bg-[var(--wl-accent-tech)]/25"
                />
              </div>
            </div>
          </div>
        )}

        {/* Pane C: Live Synchronized Procedural Exterior 3D/2D Watch */}
        {show3DPane && (
          <div
            className={`relative flex min-h-[36svh] flex-col border-t border-[var(--wl-border)] bg-[var(--wl-bg)] lg:border-t-0 lg:border-l ${
              viewMode === 'focus_3d' ? 'flex-1' : 'flex-[42]'
            }`}
          >
            <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 z-10 flex flex-wrap items-center justify-between gap-1.5">
              <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)]/92 p-1 shadow backdrop-blur text-[11px]">
                <button
                  type="button"
                  onClick={() => setPreviewViewSide((s) => (s === 'front' ? 'caseback' : 'front'))}
                  className="inline-flex items-center gap-1 rounded bg-[var(--wl-accent)]/15 px-2 py-1 font-semibold text-[var(--wl-accent-text)]"
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                  {previewViewSide === 'front' ? 'Front Dial' : 'Caseback'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCrystal((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded border px-2 py-1 ${
                    showCrystal ? 'border-[var(--wl-accent-tech)]/50 text-[var(--wl-accent-tech)]' : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                  }`}
                >
                  {showCrystal ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  Crystal
                </button>
                <button
                  type="button"
                  onClick={() => setLumeMode((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded border px-2 py-1 ${
                    lumeMode ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-400' : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  Lume
                </button>
                <button
                  type="button"
                  onClick={toggleSound}
                  aria-label="Toggle sound"
                  className={`inline-flex items-center gap-1 rounded border px-2 py-1 ${
                    soundEnabled ? 'border-[var(--wl-accent)] text-[var(--wl-accent-text)]' : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleSnapshotPng}
                  title="Download PNG Snapshot"
                  className="inline-flex items-center gap-1 rounded border border-[var(--wl-border)] px-2 py-1 text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>

              {appliedToast && (
                <div className="wl-pop-in pointer-events-auto rounded-full border border-[#10B981] bg-[var(--wl-surface)]/95 px-3 py-1 text-[11px] font-semibold text-[#10B981] shadow">
                  {appliedToast}
                </div>
              )}
            </div>

            <div className="relative min-h-[260px] flex-1">
              <CustomExteriorViewport
                spec={spec}
                dialTexture={dialTexture}
                viewSide={previewViewSide}
                showCrystal={showCrystal}
                lumeMode={lumeMode}
                loadedLogoImg={loadedLogoImg}
                onCaptureReady={(fn) => {
                  captureSnapshotRef.current = fn
                }}
              />
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-2 font-mono text-[10.5px] text-[var(--wl-text)]">
              <span>
                {spec.case.shape.toUpperCase()} · {spec.case.widthMm}×{spec.case.lugToLugMm} mm · H {spec.case.thicknessMm} mm
              </span>
              <span className="font-mono text-[var(--wl-accent-text)]">
                Lugs {spec.case.lugWidthMm} mm · ~${fitSummary.estimatedUsd}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ExteriorBuilder
