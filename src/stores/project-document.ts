import { computed, ref } from 'vue'
import { activeProjectId, activateProject, DEFAULT_ID, readProject, writeProject } from '@/utils/project-storage'
import { createEmptyPageSchema } from '@/utils/schema-generator'
import type { PageSchema } from '@/types/schema'

/** 只由 editor Pinia 实例持有。页面数组是唯一可写文档，当前页始终按索引派生。 */
export function useProjectDocument() {
  const projectId = ref(DEFAULT_ID)
  const pages = ref<PageSchema[]>([createEmptyPageSchema()])
  const currentPageIndex = ref(0)
  const currentPage = computed(() => pages.value[currentPageIndex.value])
  const publishedAt = ref<number>()
  const revision = ref(0)
  const saveState = ref<'saved' | 'pending' | 'failed' | 'unreadable'>('saved')

  function markDirty() {
    if (saveState.value === 'unreadable') return
    saveState.value = 'pending'
    revision.value++
  }

  function savePage() {
    if (saveState.value === 'unreadable') return false
    try {
      writeProject(projectId.value, {
        version: 1,
        currentPageIndex: currentPageIndex.value,
        pages: pages.value,
        publishedAt: publishedAt.value,
        updatedAt: Date.now(),
      })
      saveState.value = 'saved'
      return true
    } catch (error) {
      saveState.value = 'failed'
      console.error('保存页面失败:', error)
      return false
    }
  }

  function restore(id?: string) {
    try {
      const target = id ?? activeProjectId()
      const project = readProject(target)
      if (!project || project.trashed) {
        if (!id && (target !== DEFAULT_ID || project?.trashed)) saveState.value = 'unreadable'
        return false
      }
      if (id) activateProject(target)
      projectId.value = target
      publishedAt.value = project.publishedAt
      pages.value = project.pages
      currentPageIndex.value = project.currentPageIndex
      saveState.value = 'saved'
      return true
    } catch (error) {
      // 直接启动时禁止用示例页回写损坏的本地数据。切换失败则保留原文档。
      if (!id) saveState.value = 'unreadable'
      console.error('加载页面失败:', error)
      return false
    }
  }
  return {
    projectId,
    pages,
    currentPageIndex,
    currentPage,
    publishedAt,
    revision,
    saveState,
    markDirty,
    savePage,
    restore,
  }
}
