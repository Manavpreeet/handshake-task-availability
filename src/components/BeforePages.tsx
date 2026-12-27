import { usePrototype } from '../state/prototype-context'
import { Page } from './AppShell'
import { LoadError } from './LoadError'
import { CardFrame, StartTaskLink, ViewProjectLink } from './ProjectCard'
import { ProjectFrame, ProjectIntro, ProjectNotFound } from './ProjectPage'
import { TaskList } from './TaskList'

/**
 * A simplified recreation of the problem, for comparison: Start task always
 * looks ready, and an empty task list explains nothing.
 */
export function BeforeProjectsPage() {
  const { projects: list } = usePrototype().state
  return (
    <>
      <title>Before · Task availability concept</title>
      <Page.Header>
        <h1 tabIndex={-1}>Projects</h1>
      </Page.Header>
      <Page.Main>
        <section className="content" aria-labelledby="your-projects">
          <h2 id="your-projects">Your projects</h2>
          {list.status === 'error' ? <LoadError /> : null}
          {list.status === 'ready' ? (
            <ul className="cards">
              {list.projects.map((project) => (
                <CardFrame key={project.id} project={project}>
                  <div className="card__actions">
                    <StartTaskLink project={project} />
                    <ViewProjectLink project={project} />
                  </div>
                </CardFrame>
              ))}
            </ul>
          ) : null}
        </section>
      </Page.Main>
    </>
  )
}

export function BeforeProjectPage({ projectId }: { projectId: string }) {
  const { projects: list } = usePrototype().state
  if (list.status === 'loading') return <ProjectFrame name="Project">Loading…</ProjectFrame>
  if (list.status === 'error') return <ProjectFrame name="Project"><LoadError /></ProjectFrame>

  const project = list.projects.find(({ id }) => id === projectId)
  if (!project) return <ProjectNotFound />

  return (
    <ProjectFrame name={project.name}>
      <ProjectIntro project={project} />
      <section aria-labelledby="available-tasks">
        <h2 id="available-tasks">Available tasks</h2>
        {project.tasks.length > 0 ? (
          <TaskList tasks={project.tasks} />
        ) : (
          <p className="blank-list">0 tasks</p>
        )}
      </section>
    </ProjectFrame>
  )
}
