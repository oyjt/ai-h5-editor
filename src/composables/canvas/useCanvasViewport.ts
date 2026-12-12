import { computed, nextTick, onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { useEventListener, useResizeObserver } from '@vueuse/core'
import type { useCanvasFrames } from './useCanvasFrames'
import { useEditorStore } from '@/stores/editor'

export function useCanvasViewport(
  shellRef: Ref<HTMLElement | null>,
  layout: ReturnType<typeof useCanvasFrames>,
  spaceDown: Ref<boolean>,
  marqueeOn: Ref<boolean>,
) {
  const editorStore = useEditorStore()
  const MIN_ZOOM = 10
  const MAX_ZOOM = 400
  const RULER = 24

  const viewport = ref({ w: 1000, h: 700 })
  const pan = ref({ x: 0, y: 0 })
  const animating = ref(false)

  const panning = ref(false)
  let autoFit = true
  let animTimer: ReturnType<typeof setTimeout> | undefined

  const { frames, frameSize, scale } = layout
  const worldStyle = computed(() => ({
    transform: `translate(${pan.value.x}px, ${pan.value.y}px) scale(${scale.value})`,
  }))
  const toolsStyle = computed(() => ({ transform: `scale(${1 / scale.value})` }))

  function setPan(x: number, y: number, animate = false) {
    pan.value = { x, y }
    if (animate) {
      animating.value = true
      clearTimeout(animTimer)
      animTimer = setTimeout(() => {
        animating.value = false
      }, 260)
    }
  }
  function applyZoom(percent: number) {
    editorStore.setCanvasZoom(percent)
  }
  /** 以屏幕点 (cx, cy)（相对画布容器）为中心缩放，保持该点下的内容不动 */
  function zoomAround(cx: number, cy: number, nextPercent: number, animate = false) {
    autoFit = false
    const prev = scale.value
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(nextPercent)))
    const next = clamped / 100
    if (next === prev) return
    const wx = (cx - pan.value.x) / prev
    const wy = (cy - pan.value.y) / prev
    applyZoom(clamped)
    setPan(cx - wx * next, cy - wy * next, animate)
  }
  function centerOnRect(x: number, y: number, w: number, h: number, percent?: number, animate = true) {
    const target = (percent ?? editorStore.canvasZoom) / 100
    const { x: cx, y: cy } = center.value
    if (percent !== undefined) applyZoom(percent)
    setPan(cx - (x + w / 2) * target, cy - (y + h / 2) * target, animate)
  }
  function centerOnPage(index = editorStore.currentPageIndex, animate = true) {
    const f = frames.value[index]
    if (f) centerOnRect(f.x, f.y, frameSize.value.w, frameSize.value.h, undefined, animate)
  }
  function fit(all: boolean, animate = true) {
    autoFit = !all
    const list = frames.value.filter((f) => all || f.active)
    if (!list.length) return
    const { w, h } = frameSize.value
    const minX = Math.min(...list.map((f) => f.x))
    const minY = Math.min(...list.map((f) => f.y))
    const maxX = Math.max(...list.map((f) => f.x + w))
    const maxY = Math.max(...list.map((f) => f.y + h))
    const area = { w: viewport.value.w - RULER - 144, h: viewport.value.h - RULER - 120 }
    const percent = Math.max(
      MIN_ZOOM,
      Math.min(100, Math.floor(Math.min(area.w / (maxX - minX), area.h / (maxY - minY)) * 100)),
    )
    centerOnRect(minX, minY, maxX - minX, maxY - minY, percent, animate)
  }

  // 标尺占据左上边缘，下方为悬浮工具预留空间。
  const center = computed(() => ({
    x: (viewport.value.w + RULER) / 2,
    y: (viewport.value.h + RULER - 24) / 2,
  }))
  function fitAll() {
    fit(true)
  }
  function zoomBy(step: number) {
    zoomAround(center.value.x, center.value.y, editorStore.canvasZoom + step, true)
  }
  function resetTo100() {
    autoFit = false
    applyZoom(100)
    centerOnPage()
  }

  watch([() => editorStore.currentPageIndex, () => editorStore.currentPage.id], () => centerOnPage())
  watch(
    () => editorStore.deviceMode,
    () => (autoFit ? fit(false) : centerOnPage()),
  )
  function arrange() {
    editorStore.arrangePages()
    void nextTick(fitAll)
  }

  function canScrollInside(target: EventTarget | null, dy: number) {
    const el = (target as HTMLElement | null)?.closest?.('.page-content') as HTMLElement | null
    if (!el) return false
    if (dy < 0) return el.scrollTop > 0
    return el.scrollTop + el.clientHeight < el.scrollHeight - 1
  }
  function onWheel(e: WheelEvent) {
    const rect = shellRef.value!.getBoundingClientRect()
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      const factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0025))
      zoomAround(e.clientX - rect.left, e.clientY - rect.top, editorStore.canvasZoom * factor)
      return
    }
    // 编辑页自身还能滚动时，让页面内容先滚
    if (e.deltaX === 0 && canScrollInside(e.target, e.deltaY)) return
    e.preventDefault()
    autoFit = false
    setPan(pan.value.x - e.deltaX, pan.value.y - e.deltaY)
  }

  let panStart: { px: number; py: number; x: number; y: number; moved: boolean; onBackground: boolean } | null = null
  function onPointerDown(e: PointerEvent) {
    if (marqueeOn.value) return
    const target = e.target as HTMLElement
    const onBackground = !target.closest('.frame, .frame-tools, .canvas-controls, .marquee-toggle')
    const hand = spaceDown.value || e.button === 1
    if (!hand && !onBackground) return
    if (e.button !== 0 && e.button !== 1) return
    e.preventDefault()
    panStart = { px: e.clientX, py: e.clientY, x: pan.value.x, y: pan.value.y, moved: false, onBackground }
    panning.value = true
    shellRef.value!.setPointerCapture(e.pointerId)
  }
  function onPointerMove(e: PointerEvent) {
    if (!panStart) return
    const dx = e.clientX - panStart.px
    const dy = e.clientY - panStart.py
    if (Math.abs(dx) + Math.abs(dy) > 3) panStart.moved = true
    autoFit = false
    setPan(panStart.x + dx, panStart.y + dy)
  }
  function onPointerUp(e: PointerEvent) {
    if (!panStart) return
    if (!panStart.moved && panStart.onBackground) editorStore.clearSelection()
    panStart = null
    panning.value = false
    shellRef.value?.releasePointerCapture(e.pointerId)
  }

  useEventListener(shellRef, 'wheel', onWheel, { passive: false })
  useResizeObserver(shellRef, ([entry]) => {
    const { width: w, height: h } = entry.contentRect
    if (!w || !h) return
    const prev = viewport.value
    viewport.value = { w, h }
    if (autoFit) fit(false, false)
    else setPan(pan.value.x + (w - prev.w) / 2, pan.value.y + (h - prev.h) / 2)
  })
  onBeforeUnmount(() => clearTimeout(animTimer))

  // 标尺：刻度间距随缩放自适应，标签是世界坐标（第一页左上角为原点）
  function niceStep(minWorld: number) {
    const pow = 10 ** Math.floor(Math.log10(minWorld))
    for (const m of [1, 2, 5, 10]) if (pow * m >= minWorld) return pow * m
    return pow * 10
  }
  function ticks(axis: 'x' | 'y') {
    const s = scale.value
    const length = axis === 'x' ? viewport.value.w : viewport.value.h
    const offset = axis === 'x' ? pan.value.x : pan.value.y
    const step = niceStep(60 / s)
    const start = Math.floor((RULER - offset) / s / step) * step
    const out: { pos: number; label: number }[] = []
    for (let v = start; v * s + offset < length; v += step) {
      const pos = v * s + offset
      if (pos >= RULER) out.push({ pos, label: Math.round(v) })
    }
    return out
  }
  const ticksX = computed(() => ticks('x'))
  const ticksY = computed(() => ticks('y'))

  return {
    panning,
    animating,
    worldStyle,
    toolsStyle,
    ticksX,
    ticksY,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    fitAll,
    centerOnPage,
    zoomBy,
    resetTo100,
    arrange,
  }
}
