/**
 * Blender-Style Interactive Visual Node Builder (`Build -> Node Builder`).
 *
 * Implements:
 * - Pure React + TypeScript + SVG Bezier node canvas (zero external graph libraries, zero eval)
 * - Pan, zoom, Fit View, Auto-Arrange, right-click quick-add menu, & + Add Node palette
 * - Strict socket coloring & visual compatibility cues + broken red dashed wire diagnostics
 * - Animated SVG flow pulses along compiled upstream paths when running
 * - Real-time synchronized 3D/2D watch & movement preview (`Nodes + 3D`, `Code + 3D`, `Nodes + Code`, `3D Focus`)
 * - Bidirectional declarative JSON Recipe Editor alongside full `.json` blueprint Import/Export,
 *   localStorage autosave, calibre template sync, and 1-click "Send to Test Lab →" handoff.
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
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  Eye,
  Focus,
  Layers,
  Maximize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { findCaliber } from '../data/calibers'
import {
  ADDABLE_NODE_KINDS,
  autoArrangeGraph,
  CATEGORY_LABELS,
  createNodeInstance,
  createTemplateGraphForCaliber,
  mapCaliberToNodeTemplateId,
  NODE_CATALOG,
  NODE_STARTER_TEMPLATES,
} from '../data/nodeTemplates'
import {
  CASE_CATALOG,
  CASE_FINISH_OPTIONS,
  DIAL_CATALOG,
  HAND_SHAPE_CATALOG,
  type CaseCatalogId,
  type CaseFinishId,
  type DialFinishId,
  type DialIndexStyle,
  type HandShapeId,
} from '../data/partsCatalog'
import type { BeatRateVph } from '../engine/kinematics'
import {
  applyMovementRecipeToGraph,
  evaluateNodeGraph,
  isPortCompatible,
  serializeMovementRecipeCode,
  validateMovementRecipeSpec,
} from '../engine/nodeGraphEvaluator'
import { tickAudioEngine } from '../engine/timegrapher'
import { useWatchStore, type HandFinishId } from '../store/watchStore'
import {
  SOCKET_META,
  type NodeCategory,
  type NodeConfigMap,
  type NodeDiagnostic,
  type NodeGraphDocument,
  type NodeKind,
  type NodePortDef,
  type NodeSocketType,
  type WatchEdge,
  type WatchNode,
} from '../types/nodeGraph'
import { HAND_FINISH_OPTIONS } from './gearGeometry'
import { InfoTip } from './InfoTip'
import { NodePreview3D } from './NodePreview3D'
import { useIs2DFallback } from './WebGLViewportGuard'

const STORAGE_KEY = 'calibrebench_node_graph_v1'
const NODE_USER_EDITED_KEY = 'calibrebench_node_graph_user_edited_v1'
const NODE_WIDTH = 254

const ALLOWED_CASE_IDS: CaseCatalogId[] = [
  'case_dress_36',
  'case_ultrathin_38',
  'case_field_40',
  'case_wave_diver_41',
  'case_observatory_47',
  'case_rect_25',
  'case_rect_28',
]

const CASE_SHORT_LABELS: Partial<Record<CaseCatalogId, string>> = {
  case_dress_36: 'Round 36',
  case_ultrathin_38: 'Round 38 Slim',
  case_field_40: 'Round 40',
  case_wave_diver_41: 'Round 41 Diver',
  case_observatory_47: 'Dome 47',
  case_rect_25: 'Brancard 25.5',
  case_rect_28: 'Brancard 28',
}

const ALLOWED_DIAL_IDS: DialFinishId[] = [
  'oxblood_lacquer',
  'sunburst_blue',
  'champagne_gilt',
  'frosted_drift',
  'wave_diver_blue',
  'open_heart_onyx',
  'porcelain_white',
  'panda_chrono_white',
  'matte_black',
]

type MovementViewMode = 'nodes_3d' | 'code_3d' | 'nodes_code' | 'focus_3d'

interface SocketPoint {
  x: number
  y: number
}

interface WiringDraft {
  sourceNodeId: string
  sourcePortId: string
  sourceType: NodeSocketType
  cursorX: number
  cursorY: number
}

function highlightMovementJsonLine(line: string, _idx: number, isDark: boolean): ReactNode {
  const tokenRe =
    /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?|[{}\[\],:])/g
  const parts: ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  let ti = 0
  while ((m = tokenRe.exec(line)) !== null) {
    if (m.index > last) parts.push(line.slice(last, m.index))
    const tok = m[0]
    let cls = isDark ? 'text-slate-300' : 'text-slate-700'
    if (tok.startsWith('"')) {
      if (tok.endsWith(':')) {
        cls = isDark ? 'text-[#7CC4FA]' : 'text-[#1D4ED8]'
      } else {
        cls = isDark ? 'text-[#A7F3D0]' : 'text-[#047857]'
      }
    } else if (tok === 'true' || tok === 'false') {
      cls = isDark ? 'text-[#F472B6]' : 'text-[#9D174D]'
    } else if (tok === 'null') {
      cls = isDark ? 'text-slate-500' : 'text-slate-400'
    } else if (/^-?\d/.test(tok)) {
      cls = isDark ? 'text-[#E2BE72]' : 'text-[#9A6700]'
    } else {
      cls = isDark ? 'text-slate-400' : 'text-slate-500'
    }
    parts.push(
      <span key={ti++} className={cls}>
        {tok}
      </span>,
    )
    last = m.index + tok.length
  }
  if (last < line.length) parts.push(line.slice(last))
  return parts.length > 0 ? parts : ' '
}

function loadInitialGraph(): NodeGraphDocument {
  const activeCalId = useWatchStore.getState().activeCaliberId
  if (typeof window !== 'undefined') {
    try {
      const userEdited = window.localStorage.getItem(NODE_USER_EDITED_KEY) === '1'
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (userEdited && raw) {
        const parsed = JSON.parse(raw) as Partial<NodeGraphDocument>
        if (
          parsed &&
          Array.isArray(parsed.nodes) &&
          Array.isArray(parsed.edges) &&
          parsed.nodes.some((n) => n.kind === 'watch_output')
        ) {
          return {
            version: 1,
            templateId: typeof parsed.templateId === 'string' ? parsed.templateId : 'custom',
            nodes: parsed.nodes as WatchNode[],
            edges: parsed.edges as WatchEdge[],
          }
        }
      }
    } catch {
      // Ignore corrupt persisted node graph
    }
  }
  return createTemplateGraphForCaliber(activeCalId)
}

function socketKey(nodeId: string, direction: 'in' | 'out', portId: string): string {
  return `${nodeId}::${direction}::${portId}`
}

function estimateSocketPos(
  node: WatchNode,
  direction: 'in' | 'out',
  portIdx: number,
): SocketPoint {
  return {
    x: node.position.x + (direction === 'in' ? 0 : NODE_WIDTH),
    y: node.position.y + (node.collapsed ? 20 : 52 + portIdx * 24),
  }
}

export function NodeBuilder() {
  const theme = useWatchStore((s) => s.theme)
  const activeCaliberId = useWatchStore((s) => s.activeCaliberId)
  const is2DFallback = useIs2DFallback()
  const viewDim = is2DFallback ? '2D' : '3D'
  const soundEnabled = useWatchStore((s) => s.soundEnabled)
  const toggleSound = useWatchStore((s) => s.toggleSound)
  const chronoRunning = useWatchStore((s) => s.chronoRunning)
  const toggleChrono = useWatchStore((s) => s.toggleChrono)
  const resetChrono = useWatchStore((s) => s.resetChrono)
  const sendBlueprintToTestLab = useWatchStore((s) => s.sendBlueprintToTestLab)
  const setActiveNodeGraphTitle = useWatchStore((s) => s.setActiveNodeGraphTitle)
  const openGuideSection = useWatchStore((s) => s.openGuideSection)
  const requestedNodeGraph = useWatchStore((s) => s.requestedNodeGraph)

  const [graph, setGraph] = useState<NodeGraphDocument>(() => loadInitialGraph())
  const [viewMode, setViewMode] = useState<MovementViewMode>('nodes_3d')
  const [mobileStageMode, setMobileStageMode] = useState<'graph' | 'cards'>('graph')
  const [previewViewMode, setPreviewViewMode] = useState<'movement' | 'watch'>('movement')
  const [explodeAmount, setExplodeAmount] = useState(0)
  const [playing, setPlaying] = useState(true)

  const [pan, setPan] = useState({ x: 32, y: 36 })
  const [zoom, setZoom] = useState(0.75)

  const [addMenuOpen, setAddMenuOpen] = useState(false)
  const [nodeSearch, setNodeSearch] = useState('')
  const [contextMenu, setContextMenu] = useState<{
    screenX: number
    screenY: number
    worldX: number
    worldY: number
  } | null>(null)
  const [diagExpanded, setDiagExpanded] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null)

  const [wiringDraft, setWiringDraft] = useState<WiringDraft | null>(null)
  const [socketPositions, setSocketPositions] = useState<Record<string, SocketPoint>>({})

  const canvasBoardRef = useRef<HTMLDivElement | null>(null)
  const worldRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const codeHighlightRef = useRef<HTMLPreElement | null>(null)
  const codeGutterRef = useRef<HTMLDivElement | null>(null)
  const codeTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const phaseRef = useRef(10 * 3600 + 10 * 60 + 32)
  const lastBeatCountRef = useRef(0)
  const lastQuartzSecRef = useRef(0)
  const lastHandledGraphNonceRef = useRef(0)
  const userInteractedRef = useRef(false)
  const prevCalIdRef = useRef(activeCaliberId)

  const markNodeUserEdited = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(NODE_USER_EDITED_KEY, '1')
      } catch {
        // Ignore storage errors
      }
    }
  }, [])

  const dragStateRef = useRef<
    | { kind: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
    | { kind: 'node'; nodeId: string; startX: number; startY: number; origX: number; origY: number }
    | null
  >(null)
  const tapWireOriginRef = useRef<{ x: number; y: number } | null>(null)
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const pinchStateRef = useRef<{ dist: number; midX: number; midY: number } | null>(null)

  // Keep unmodified Node Builder synced to activeCaliberId without overwriting user custom graphs
  useEffect(() => {
    if (prevCalIdRef.current !== activeCaliberId) {
      prevCalIdRef.current = activeCaliberId
      const userEdited =
        typeof window !== 'undefined' &&
        window.localStorage.getItem(NODE_USER_EDITED_KEY) === '1'
      if (!userEdited) {
        userInteractedRef.current = false
        setIsCodeDirty(false)
        setCodeErrors([])
        setGraph(createTemplateGraphForCaliber(activeCaliberId))
      }
    }
  }, [activeCaliberId])

  // Auto-save graph cleanly to localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(graph))
    } catch {
      // Ignore storage quota errors
    }
  }, [graph])

  // Sync active Node Builder template/graph name with global header status pill
  const resolvedGraphTitle = useMemo(() => {
    const matchedTpl = NODE_STARTER_TEMPLATES.find((t) => t.id === graph.templateId)
    if (matchedTpl && graph.templateId !== 'blank') return matchedTpl.label
    const outLabel = (
      graph.nodes.find((n) => n.kind === 'watch_output')?.config as
        | { label?: string }
        | undefined
    )?.label
    return outLabel?.trim() || 'Custom Blueprint'
  }, [graph])

  useEffect(() => {
    setActiveNodeGraphTitle(resolvedGraphTitle)
  }, [resolvedGraphTitle, setActiveNodeGraphTitle])

  const evaluation = useMemo(() => evaluateNodeGraph(graph), [graph])
  const { previewSpec, blueprint, status, diagnostics, activeEdgeIds, brokenEdgeIds, nodeStatus, computedStages, metrics } = evaluation

  const recipeJson = useMemo(() => serializeMovementRecipeCode(graph), [graph])
  const [codeDraft, setCodeDraft] = useState<string>(recipeJson)
  const [codeErrors, setCodeErrors] = useState<NodeDiagnostic[]>([])
  const [isCodeDirty, setIsCodeDirty] = useState(false)
  const [appliedToast, setAppliedToast] = useState<string | null>(null)

  useEffect(() => {
    if (!isCodeDirty) {
      setCodeDraft(recipeJson)
      setCodeErrors([])
    }
  }, [recipeJson, isCodeDirty])

  const tryApplyRecipeCode = useCallback(
    (rawText: string, explicitClick = false): boolean => {
      let parsed: unknown
      try {
        parsed = JSON.parse(rawText)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Syntax error'
        const posMatch = /position (\d+)/i.exec(msg)
        let lineHint = ''
        if (posMatch) {
          const ln = rawText.slice(0, Number(posMatch[1])).split('\n').length
          lineHint = ` (line ${ln})`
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

      const { spec: validated, diagnostics: valDiags } = validateMovementRecipeSpec(parsed)
      const hardErrors = valDiags.filter((d) => d.severity === 'error')
      if (!validated || hardErrors.length > 0) {
        setCodeErrors(hardErrors)
        return false
      }

      setCodeErrors([])
      markNodeUserEdited()
      setGraph((prev) => applyMovementRecipeToGraph(validated, prev))
      setIsCodeDirty(false)
      if (explicitClick) {
        setAppliedToast(`Applied "${validated.name}" to nodes & ${viewDim} preview`)
        window.setTimeout(() => setAppliedToast(null), 2200)
      }
      return true
    },
    [markNodeUserEdited, viewDim],
  )

  useEffect(() => {
    if (!isCodeDirty) return
    const t = window.setTimeout(() => {
      tryApplyRecipeCode(codeDraft, false)
    }, 350)
    return () => window.clearTimeout(t)
  }, [codeDraft, isCodeDirty, tryApplyRecipeCode])

  const showNodesPane = viewMode === 'nodes_3d' || viewMode === 'nodes_code'
  const showCodePane = viewMode === 'code_3d' || viewMode === 'nodes_code'
  const showPreviewPane = viewMode === 'nodes_3d' || viewMode === 'code_3d' || viewMode === 'focus_3d'

  const activeEdgeSet = useMemo(() => new Set(activeEdgeIds), [activeEdgeIds])
  const brokenEdgeSet = useMemo(() => new Set(brokenEdgeIds), [brokenEdgeIds])
  const stageByNodeId = useMemo(
    () => new Map(computedStages.map((s) => [s.nodeId, s])),
    [computedStages],
  )

  // Synchronized RAF clock for live node animations & Web Audio beats
  useEffect(() => {
    let rafId = 0
    let lastNow = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.08, (now - lastNow) / 1000)
      lastNow = now
      if (playing && status !== 'error') {
        phaseRef.current += dt
        const curPhase = phaseRef.current
        if (previewSpec.engineType === 'mechanical') {
          const bps = previewSpec.beatRateVph / 3600
          const beatIdx = Math.floor(curPhase * bps)
          if (beatIdx !== lastBeatCountRef.current) {
            lastBeatCountRef.current = beatIdx
            if (soundEnabled) {
              const pol = beatIdx % 2 === 0 ? 'tick' : 'tock'
              const vph: BeatRateVph =
                previewSpec.beatRateVph === 28800
                  ? 28800
                  : previewSpec.beatRateVph === 25200
                    ? 25200
                    : 21600
              tickAudioEngine.triggerBeat(pol, vph, 0.85)
            }
          }
        } else if (previewSpec.engineType === 'quartz' || previewSpec.engineType === 'meca_quartz') {
          const sec = Math.floor(curPhase)
          if (sec !== lastQuartzSecRef.current) {
            lastQuartzSecRef.current = sec
            if (soundEnabled) tickAudioEngine.triggerQuartzTick(true)
          }
          if (previewSpec.engineType === 'meca_quartz' && chronoRunning) {
            useWatchStore.getState().tickSimulation(dt)
          }
        }
        // Zero audio ticks emitted for silent 0 dB EM-Glide!
      }
      rafId = window.requestAnimationFrame(step)
    }
    rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing, status, previewSpec.engineType, previewSpec.beatRateVph, soundEnabled, chronoRunning])

  // Measure actual DOM socket centers in world-space for pixel-accurate SVG Bezier cables
  const measureSockets = useCallback(() => {
    const worldEl = worldRef.current
    if (!worldEl) return
    const worldRect = worldEl.getBoundingClientRect()
    const socketEls = worldEl.querySelectorAll<HTMLElement>('[data-socket]')
    const next: Record<string, SocketPoint> = {}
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
  }, [zoom])

  useLayoutEffect(() => {
    measureSockets()
  }, [graph.nodes, graph.edges, zoom, viewMode, mobileStageMode, measureSockets])

  // Fit View helper measuring actual rendered DOM node boxes with generous padding
  const handleFitView = useCallback(() => {
    const board = canvasBoardRef.current
    const worldEl = worldRef.current
    if (!board || graph.nodes.length === 0) return
    const rect = board.getBoundingClientRect()
    if (rect.width < 40 || rect.height < 40) return

    const domBoxes = new Map<string, { w: number; h: number }>()
    if (worldEl) {
      worldEl.querySelectorAll<HTMLElement>('[data-node-id]').forEach((el) => {
        const nid = el.dataset.nodeId
        if (nid) {
          domBoxes.set(nid, {
            w: el.offsetWidth || NODE_WIDTH,
            h: el.offsetHeight || 210,
          })
        }
      })
    }

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const n of graph.nodes) {
      const box = domBoxes.get(n.id)
      const nw = box?.w ?? NODE_WIDTH
      const nh = box?.h ?? (n.collapsed ? 52 : 210)
      minX = Math.min(minX, n.position.x)
      minY = Math.min(minY, n.position.y)
      maxX = Math.max(maxX, n.position.x + nw)
      maxY = Math.max(maxY, n.position.y + nh)
    }
    const pad = 40
    const contentW = Math.max(280, maxX - minX + pad * 2)
    const contentH = Math.max(220, maxY - minY + pad * 2)
    const nextZoom = Math.max(0.36, Math.min(1.1, Math.min(rect.width / contentW, rect.height / contentH)))
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2
    setZoom(Number(nextZoom.toFixed(2)))
    setPan({
      x: rect.width / 2 - cx * nextZoom,
      y: rect.height / 2 - cy * nextZoom,
    })
  }, [graph.nodes])

  // Auto-Fit cleanly on initial mount, layout changes, and container resize (without fighting user drag)
  useEffect(() => {
    const board = canvasBoardRef.current
    if (!board || mobileStageMode === 'cards' || !showNodesPane) return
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
  }, [viewMode, mobileStageMode, showNodesPane, handleFitView])

  // Load any externally dispatched blueprint (e.g. from Guide -> Node Guide) and fit view
  useEffect(() => {
    if (!requestedNodeGraph) return
    if (requestedNodeGraph.nonce === lastHandledGraphNonceRef.current) return
    lastHandledGraphNonceRef.current = requestedNodeGraph.nonce
    userInteractedRef.current = false
    markNodeUserEdited()
    setIsCodeDirty(false)
    setCodeErrors([])
    setGraph(requestedNodeGraph.doc)
    setSelectedNodeId(null)
    setImportError(null)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(handleFitView)
    })
  }, [requestedNodeGraph, markNodeUserEdited, handleFitView])

  const handleAutoArrange = () => {
    userInteractedRef.current = false
    markNodeUserEdited()
    setIsCodeDirty(false)
    setGraph((prev) => ({
      ...prev,
      nodes: autoArrangeGraph(prev),
    }))
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(handleFitView)
    })
  }

  const handleLoadTemplate = (templateId: string) => {
    const tpl = NODE_STARTER_TEMPLATES.find((t) => t.id === templateId)
    if (!tpl) return
    userInteractedRef.current = false
    markNodeUserEdited()
    setIsCodeDirty(false)
    setCodeErrors([])
    setGraph(tpl.create())
    setSelectedNodeId(null)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(handleFitView)
    })
  }

  const handleLoadActiveCaliberTemplate = () => {
    userInteractedRef.current = false
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(NODE_USER_EDITED_KEY)
      } catch {
        // Ignore storage error
      }
    }
    setIsCodeDirty(false)
    setCodeErrors([])
    setGraph(createTemplateGraphForCaliber(activeCaliberId))
    setSelectedNodeId(null)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(handleFitView)
    })
  }

  const handleAddNode = (kind: NodeKind, worldPos?: { x: number; y: number }) => {
    const board = canvasBoardRef.current
    const fallbackPos = board
      ? {
          x: (board.clientWidth * 0.42 - pan.x) / zoom + ((graph.nodes.length * 24) % 90),
          y: (board.clientHeight * 0.36 - pan.y) / zoom + ((graph.nodes.length * 22) % 90),
        }
      : { x: 240, y: 120 }

    const node = createNodeInstance(kind, worldPos ?? fallbackPos)
    markNodeUserEdited()
    setIsCodeDirty(false)
    setGraph((prev) => ({
      ...prev,
      nodes: [...prev.nodes, node],
    }))
    setSelectedNodeId(node.id)
    setAddMenuOpen(false)
    setContextMenu(null)
  }

  const updateNodeConfig = <K extends NodeKind>(
    nodeId: string,
    partial: Partial<NodeConfigMap[K]>,
  ) => {
    markNodeUserEdited()
    setIsCodeDirty(false)
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.id === nodeId
          ? { ...n, config: { ...n.config, ...partial } }
          : n,
      ),
    }))
  }

  const toggleNodeCollapse = (nodeId: string) => {
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.id === nodeId ? { ...n, collapsed: !n.collapsed } : n,
      ),
    }))
  }

  const deleteNode = (nodeId: string) => {
    setGraph((prev) => {
      const target = prev.nodes.find((n) => n.id === nodeId)
      if (!target || NODE_CATALOG[target.kind].nonDeletable) return prev
      return {
        ...prev,
        nodes: prev.nodes.filter((n) => n.id !== nodeId),
        edges: prev.edges.filter(
          (e) => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId,
        ),
      }
    })
  }

  const removeEdge = (edgeId: string) => {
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
    const edgeId = `edge_${wiringDraft.sourceNodeId}_${wiringDraft.sourcePortId}__${targetNodeId}_${targetPortId}_${Date.now().toString(36)}`
    setGraph((prev) => {
      // Single wire per input socket (replaces older incoming connection on target input)
      const filtered = prev.edges.filter(
        (e) => !(e.targetNodeId === targetNodeId && e.targetPortId === targetPortId),
      )
      return {
        ...prev,
        edges: [
          ...filtered,
          {
            id: edgeId,
            sourceNodeId: wiringDraft.sourceNodeId,
            sourcePortId: wiringDraft.sourcePortId,
            targetNodeId,
            targetPortId,
          },
        ],
      }
    })
    setWiringDraft(null)
  }

  // Board pointer tracking (Panning, Node Dragging, Live Bezier Draft Wire)
  const clientToWorld = useCallback(
    (clientX: number, clientY: number): SocketPoint => {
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
        markNodeUserEdited()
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
      if (activePointersRef.current.size < 2) {
        pinchStateRef.current = null
      }
      if (wiringDraft) {
        const origin = tapWireOriginRef.current
        const isCleanTap =
          origin !== null &&
          Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) < 8
        tapWireOriginRef.current = null
        if (!isCleanTap) {
          setWiringDraft(null)
        }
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
      const nextZoom = Math.max(0.45, Math.min(1.6, Number((zoom * scaleFactor).toFixed(3))))
      const localX = nextMidX - rect.left
      const localY = nextMidY - rect.top
      const wx = (localX - pan.x) / zoom
      const wy = (localY - pan.y) / zoom
      const panDx = nextMidX - pinchStateRef.current.midX
      const panDy = nextMidY - pinchStateRef.current.midY
      setZoom(Number(nextZoom.toFixed(2)))
      setPan({
        x: localX - wx * nextZoom + panDx,
        y: localY - wy * nextZoom + panDy,
      })
      pinchStateRef.current = { dist: nextDist, midX: nextMidX, midY: nextMidY }
    }
  }

  const handleBoardWheel = (ev: ReactWheelEvent<HTMLDivElement>) => {
    const rect = canvasBoardRef.current?.getBoundingClientRect()
    if (!rect) return
    const nextZoom = Math.max(0.36, Math.min(1.6, zoom - ev.deltaY * 0.001))
    if (Math.abs(nextZoom - zoom) < 0.001) return
    userInteractedRef.current = true
    const mx = ev.clientX - rect.left
    const my = ev.clientY - rect.top
    const wx = (mx - pan.x) / zoom
    const wy = (my - pan.y) / zoom
    setZoom(Number(nextZoom.toFixed(2)))
    setPan({
      x: mx - wx * nextZoom,
      y: my - wy * nextZoom,
    })
  }

  const handleBoardContextMenu = (ev: ReactMouseEvent<HTMLDivElement>) => {
    ev.preventDefault()
    const rect = canvasBoardRef.current?.getBoundingClientRect()
    if (!rect) return
    const worldPt = clientToWorld(ev.clientX, ev.clientY)
    setContextMenu({
      screenX: Math.min(rect.width - 240, Math.max(8, ev.clientX - rect.left)),
      screenY: Math.min(rect.height - 280, Math.max(8, ev.clientY - rect.top)),
      worldX: worldPt.x,
      worldY: worldPt.y,
    })
  }

  const focusNodeOnCanvas = (nodeId?: string) => {
    if (!nodeId) return
    const node = graph.nodes.find((n) => n.id === nodeId)
    const board = canvasBoardRef.current
    if (!node || !board) return
    setSelectedNodeId(nodeId)
    setPan({
      x: board.clientWidth / 2 - (node.position.x + NODE_WIDTH / 2) * zoom,
      y: board.clientHeight / 2 - (node.position.y + 80) * zoom,
    })
  }

  const handleExportGraphJson = () => {
    const blob = new Blob([JSON.stringify(graph, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `calibrebench-node-graph-${graph.templateId || 'custom'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportGraphFile = (file?: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const rawText = String(reader.result ?? '')
      if (!rawText.trim()) {
        setImportError('Import failed: File is empty.')
        return
      }
      let parsed: unknown
      try {
        parsed = JSON.parse(rawText)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Syntax error'
        const posMatch = /position (\d+)/i.exec(msg)
        let lineHint = ''
        if (posMatch) {
          const offset = Number(posMatch[1])
          const lineNum = rawText.slice(0, offset).split('\n').length
          lineHint = ` (near line ${lineNum})`
        }
        setImportError(`Invalid JSON syntax${lineHint}: ${msg}. Kept your current graph untouched.`)
        return
      }

      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setImportError('Import failed: Root JSON must be an object with "nodes" and "edges" arrays.')
        return
      }
      const docObj = parsed as Record<string, unknown>
      if (!Array.isArray(docObj.nodes) || !Array.isArray(docObj.edges)) {
        // Check concise MovementRecipeSpec format before failing
        const { spec: valRecipe, diagnostics: recipeDiags } = validateMovementRecipeSpec(parsed)
        if (valRecipe && !recipeDiags.some((d) => d.severity === 'error')) {
          userInteractedRef.current = false
          markNodeUserEdited()
          setIsCodeDirty(false)
          setCodeErrors([])
          setGraph((prev) => applyMovementRecipeToGraph(valRecipe, prev))
          setSelectedNodeId(null)
          setImportError(null)
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(handleFitView)
          })
          return
        }
        setImportError(
          recipeDiags[0]?.detail ||
            'Import failed: Expected a MovementRecipeSpec JSON or { nodes, edges } blueprint.',
        )
        return
      }

      const validKinds = new Set(Object.keys(NODE_CATALOG))
      const importedNodes: WatchNode[] = []
      const nodeMap = new Map<string, WatchNode>()

      for (let i = 0; i < docObj.nodes.length; i += 1) {
        const rawNode = docObj.nodes[i] as Record<string, unknown> | null
        if (!rawNode || typeof rawNode !== 'object') {
          setImportError(`Import failed: nodes[${i}] is not a valid node object.`)
          return
        }
        const id = rawNode.id
        const kind = rawNode.kind
        const pos = rawNode.position as { x?: unknown; y?: unknown } | undefined
        if (typeof id !== 'string' || !id.trim()) {
          setImportError(`Import failed: nodes[${i}] is missing a string "id".`)
          return
        }
        if (nodeMap.has(id)) {
          setImportError(`Import failed: Duplicate node id "${id}".`)
          return
        }
        if (typeof kind !== 'string' || !validKinds.has(kind)) {
          setImportError(
            `Import failed: Node "${id}" uses unknown kind "${String(kind)}".`,
          )
          return
        }
        if (
          !pos ||
          typeof pos.x !== 'number' ||
          !Number.isFinite(pos.x) ||
          typeof pos.y !== 'number' ||
          !Number.isFinite(pos.y)
        ) {
          setImportError(
            `Import failed: Node "${id}" needs numeric position { "x": number, "y": number }.`,
          )
          return
        }
        const typedKind = kind as NodeKind
        const baseNode = createNodeInstance(
          typedKind,
          { x: pos.x, y: pos.y },
          rawNode.config && typeof rawNode.config === 'object'
            ? (rawNode.config as Partial<NodeConfigMap[NodeKind]>)
            : undefined,
          id,
        )
        baseNode.collapsed = Boolean(rawNode.collapsed)
        importedNodes.push(baseNode)
        nodeMap.set(id, baseNode)
      }

      if (!importedNodes.some((n) => n.kind === 'watch_output')) {
        setImportError(
          'Import failed: Blueprint must contain a "watch_output" sink node.',
        )
        return
      }

      const importedEdges: WatchEdge[] = []
      for (let i = 0; i < docObj.edges.length; i += 1) {
        const rawEdge = docObj.edges[i] as Record<string, unknown> | null
        if (!rawEdge || typeof rawEdge !== 'object') {
          setImportError(`Import failed: edges[${i}] is not an object.`)
          return
        }
        const srcId = rawEdge.sourceNodeId
        const srcPortId = rawEdge.sourcePortId
        const dstId = rawEdge.targetNodeId
        const dstPortId = rawEdge.targetPortId
        if (
          typeof srcId !== 'string' ||
          typeof srcPortId !== 'string' ||
          typeof dstId !== 'string' ||
          typeof dstPortId !== 'string'
        ) {
          setImportError(
            `Import failed: edges[${i}] must specify sourceNodeId, sourcePortId, targetNodeId, targetPortId.`,
          )
          return
        }
        const srcNode = nodeMap.get(srcId)
        const dstNode = nodeMap.get(dstId)
        if (!srcNode || !dstNode) {
          setImportError(
          `Import failed: Edge "${String(rawEdge.id ?? i)}" references a missing node ("${srcId}" → "${dstId}").`,
        )
        return
      }
      const srcPort = NODE_CATALOG[srcNode.kind].outputs.find((p) => p.id === srcPortId)
      const dstPort = NODE_CATALOG[dstNode.kind].inputs.find((p) => p.id === dstPortId)
      if (!srcPort || !dstPort) {
        setImportError(
          `Import failed: Invalid socket port on edge "${srcId}.${srcPortId} → ${dstId}.${dstPortId}".`,
        )
          return
        }
        importedEdges.push({
          id:
            typeof rawEdge.id === 'string' && rawEdge.id.trim()
              ? rawEdge.id
              : `edge_${srcId}_${srcPortId}_${dstId}_${dstPortId}`,
          sourceNodeId: srcId,
          sourcePortId: srcPortId,
          targetNodeId: dstId,
          targetPortId: dstPortId,
        })
      }

      userInteractedRef.current = false
      markNodeUserEdited()
      setIsCodeDirty(false)
      setCodeErrors([])
      setGraph({
        version: 1,
        templateId:
          typeof docObj.templateId === 'string' && docObj.templateId.trim()
            ? docObj.templateId
            : 'imported',
        nodes: importedNodes,
        edges: importedEdges,
      })
      setSelectedNodeId(null)
      setImportError(null)
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(handleFitView)
      })
    }
    reader.readAsText(file)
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

  const filteredAddableKinds = useMemo(() => {
    const q = nodeSearch.trim().toLowerCase()
    if (!q) return ADDABLE_NODE_KINDS
    return ADDABLE_NODE_KINDS.filter((k) => {
      const def = NODE_CATALOG[k]
      return (
        def.title.toLowerCase().includes(q) ||
        def.subtitle.toLowerCase().includes(q) ||
        CATEGORY_LABELS[def.category].toLowerCase().includes(q)
      )
    })
  }, [nodeSearch])

  const groupedAddable = useMemo(() => {
    const cats: NodeCategory[] = ['power', 'drive', 'regulator', 'exterior']
    return cats
      .map((cat) => ({
        category: cat,
        label: CATEGORY_LABELS[cat],
        kinds: filteredAddableKinds.filter((k) => NODE_CATALOG[k].category === cat),
      }))
      .filter((g) => g.kinds.length > 0)
  }, [filteredAddableKinds])

  const canvasBg = theme === 'dark' ? '#0E1014' : '#F1F3F5'
  const dotColor = theme === 'dark' ? 'rgba(148,155,168,0.22)' : 'rgba(100,116,139,0.24)'
  const errorCount = diagnostics.filter((d) => d.severity === 'error').length
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length

  // Lookup socket helper for SVG cables
  const getSocketPoint = (node: WatchNode, dir: 'in' | 'out', portId: string): SocketPoint => {
    const measured = socketPositions[socketKey(node.id, dir, portId)]
    if (measured) return measured
    const def = NODE_CATALOG[node.kind]
    const ports = dir === 'in' ? def.inputs : def.outputs
    const idx = Math.max(0, ports.findIndex((p) => p.id === portId))
    return estimateSocketPos(node, dir, idx)
  }

  const nodeById = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph.nodes])
  const codeLines = useMemo(() => codeDraft.split('\n'), [codeDraft])
  const expectedCalTemplateId = mapCaliberToNodeTemplateId(activeCaliberId)
  const activeCalMeta = findCaliber(activeCaliberId)
  const differsFromActiveCaliber = graph.templateId !== expectedCalTemplateId

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--wl-bg)]">
      {/* Node Builder Action Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-1.5">
        {/* Left: + Add Node & Starter Templates */}
        <div className="relative flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAddMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md bg-[var(--wl-accent)] px-2.5 py-1 text-[11px] font-semibold text-[#121417] hover:brightness-105"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Node
          </button>

          {addMenuOpen && (
            <div className="absolute top-full left-0 z-40 mt-1.5 w-72 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-2.5 shadow-2xl">
              <div className="mb-2 flex items-center gap-1.5 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1">
                <Search className="h-3.5 w-3.5 text-[var(--wl-text-muted)]" />
                <input
                  type="text"
                  autoFocus
                  value={nodeSearch}
                  onChange={(ev) => setNodeSearch(ev.target.value)}
                  placeholder="Search horology nodes..."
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
                        const def = NODE_CATALOG[k]
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => handleAddNode(k)}
                            className="flex w-full items-center justify-between rounded-md border border-transparent px-2 py-1.5 text-left hover:border-[var(--wl-border)] hover:bg-[var(--wl-surface-alt)]"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--wl-text)]">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: def.headerHex }}
                                />
                                {def.title}
                              </div>
                              <div className="truncate text-[10px] text-[var(--wl-text-muted)]">
                                {def.subtitle}
                              </div>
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

          <span className="mx-0.5 hidden h-4 w-px bg-[var(--wl-border)] sm:inline-block" />

          <div className="no-scrollbar flex max-w-[44vw] items-center gap-1 overflow-x-auto pr-2">
            {differsFromActiveCaliber && (
              <button
                type="button"
                onClick={handleLoadActiveCaliberTemplate}
                title={`Load starter node graph matching active Learn/Assembly calibre (${activeCalMeta.shortName})`}
                className="wl-tab-pill whitespace-nowrap rounded-md border border-[var(--wl-accent-text)] bg-[var(--wl-accent)]/15 px-2 py-1 text-[10px] font-semibold text-[var(--wl-accent-text)] hover:brightness-105"
              >
                Load {activeCalMeta.shortName} Template
              </button>
            )}
            {NODE_STARTER_TEMPLATES.map((tpl) => {
              const active = graph.templateId === tpl.id
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleLoadTemplate(tpl.id)}
                  className={`wl-tab-pill whitespace-nowrap rounded-md border px-2 py-1 text-[10px] font-medium ${
                    active
                      ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)] font-semibold'
                      : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                  }`}
                >
                  {tpl.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Center/Right: Layout, Mobile Graph/Cards, Zoom, Code, JSON & Send to Test Lab */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {showNodesPane && (
            <div className="inline-flex rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-0.5 lg:hidden">
              {([['graph', 'Graph'], ['cards', 'Card Stack']] as const).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMobileStageMode(m)}
                  className={`wl-tab-pill rounded px-2 py-0.5 font-medium ${
                    mobileStageMode === m
                      ? 'bg-[var(--wl-accent-tech)] font-semibold text-white'
                      : 'text-[var(--wl-text-muted)]'
                  }`}
                >
                  {lbl}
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
              ] as Array<[MovementViewMode, string]>
            ).map(([m, label]) => (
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
                {label}
              </button>
            ))}
          </div>

          {showNodesPane && mobileStageMode === 'graph' && (
            <>
              <button
                type="button"
                onClick={handleAutoArrange}
                title="Auto-Arrange left to right"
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
                title="Fit all nodes in view"
                className="inline-flex items-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1 font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent-tech)]"
              >
                <Maximize2 className="h-3 w-3" />
                <span className="hidden md:inline">Fit View</span>
              </button>

              <div className="hidden items-center rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] sm:inline-flex">
                <button
                  type="button"
                  onClick={() => {
                    userInteractedRef.current = true
                    setZoom((z) => Math.max(0.36, Number((z - 0.1).toFixed(2))))
                  }}
                  className="px-1.5 py-1 text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    userInteractedRef.current = true
                    setZoom(1)
                  }}
                  className="px-1.5 py-1 font-mono text-[10px] text-[var(--wl-text)]"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => {
                    userInteractedRef.current = true
                    setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))
                  }}
                  className="px-1.5 py-1 text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-3 w-3" />
                </button>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => openGuideSection('node_builder')}
            title="Open Node Builder Guide & Sample .json Blueprints"
            className="inline-flex items-center gap-1 rounded-md border border-[var(--wl-accent-tech)]/45 bg-[var(--wl-accent-tech)]/12 px-2 py-1 font-medium text-[var(--wl-accent-tech)] transition hover:brightness-110"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Node Guide</span>
          </button>

          <button
            type="button"
            onClick={handleExportGraphJson}
            title="Export node graph recipe .json"
            className="inline-flex items-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1 font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
          >
            <Download className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Import MovementRecipeSpec or { nodes, edges } .json"
            className="inline-flex items-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1 font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
          >
            <Upload className="h-3 w-3" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(ev) => {
              handleImportGraphFile(ev.target.files?.[0])
              ev.target.value = ''
            }}
          />

          <button
            type="button"
            disabled={!blueprint}
            onClick={() => blueprint && sendBlueprintToTestLab(blueprint)}
            title={
              blueprint
                ? 'Compile custom watch blueprint into Test Lab'
                : 'Resolve red graph errors before sending to Test Lab'
            }
            className="inline-flex items-center gap-1 rounded-md bg-[#10B981] px-2.5 py-1 font-semibold text-[#0B1117] transition hover:brightness-105 disabled:opacity-40"
          >
            <Send className="h-3 w-3" />
            <span>Send to Test Lab →</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left/Top: Dot-Grid Blender-Style Node Graph Canvas (or Mobile Card Stack) */}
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
                    backgroundImage: `radial-gradient(${dotColor} 1.25px, transparent 1.25px)`,
                    backgroundSize: `${22 * zoom}px ${22 * zoom}px`,
                    backgroundPosition: `${pan.x}px ${pan.y}px`,
                  }
            }
            className={`relative min-h-[36svh] lg:min-h-[320px] ${
              mobileStageMode === 'cards'
                ? 'wl-scroll-pane overflow-y-auto p-3'
                : 'wl-touch-stage overflow-hidden'
            } ${viewMode === 'nodes_code' ? 'flex-1 lg:flex-[52]' : 'flex-[58]'}`}
          >
            {/* Transformed World Space (or Vertical Mobile Card Stack) */}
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
                  ? 'mx-auto flex w-full max-w-xl flex-col gap-3 pb-16'
                  : 'absolute top-0 left-0 h-0 w-0'
              }
            >
              {/* SVG Bezier Cable Overlay */}
              {mobileStageMode === 'graph' && (
                <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width={1} height={1}>
                <defs>
                  <filter id="cb-cable-glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="2.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {graph.edges.map((edge) => {
                  const srcNode = nodeById.get(edge.sourceNodeId)
                  const dstNode = nodeById.get(edge.targetNodeId)
                  if (!srcNode || !dstNode) return null
                  const p1 = getSocketPoint(srcNode, 'out', edge.sourcePortId)
                  const p2 = getSocketPoint(dstNode, 'in', edge.targetPortId)
                  const ctrl = Math.max(52, Math.abs(p2.x - p1.x) * 0.45)
                  const pathD = `M ${p1.x} ${p1.y} C ${p1.x + ctrl} ${p1.y}, ${p2.x - ctrl} ${p2.y}, ${p2.x} ${p2.y}`
                  const midX = (p1.x + p2.x) / 2
                  const midY = (p1.y + p2.y) / 2

                  const srcPort = NODE_CATALOG[srcNode.kind].outputs.find(
                    (p) => p.id === edge.sourcePortId,
                  )
                  const socketCol = srcPort
                    ? SOCKET_META[srcPort.socketType].colorHex
                    : '#949BA8'
                  const isBroken = brokenEdgeSet.has(edge.id)
                  const isActivePulse = playing && status !== 'error' && !isBroken && activeEdgeSet.has(edge.id)
                  const hovered = hoveredEdgeId === edge.id

                  return (
                    <g
                      key={edge.id}
                      onMouseEnter={() => setHoveredEdgeId(edge.id)}
                      onMouseLeave={() => setHoveredEdgeId((h) => (h === edge.id ? null : h))}
                    >
                      {/* Invisible wide hit path for smooth hover & Alt+Click disconnect */}
                      <path
                        d={pathD}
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
                        d={pathD}
                        fill="none"
                        stroke={isBroken ? '#E75B55' : socketCol}
                        strokeWidth={hovered ? 4 : isBroken ? 2.8 : 2.6}
                        strokeDasharray={isBroken ? '7 5' : undefined}
                        strokeOpacity={isBroken ? 0.95 : hovered ? 1 : 0.88}
                        filter={!isBroken && hovered ? 'url(#cb-cable-glow)' : undefined}
                      />

                      {isActivePulse && (
                        <circle r={4} fill="#FFFFFF" stroke={socketCol} strokeWidth={1.6}>
                          <animateMotion dur="1.45s" repeatCount="indefinite" path={pathD} />
                        </circle>
                      )}

                      {hovered && (
                        <g
                          transform={`translate(${midX}, ${midY})`}
                          className="pointer-events-auto cursor-pointer"
                          onClick={(ev) => {
                            ev.stopPropagation()
                            removeEdge(edge.id)
                          }}
                        >
                          <circle r={10} fill="#181A1F" stroke="#E75B55" strokeWidth={1.5} />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="#FCA5A5"
                            fontSize={12}
                            fontWeight={700}
                          >
                            ×
                          </text>
                        </g>
                      )}
                    </g>
                  )
                })}

                {/* Active Interactive Wire Draft */}
                {wiringDraft && (() => {
                  const srcNode = nodeById.get(wiringDraft.sourceNodeId)
                  if (!srcNode) return null
                  const p1 = getSocketPoint(srcNode, 'out', wiringDraft.sourcePortId)
                  const p2 = { x: wiringDraft.cursorX, y: wiringDraft.cursorY }
                  const ctrl = Math.max(48, Math.abs(p2.x - p1.x) * 0.45)
                  const d = `M ${p1.x} ${p1.y} C ${p1.x + ctrl} ${p1.y}, ${p2.x - ctrl} ${p2.y}, ${p2.x} ${p2.y}`
                  const col = SOCKET_META[wiringDraft.sourceType].colorHex
                  return (
                    <path
                      d={d}
                      fill="none"
                      stroke={col}
                      strokeWidth={3}
                      strokeDasharray="6 4"
                      filter="url(#cb-cable-glow)"
                    />
                  )
                })()}
                </svg>
              )}

              {/* Draggable Horology Node Cards */}
              {graph.nodes.map((node) => {
                const def = NODE_CATALOG[node.kind]
                const nStat = nodeStatus[node.id] ?? 'ok'
                const stageMeta = stageByNodeId.get(node.id)
                const isSelected = selectedNodeId === node.id

                return (
                  <div
                    key={node.id}
                    data-node-id={node.id}
                    style={
                      mobileStageMode === 'cards'
                        ? undefined
                        : {
                            left: node.position.x,
                            top: node.position.y,
                            width: NODE_WIDTH,
                          }
                    }
                    onPointerDown={(ev) => {
                      ev.stopPropagation()
                      setSelectedNodeId(node.id)
                    }}
                    className={`${mobileStageMode === 'cards' ? 'w-full' : 'absolute'} rounded-xl border bg-[var(--wl-surface)] shadow-xl transition-shadow ${
                      nStat === 'error'
                        ? 'border-[#E75B55] ring-1 ring-[#E75B55]/50'
                        : nStat === 'warning'
                          ? 'border-amber-400/80 ring-1 ring-amber-400/35'
                          : isSelected
                            ? 'border-[var(--wl-accent-tech)] ring-1 ring-[var(--wl-accent-tech)]/50'
                            : 'border-[var(--wl-border)]'
                    }`}
                  >
                    {/* Node Header (Drag Handle) */}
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
                      <div className="flex min-w-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDiagExpanded(true)}
                          title="Node compile status"
                          className="shrink-0"
                        >
                          {nStat === 'error' ? (
                            <XCircle className="h-3.5 w-3.5 text-rose-200" />
                          ) : nStat === 'warning' ? (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-200" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-200" />
                          )}
                        </button>
                        <span className="truncate text-[11px] font-bold tracking-tight">
                          {def.title}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => toggleNodeCollapse(node.id)}
                          className="rounded p-0.5 hover:bg-black/20"
                          aria-label="Collapse node"
                        >
                          {node.collapsed ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronUp className="h-3 w-3" />
                          )}
                        </button>
                        {!def.nonDeletable && (
                          <button
                            type="button"
                            onClick={() => deleteNode(node.id)}
                            className="rounded p-0.5 hover:bg-black/25"
                            aria-label="Delete node"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Input & Output Socket Rows */}
                    <div className="space-y-1.5 px-3 py-2 text-[11px]">
                      {def.inputs.map((port: NodePortDef) => {
                        const compatibleWithDraft = wiringDraft
                          ? isPortCompatible(wiringDraft.sourceType, port) &&
                            wiringDraft.sourceNodeId !== node.id
                          : null
                        const sColor = SOCKET_META[port.socketType].colorHex
                        const incomingEdge = graph.edges.find(
                          (e) => e.targetNodeId === node.id && e.targetPortId === port.id,
                        )
                        const isConnected = Boolean(incomingEdge)
                        const sourceNodeMeta = incomingEdge
                          ? nodeById.get(incomingEdge.sourceNodeId)
                          : null
                        return (
                          <div
                            key={port.id}
                            className={`relative flex items-center gap-2 transition-opacity ${
                              wiringDraft && compatibleWithDraft === false ? 'opacity-30' : 'opacity-100'
                            }`}
                          >
                            <button
                              type="button"
                              data-socket={socketKey(node.id, 'in', port.id)}
                              onPointerUp={(ev) => {
                                ev.stopPropagation()
                                completeWiring(node.id, port.id)
                              }}
                              onClick={(ev) => {
                                ev.stopPropagation()
                                if (wiringDraft) completeWiring(node.id, port.id)
                              }}
                              title={`${port.label} (${SOCKET_META[port.socketType].label})`}
                              style={{
                                borderColor: sColor,
                                backgroundColor: isConnected ? sColor : '#121417',
                              }}
                              className={`-ml-5 h-4 w-4 shrink-0 rounded-full border-2 transition-transform ${
                                compatibleWithDraft ? 'scale-125 ring-2 ring-white/80' : 'hover:scale-125'
                              }`}
                            />
                            <span className="truncate font-medium text-[var(--wl-text)]">
                              {port.label}
                            </span>
                            {port.optional && (
                              <span className="text-[9px] text-[var(--wl-text-muted)]">(opt)</span>
                            )}
                            {mobileStageMode === 'cards' && incomingEdge && sourceNodeMeta && (
                              <button
                                type="button"
                                onClick={() => removeEdge(incomingEdge.id)}
                                className="ml-auto inline-flex items-center gap-1 rounded bg-[var(--wl-surface-alt)] px-1.5 py-0.5 text-[9px] text-[var(--wl-accent-tech)]"
                              >
                                ← {NODE_CATALOG[sourceNodeMeta.kind].title} ×
                              </button>
                            )}
                          </div>
                        )
                      })}

                      {def.outputs.map((port: NodePortDef) => {
                        const sColor = SOCKET_META[port.socketType].colorHex
                        const isConnected = graph.edges.some(
                          (e) => e.sourceNodeId === node.id && e.sourcePortId === port.id,
                        )
                        const isPendingTap =
                          wiringDraft?.sourceNodeId === node.id &&
                          wiringDraft?.sourcePortId === port.id
                        return (
                          <div key={port.id} className="relative flex items-center justify-end gap-2">
                            <span className="truncate text-[10px] font-medium text-[var(--wl-text-muted)]">
                              {port.label}
                            </span>
                            <button
                              type="button"
                              data-socket={socketKey(node.id, 'out', port.id)}
                              onPointerDown={(ev) => {
                                ev.stopPropagation()
                                if (isPendingTap) {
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
                              title={`Drag or tap from ${port.label} (${SOCKET_META[port.socketType].label})`}
                              style={{
                                borderColor: sColor,
                                backgroundColor: isConnected || isPendingTap ? sColor : '#121417',
                              }}
                              className={`-mr-5 h-4 w-4 shrink-0 cursor-crosshair rounded-full border-2 transition-transform hover:scale-125 ${
                                isPendingTap ? 'scale-125 ring-2 ring-white' : ''
                              }`}
                            />
                          </div>
                        )
                      })}

                      {/* Interactive Node Config Parameters */}
                      {!node.collapsed && (
                        <div className="mt-1.5 space-y-2 border-t border-[var(--wl-border)] pt-2 text-[10px]">
                          {node.kind === 'mainspring_barrel' && (() => {
                            const cfg = node.config as NodeConfigMap['mainspring_barrel']
                            return (
                              <>
                                <div className="grid grid-cols-2 gap-1">
                                  {([1, 2] as const).map((cnt) => (
                                    <button
                                      key={cnt}
                                      type="button"
                                      onClick={() => updateNodeConfig<'mainspring_barrel'>(node.id, { count: cnt })}
                                      className={`rounded border py-0.5 font-medium ${
                                        cfg.count === cnt
                                          ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent)]'
                                          : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                                      }`}
                                    >
                                      {cnt === 1 ? '1 Single' : '2 Twin Series'}
                                    </button>
                                  ))}
                                </div>
                                <div>
                                  <div className="flex justify-between text-[var(--wl-text-muted)]">
                                    <span>Reserve</span>
                                    <span className="font-mono text-[var(--wl-text)]">{cfg.reserveHours} h</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={36}
                                    max={160}
                                    step={1}
                                    value={cfg.reserveHours}
                                    onChange={(ev) =>
                                      updateNodeConfig<'mainspring_barrel'>(node.id, {
                                        reserveHours: Number(ev.target.value),
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div>
                                  <div className="flex justify-between text-[var(--wl-text-muted)]">
                                    <span>Barrel Ø</span>
                                    <span className="font-mono text-[var(--wl-text)]">{cfg.barrelDiameterMm.toFixed(1)} mm</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={9.0}
                                    max={14.5}
                                    step={0.2}
                                    value={cfg.barrelDiameterMm}
                                    onChange={(ev) =>
                                      updateNodeConfig<'mainspring_barrel'>(node.id, {
                                        barrelDiameterMm: Number(ev.target.value),
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <select
                                  value={cfg.finish}
                                  onChange={(ev) =>
                                    updateNodeConfig<'mainspring_barrel'>(node.id, {
                                      finish: ev.target.value as NodeConfigMap['mainspring_barrel']['finish'],
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  <option value="steel">Finish: Brushed Steel</option>
                                  <option value="rose_gold">Finish: Rose Gold</option>
                                  <option value="brass">Finish: Gilt Brass</option>
                                </select>
                              </>
                            )
                          })()}

                          {node.kind === 'coin_battery' && (() => {
                            const cfg = node.config as NodeConfigMap['coin_battery']
                            return (
                              <>
                                <div className="rounded bg-[var(--wl-surface-alt)] px-2 py-1 font-mono text-[var(--wl-accent-tech)]">
                                  Chemistry: 1.55V Silver-Oxide
                                </div>
                                <div>
                                  <div className="flex justify-between text-[var(--wl-text-muted)]">
                                    <span>Cell Life</span>
                                    <span className="font-mono text-[var(--wl-text)]">~{cfg.lifeYears} yr</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={3}
                                    max={5}
                                    step={1}
                                    value={cfg.lifeYears}
                                    onChange={(ev) =>
                                      updateNodeConfig<'coin_battery'>(node.id, {
                                        lifeYears: Number(ev.target.value),
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                              </>
                            )
                          })()}

                          {node.kind === 'winding_rotor' && (() => {
                            const cfg = node.config as NodeConfigMap['winding_rotor']
                            return (
                              <>
                                <select
                                  value={cfg.style}
                                  onChange={(ev) =>
                                    updateNodeConfig<'winding_rotor'>(node.id, {
                                      style: ev.target.value as NodeConfigMap['winding_rotor']['style'],
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  <option value="stamped">Style: Stamped Ribbed</option>
                                  <option value="skeleton_22k">Style: Skeleton 22k</option>
                                  <option value="offcenter_guilloche">Style: Off-Centre Guilloché</option>
                                </select>
                                <select
                                  value={cfg.reversingType}
                                  onChange={(ev) =>
                                    updateNodeConfig<'winding_rotor'>(node.id, {
                                      reversingType: ev.target.value as NodeConfigMap['winding_rotor']['reversingType'],
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  <option value="twin_pawl">Twin-Pawl Lever</option>
                                  <option value="red_reversers">Red Reversing Wheels</option>
                                </select>
                              </>
                            )
                          })()}

                          {node.kind === 'gear_stage' && (() => {
                            const cfg = node.config as NodeConfigMap['gear_stage']
                            return (
                              <>
                                <div>
                                  <div className="flex justify-between text-[var(--wl-text-muted)]">
                                    <span>Driver Teeth</span>
                                    <span className="font-mono text-[var(--wl-text)]">{cfg.driverTeeth}T</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={24}
                                    max={96}
                                    step={2}
                                    value={cfg.driverTeeth}
                                    onChange={(ev) =>
                                      updateNodeConfig<'gear_stage'>(node.id, {
                                        driverTeeth: Number(ev.target.value),
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div>
                                  <div className="flex justify-between text-[var(--wl-text-muted)]">
                                    <span>Pinion Leaves</span>
                                    <span className="font-mono text-[var(--wl-text)]">{cfg.pinionTeeth}L</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={6}
                                    max={16}
                                    step={1}
                                    value={cfg.pinionTeeth}
                                    onChange={(ev) =>
                                      updateNodeConfig<'gear_stage'>(node.id, {
                                        pinionTeeth: Number(ev.target.value),
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <select
                                  value={cfg.material}
                                  onChange={(ev) =>
                                    updateNodeConfig<'gear_stage'>(node.id, {
                                      material: ev.target.value as NodeConfigMap['gear_stage']['material'],
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  <option value="brass">Material: Gilt Brass</option>
                                  <option value="steel">Material: Rhodium Steel</option>
                                  <option value="rose_gold">Material: Rose Gold</option>
                                </select>
                                {stageMeta && (
                                  <div className="flex items-center justify-between rounded bg-[var(--wl-surface-alt)] px-2 py-1 font-mono text-[9.5px] text-[var(--wl-accent-tech)]">
                                    <span>{stageMeta.stageRatio}:1 stage</span>
                                    <span>{stageMeta.rpmAt1x} RPM</span>
                                  </div>
                                )}
                              </>
                            )
                          })()}

                          {node.kind === 'hybrid_chrono_deck' && (() => {
                            const cfg = node.config as NodeConfigMap['hybrid_chrono_deck']
                            return (
                              <>
                                <div className="rounded bg-[var(--wl-surface-alt)] px-2 py-1 text-[var(--wl-text-muted)]">
                                  Pushers: 2h Start/Stop + 4h Reset
                                </div>
                                <div className="grid grid-cols-2 gap-1">
                                  {([2, 3] as const).map((cnt) => (
                                    <button
                                      key={cnt}
                                      type="button"
                                      onClick={() => updateNodeConfig<'hybrid_chrono_deck'>(node.id, { subCounters: cnt })}
                                      className={`rounded border py-0.5 font-medium ${
                                        cfg.subCounters === cnt
                                          ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent)]'
                                          : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                                      }`}
                                    >
                                      {cnt} Heart Cams
                                    </button>
                                  ))}
                                </div>
                              </>
                            )
                          })()}

                          {node.kind === 'mechanical_escapement' && (() => {
                            const cfg = node.config as NodeConfigMap['mechanical_escapement']
                            return (
                              <>
                                <select
                                  value={cfg.escapementType}
                                  onChange={(ev) =>
                                    updateNodeConfig<'mechanical_escapement'>(node.id, {
                                      escapementType: ev.target.value as NodeConfigMap['mechanical_escapement']['escapementType'],
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  <option value="lever_15t">Standard 15T Lever</option>
                                  <option value="dual_impulse_3tier">Dual-Impulse 3-Tier</option>
                                  <option value="hollow_lattice">Hollow-Lattice</option>
                                </select>
                                <select
                                  value={cfg.bridgeColor}
                                  onChange={(ev) =>
                                    updateNodeConfig<'mechanical_escapement'>(node.id, {
                                      bridgeColor: ev.target.value as NodeConfigMap['mechanical_escapement']['bridgeColor'],
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  <option value="rhodium">Bridge: Rhodium</option>
                                  <option value="blackened">Bridge: Blackened</option>
                                  <option value="rose_gold">Bridge: Rose Gold</option>
                                </select>
                              </>
                            )
                          })()}

                          {node.kind === 'balance_hairspring' && (() => {
                            const cfg = node.config as NodeConfigMap['balance_hairspring']
                            return (
                              <>
                                <select
                                  value={cfg.beatRateVph}
                                  onChange={(ev) =>
                                    updateNodeConfig<'balance_hairspring'>(node.id, {
                                      beatRateVph: Number(ev.target.value) as BeatRateVph,
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 font-mono text-[var(--wl-text)]"
                                >
                                  <option value={18000}>18,000 vph (2.5 Hz)</option>
                                  <option value={21600}>21,600 vph (3.0 Hz)</option>
                                  <option value={25200}>25,200 vph (3.5 Hz)</option>
                                  <option value={28800}>28,800 vph (4.0 Hz)</option>
                                </select>
                                <select
                                  value={cfg.hairspring}
                                  onChange={(ev) =>
                                    updateNodeConfig<'balance_hairspring'>(node.id, {
                                      hairspring: ev.target.value as NodeConfigMap['balance_hairspring']['hairspring'],
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  <option value="flat_steel">Flat Steel Hairspring</option>
                                  <option value="black_silicon">Black Silicon Hairspring</option>
                                  <option value="blue_overcoil">Blue Raised Overcoil</option>
                                </select>
                                <div className="grid grid-cols-2 gap-1">
                                  {(
                                    [
                                      ['single_cock', 'Single Cock'],
                                      ['full_traversing', 'Full Bridge'],
                                    ] as const
                                  ).map(([id, lbl]) => (
                                    <button
                                      key={id}
                                      type="button"
                                      onClick={() => updateNodeConfig<'balance_hairspring'>(node.id, { bridge: id })}
                                      className={`rounded border py-0.5 font-medium ${
                                        cfg.bridge === id
                                          ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent)]'
                                          : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                                      }`}
                                    >
                                      {lbl}
                                    </button>
                                  ))}
                                </div>
                              </>
                            )
                          })()}

                          {node.kind === 'em_glide_regulator' && (() => {
                            const cfg = node.config as NodeConfigMap['em_glide_regulator']
                            return (
                              <>
                                <div className="rounded bg-sky-500/15 px-2 py-1 font-mono text-sky-400">
                                  Continuous Silent 0 dB Brake
                                </div>
                                <div>
                                  <div className="flex justify-between text-[var(--wl-text-muted)]">
                                    <span>Glide Wheel</span>
                                    <span className="font-mono text-[var(--wl-text)]">{cfg.glideSpeedRps} rev/s</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={4}
                                    max={12}
                                    step={1}
                                    value={cfg.glideSpeedRps}
                                    onChange={(ev) =>
                                      updateNodeConfig<'em_glide_regulator'>(node.id, {
                                        glideSpeedRps: Number(ev.target.value),
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                              </>
                            )
                          })()}

                          {node.kind === 'quartz_ic_stepper' && (() => {
                            const cfg = node.config as NodeConfigMap['quartz_ic_stepper']
                            return (
                              <>
                                <div className="rounded bg-[var(--wl-surface-alt)] px-2 py-1 font-mono text-emerald-400">
                                  Crystal: 32,768 Hz
                                </div>
                                <select
                                  value={cfg.stepMode}
                                  onChange={(ev) =>
                                    updateNodeConfig<'quartz_ic_stepper'>(node.id, {
                                      stepMode: ev.target.value as NodeConfigMap['quartz_ic_stepper']['stepMode'],
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  <option value="1hz_deadbeat">1 Hz Deadbeat Stepper</option>
                                  <option value="5bps_chrono">5 bps Chrono Stepper</option>
                                </select>
                              </>
                            )
                          })()}

                          {node.kind === 'orbital_tourbillon_cage' && (() => {
                            const cfg = node.config as NodeConfigMap['orbital_tourbillon_cage']
                            return (
                              <>
                                <div className="grid grid-cols-2 gap-1">
                                  {([60, 120] as const).map((sec) => (
                                    <button
                                      key={sec}
                                      type="button"
                                      onClick={() => updateNodeConfig<'orbital_tourbillon_cage'>(node.id, { cagePeriodSec: sec })}
                                      className={`rounded border py-0.5 font-mono ${
                                        cfg.cagePeriodSec === sec
                                          ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent)]'
                                          : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                                      }`}
                                    >
                                      {sec}s Cage
                                    </button>
                                  ))}
                                </div>
                                <label className="flex cursor-pointer items-center gap-1.5 text-[var(--wl-text)]">
                                  <input
                                    type="checkbox"
                                    checked={cfg.carrySatellites}
                                    onChange={(ev) =>
                                      updateNodeConfig<'orbital_tourbillon_cage'>(node.id, {
                                        carrySatellites: ev.target.checked,
                                      })
                                    }
                                    className="accent-[var(--wl-accent)]"
                                  />
                                  Carry Satellites (Globe + Crystal)
                                </label>
                              </>
                            )
                          })()}

                          {node.kind === 'case_silhouette' && (() => {
                            const cfg = node.config as NodeConfigMap['case_silhouette']
                            return (
                              <>
                                <select
                                  value={cfg.caseId}
                                  onChange={(ev) =>
                                    updateNodeConfig<'case_silhouette'>(node.id, {
                                      caseId: ev.target.value as CaseCatalogId,
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  {CASE_CATALOG.filter((c) => ALLOWED_CASE_IDS.includes(c.id)).map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {CASE_SHORT_LABELS[c.id] ?? c.name}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  value={cfg.finish}
                                  onChange={(ev) =>
                                    updateNodeConfig<'case_silhouette'>(node.id, {
                                      finish: ev.target.value as CaseFinishId,
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  {CASE_FINISH_OPTIONS.map((f) => (
                                    <option key={f.id} value={f.id}>
                                      {f.name}
                                    </option>
                                  ))}
                                </select>
                              </>
                            )
                          })()}

                          {node.kind === 'dial_and_hands' && (() => {
                            const cfg = node.config as NodeConfigMap['dial_and_hands']
                            return (
                              <>
                                <select
                                  value={cfg.dialId}
                                  onChange={(ev) =>
                                    updateNodeConfig<'dial_and_hands'>(node.id, {
                                      dialId: ev.target.value as DialFinishId,
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  {DIAL_CATALOG.filter((d) => ALLOWED_DIAL_IDS.includes(d.id)).map((d) => (
                                    <option key={d.id} value={d.id}>
                                      {d.name}
                                    </option>
                                  ))}
                                </select>
                                <div className="grid grid-cols-2 gap-1">
                                  <select
                                    value={cfg.indexStyle}
                                    onChange={(ev) =>
                                      updateNodeConfig<'dial_and_hands'>(node.id, {
                                        indexStyle: ev.target.value as DialIndexStyle,
                                      })
                                    }
                                    className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1 py-1 text-[var(--wl-text)]"
                                  >
                                    <option value="baton">Baton</option>
                                    <option value="roman">Roman</option>
                                    <option value="arabic">Arabic</option>
                                    <option value="sterile">Sterile</option>
                                  </select>
                                  <select
                                    value={cfg.handShape}
                                    onChange={(ev) =>
                                      updateNodeConfig<'dial_and_hands'>(node.id, {
                                        handShape: ev.target.value as HandShapeId,
                                      })
                                    }
                                    className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1 py-1 text-[var(--wl-text)]"
                                  >
                                    {HAND_SHAPE_CATALOG.map((h) => (
                                      <option key={h.id} value={h.id}>
                                        {h.name.split(' ')[0]}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <select
                                  value={cfg.handFinish}
                                  onChange={(ev) =>
                                    updateNodeConfig<'dial_and_hands'>(node.id, {
                                      handFinish: ev.target.value as HandFinishId,
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1.5 py-1 text-[var(--wl-text)]"
                                >
                                  {HAND_FINISH_OPTIONS.map((hf) => (
                                    <option key={hf.id} value={hf.id}>
                                      Hands: {hf.label}
                                    </option>
                                  ))}
                                </select>
                                <label className="flex cursor-pointer items-center gap-1.5 text-[var(--wl-text)]">
                                  <input
                                    type="checkbox"
                                    checked={cfg.showSecondsHand}
                                    onChange={(ev) =>
                                      updateNodeConfig<'dial_and_hands'>(node.id, {
                                        showSecondsHand: ev.target.checked,
                                      })
                                    }
                                    className="accent-[var(--wl-accent)]"
                                  />
                                  Centre Seconds Hand
                                </label>
                              </>
                            )
                          })()}

                          {node.kind === 'watch_output' && (() => {
                            const cfg = node.config as NodeConfigMap['watch_output']
                            return (
                              <div className="space-y-1.5">
                                <input
                                  type="text"
                                  value={cfg.label}
                                  onChange={(ev) =>
                                    updateNodeConfig<'watch_output'>(node.id, {
                                      label: ev.target.value,
                                    })
                                  }
                                  className="w-full rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1 font-semibold text-[var(--wl-text)]"
                                  placeholder="Blueprint Name"
                                />
                                <div
                                  className={`rounded px-2 py-1 font-mono font-semibold ${
                                    status === 'valid'
                                      ? 'bg-[#10B981]/15 text-[#10B981]'
                                      : status === 'warning'
                                        ? 'bg-amber-500/15 text-amber-400'
                                        : 'bg-[#E75B55]/15 text-[#E75B55]'
                                  }`}
                                >
                                  Status:{' '}
                                  {status === 'valid'
                                    ? 'Valid Compile'
                                    : status === 'warning'
                                      ? `${warningCount} Warning(s)`
                                      : `${errorCount} Error(s)`}
                                </div>
                                <div className="grid grid-cols-2 gap-1 font-mono text-[9.5px] text-[var(--wl-text-muted)]">
                                  <div>Parts: ~{metrics.estimatedTotalParts}</div>
                                  <div>Thick: ~{metrics.estimatedThicknessMm} mm</div>
                                  <div className="col-span-2 truncate text-[var(--wl-accent-tech)]">
                                    {metrics.calculatedBeatLabel}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={!blueprint}
                                  onClick={() => blueprint && sendBlueprintToTestLab(blueprint)}
                                  className="w-full rounded bg-[#10B981] py-1 text-[10px] font-bold text-[#0B1117] hover:brightness-105 disabled:opacity-40"
                                >
                                  Load into Test Lab →
                                </button>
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

            {/* Right-Click Quick Add Search Menu on Canvas */}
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
                    autoFocus
                    value={nodeSearch}
                    onChange={(ev) => setNodeSearch(ev.target.value)}
                    placeholder="Quick add node..."
                    className="w-full bg-transparent text-[11px] text-[var(--wl-text)] outline-none"
                  />
                </div>
                <div className="max-h-56 space-y-1 overflow-y-auto">
                  {filteredAddableKinds.map((k) => {
                    const def = NODE_CATALOG[k]
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() =>
                          handleAddNode(k, { x: contextMenu.worldX, y: contextMenu.worldY })
                        }
                        className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-[11px] text-[var(--wl-text)] hover:bg-[var(--wl-surface-alt)]"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: def.headerHex }}
                        />
                        <span className="truncate font-medium">{def.title}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Top-Left Socket Colour Legend */}
            <div className="pointer-events-auto absolute top-2.5 left-2.5 hidden flex-wrap gap-1.5 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)]/88 px-2 py-1 text-[9.5px] backdrop-blur xl:flex">
              {Object.values(SOCKET_META).map((s) => (
                <span key={s.type} className="inline-flex items-center gap-1 text-[var(--wl-text-muted)]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.colorHex }} />
                  <span>{s.label}</span>
                  <InfoTip termId={`signal_${s.type}`} />
                </span>
              ))}
            </div>

            {importError && (
              <div className="wl-pop-in absolute top-3 right-3 z-40 flex max-w-sm items-start gap-2 rounded-lg border border-[#E75B55] bg-[var(--wl-surface)]/95 px-3 py-2 text-xs font-medium text-[#E75B55] shadow-xl">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="flex-1 leading-snug">{importError}</span>
                <button
                  type="button"
                  onClick={() => setImportError(null)}
                  aria-label="Dismiss import error"
                  className="rounded p-0.5 opacity-80 hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Expandable Bottom Horology Diagnostics Bar */}
            <div className="absolute right-3 bottom-3 left-3 z-20 flex flex-col items-start gap-1.5 pointer-events-none">
              {diagExpanded && diagnostics.length > 0 && (
                <div className="pointer-events-auto max-h-48 w-full max-w-xl space-y-1.5 overflow-y-auto rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/95 p-2.5 shadow-xl backdrop-blur">
                  {diagnostics.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => focusNodeOnCanvas(d.nodeId)}
                      className={`block w-full rounded-lg border p-2 text-left text-[11px] transition hover:brightness-105 ${
                        d.severity === 'error'
                          ? 'border-[#E75B55]/60 bg-[#E75B55]/10 text-[#FCA5A5]'
                          : 'border-amber-500/45 bg-amber-500/10 text-amber-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold">
                        <span>{d.title}</span>
                        {d.nodeId && (
                          <span className="inline-flex items-center gap-1 text-[9.5px] opacity-80">
                            <Focus className="h-2.5 w-2.5" /> Focus
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[10px] opacity-90">{d.detail}</p>
                      {d.fixHint && (
                        <p className="mt-0.5 text-[9.5px] text-[var(--wl-accent-tech)]">
                          Fix: {d.fixHint}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setDiagExpanded((v) => !v)}
                className={`pointer-events-auto inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold shadow backdrop-blur ${
                  errorCount > 0
                    ? 'border-[#E75B55] bg-[#181A1F]/92 text-[#FCA5A5]'
                    : warningCount > 0
                      ? 'border-amber-400/70 bg-[#181A1F]/92 text-amber-300'
                      : 'border-[#10B981]/60 bg-[#181A1F]/92 text-[#10B981]'
                }`}
              >
                {errorCount > 0 ? (
                  <>
                    <XCircle className="h-3.5 w-3.5 text-[#E75B55]" />
                    <span>{errorCount} Error(s){warningCount > 0 ? ` · ${warningCount} Warn` : ''}</span>
                  </>
                ) : warningCount > 0 ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                    <span>Valid w/ {warningCount} Warning(s)</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>All Nodes Valid · {metrics.totalGearRatioLabel} · Ready for Test Lab</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Declarative Editable Movement Code Editor (Two-Way Synced) */}
        {showCodePane && (
          <div
            className={`flex min-h-[300px] flex-col border-t border-[var(--wl-border)] bg-[var(--wl-surface)] lg:border-t-0 ${
              showNodesPane ? 'lg:border-l lg:flex-[48]' : 'lg:flex-[56]'
            }`}
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-2 text-xs">
              <div className="flex items-center gap-2">
                <Code2 className="h-3.5 w-3.5 text-[var(--wl-accent-tech)]" />
                <span className="font-bold text-[var(--wl-text)]">Movement Recipe JSON</span>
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
                      setCodeDraft(JSON.stringify(JSON.parse(codeDraft), null, 2))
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
                      // Ignore sandboxed clipboard error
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
                    setCodeDraft(serializeMovementRecipeCode(graph))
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
                  onClick={() => tryApplyRecipeCode(codeDraft, true)}
                  className="rounded bg-[var(--wl-accent)] px-2.5 py-1 font-bold text-[#111317] hover:brightness-105"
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
                    <div key={idx}>{highlightMovementJsonLine(line, idx, theme === 'dark')}</div>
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

        {/* Right/Bottom: Live Synchronized 3D/2D Watch/Movement Preview */}
        {showPreviewPane && (
          <div
            className={`relative flex min-h-[300px] flex-col border-t border-[var(--wl-border)] bg-[var(--wl-bg)] lg:border-t-0 lg:border-l ${
              viewMode === 'focus_3d' ? 'flex-1' : 'flex-[42]'
            }`}
          >
            {/* Top 3D Preview Floating Controls */}
            <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 z-10 flex flex-wrap items-center justify-between gap-1.5">
              <div className="pointer-events-auto inline-flex rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)]/90 p-0.5 text-[11px] backdrop-blur">
                <button
                  type="button"
                  onClick={() => setPreviewViewMode('movement')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                    previewViewMode === 'movement'
                      ? 'bg-[var(--wl-accent)] font-semibold text-[#121417]'
                      : 'text-[var(--wl-text-muted)]'
                  }`}
                >
                  <Layers className="h-3 w-3" /> Movement
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewMode('watch')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                    previewViewMode === 'watch'
                      ? 'bg-[var(--wl-accent)] font-semibold text-[#121417]'
                      : 'text-[var(--wl-text-muted)]'
                  }`}
                >
                  <Eye className="h-3 w-3" /> Watch View
                </button>
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5">
                {appliedToast && (
                  <span className="wl-pop-in rounded-full border border-[#10B981] bg-[var(--wl-surface)]/95 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#10B981] shadow">
                    {appliedToast}
                  </span>
                )}
                {previewSpec.hasChrono && (
                  <>
                    <button
                      type="button"
                      onClick={toggleChrono}
                      className={`rounded-md border px-2 py-1 text-[10px] font-semibold backdrop-blur ${
                        chronoRunning
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                          : 'border-[var(--wl-accent)] bg-[var(--wl-surface)]/90 text-[var(--wl-accent)]'
                      }`}
                    >
                      {chronoRunning ? '2h: Stop' : '2h: Start'}
                    </button>
                    <button
                      type="button"
                      onClick={resetChrono}
                      className="rounded-md border border-[#F06449]/60 bg-[#F06449]/20 px-2 py-1 text-[10px] font-semibold text-[#F06449] backdrop-blur"
                    >
                      4h: Reset
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface)]/90 px-2 py-1 text-[11px] font-medium text-[var(--wl-text)] backdrop-blur"
                >
                  {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                </button>

                <button
                  type="button"
                  onClick={toggleSound}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium backdrop-blur ${
                    soundEnabled
                      ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/20 text-[var(--wl-accent)]'
                      : 'border-[var(--wl-border)] bg-[var(--wl-surface)]/90 text-[var(--wl-text-muted)]'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                  <span className="hidden sm:inline">
                    {previewSpec.isSilentGlide ? '0 dB Glide' : soundEnabled ? 'Sound On' : 'Muted'}
                  </span>
                </button>
              </div>
            </div>

            <div className="relative flex-1 min-h-[260px]">
              <NodePreview3D
                spec={previewSpec}
                phaseRef={phaseRef}
                playing={playing}
                explodeAmount={explodeAmount}
                hasErrors={errorCount > 0}
                viewMode={previewViewMode}
              />
            </div>

            {/* Bottom 3D Preview Explode Slider & Live Summary Strip */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-2 text-[11px]">
              <div className="flex items-center gap-2">
                <span className="text-[var(--wl-text-muted)]">Explode</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={explodeAmount}
                  onChange={(ev) => setExplodeAmount(Number(ev.target.value))}
                  disabled={previewViewMode === 'watch'}
                  className="w-24"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[var(--wl-text)]">
                <span>Ø {metrics.estimatedDiameterMm}×{metrics.estimatedThicknessMm} mm</span>
                <span className="text-[var(--wl-text-muted)]">·</span>
                <span>~{metrics.estimatedTotalParts} parts</span>
                <span className="text-[var(--wl-text-muted)]">·</span>
                <span className="text-[var(--wl-accent-tech)]">{metrics.calculatedBeatLabel}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
