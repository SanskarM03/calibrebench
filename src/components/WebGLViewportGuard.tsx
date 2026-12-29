/**
 * Shared WebGL availability detector, React ErrorBoundary, and context-loss guard
 * ensuring zero black screens across Learn, Build, Design, and Test 3D viewports.
 */

import {
  Component,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react'
import { Canvas, type RootState } from '@react-three/fiber'
import * as THREE from 'three'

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

interface WebGLViewportGuardProps {
  cameraPosition?: [number, number, number]
  fov?: number
  preserveDrawingBuffer?: boolean
  toneMappingExposure?: number
  onCanvasReady?: (canvas: HTMLCanvasElement) => void
  onPointerMissed?: () => void
  renderFallback: (reason: string) => ReactNode
  children: ReactNode
}

export function WebGLViewportGuard({
  cameraPosition = [0, 27, 21],
  fov = 38,
  preserveDrawingBuffer = false,
  toneMappingExposure = 1.18,
  onCanvasReady,
  onPointerMissed,
  renderFallback,
  children,
}: WebGLViewportGuardProps) {
  const [forced2D] = useState<boolean>(() => detectForced2DMode())
  const [webglCapable] = useState<boolean>(() => detectWebGLAvailability())
  const [webglFailed, setWebglFailed] = useState(false)

  if (!webglCapable || webglFailed) {
    return (
      <>
        {renderFallback(
          forced2D
            ? '2D mode (?render=2d)'
            : webglFailed
              ? 'WebGL context lost'
              : 'WebGL unavailable',
        )}
      </>
    )
  }

  const handleCreated = ({ gl }: RootState) => {
    onCanvasReady?.(gl.domElement)
    gl.domElement.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault()
      setWebglFailed(true)
    })
  }

  return (
    <WebGLErrorBoundary
      onError={() => setWebglFailed(true)}
      fallback={renderFallback('WebGL initialization failed')}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{
          antialias: true,
          preserveDrawingBuffer,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure,
        }}
        camera={{ position: cameraPosition, fov, near: 0.1, far: 250 }}
        onCreated={handleCreated}
        onPointerMissed={onPointerMissed}
      >
        {children}
      </Canvas>
    </WebGLErrorBoundary>
  )
}
