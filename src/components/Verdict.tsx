import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react'
import type { CheckStatus } from '../lib/check'
import { Badge } from './ui'

export const verdictTone = (s: CheckStatus) => ({ yes: 'good', partial: 'warn', no: 'bad' } as const)[s]
export function VerdictBadge({ status, target }: { status: CheckStatus; target?: number }) {
  if (status === 'yes') return <Badge tone="good" icon={CheckCircle2}>{target ? `${target} fps` : 'Hits target'}</Badge>
  if (status === 'partial') return <Badge tone="warn" icon={AlertTriangle}>Lower target</Badge>
  return <Badge tone="bad" icon={XCircle}>Below 30</Badge>
}
