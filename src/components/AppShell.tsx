import type { ReactNode } from 'react'
import { Link } from './Link'

/** Page frame. Only Projects works, so the other items are text, not links. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Main">
        <img src="/icon.svg" alt="" width="28" height="28" className="sidebar__mark" />
        <ul>
          <li><span className="nav-item">AI Skills Studio</span></li>
          <li><span className="nav-item">Showcase</span></li>
        </ul>
        <p className="sidebar__group">AI work</p>
        <ul>
          <li>
            <Link className="nav-item nav-item--current" to={{ page: 'projects' }}>
              Projects
            </Link>
          </li>
          <li><span className="nav-item">Payments</span></li>
          <li><span className="nav-item">Referrals</span></li>
        </ul>
      </nav>
      {children}
    </div>
  )
}

function Header({ children }: { children: ReactNode }) {
  return (
    <header className="topbar">
      {children}
      <span className="avatar" aria-hidden="true">R</span>
    </header>
  )
}

function Main({ children }: { children: ReactNode }) {
  return <main id="main" tabIndex={-1} className="main">{children}</main>
}

export const Page = { Header, Main }
