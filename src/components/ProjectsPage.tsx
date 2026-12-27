import { formatter } from '../lib/format'
import { usePrototype } from '../state/prototype-context'
import { AlertsPanel } from './AlertsPanel'
import { Page } from './AppShell'
import { LoadError } from './LoadError'
import { ProjectCard } from './ProjectCard'

export function ProjectsPage() {
  return (
    <>
      <title>Projects · Task availability concept</title>
      <Page.Header>
        <h1 tabIndex={-1}>Projects</h1>
      </Page.Header>
      <Page.Main>
        <section className="content" aria-labelledby="your-projects">
          <h2 id="your-projects">Your projects</h2>
          <ProjectList />
        </section>
        <AlertsPanel />
      </Page.Main>
    </>
  )
}

function ProjectList() {
  const { state, actions } = usePrototype()
  const { projects: list } = state

  if (list.status === 'loading') return <CardSkeletons />
  if (list.status === 'error') return <LoadError />

  const { projects, checkedAt, isRefreshing } = list
  const openCount = projects.filter((p) => p.availability.kind === 'open').length

  return (
    <>
      <div className="checked">
        <p role="status">
          {openCount} of {projects.length} projects {openCount === 1 ? 'has' : 'have'} tasks
          you can claim. Checked at {formatter.time(checkedAt.toISOString())}.
        </p>
        <button type="button" className="text-button" onClick={actions.refreshProjects}>
          {isRefreshing ? 'Checking…' : 'Check again'}
        </button>
      </div>
      <ul className="cards" aria-busy={isRefreshing}>
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} now={checkedAt} />
        ))}
      </ul>
    </>
  )
}

function CardSkeletons() {
  return (
    <>
      <p className="checked" role="status">Loading your projects…</p>
      <div className="cards" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="card card--skeleton">
            <span className="bone bone--title" />
            <span className="bone" />
            <span className="bone" />
            <span className="bone bone--button" />
          </div>
        ))}
      </div>
    </>
  )
}
