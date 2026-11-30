import { useEffect } from 'react'
import { Layout } from './components/Layout'
import { Toaster } from './components/ui'
import { NavCtx, StoreProvider, useHashRoute } from './lib/store'
import { About } from './pages/About'
import { AIInsights } from './pages/AIInsights'
import { Analyzer } from './pages/Analyzer'
import { Comparison } from './pages/Comparison'
import { Dashboard } from './pages/Dashboard'
import { QACenter } from './pages/QACenter'
import { Reports } from './pages/Reports'

const TITLES: Record<string, string> = {
  dashboard: 'Dashboard', analyzer: 'Game Analyzer', compare: 'Hardware Comparison', ai: 'AI Insights', qa: 'QA Testing Center', reports: 'Reports & History', about: 'Methodology',
}

function Shell() {
  const [route, go] = useHashRoute()
  useEffect(() => {
    document.title = `${route.startsWith('results-') ? 'Saved check' : TITLES[route]} · GameLens`
  }, [route])

  let page
  if (route.startsWith('results-')) page = <Analyzer savedId={route.slice(8)} />
  else page = {
    dashboard: <Dashboard />, analyzer: <Analyzer />, compare: <Comparison />, ai: <AIInsights />, qa: <QACenter />, reports: <Reports />, about: <About />,
  }[route as keyof typeof TITLES]

  return (
    <NavCtx.Provider value={go}>
      <Layout route={route}>
        <div key={route} className="animate-in">{page}</div>
      </Layout>
      <Toaster />
    </NavCtx.Provider>
  )
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>
}
