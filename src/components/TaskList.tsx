import type { Task } from '../../shared/api'

export function TaskList({ tasks }: { tasks: Task[] }) {
  return (
    <ul className="tasks">
      {tasks.map(({ id, title, minutes }) => (
        <li key={id}>
          <span>{title}</span>
          <span className="tasks__time">{minutes}&nbsp;min</span>
        </li>
      ))}
    </ul>
  )
}
