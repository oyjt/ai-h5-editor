import type { Ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import type { useCanvasViewport } from './useCanvasViewport'
import type { useMarquee } from './useMarquee'
import { useEditorStore } from '@/stores/editor'

export function useCanvasShortcuts(
  spaceDown: Ref<boolean>,
  viewport: ReturnType<typeof useCanvasViewport>,
  marquee: ReturnType<typeof useMarquee>,
) {
  const editorStore = useEditorStore()
  const { fitAll, centerOnPage, resetTo100 } = viewport
  function isTyping(e: KeyboardEvent) {
    const el = e.target as HTMLElement | null
    return (
      !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
    )
  }
  function onKeydown(e: KeyboardEvent) {
    if (
      isTyping(e) ||
      e.defaultPrevented ||
      e.isComposing ||
      Array.from(document.querySelectorAll('[aria-modal="true"], .el-image-viewer__wrapper')).some(
        dialog => dialog.getClientRects().length > 0,
      )
    )
      return
    if (e.code === 'Space' && (e.target as HTMLElement)?.closest('button')) return
    if (e.code === 'Space') {
      spaceDown.value = true
      e.preventDefault()
      return
    }
    const mod = e.ctrlKey || e.metaKey
    const key = e.key.toLowerCase()
    if (mod && key === 'z') {
      e.preventDefault()
      e.shiftKey ? editorStore.redo() : editorStore.undo()
      return
    }
    if (mod && key === 'y') {
      e.preventDefault()
      editorStore.redo()
      return
    }
    if (mod && key === 'd') {
      e.preventDefault()
      editorStore.duplicateSelection()
      return
    }
    if (mod && key === 'c') {
      if (editorStore.copySelection()) e.preventDefault()
      return
    }
    if (mod && key === 'v') {
      e.preventDefault()
      editorStore.pasteClipboard()
      return
    }
    if (key === 'delete' || key === 'backspace') {
      e.preventDefault()
      editorStore.deleteSelection()
      return
    }
    if (key === 'escape') {
      if (marquee.marqueeOn.value) marquee.toggleMarquee()
      else editorStore.clearSelection()
      return
    }
    if (!mod && !e.altKey && key.startsWith('arrow') && editorStore.selectedComponentId) {
      const step = e.shiftKey ? 10 : 1
      const d = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] }[key]
      if (d && editorStore.nudgeFree(editorStore.selectedComponentId, d[0], d[1])) {
        e.preventDefault()
        return
      }
    }
    if (e.altKey && (key === 'arrowup' || key === 'arrowdown') && editorStore.selectedComponentId) {
      e.preventDefault()
      if (editorStore.selectedComponent?.locked) return
      const id = editorStore.selectedComponentId
      key === 'arrowup' ? editorStore.moveComponentUp(id) : editorStore.moveComponentDown(id)
      return
    }
    if (e.shiftKey && e.code === 'Digit1') {
      e.preventDefault()
      fitAll()
    } else if (e.shiftKey && e.code === 'Digit0') {
      e.preventDefault()
      resetTo100()
    } else if (e.shiftKey && e.code === 'Digit2') {
      e.preventDefault()
      centerOnPage()
    }
  }
  function onKeyup(e: KeyboardEvent) {
    if (e.code === 'Space') spaceDown.value = false
  }

  useEventListener(window, 'keydown', onKeydown)
  useEventListener(window, 'keyup', onKeyup)
  useEventListener(window, 'blur', () => {
    spaceDown.value = false
  })
}
