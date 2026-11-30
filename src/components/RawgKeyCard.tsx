import { useState } from 'react'
import { Check, Database, ExternalLink, KeyRound, Loader2, X } from 'lucide-react'
import { getRawgKey, RawgError, searchRawg, setRawgKey } from '../lib/rawg'
import { useStore } from '../lib/store'
import { Badge, Button, cx } from './ui'

/** Connect / disconnect the RAWG game database. */
export function RawgKeyCard({ compact, onChange }: { compact?: boolean; onChange?: () => void }) {
  const { toast } = useStore()
  const [key, setKey] = useState(getRawgKey())
  const [draft, setDraft] = useState('')
  const [testing, setTesting] = useState(false)
  const [err, setErr] = useState('')
  const connected = !!key

  const save = async () => {
    const k = draft.trim()
    if (k.length < 16) return setErr('That doesn\'t look like a RAWG key (they are 32 characters).')
    setRawgKey(k); setTesting(true); setErr('')
    try {
      await searchRawg('portal')
      setKey(k); setDraft(''); toast('RAWG connected — you can now search the full game database'); onChange?.()
    } catch (e) {
      const msg = e instanceof RawgError ? e.message : 'Could not verify the key.'
      // keep the key if it's only a network problem (e.g. sandboxed preview)
      if (e instanceof RawgError && e.kind === 'network') { setKey(k); onChange?.(); setErr(msg + ' The key was saved and will be used when the network is available.') }
      else { setRawgKey(''); setErr(msg) }
    } finally { setTesting(false) }
  }

  return (
    <div className={cx('rounded-2xl ring-1', connected ? 'bg-good/[0.04] ring-good/20' : 'bg-white/[0.02] ring-line', compact ? 'p-4' : 'p-5')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-white/[0.04] text-accent ring-1 ring-line"><Database size={16} /></span>
          <div>
            <div className="text-[14px] font-semibold">RAWG game database</div>
            <div className="text-[12.5px] text-ink-3">Search 500,000+ games and find similar-genre alternatives</div>
          </div>
        </div>
        {connected ? <Badge tone="good" icon={Check}>Connected</Badge> : <Badge>Not connected</Badge>}
      </div>
      {connected ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink-3">
          <span>Key ending in <span className="font-mono text-ink-2">…{key.slice(-4)}</span>. Game metadata only — performance numbers are still GameLens estimates.</span>
          <Button size="sm" variant="ghost" icon={X} onClick={() => { setRawgKey(''); setKey(''); onChange?.(); toast('RAWG disconnected', 'info') }}>Disconnect</Button>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <KeyRound size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
              <input className={cx('field pl-9 font-mono text-[13px]', err && 'field-error')} placeholder="Paste your free RAWG API key" value={draft}
                onChange={(e) => { setDraft(e.target.value); setErr('') }} onKeyDown={(e) => e.key === 'Enter' && save()} aria-label="RAWG API key" />
            </div>
            <Button variant="secondary" onClick={save} disabled={testing || !draft.trim()}>{testing ? <Loader2 size={16} className="animate-spin" /> : 'Connect'}</Button>
          </div>
          {err && <p className="text-[12.5px] text-bad" role="alert">{err}</p>}
          <p className="text-[12px] text-ink-3">
            Get a free key at <a className="inline-flex items-center gap-0.5 text-accent hover:underline" href="https://rawg.io/apidocs" target="_blank" rel="noreferrer">rawg.io/apidocs <ExternalLink size={11} /></a> (rawg.io/apidocs).
            The key is stored only in this browser. Without it, GameLens uses its built-in sample library.
          </p>
        </div>
      )}
      <p className="mt-3 text-[12px] text-ink-3">
        Game data from <a className="inline-flex items-center gap-0.5 text-accent hover:underline" href="https://rawg.io" target="_blank" rel="noreferrer">RAWG <ExternalLink size={11} /></a>
      </p>
    </div>
  )
}
