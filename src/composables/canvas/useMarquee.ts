import { computed, ref, type Ref } from 'vue'
import { useUiStore } from '@/stores/ui'
import { useEditorStore } from '@/stores/editor'

export function useMarquee(shellRef: Ref<HTMLElement | null>) {
  const editorStore = useEditorStore()
  const ui = useUiStore()
  const marqueeOn = ref(false)
  const marquee = ref<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const marqueeBox = computed(() => {
    const m = marquee.value
    if (!m) return null
    return {
      left: `${Math.min(m.x0, m.x1)}px`,
      top: `${Math.min(m.y0, m.y1)}px`,
      width: `${Math.abs(m.x1 - m.x0)}px`,
      height: `${Math.abs(m.y1 - m.y0)}px`,
    }
  })
  function localPoint(e: PointerEvent) {
    const rect = shellRef.value!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  function onMarqueeDown(e: PointerEvent) {
    const p = localPoint(e)
    marquee.value = { x0: p.x, y0: p.y, x1: p.x, y1: p.y }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function onMarqueeMove(e: PointerEvent) {
    if (!marquee.value) return
    const p = localPoint(e)
    marquee.value = { ...marquee.value, x1: p.x, y1: p.y }
  }
  function onMarqueeUp() {
    const m = marquee.value
    marquee.value = null
    if (!m || !shellRef.value) return
    const origin = shellRef.value.getBoundingClientRect()
    const left = origin.left + Math.min(m.x0, m.x1)
    const right = origin.left + Math.max(m.x0, m.x1)
    const top = origin.top + Math.min(m.y0, m.y1)
    const bottom = origin.top + Math.max(m.y0, m.y1)
    const ids = editorStore.currentPage.components
      .filter((item) => {
        if (item.hidden || item.locked) return false
        const el = shellRef.value!.querySelector(`.frame.active [data-component-id="${CSS.escape(item.id)}"]`)
        if (!el) return false
        const r = el.getBoundingClientRect()
        return r.left < right && r.right > left && r.top < bottom && r.bottom > top
      })
      .map((item) => item.id)
    editorStore.setAgentSelection(ids)
    if (ids.length) ui.openPanel('ai')
    marqueeOn.value = false
  }
  function toggleMarquee() {
    marqueeOn.value = !marqueeOn.value
    if (!marqueeOn.value) marquee.value = null
  }

  return { marqueeOn, marqueeBox, onMarqueeDown, onMarqueeMove, onMarqueeUp, toggleMarquee }
}
