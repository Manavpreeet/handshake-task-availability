import type { ComponentProps, MouseEvent } from 'react'
import { usePrototype } from '../state/prototype-context'
import { hrefFor, pushUrl, type Route } from '../state/router'

type LinkProps = Omit<ComponentProps<'a'>, 'href' | 'onClick'> & { to: Route }

/** A real link, so opening in a new tab and copying the address both work. */
export function Link({ to, ...props }: LinkProps) {
  const { view } = usePrototype().state
  const href = hrefFor(to, view)

  function handleClick(event: MouseEvent) {
    const opensElsewhere =
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0
    if (opensElsewhere) return
    event.preventDefault()
    pushUrl(href)
  }

  return <a {...props} href={href} onClick={handleClick} />
}
