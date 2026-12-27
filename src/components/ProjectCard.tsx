import type { ReactNode } from 'react'
import type { Project } from '../../shared/api'
import { describeAvailability } from '../lib/copy'
import { AlertSwitch } from './AlertSwitch'
import { AvailabilityBadge } from './AvailabilityBadge'
import { Link } from './Link'

export function ProjectCard({ project, now }: { project: Project; now: Date }) {
  const { availability } = project
  const { badge, summary } = describeAvailability(availability, now)

  return (
    <CardFrame
      project={project}
      badge={<AvailabilityBadge kind={availability.kind} label={badge} />}
    >
      <p className="card__availability">{summary}</p>
      <div className="card__actions">
        {availability.kind === 'open' ? (
          <StartTaskLink project={project} />
        ) : (
          <>
            <ViewProjectLink project={project} />
            <AlertSwitch project={project} />
          </>
        )}
      </div>
    </CardFrame>
  )
}

type CardFrameProps = { project: Project; badge?: ReactNode; children: ReactNode }

export function CardFrame({ project, badge, children }: CardFrameProps) {
  return (
    <li className="card">
      <div className="card__heading">
        <h3>{project.name}</h3>
        {badge}
      </div>
      <p className="card__terms">{project.terms}</p>
      <p className="card__summary">{project.summary}</p>
      {children}
    </li>
  )
}

export function StartTaskLink({ project }: { project: Project }) {
  return (
    <Link
      className="button button--primary"
      to={{ page: 'project', projectId: project.id }}
      aria-label={`Start task: ${project.name}`}
    >
      Start task
    </Link>
  )
}

export function ViewProjectLink({ project }: { project: Project }) {
  return (
    <Link
      className="button"
      to={{ page: 'project', projectId: project.id }}
      aria-label={`View project: ${project.name}`}
    >
      View project
    </Link>
  )
}
