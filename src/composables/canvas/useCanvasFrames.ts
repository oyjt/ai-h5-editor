import { computed, ref, onBeforeUnmount, type Ref } from 'vue'
import { useEditorStore } from '@/stores/editor'

export function useCanvasFrames(spaceDown: Ref<boolean>, marqueeOn: Ref<boolean>) {
  const editorStore = useEditorStore()
  const FRAME_GAP = 120
  const scale = computed(() => editorStore.canvasZoom / 100)
  const frameSize = computed(() => (editorStore.deviceMode === 'tablet' ? { w: 462, h: 810 } : { w: 390, h: 844 }))
  const dragPos = ref<{ index: number; x: number; y: number } | null>(null)
  const guides = ref<{ axis: 'x' | 'y'; pos: number }[]>([])
  const frames = computed(() => {
    const { w } = frameSize.value
    let right = -FRAME_GAP
    return editorStore.pages.map((page, index) => {
      const saved = page.canvasPos
      let x = saved ? saved.x : right + FRAME_GAP
      let y = saved ? saved.y : 0
      if (dragPos.value?.index === index) {
        x = dragPos.value.x
        y = dragPos.value.y
      }
      right = Math.max(right, x + w)
      return { page, index, x, y, active: index === editorStore.currentPageIndex }
    })
  })
  const SNAP = 8
  let frameDrag: { index: number; px: number; py: number; ox: number; oy: number; moved: boolean } | null = null
  let suppressClick = false

  function startFrameDrag(e: PointerEvent, index: number) {
    if (e.button !== 0 || spaceDown.value || marqueeOn.value) return
    const f = frames.value[index]
    frameDrag = { index, px: e.clientX, py: e.clientY, ox: f.x, oy: f.y, moved: false }
    window.addEventListener('pointermove', onFrameMove)
    window.addEventListener('pointerup', endFrameDrag)
    window.addEventListener('pointercancel', cancelFrameDrag)
  }
  function snapAxis(value: number, size: number, others: number[][], threshold: number) {
    // value 为画框起点；候选线取其起点、中点、终点
    let best: { delta: number; line: number } | null = null
    for (const probe of [0, size / 2, size]) {
      for (const [a, b, c] of others) {
        for (const line of [a, b, c]) {
          const delta = line - (value + probe)
          if (Math.abs(delta) <= threshold && (!best || Math.abs(delta) < Math.abs(best.delta))) best = { delta, line }
        }
      }
    }
    return best
  }
  function onFrameMove(e: PointerEvent) {
    if (!frameDrag) return
    const dx = (e.clientX - frameDrag.px) / scale.value
    const dy = (e.clientY - frameDrag.py) / scale.value
    if (!frameDrag.moved && Math.abs(dx) + Math.abs(dy) < 4 / scale.value) return
    frameDrag.moved = true
    let x = frameDrag.ox + dx
    let y = frameDrag.oy + dy
    const { w, h } = frameSize.value
    const others = frames.value.filter((f) => f.index !== frameDrag!.index)
    const threshold = SNAP / scale.value
    const sx = snapAxis(
      x,
      w,
      others.map((f) => [f.x, f.x + w / 2, f.x + w]),
      threshold,
    )
    const sy = snapAxis(
      y,
      h,
      others.map((f) => [f.y, f.y + h / 2, f.y + h]),
      threshold,
    )
    const next: { axis: 'x' | 'y'; pos: number }[] = []
    if (sx) {
      x += sx.delta
      next.push({ axis: 'x', pos: sx.line })
    }
    if (sy) {
      y += sy.delta
      next.push({ axis: 'y', pos: sy.line })
    }
    guides.value = next
    dragPos.value = { index: frameDrag.index, x, y }
  }
  function endFrameDrag() {
    releaseListeners()
    const drag = frameDrag
    frameDrag = null
    guides.value = []
    if (drag?.moved && dragPos.value) {
      editorStore.setPagePosition(drag.index, dragPos.value.x, dragPos.value.y)
      editorStore.savePage()
      suppressClick = true
      setTimeout(() => {
        suppressClick = false
      }, 0)
    }
    dragPos.value = null
  }
  function activateFrame(index: number) {
    if (suppressClick) return
    editorStore.switchPage(index)
  }

  function releaseListeners() {
    window.removeEventListener('pointermove', onFrameMove)
    window.removeEventListener('pointerup', endFrameDrag)
    window.removeEventListener('pointercancel', cancelFrameDrag)
  }
  function cancelFrameDrag() {
    releaseListeners()
    frameDrag = null
    guides.value = []
    dragPos.value = null
  }
  onBeforeUnmount(cancelFrameDrag)

  return { scale, frames, frameSize, guides, startFrameDrag, activateFrame }
}
