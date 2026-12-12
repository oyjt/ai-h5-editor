import { computed, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { nanoid } from 'nanoid'
import { useEditorStore } from '@/stores/editor'
import { useSettingsStore } from '@/stores/settings'
import { createEmptyPageSchema } from '@/utils/schema-generator'
import { listProjects, readProject, writeProject } from '@/utils/project-storage'
import { resolveImagesInString } from '@/design/images'

type Summary = ReturnType<typeof listProjects>[number]

/** 目录只保存摘要，编辑时再按 id 读取对应文档。 */
export function useProjects() {
  const router = useRouter()
  const editor = useEditorStore()
  const settings = useSettingsStore()
  const entries = shallowRef<Summary[]>([])
  const projects = computed(() =>
    entries.value.map((item) => ({
      ...item,
      cover: resolveImagesInString(item.cover, settings.imageSource),
      date: item.updated
        ? new Date(item.updated).toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          })
        : '暂无记录',
    })),
  )
  const visibleProjects = computed(() => projects.value.filter((item) => !item.trashed))

  function refresh() {
    try {
      entries.value = listProjects()
    } catch {
      ElMessage.error('无法读取本机作品，请检查浏览器存储权限')
    }
  }
  refresh()
  watch(
    () => editor.saveState,
    (state) => {
      if (state === 'saved') refresh()
    },
  )

  function canSwitch() {
    return editor.saveState === 'saved' || editor.saveState === 'unreadable' || editor.savePage()
  }

  function openProject(id: string) {
    if (!canSwitch()) return ElMessage.error('当前作品未保存，暂时无法切换')
    if (id !== editor.projectId && !editor.loadPage(id)) return ElMessage.error('无法打开作品')
    void router.push('/')
  }

  function newDocument(name: string) {
    const id = nanoid()
    writeProject(id, { version: 1, pages: [createEmptyPageSchema(name)], currentPageIndex: 0, updatedAt: Date.now() })
    return id
  }

  async function createProject() {
    const result = await ElMessageBox.prompt('作品名称', '新建空白作品', {
      inputPlaceholder: '请输入作品名称',
      inputPattern: /^.{1,50}$/,
      inputValidator: (value) => !!value?.trim(),
      inputErrorMessage: '请输入 1 至 50 个字符',
      confirmButtonText: '创建并编辑',
      cancelButtonText: '取消',
    }).catch(() => null)
    if (!result) return
    if (!canSwitch()) return ElMessage.error('当前作品未保存，请检查存储空间')
    try {
      openProject(newDocument(result.value.trim()))
    } catch {
      ElMessage.error('创建失败，请检查存储空间')
    }
  }

  function duplicateProject(id: string) {
    try {
      const doc = readProject(id)
      if (!doc) throw new Error()
      const first = doc.pages[0]
      first.name += ' 副本'
      if (first.meta) first.meta.title = first.name
      writeProject(nanoid(), { ...doc, publishedAt: undefined, updatedAt: Date.now() })
      refresh()
      ElMessage.success('作品已复制')
    } catch {
      ElMessage.error('复制失败，请检查作品及本机存储空间')
    }
  }

  async function toggleTrash(item: Summary) {
    if (!item.trashed) {
      const confirmed = await ElMessageBox.confirm(`将“${item.name}”移入回收站？`, '删除作品', {
        confirmButtonText: '移入回收站',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger',
      }).catch(() => false)
      if (!confirmed) return
    }
    try {
      if (editor.projectId === item.id && !item.trashed) {
        if (!canSwitch()) throw new Error()
        const next = visibleProjects.value.find((other) => other.id !== item.id)
        if (!editor.loadPage(next?.id ?? newDocument('未命名作品'))) throw new Error()
      }
      const doc = readProject(item.id)
      if (!doc) throw new Error()
      writeProject(item.id, { ...doc, trashed: !item.trashed, updatedAt: Date.now() })
      refresh()
      ElMessage.success(item.trashed ? '作品已恢复' : '已移入回收站')
    } catch {
      ElMessage.error('无法更新作品，请检查本机存储空间')
    }
  }

  return { projects, visibleProjects, openProject, createProject, duplicateProject, toggleTrash }
}
