/**
 * Live 2D Vertical Cross-Section Stack SVG Component.
 *
 * Dynamically illustrates vertical stack clearance inside the user's active Watch Design:
 * Caseback Floor -> Movement Block -> Dial (~0.4 mm) -> Hand Posts & Sweeps -> Sapphire Crystal.
 * Highlights stack overflow cleanly in crimson whenever Total Stack > Case Inner Height.
 */

import { findCase, findCaseFinish, findMovement } from '../data/partsCatalog'
import { useWatchStore } from '../store/watchStore'

export function CaseCrossSectionSVG({ compact = false }: { compact?: boolean }) {
  const design = useWatchStore((s) => s.design)
  const theme = useWatchStore((s) => s.theme)

  const caseItem = findCase(design.caseId)
  const caseFinish = findCaseFinish(design.caseFinish)
  const movement = findMovement(design.movementId)

  const movHeightMm = movement.heightMm
  const dialMm = 0.4
  const handClearanceMm =
    (movement.engineType === 'quartz' || movement.id === 'cb_q02') &&
    !design.showSecondsHand
      ? 0.9
      : movement.isUltraThin
        ? 1.05
        : 1.5
  const totalStackMm = Number((movHeightMm + dialMm + handClearanceMm).toFixed(2))
  const innerLimitMm = caseItem.innerHeightMm
  const clearanceDiffMm = Number((innerLimitMm - totalStackMm).toFixed(2))
  const isOverflow = clearanceDiffMm < 0

  // Map vertical mm cleanly onto SVG vertical coordinate budget (max scale ~ 11 px/mm)
  const maxRefMm = Math.max(innerLimitMm + 2.6, totalStackMm + 1.8, 9.5)
  const floorY = 178
  const plotSpanPx = 136
  const pxPerMm = plotSpanPx / maxRefMm

  const crystalInnerY = floorY - innerLimitMm * pxPerMm
  const movTopY = floorY - movHeightMm * pxPerMm
  const dialTopY = movTopY - dialMm * pxPerMm
  const handTopY = dialTopY - handClearanceMm * pxPerMm
  const outerBezelTopY = crystalInnerY - 12

  const isDark = theme === 'dark'
  const textCol = isDark ? '#E6E8EC' : '#181A1F'
  const mutedCol = isDark ? '#949BA8' : '#4B5563'
  const bgSurface = isDark ? '#121417' : '#F8F8F8'
  const borderCol = isDark ? '#2A2F38' : '#DCE1E7'
  const stackStroke = isOverflow ? '#E75B55' : '#10B981'

  return (
    <div
      className={`rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] ${
        compact ? 'p-2.5' : 'p-3.5'
      } space-y-2`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="font-semibold text-[var(--wl-text)]">
          Vertical Clearance Cross-Section · {caseItem.name}
        </div>
        <span
          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
            isOverflow
              ? 'bg-[#E75B55]/15 text-[#E75B55]'
              : 'bg-[#10B981]/15 text-[#10B981]'
          }`}
        >
          {isOverflow
            ? `Overflow by +${Math.abs(clearanceDiffMm).toFixed(2)} mm`
            : `+${clearanceDiffMm.toFixed(2)} mm Crystal Clearance`}
        </span>
      </div>

      <svg
        viewBox="0 0 480 218"
        className={`w-full rounded-lg border ${compact ? 'h-40' : 'h-48 sm:h-52'}`}
        style={{ backgroundColor: bgSurface, borderColor: borderCol }}
        role="img"
        aria-label={`Case vertical stack diagram: ${totalStackMm} mm stack inside ${innerLimitMm} mm cavity`}
      >
        {/* Left & Right Mid-Case Steel Walls */}
        <path
          d={`M 54 ${outerBezelTopY} L 96 ${outerBezelTopY} L 96 ${floorY + 14} L 54 ${floorY + 14} Z`}
          fill={caseFinish.hex}
          opacity="0.72"
          stroke={mutedCol}
          strokeWidth="1"
        />
        <path
          d={`M 274 ${outerBezelTopY} L 316 ${outerBezelTopY} L 316 ${floorY + 14} L 274 ${floorY + 14} Z`}
          fill={caseFinish.hex}
          opacity="0.72"
          stroke={mutedCol}
          strokeWidth="1"
        />

        {/* Lower Caseback Floor */}
        <rect
          x="54"
          y={floorY}
          width="262"
          height="14"
          rx="2"
          fill={isDark ? '#252A34' : '#CBD5E1'}
          stroke={mutedCol}
          strokeWidth="1"
        />
        <text
          x="185"
          y={floorY + 10.5}
          textAnchor="middle"
          fill={textCol}
          fontSize="8.5"
          fontWeight="600"
        >
          {caseItem.hasExhibitionBack ? 'EXHIBITION CASEBACK' : 'SOLID CASEBACK'}
        </text>

        {/* Sapphire Crystal Top Ceiling */}
        <rect
          x="88"
          y={crystalInnerY - 8}
          width="194"
          height="8"
          rx="1.5"
          fill="#7CC4FA"
          fillOpacity="0.28"
          stroke="#7CC4FA"
          strokeWidth="1.2"
        />
        <text
          x="185"
          y={crystalInnerY - 12}
          textAnchor="middle"
          fill="#7CC4FA"
          fontSize="8.5"
          fontWeight="600"
        >
          CRYSTAL UNDERSIDE ({innerLimitMm.toFixed(1)} mm inner height)
        </text>

        {/* Crystal ceiling limit line extending to right ruler */}
        <line
          x1="96"
          y1={crystalInnerY}
          x2="342"
          y2={crystalInnerY}
          stroke="#7CC4FA"
          strokeDasharray="4 3"
          strokeWidth="1.1"
        />

        {/* Red Overflow Zone when Stack Exceeds Crystal Ceiling */}
        {isOverflow && (
          <rect
            x="104"
            y={handTopY}
            width="162"
            height={Math.max(4, crystalInnerY - handTopY)}
            fill="#E75B55"
            fillOpacity="0.34"
            stroke="#E75B55"
            strokeDasharray="3 2"
            strokeWidth="1"
          />
        )}

        {/* Movement Core Block */}
        <rect
          x="104"
          y={movTopY}
          width="162"
          height={Math.max(8, floorY - movTopY)}
          rx="2"
          fill={isDark ? '#2D3442' : '#94A3B8'}
          stroke={isDark ? '#475569' : '#64748B'}
          strokeWidth="1.2"
        />
        <text
          x="185"
          y={movTopY + (floorY - movTopY) / 2 + 3}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="9"
          fontWeight="600"
        >
          {movement.shortName} · {movHeightMm.toFixed(2)} mm
        </text>

        {/* Dial Plate (~0.4 mm) */}
        <rect
          x="99"
          y={dialTopY}
          width="172"
          height={Math.max(4, movTopY - dialTopY)}
          rx="1"
          fill="#C8A96A"
          stroke="#9A7B3E"
          strokeWidth="0.9"
        />

        {/* Central Hand Post & Hands */}
        <rect
          x="182.5"
          y={handTopY}
          width="5"
          height={Math.max(4, dialTopY - handTopY)}
          fill={isOverflow ? '#E75B55' : '#E2E8F0'}
        />
        <line
          x1="138"
          y1={dialTopY - Math.max(2, (dialTopY - handTopY) * 0.4)}
          x2="232"
          y2={dialTopY - Math.max(2, (dialTopY - handTopY) * 0.4)}
          stroke={isDark ? '#E8EEF5' : '#1E293B'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {design.showSecondsHand && (
          <line
            x1="126"
            y1={handTopY + 1}
            x2="244"
            y2={handTopY + 1}
            stroke={isOverflow ? '#E75B55' : '#F06449'}
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        )}

        {/* Right-Hand Dimension Bracket: Inner Cavity vs. Total Stack */}
        <line x1="336" y1={floorY} x2="336" y2={crystalInnerY} stroke="#7CC4FA" strokeWidth="1.4" />
        <line x1="331" y1={floorY} x2="341" y2={floorY} stroke="#7CC4FA" strokeWidth="1.4" />
        <line x1="331" y1={crystalInnerY} x2="341" y2={crystalInnerY} stroke="#7CC4FA" strokeWidth="1.4" />
        <text x="348" y={(floorY + crystalInnerY) / 2 - 4} fill="#7CC4FA" fontSize="9.5" fontWeight="700">
          Inner: {innerLimitMm.toFixed(1)} mm
        </text>
        <text x="348" y={(floorY + crystalInnerY) / 2 + 8} fill={mutedCol} fontSize="8.5">
          (Case H: {caseItem.thicknessMm.toFixed(1)} mm)
        </text>

        <line x1="286" y1={floorY} x2="286" y2={handTopY} stroke={stackStroke} strokeWidth="1.6" />
        <line x1="282" y1={handTopY} x2="290" y2={handTopY} stroke={stackStroke} strokeWidth="1.6" />
        <text x="348" y={floorY - 22} fill={stackStroke} fontSize="9.5" fontWeight="700">
          Stack: {totalStackMm.toFixed(2)} mm
        </text>
        <text x="348" y={floorY - 10} fill={mutedCol} fontSize="8.5">
          Mov + 0.4 Dial + {handClearanceMm.toFixed(2)} Hands
        </text>
      </svg>
    </div>
  )
}
