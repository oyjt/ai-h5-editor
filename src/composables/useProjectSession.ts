import { watch } from 'vue'
import { useDebounceFn, useEventListener } from '@vueuse/core'
import { useRoute } from 'vue-router'
import { useEditorStore } from '@/stores/editor'
import { createMarketingDemoPage } from '@/config/demo-page'

/** 在路由视图创建前恢复一次，跨页面共享同一份编辑记录。 */
export function useProjectSession() {
  const editor = useEditorStore()
  const route = useRoute()
  let ready = false
  const flush = () => {
    if (editor.saveState === 'pending') editor.savePage()
  }
  const schedule = useDebounceFn(flush, 700, { maxWait: 3000 })

  watch(
    () => route.name,
    (name) => {
      if (ready) return flush()
      if (!name || name === 'preview') return
      if (!editor.loadPage() && editor.saveState !== 'unreadable') {
        editor.setCurrentPage(createMarketingDemoPage())
        editor.savePage()
      }
      ready = true
      const first = editor.currentPage.components[0]
      if (name === 'editor' && first && !first.locked && !first.hidden) editor.selectComponent(first.id)
    },
    { immediate: true, flush: 'sync' },
  )

  watch(
    () => editor.revision,
    () => {
      if (editor.saveState === 'pending') schedule()
    },
  )
  useEventListener(window, 'pagehide', flush)
  useEventListener(document, 'visibilitychange', () => {
    if (document.hidden) flush()
  })
}
