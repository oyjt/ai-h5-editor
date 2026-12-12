import type { PageSchema } from '@/types/schema'
import { validatePageSchema } from './schema-generator'

const PROJECT_KEY = 'h5-editor-project'
const PAGE_KEY = 'h5-editor-page'
const ACTIVE_KEY = 'h5-editor-active'
export const DEFAULT_ID = 'default'

export interface StoredProject {
  version: 1
  currentPageIndex: number
  pages: PageSchema[]
  updatedAt?: number
  publishedAt?: number
  trashed?: boolean
}

function key(id: string) {
  return id === DEFAULT_ID ? PROJECT_KEY : `${PROJECT_KEY}:${id}`
}

export function activeProjectId() {
  return localStorage.getItem(ACTIVE_KEY) || DEFAULT_ID
}

export function activateProject(id: string) {
  localStorage.setItem(ACTIVE_KEY, id)
}

export function parseProject(value: unknown): StoredProject {
  const project = value as Partial<StoredProject> | null
  const pages = project?.pages
  if (
    (project?.version != null && project.version !== 1) ||
    !Array.isArray(pages) ||
    !pages.length ||
    !pages.every((page) => page && validatePageSchema(page).valid)
  ) {
    throw new Error('无效的项目数据')
  }
  const index = project?.currentPageIndex ?? 0
  return {
    version: 1,
    pages,
    currentPageIndex: Number.isInteger(index) ? Math.max(0, Math.min(index, pages.length - 1)) : 0,
    updatedAt: project?.updatedAt,
    publishedAt: project?.publishedAt,
    trashed: project?.trashed,
  }
}

export function readProject(id: string) {
  const project = localStorage.getItem(key(id))
  if (project !== null) return parseProject(JSON.parse(project))
  if (id !== DEFAULT_ID) return null
  const legacy = localStorage.getItem(PAGE_KEY)
  return legacy === null ? null : parseProject({ pages: [JSON.parse(legacy)] })
}

export function writeProject(id: string, project: StoredProject) {
  localStorage.setItem(key(id), JSON.stringify(project))
  // 旧版单页仅作迁移入口，新项目不再重复写一份当前页。
}

export function listProjects() {
  const ids = [DEFAULT_ID]
  for (let i = 0; i < localStorage.length; i++) {
    const name = localStorage.key(i)
    if (name?.startsWith(PROJECT_KEY + ':')) ids.push(name.slice(PROJECT_KEY.length + 1))
  }
  return ids
    .flatMap((id) => {
      try {
        const project = readProject(id)
        if (!project) return []
        const first = project.pages[0]
        return [
          {
            id,
            name: first.name,
            pages: project.pages.length,
            trashed: !!project.trashed,
            status: project.publishedAt ? '已发布' : '草稿',
            updated: project.updatedAt ?? first.meta?.updateTime ?? 0,
            cover: String(first.components.find((c) => !c.hidden && c.type === 'image')?.props.src ?? ''),
          },
        ]
      } catch (error) {
        console.warn('跳过无法读取的作品', id, error)
        return []
      }
    })
    .sort((a, b) => b.updated - a.updated)
}
