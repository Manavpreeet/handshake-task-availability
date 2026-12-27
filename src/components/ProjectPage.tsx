import type { ReactNode } from 'react'
import type { Project } from '../../shared/api'
import { findOpenAlternatives } from '../../shared/availability'
import { describeAvailability } from '../lib/copy'
import { countTasks } from '../lib/format'
import { usePrototype } from '../state/prototype-context'
import { AlertsPanel } from './AlertsPanel'
import { AlertSwitch } from './AlertSwitch'
import { Page } from './AppShell'
import { Link } from './Link'
import { LoadError } from './LoadError'
import { TaskList } from './TaskList'

const SKILLS_STUDIO_URL = 'https://app.joinhandshake.com/learn'

export function ProjectPage({ projectId }: { projectId: string }) {
  const { projects: list } = usePrototype().state

  if (list.status === 'loading') {
    return (
      <ProjectFrame name="Project" aside={<AlertsPanel />}>
        <p role="status">Loading this project…</p>
      </ProjectFrame>
    )
  }
  if (list.status === 'error') {
    return (
      <ProjectFrame name="Project" aside={<AlertsPanel />}>
        <LoadError />
      </ProjectFrame>
    )
  }

  const project = list.projects.find(({ id }) => id === projectId)
  if (!project) return <ProjectNotFound />

  return (
    <ProjectFrame name={project.name} aside={<AlertsPanel />}>
      <ProjectIntro project={project} />
      <section aria-labelledby="available-tasks">
        <h2 id="available-tasks">Available tasks</h2>
        {project.availability.kind === 'open' ? (
          <OpenTasks project={project} now={list.checkedAt} />
        ) : (
          <NoTasks project={project} projects={list.projects} now={list.checkedAt} />
        )}
      </section>
    </ProjectFrame>
  )
}

type ProjectFrameProps = { name: string; aside?: ReactNode; children: ReactNode }

export function ProjectFrame({ name, aside, children }: ProjectFrameProps) {
  return (
    <>
      <title>{`${name} · Task availability concept`}</title>
      <Page.Header>
        <Link className="back" to={{ page: 'projects' }}>
          <span aria-hidden="true">←</span> Projects
        </Link>
      </Page.Header>
      <Page.Main>
        <div className="content content--project">
          <h1 tabIndex={-1}>{name}</h1>
          {children}
        </div>
        {aside}
      </Page.Main>
    </>
  )
}

export function ProjectIntro({ project }: { project: Project }) {
  return (
    <div className="intro">
      <p>{project.summary}</p>
      <p className="card__terms">{project.terms}</p>
    </div>
  )
}

export function ProjectNotFound() {
  return (
    <ProjectFrame name="Project not found">
      <p>
        No project has this address. <Link to={{ page: 'projects' }}>See your projects</Link>
      </p>
    </ProjectFrame>
  )
}

function OpenTasks({ project, now }: { project: Project; now: Date }) {
  const { title, reason } = describeAvailability(project.availability, now)
  return (
    <>
      <p role="status">{title}. {reason}</p>
      <TaskList tasks={project.tasks} />
      <p className="rail__note">Claiming a task is outside this prototype.</p>
      <AlertSwitch project={project} />
    </>
  )
}

type NoTasksProps = { project: Project; projects: Project[]; now: Date }

/** The empty state: why there's nothing here, what to do now, and the alert. */
function NoTasks({ project, projects, now }: NoTasksProps) {
  const { title, reason } = describeAvailability(project.availability, now)
  const alternatives = findOpenAlternatives(projects, project.id)

  return (
    <div className="panel">
      <h3>{title}</h3>
      <p role="status">{reason}</p>

      <AlertSwitch project={project} />
      <p className="panel__help">
        You’ll get one message when there’s a task you can claim, so you don’t need to keep
        checking this page.
      </p>

      <h4>What you can do meanwhile</h4>
      <ul className="meanwhile">
        {alternatives.map((other) => (
          <li key={other.id}>
            <Link to={{ page: 'project', projectId: other.id }}>Work on {other.name}</Link>
            <OpenCount project={other} />
          </li>
        ))}
        {alternatives.length === 0 ? (
          <li>None of your other projects has a task you can claim right now either.</li>
        ) : null}
        <li>
          <a href={SKILLS_STUDIO_URL} target="_blank" rel="noreferrer">
            Build a project in AI Skills Studio
          </a>{' '}
          (opens Handshake in a new tab)
        </li>
      </ul>
    </div>
  )
}

function OpenCount({ project }: { project: Project }) {
  if (project.availability.kind !== 'open') return null
  return <>: {countTasks(project.availability.openTasks)} open now</>
}
