/**
 * Unified Build Tab Workspace wrapping:
 * - Assembly Bench (Guided / Bench / Expert step-by-step service & diagnostics)
 * - Node Builder (Blender-style visual node graph compiler + synchronized 3D preview)
 */

import { Layers, Workflow } from 'lucide-react'
import { AssemblyBench } from './AssemblyBench'
import { NodeBuilder } from './NodeBuilder'
import { useIs2DFallback } from './WebGLViewportGuard'
import { useWatchStore, type BuildSubMode } from '../store/watchStore'

const BUILD_MODES: Array<{ id: BuildSubMode; label: string; icon: typeof Layers }> = [
  { id: 'assembly', label: 'Assembly Bench', icon: Layers },
  { id: 'node_builder', label: 'Node Builder', icon: Workflow },
]

export function BuildWorkspace() {
  const buildSubMode = useWatchStore((s) => s.buildSubMode)
  const setBuildSubMode = useWatchStore((s) => s.setBuildSubMode)
  const is2D = useIs2DFallback()
  const viewDim = is2D ? '2D' : '3D'

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--wl-bg)]">
      {/* Compact Build Sub-Mode Pill Switcher */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-1.5 sm:px-5">
        <div className="inline-flex rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-0.5">
          {BUILD_MODES.map(({ id, label, icon: Icon }) => {
            const active = buildSubMode === id
            return (
              <button
                key={id}
                type="button"
                onClick={(ev) => {
                  ev.currentTarget.blur()
                  setBuildSubMode(id)
                }}
                className={`wl-tab-pill inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                  active
                    ? 'bg-[var(--wl-accent)] font-semibold text-[#111317] shadow-sm'
                    : 'text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        <span className="hidden text-[11px] text-[var(--wl-text-muted)] md:inline">
          {buildSubMode === 'assembly'
            ? 'Guided · Bench · Expert sub-assembly, lubrication & fault diagnostics'
            : `Visual Horology Node Graph · Live ${viewDim} compilation & Test Lab export`}
        </span>
      </div>

      {/* Active Build Sub-View */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {buildSubMode === 'assembly' ? <AssemblyBench /> : <NodeBuilder />}
      </div>
    </div>
  )
}

export default BuildWorkspace
