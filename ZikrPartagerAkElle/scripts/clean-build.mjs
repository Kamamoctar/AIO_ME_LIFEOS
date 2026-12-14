import { rm } from 'node:fs/promises'
import { resolve, sep } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const target = resolve(root, 'dist')
if (!target.startsWith(`${root}${sep}`) || target === root) {
  throw new Error('Chemin de build non sûr.')
}
await rm(target, { recursive: true, force: true })
