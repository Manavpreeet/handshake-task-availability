import { useSyncExternalStore } from 'react'
import { DEFAULT_VIEW, parseView, type View } from '../lib/views'

export type Route = { page: 'projects' } | { page: 'project'; projectId: string }

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('popstate', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('popstate', listener)
  }
}

function notify() {
  for (const listener of listeners) listener()
}

const readUrl = () => window.location.pathname + window.location.search

export function useLocation(): { route: Route; view: View } {
  const url = new URL(useSyncExternalStore(subscribe, readUrl), window.location.origin)
  const projectId = /^\/projects\/([a-z]+)\/?$/.exec(url.pathname)?.[1]
  return {
    route: projectId ? { page: 'project', projectId } : { page: 'projects' },
    view: parseView(url.searchParams.get('state')),
  }
}

/** Every link keeps the preview state, so a copied URL opens the same screen. */
export function hrefFor(route: Route, view: View): string {
  const path = route.page === 'project' ? `/projects/${route.projectId}` : '/'
  return view === DEFAULT_VIEW ? path : `${path}?state=${view}`
}

export function pushUrl(href: string) {
  window.history.pushState(null, '', href)
  window.scrollTo(0, 0)
  notify()
}

export function replaceUrl(href: string) {
  window.history.replaceState(null, '', href)
  notify()
}
