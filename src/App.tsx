import { useEffect, useRef } from 'react'
import { AppShell } from './components/AppShell'
import { BeforeProjectPage, BeforeProjectsPage } from './components/BeforePages'
import { PreviewBar } from './components/PreviewBar'
import { ProjectPage } from './components/ProjectPage'
import { ProjectsPage } from './components/ProjectsPage'
import { SimulatedNotification } from './components/SimulatedNotification'
import { usePrototype } from './state/prototype-context'

export function App() {
  useFocusHeadingOnNavigation()
  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <PreviewBar />
      <AppShell>
        <CurrentPage />
      </AppShell>
      <SimulatedNotification />
    </>
  )
}

function CurrentPage() {
  const { route, view } = usePrototype().state
  if (route.page === 'project') {
    return view === 'before' ? (
      <BeforeProjectPage projectId={route.projectId} />
    ) : (
      <ProjectPage projectId={route.projectId} />
    )
  }
  return view === 'before' ? <BeforeProjectsPage /> : <ProjectsPage />
}

/** Client-side navigation doesn't move focus, so screen readers miss the change. */
function useFocusHeadingOnNavigation() {
  const { route } = usePrototype().state
  const path = route.page === 'project' ? route.projectId : ''
  const lastPath = useRef(path)

  useEffect(() => {
    if (lastPath.current === path) return
    lastPath.current = path
    document.querySelector<HTMLElement>('h1')?.focus()
  }, [path])
}
