/**
 * Shared WebGL availability detector, React ErrorBoundary, DPR PerformanceMonitor,
 * intersection/visibility idler, and synchronous PNG snapshot guard ensuring crisp
 * desktop fidelity and cool mobile battery performance across Learn, Build, and Design.
 */

import {
  Component,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react'
import { Canvas, useThree, type RootState } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { useWatchStore } from '../store/watchStore'

export function detectForced2DMode(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return new URLSearchParams(window.location.search).get('render') === '2d'
  } catch {
    return false
  }
}

export function detectWebGLAvailability(): boolean {
  if (detectForced2DMode()) return false
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl2 = canvas.getContext('webgl2')
    if (gl2) return true
    const gl =
      canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    return Boolean(gl)
  } catch {
    return false
  }
}

export function detectCoarsePointer(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  try {
    return window.matchMedia('(pointer: coarse)').matches
  } catch {
    return false
  }
}

let runtimeWebGLFailed = false
const fallbackListeners = new Set<() => void>()

export function notifyWebGLFallback(): void {
  if (runtimeWebGLFailed) return
  runtimeWebGLFailed = true
  fallbackListeners.forEach((fn) => fn())
}

export function isCurrently2DFallback(): boolean {
  return runtimeWebGLFailed || detectForced2DMode() || !detectWebGLAvailability()
}

export function useIs2DFallback(): boolean {
  const [is2D, setIs2D] = useState<boolean>(() => isCurrently2DFallback())

  useEffect(() => {
    const sync = () => setIs2D(isCurrently2DFallback())
    fallbackListeners.add(sync)
    sync()
    return () => {
      fallbackListeners.delete(sync)
    }
  }, [])

  return is2D
}

interface ErrorBoundaryProps {
  fallback: ReactNode
  onError?: () => void
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class WebGLErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { hasError: false }

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  public componentDidCatch(_error: Error, _info: ErrorInfo): void {
    this.props.onError?.()
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

function InvalidateBridge({
  invalidateToken,
  onCaptureReady,
}: {
  invalidateToken?: string | number | boolean
  onCaptureReady?: (captureFn: () => string | null) => void
}) {
  const { gl, scene, camera, invalidate } = useThree()

  useEffect(() => {
    invalidate()
  }, [invalidateToken, invalidate])

  useEffect(() => {
    if (!onCaptureReady) return
    onCaptureReady(() => {
      try {
        gl.render(scene, camera)
        return gl.domElement.toDataURL('image/png')
      } catch {
        return null
      }
    })
  }, [gl, scene, camera, onCaptureReady])

  return null
}

interface WebGLViewportGuardProps {
  cameraPosition?: [number, number, number]
  fov?: number
  toneMappingExposure?: number
  isAnimating?: boolean
  invalidateToken?: string | number | boolean
  onCanvasReady?: (canvas: HTMLCanvasElement) => void
  onCaptureReady?: (captureFn: () => string | null) => void
  onPointerMissed?: () => void
  renderFallback: (reason: string) => ReactNode
  children: ReactNode
}

export function WebGLViewportGuard({
  cameraPosition = [0, 27, 21],
  fov = 38,
  toneMappingExposure = 1.18,
  isAnimating = true,
  invalidateToken,
  onCanvasReady,
  onCaptureReady,
  onPointerMissed,
  renderFallback,
  children,
}: WebGLViewportGuardProps) {
  const [forced2D] = useState<boolean>(() => detectForced2DMode())
  const [webglCapable] = useState<boolean>(() => detectWebGLAvailability())
  const [isCoarsePointer] = useState<boolean>(() => detectCoarsePointer())
  const [webglFailed, setWebglFailed] = useState(false)
  const [perfDegraded, setPerfDegraded] = useState(false)
  const [docVisible, setDocVisible] = useState(
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden',
  )
  const [inViewport, setInViewport] = useState(true)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const qualityMode = useWatchStore((s) => s.qualityMode)

  useEffect(() => {
    if (typeof document === 'undefined') return
    const onVis = () => {
      setDocVisible(document.visibilityState !== 'hidden')
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  useEffect(() => {
    const el = hostRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      (entries) => {
        const first = entries[0]
        if (first) setInViewport(first.isIntersecting)
      },
      { threshold: 0.05 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const targetDpr: [number, number] =
    qualityMode === 'eco' || perfDegraded
      ? [1, 1]
      : qualityMode === 'high'
        ? [1, 2]
        : [1, isCoarsePointer ? 1.5 : 2]

  const effectiveFrameloop: 'always' | 'demand' =
    docVisible && inViewport && isAnimating ? 'always' : 'demand'

  if (!webglCapable || webglFailed) {
    return (
      <div ref={hostRef} className="h-full w-full">
        {renderFallback(
          forced2D
            ? '2D mode (?render=2d)'
            : webglFailed
              ? 'WebGL context lost'
              : 'WebGL unavailable',
        )}
      </div>
    )
  }

  const handleCreated = ({ gl }: RootState) => {
    onCanvasReady?.(gl.domElement)
    gl.domElement.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault()
      notifyWebGLFallback()
      setWebglFailed(true)
    })
  }

  return (
    <div ref={hostRef} className="wl-touch-stage h-full w-full">
      <WebGLErrorBoundary
        onError={() => {
          notifyWebGLFallback()
          setWebglFailed(true)
        }}
        fallback={renderFallback('WebGL initialization failed')}
      >
        <Canvas
          shadows={qualityMode !== 'eco'}
          dpr={targetDpr}
          frameloop={effectiveFrameloop}
          gl={{
            powerPreference: 'default',
            antialias: qualityMode !== 'eco',
            preserveDrawingBuffer: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure,
          }}
          camera={{ position: cameraPosition, fov, near: 0.1, far: 250 }}
          onCreated={handleCreated}
          onPointerMissed={onPointerMissed}
        >
          <PerformanceMonitor
            ms={400}
            iterations={4}
            onDecline={() => {
              if (qualityMode === 'auto') setPerfDegraded(true)
            }}
            onIncline={() => {
              if (qualityMode === 'auto') setPerfDegraded(false)
            }}
          />
          <InvalidateBridge
            invalidateToken={invalidateToken}
            onCaptureReady={onCaptureReady}
          />
          {children}
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  )
}
