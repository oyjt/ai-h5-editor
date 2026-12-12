import { onBeforeUnmount, watch, type Ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import { findComponentById } from '@/utils/schema-generator'
import { useEditorStore } from '@/stores/editor'

export function useInlineTextEdit(shellRef: Ref<HTMLElement | null>) {
  const editorStore = useEditorStore()
  const TEXT_KEYS = ['content', 'text', 'title', 'label', 'subtitle', 'description']
  let editing: { el: HTMLElement; id: string; key: string; original: string } | null = null
  function endTextEdit(commit: boolean) {
    if (!editing) return
    const { el, id, key, original } = editing
    editing = null
    editorStore.textEditing = false
    el.removeEventListener('blur', onEditBlur)
    el.removeEventListener('keydown', onEditKey)
    const value = (el.textContent ?? '').replace(/\u00a0/g, ' ')
    el.removeAttribute('contenteditable')
    el.classList.remove('ud-text-editing')
    // 先还原 DOM，再由数据驱动重渲染，避免 Vue 与手改的文本节点不一致
    el.textContent = original
    if (commit && value !== original) editorStore.updateComponentProps(id, { [key]: value })
  }
  function onEditBlur() {
    endTextEdit(true)
  }
  function onEditKey(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.isComposing) return
    if (e.key === 'Escape') {
      e.preventDefault()
      endTextEdit(false)
    } else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      endTextEdit(true)
    }
  }
  function onDblClick(e: MouseEvent) {
    const target = e.target as HTMLElement | null
    const host = target?.closest('.device-frame:not(.idle) [data-component-id]') as HTMLElement | null
    if (!host) return
    // 取最内层的组件
    const comp = (target!.closest('[data-component-id]') as HTMLElement | null) ?? host
    const id = comp.dataset.componentId!
    const schema = findComponentById(editorStore.currentPage.components, id)
    if (!schema || schema.locked) return
    const key = TEXT_KEYS.find((k) => typeof schema.props?.[k] === 'string' && schema.props[k].trim())
    if (!key) return
    const text = schema.props[key] as string
    // 找到真正显示这段文字的叶子元素
    const walker = comp.querySelectorAll<HTMLElement>('*')
    let leaf: HTMLElement | null = null
    for (const node of Array.from(walker)) {
      if (
        node.children.length === 0 &&
        node.closest('[data-component-id]') === comp &&
        (node.textContent ?? '').trim() === text.trim()
      ) {
        leaf = node
        break
      }
    }
    if (!leaf) return
    e.preventDefault()
    editorStore.selectComponent(id)
    editorStore.textEditing = true
    editing = { el: leaf, id, key, original: leaf.textContent ?? '' }
    leaf.setAttribute('contenteditable', 'plaintext-only')
    leaf.classList.add('ud-text-editing')
    leaf.addEventListener('blur', onEditBlur)
    leaf.addEventListener('keydown', onEditKey)
    leaf.focus()
    const range = document.createRange()
    range.selectNodeContents(leaf)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
  }

  useEventListener(shellRef, 'dblclick', onDblClick)
  watch(
    () => editorStore.currentPage.id,
    () => endTextEdit(false),
  )
  onBeforeUnmount(() => endTextEdit(false))
}
