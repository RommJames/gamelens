import { Copy, Download, Printer } from 'lucide-react'
import { copyText, downloadHtml } from '../lib/report'
import { useStore } from '../lib/store'
import { Button } from './ui'

/** Print / download / copy for any report. Print uses the #print-sheet element if present. */
export function ExportActions({ title, text, size = 'sm' }: { title: string; text: string; size?: 'sm' | 'md' }) {
  const { toast } = useStore()
  return (
    <div className="flex flex-wrap gap-2">
      <Button size={size} variant="subtle" icon={Printer} onClick={() => {
        try { window.print() } catch { /* sandboxed */ }
        toast('Opening print dialog — choose "Save as PDF" to export.', 'info')
      }}>Print / PDF</Button>
      <Button size={size} variant="subtle" icon={Download} onClick={() => { try { downloadHtml(title, text); toast('Report downloaded') } catch { toast('Download blocked here — use Copy instead.', 'danger') } }}>Download</Button>
      <Button size={size} variant="subtle" icon={Copy} onClick={async () => { const ok = await copyText(text); toast(ok ? 'Report copied to clipboard' : 'Clipboard unavailable here', ok ? 'success' : 'danger') }}>Copy</Button>
    </div>
  )
}

export function PrintSheet({ text }: { text: string }) {
  return (
    <div id="print-sheet" className="hidden print:block">
      <pre style={{ whiteSpace: 'pre-wrap', font: '13px/1.6 system-ui, sans-serif' }}>{text}</pre>
    </div>
  )
}
