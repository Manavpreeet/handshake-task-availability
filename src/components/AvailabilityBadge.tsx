import type { AvailabilityKind } from '../../shared/availability'

export function AvailabilityBadge({ kind, label }: { kind: AvailabilityKind; label: string }) {
  return <span className={`badge badge--${kind}`}>{label}</span>
}
