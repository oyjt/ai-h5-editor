import { ref, watch } from 'vue'
import type { PageSchema } from '@/types/schema'
import { createPageLink, createPageQr } from '@/utils/page-link'

export function usePageLink(source: () => PageSchema | null) {
  const url = ref('')
  const qr = ref('')
  const note = ref('')
  watch(
    source,
    async (page, _, onCleanup) => {
      let stale = false
      onCleanup(() => {
        stale = true
      })
      url.value = qr.value = ''
      if (!page) return
      note.value = '正在生成预览链接…'
      try {
        const link = await createPageLink(page)
        const image = await createPageQr(link)
        if (stale) return
        url.value = link
        qr.value = image
        note.value = image
          ? '链接包含当前页面快照，请确保手机能访问该站点。'
          : '页面超出二维码容量，请复制链接或在新窗口打开。'
      } catch (error) {
        if (!stale) note.value = error instanceof Error ? error.message : '生成预览链接失败'
      }
    },
    { immediate: true, deep: true },
  )
  return { url, qr, note }
}
