const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export type Formatter = {
  date(iso: string): string
  dateTime(iso: string): string
  time(iso: string): string
  relative(iso: string, now: Date): string
}

/** Leave both arguments out to use the visitor's own language and time zone. */
export function createFormatter(locale?: string, timeZone?: string): Formatter {
  const date = new Intl.DateTimeFormat(locale, {
    weekday: 'short', month: 'short', day: 'numeric', timeZone,
  })
  const dateTime = new Intl.DateTimeFormat(locale, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZone,
  })
  const time = new Intl.DateTimeFormat(locale, {
    hour: 'numeric', minute: '2-digit', timeZone,
  })
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })

  return {
    date: (iso) => date.format(new Date(iso)),
    dateTime: (iso) => dateTime.format(new Date(iso)),
    time: (iso) => time.format(new Date(iso)),
    relative(iso, now) {
      const diff = Date.parse(iso) - now.getTime()
      const size = Math.abs(diff)
      if (size >= DAY) return relative.format(Math.round(diff / DAY), 'day')
      if (size >= HOUR) return relative.format(Math.round(diff / HOUR), 'hour')
      return relative.format(Math.round(diff / MINUTE), 'minute')
    },
  }
}

export const formatter = createFormatter()

export function countTasks(count: number): string {
  return count === 1 ? '1 task' : `${count} tasks`
}
