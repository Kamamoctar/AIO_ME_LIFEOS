import { differenceInSeconds, format, formatDistanceToNowStrict } from 'date-fns'
import { fr } from 'date-fns/locale'

export function formatLongDate(date: Date) {
  return format(date, 'EEEE d MMMM', { locale: fr })
}

export function formatShortDate(date: Date) {
  return format(date, 'd MMM yyyy', { locale: fr })
}

export function timeLeft(end: Date, now: Date) {
  const seconds = Math.max(differenceInSeconds(end, now), 0)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  if (hours > 0) return `${hours} h ${String(minutes).padStart(2, '0')}`
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function relativeTime(date: Date) {
  return formatDistanceToNowStrict(date, { addSuffix: true, locale: fr })
}

export function durationLabel(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes ? `${minutes} min ${seconds.toString().padStart(2, '0')} s` : `${seconds} s`
}

export function percent(value: number, target: number | null) {
  if (!target) return 0
  return Math.min((value / target) * 100, 100)
}
