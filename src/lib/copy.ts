import type { Availability } from '../../shared/availability'
import { countTasks, formatter as defaultFormatter, type Formatter } from './format'

export type AvailabilityCopy = {
  /** Two to four words for the badge. */
  badge: string
  /** One or two sentences for the card. */
  summary: string
  /** Heading and explanation for the project page's empty state. */
  title: string
  reason: string
}

/** All the words for one availability state, so card and page always agree. */
export function describeAvailability(
  availability: Availability,
  now: Date,
  format: Formatter = defaultFormatter,
): AvailabilityCopy {
  switch (availability.kind) {
    case 'open': {
      const { openTasks, claimable } = availability
      const summary =
        claimable < openTasks
          ? `You can claim ${claimable} more this week.`
          : 'You can claim any of them.'
      return {
        badge: `${countTasks(openTasks)} open`,
        summary,
        title: `${countTasks(openTasks)} open now`,
        reason: summary,
      }
    }

    case 'empty': {
      const { lastBatchAt } = availability
      const lastBatch = lastBatchAt
        ? `The last batch came ${format.relative(lastBatchAt, now)}, on ${format.date(lastBatchAt)}.`
        : 'This project hasn’t had a batch yet.'
      return {
        badge: 'No tasks right now',
        summary: `Every task has been claimed. ${lastBatch}`,
        title: 'No tasks to claim right now',
        reason: `Other people have claimed every task in this project. New tasks arrive in batches, and there’s no date for the next one. ${lastBatch}`,
      }
    }

    case 'paused': {
      const { reason, resumesAt } = availability
      const back = resumesAt
        ? `Expected back ${format.date(resumesAt)}.`
        : 'There’s no return date yet.'
      return {
        badge: 'Paused',
        summary: `${reason} ${back}`,
        title: 'This project is paused',
        reason: `${reason} Nobody can claim tasks until the project is back. ${back}`,
      }
    }

    case 'limit': {
      const { cap, used, resetsAt, openTasks } = availability
      const usage = `You’ve done ${used} of ${cap} tasks this week.`
      const reset = `${format.dateTime(resetsAt)} (${format.relative(resetsAt, now)})`
      const others = openTasks
        ? ` ${countTasks(openTasks)} ${openTasks === 1 ? 'is' : 'are'} open now, but other people may claim ${openTasks === 1 ? 'it' : 'them'} before then.`
        : ''
      return {
        badge: 'Weekly limit reached',
        summary: `${usage} Your limit resets ${reset}.`,
        title: 'You’ve reached your weekly limit',
        reason: `${usage} Your limit resets ${reset}.${others}`,
      }
    }

    case 'unknown':
      return {
        badge: 'Can’t check tasks',
        summary: 'The task count didn’t load, so there may be no tasks to claim.',
        title: 'The task count didn’t load',
        reason: 'This project may or may not have tasks right now. Check again in a few minutes.',
      }
  }
}
