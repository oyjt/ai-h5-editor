/**
 * 编辑器状态管理
 */

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { ComponentSchema, PageSchema } from '@/types/schema'
import {
  cloneSchema,
  createEmptyPageSchema,
  findComponentById,
  moveComponentById,
  removeComponentById,
  updateComponentById,
} from '@/utils/schema-generator'
import { nanoid } from 'nanoid'
import { useHistoryStore } from './history'

const PAGE_STORAGE_KEY = 'h5-editor-page'
const PROJECT_STORAGE_KEY = 'h5-editor-project'

interface StoredProject {
  version: 1
  currentPageIndex: number
  pages: PageSchema[]
}

export const useEditorStore = defineStore('editor', () => {
  const initialPage = createEmptyPageSchema()
  const currentPage = ref<PageSchema>(initialPage)
  const pages = ref<PageSchema[]>([initialPage])
  const currentPageIndex = ref(0)
  const selectedComponentId = ref<string | null>(null)
  const hoveredComponentId = ref<string | null>(null)
  const canvasZoom = ref(100)
  const deviceMode = ref<'mobile' | 'tablet'>('mobile')

  const selectedComponent = computed(() => {
    if (!selectedComponentId.value) return null
    return findComponentById(currentPage.value.components, selectedComponentId.value)
  })
  const hoveredComponent = computed(() => {
    if (!hoveredComponentId.value) return null
    return findComponentById(currentPage.value.components, hoveredComponentId.value)
  })

  function syncCurrentPageToProject() {
    if (!pages.value.length) pages.value = [currentPage.value]
    pages.value[currentPageIndex.value] = currentPage.value
  }
  function resetHistory(page = currentPage.value) {
    const historyStore = useHistoryStore()
    historyStore.clear()
    historyStore.pushHistory(cloneSchema(page))
  }
  function activatePage(index: number) {
    if (index < 0 || index >= pages.value.length) return false
    syncCurrentPageToProject()
    currentPageIndex.value = index
    currentPage.value = pages.value[index]
    selectedComponentId.value = null
    hoveredComponentId.value = null
    resetHistory(currentPage.value)
    return true
  }

  function addPage(page?: PageSchema) {
    syncCurrentPageToProject()
    const next = page || createEmptyPageSchema(`页面 ${pages.value.length + 1}`)
    if (!next.globalStyles) next.globalStyles = { backgroundColor: '#ffffff' }
    pages.value.push(next)
    activatePage(pages.value.length - 1)
    savePage()
    return next
  }
  function duplicatePage(index = currentPageIndex.value) {
    const source = pages.value[index]
    if (!source) return null
    const duplicate = cloneSchema(source)
    duplicate.id = `${source.id}-copy-${Date.now()}`
    duplicate.name = `${source.name || `页面 ${index + 1}`} 副本`
    delete duplicate.canvasPos
    duplicate.meta = {
      title: duplicate.name,
      description: duplicate.meta?.description ?? '',
      keywords: duplicate.meta?.keywords ?? [],
      author: duplicate.meta?.author,
      createTime: duplicate.meta?.createTime ?? Date.now(),
      updateTime: Date.now(),
    }
    pages.value.splice(index + 1, 0, duplicate)
    activatePage(index + 1)
    savePage()
    return duplicate
  }
  function renamePage(index: number, name: string) {
    const page = pages.value[index]
    const nextName = name.trim()
    if (!page || !nextName) return false
    page.name = nextName
    page.meta = {
      title: nextName,
      description: page.meta?.description ?? '',
      keywords: page.meta?.keywords ?? [],
      author: page.meta?.author,
      createTime: page.meta?.createTime ?? Date.now(),
      updateTime: Date.now(),
    }
    if (index === currentPageIndex.value) currentPage.value = page
    savePage()
    return true
  }
  function movePage(index: number, direction: 'up' | 'down') {
    syncCurrentPageToProject()
    const target = direction === 'up' ? index - 1 : index + 1
    if (index < 0 || index >= pages.value.length || target < 0 || target >= pages.value.length) return false
    const activeId = currentPage.value.id
    const [page] = pages.value.splice(index, 1)
    if (!page) return false
    pages.value.splice(target, 0, page)
    const nextActiveIndex = pages.value.findIndex(item => item.id === activeId)
    currentPageIndex.value = Math.max(0, nextActiveIndex)
    currentPage.value = pages.value[currentPageIndex.value]
    savePage()
    return true
  }
  function deletePage(index = currentPageIndex.value) {
    if (pages.value.length <= 1 || !pages.value[index]) return false
    pages.value.splice(index, 1)
    const nextIndex = Math.min(index, pages.value.length - 1)
    currentPageIndex.value = nextIndex
    currentPage.value = pages.value[nextIndex]
    selectedComponentId.value = null
    hoveredComponentId.value = null
    resetHistory(currentPage.value)
    savePage()
    return true
  }
  function switchPage(index: number) {
    const changed = activatePage(index)
    if (changed) savePage()
    return changed
  }

  function addComponent(component: ComponentSchema, parentId?: string, index?: number) {
    const historyStore = useHistoryStore()
    if (parentId) {
      const parent = findComponentById(currentPage.value.components, parentId)
      if (parent) {
        if (!parent.children) parent.children = []
        if (index !== undefined && index >= 0) parent.children.splice(index, 0, component)
        else parent.children.push(component)
      }
    }
    else if (index !== undefined && index >= 0) currentPage.value.components.splice(index, 0, component)
    else currentPage.value.components.push(component)
    syncCurrentPageToProject()
    historyStore.pushHistory(cloneSchema(currentPage.value))
    selectedComponentId.value = component.id
  }
  function updateComponentsOrder(components: ComponentSchema[]) {
    currentPage.value.components = components
    syncCurrentPageToProject()
    useHistoryStore().pushHistory(cloneSchema(currentPage.value))
  }
  function deleteComponent(id: string) {
    currentPage.value.components = removeComponentById(currentPage.value.components, id)
    syncCurrentPageToProject()
    useHistoryStore().pushHistory(cloneSchema(currentPage.value))
    if (selectedComponentId.value === id) selectedComponentId.value = null
  }
  function moveComponentUp(id: string) {
    currentPage.value.components = moveComponentById(currentPage.value.components, id, 'up')
    syncCurrentPageToProject()
    useHistoryStore().pushHistory(cloneSchema(currentPage.value))
  }
  function moveComponentDown(id: string) {
    currentPage.value.components = moveComponentById(currentPage.value.components, id, 'down')
    syncCurrentPageToProject()
    useHistoryStore().pushHistory(cloneSchema(currentPage.value))
  }
  function updateComponent(id: string, updates: Partial<ComponentSchema>) {
    currentPage.value.components = updateComponentById(currentPage.value.components, id, updates)
    syncCurrentPageToProject()
    useHistoryStore().pushHistory(cloneSchema(currentPage.value))
  }
  function updateComponentProps(id: string, props: Record<string, any>) {
    const component = findComponentById(currentPage.value.components, id)
    if (component) updateComponent(id, { props: { ...component.props, ...props } })
  }
  function updateComponentStyles(id: string, styles: Record<string, any>) {
    const component = findComponentById(currentPage.value.components, id)
    if (component) updateComponent(id, { styles: { ...component.styles, ...styles } })
  }

  /** 把一次批量改动合并成一条历史记录，撤销时一步回到改动前 */
  function commitPageTransform(next: PageSchema) {
    currentPage.value = next
    syncCurrentPageToProject()
    useHistoryStore().pushHistory(cloneSchema(currentPage.value))
    if (selectedComponentId.value && !findComponentById(currentPage.value.components, selectedComponentId.value)) selectedComponentId.value = null
  }
  function updateGlobalStyles(styles: Record<string, any>) {
    const next = cloneSchema(currentPage.value)
    next.globalStyles = { ...next.globalStyles, ...styles }
    commitPageTransform(next)
  }

  /** Agent 选区：框选或多选的组件 id，修改类指令作用于它们 */
  const agentSelectionIds = ref<string[]>([])
  function setAgentSelection(ids: string[]) { agentSelectionIds.value = ids }
  /** Shift / Ctrl 点选：把组件加入或移出多选集合（当前单选的组件一并计入） */
  function toggleMultiSelect(id: string) {
    const base = agentSelectionIds.value.length ? agentSelectionIds.value : (selectedComponentId.value ? [selectedComponentId.value] : [])
    agentSelectionIds.value = base.includes(id) ? base.filter(item => item !== id) : [...base, id]
  }
  /** 对一组组件做同一种改动，合并成一条撤销记录 */
  function bulkUpdate(ids: string[], mutate: (component: ComponentSchema) => void) {
    const next = cloneSchema(currentPage.value)
    const walk = (list: ComponentSchema[]) => { for (const item of list) { if (ids.includes(item.id)) mutate(item); walk(item.children ?? []) } }
    walk(next.components)
    commitPageTransform(next)
  }
  function bulkDelete(ids: string[]) {
    const next = cloneSchema(currentPage.value)
    const strip = (list: ComponentSchema[]): ComponentSchema[] => list.filter(item => !(ids.includes(item.id) && !item.locked)).map(item => ({ ...item, children: item.children ? strip(item.children) : item.children }))
    next.components = strip(next.components)
    commitPageTransform(next)
    agentSelectionIds.value = []
  }

  /** 画布内文字编辑中：此时禁用拖拽排序，避免抢走鼠标事件 */
  const textEditing = ref(false)
  function undo() { const page = useHistoryStore().undo(); if (page) restoreCurrentPage(page) }
  function redo() { const page = useHistoryStore().redo(); if (page) restoreCurrentPage(page) }
  function reId(component: ComponentSchema): ComponentSchema {
    return { ...JSON.parse(JSON.stringify(component)), id: `comp_${nanoid(10)}`, children: component.children?.map(reId) }
  }
  /** 把一组组件插入到 anchorId 所在层级的后面；没有锚点则追加到页面末尾 */
  function insertAfter(items: ComponentSchema[], anchorId?: string | null) {
    const next = cloneSchema(currentPage.value)
    const place = (list: ComponentSchema[]): boolean => {
      const i = list.findIndex(c => c.id === anchorId)
      if (i >= 0) { list.splice(i + 1, 0, ...items); return true }
      return list.some(c => place(c.children ?? []))
    }
    if (!anchorId || !place(next.components)) next.components.push(...items)
    commitPageTransform(next)
    agentSelectionIds.value = []
    selectedComponentId.value = items[items.length - 1]?.id ?? null
  }
  function targetIds(): string[] {
    return agentSelectionIds.value.length ? agentSelectionIds.value : (selectedComponentId.value ? [selectedComponentId.value] : [])
  }
  function duplicateSelection() {
    const items = targetIds().map(id => findComponentById(currentPage.value.components, id)).filter(Boolean) as ComponentSchema[]
    if (!items.length) return
    insertAfter(items.map(reId), items[items.length - 1].id)
  }
  const clipboard = ref<ComponentSchema[]>([])
  function copySelection() {
    clipboard.value = targetIds().map(id => findComponentById(currentPage.value.components, id)).filter(Boolean).map(c => JSON.parse(JSON.stringify(c)))
    return clipboard.value.length
  }
  function pasteClipboard() {
    if (!clipboard.value.length) return
    insertAfter(clipboard.value.map(reId), selectedComponentId.value)
  }
  function deleteSelection() {
    const ids = targetIds()
    if (ids.length) bulkDelete(ids)
  }

  /** 自由定位：吸附参考线（页面坐标），拖动或缩放时显示 */
  const snapGuides = ref<{ axis: 'x' | 'y'; pos: number }[]>([])
  function setSnapGuides(guides: { axis: 'x' | 'y'; pos: number }[]) { snapGuides.value = guides }
  /** 写入自由定位矩形；commit=false 时只更新画面（拖动过程中），commit=true 记一条撤销 */
  function setFree(id: string, free: ComponentSchema['free'] | null, commit: boolean) {
    const component = findComponentById(currentPage.value.components, id)
    if (!component) return
    if (free) {
      component.free = free
      if (component.type === 'image' && free.h !== undefined) { component.props.height = `${Math.round(free.h)}px`; component.props.width = '100%' }
    }
    else delete component.free
    if (commit) {
      syncCurrentPageToProject()
      useHistoryStore().pushHistory(cloneSchema(currentPage.value))
    }
  }
  /** 流式 ↔ 自由定位。转为自由定位时按当前画面位置取坐标，视觉上不跳动；仅顶层组件可用 */
  function toggleFree(id: string) {
    const component = currentPage.value.components.find(c => c.id === id)
    if (!component || component.locked) return
    if (component.free) { setFree(id, null, true); return }
    const el = document.querySelector<HTMLElement>(`.device-frame:not(.idle) [data-component-id="${id}"]`)
    const root = el?.closest<HTMLElement>('.page-renderer')
    if (!el || !root) return
    const rr = root.getBoundingClientRect()
    const er = el.getBoundingClientRect()
    const scale = rr.width / root.offsetWidth || 1
    const image = component.type === 'image'
    setFree(id, {
      x: Math.round((er.left - rr.left) / scale),
      y: Math.round((er.top - rr.top) / scale),
      w: Math.round(er.width / scale),
      ...(image ? { h: Math.round(er.height / scale) } : {}),
    }, true)
  }
  /** 多个自由定位组件的对齐 / 等间距分布：对齐到选区边界，分布需要 3 个以上 */
  function alignFree(ids: string[], mode: 'left' | 'hcenter' | 'right' | 'top' | 'vmiddle' | 'bottom' | 'distH' | 'distV') {
    const items = currentPage.value.components.filter(c => ids.includes(c.id) && c.free && !c.locked)
    if (items.length < 2) return
    const size = (c: ComponentSchema) => {
      const el = document.querySelector<HTMLElement>(`.device-frame:not(.idle) [data-component-id="${c.id}"]`)
      return { w: c.free!.w, h: c.free!.h ?? el?.offsetHeight ?? 0 }
    }
    const boxes = items.map(c => ({ c, ...c.free!, ...size(c) }))
    const minX = Math.min(...boxes.map(b => b.x)), maxX = Math.max(...boxes.map(b => b.x + b.w))
    const minY = Math.min(...boxes.map(b => b.y)), maxY = Math.max(...boxes.map(b => b.y + b.h))
    const next = cloneSchema(currentPage.value)
    const target = (id: string) => next.components.find(c => c.id === id)!
    const put = (id: string, x: number, y: number) => { const t = target(id); t.free = { ...t.free!, x: Math.round(x), y: Math.round(y) } }
    if (mode === 'distH' || mode === 'distV') {
      if (boxes.length < 3) return
      const h = mode === 'distH'
      const sorted = [...boxes].sort((a, b) => h ? a.x - b.x : a.y - b.y)
      const total = h ? maxX - minX : maxY - minY
      const used = sorted.reduce((n, b) => n + (h ? b.w : b.h), 0)
      const gap = (total - used) / (sorted.length - 1)
      let cursor = h ? minX : minY
      for (const b of sorted) {
        put(b.c.id, h ? cursor : b.x, h ? b.y : cursor)
        cursor += (h ? b.w : b.h) + gap
      }
    }
    else {
      for (const b of boxes) {
        const x = mode === 'left' ? minX : mode === 'right' ? maxX - b.w : mode === 'hcenter' ? (minX + maxX) / 2 - b.w / 2 : b.x
        const y = mode === 'top' ? minY : mode === 'bottom' ? maxY - b.h : mode === 'vmiddle' ? (minY + maxY) / 2 - b.h / 2 : b.y
        put(b.c.id, x, y)
      }
    }
    commitPageTransform(next)
  }
  /** 方向键微调自由定位组件 */
  function nudgeFree(id: string, dx: number, dy: number) {
    const component = findComponentById(currentPage.value.components, id)
    if (!component?.free || component.locked) return false
    setFree(id, { ...component.free, x: component.free.x + dx, y: component.free.y + dy }, true)
    return true
  }

  function selectComponent(id: string | null) { selectedComponentId.value = id }
  function hoverComponent(id: string | null) { hoveredComponentId.value = id }
  /** 记录画框在画布上的位置 */
  function setPagePosition(index: number, x: number, y: number) {
    const page = pages.value[index]
    if (!page) return
    const pos = { x: Math.round(x), y: Math.round(y) }
    page.canvasPos = pos
    if (index === currentPageIndex.value) currentPage.value.canvasPos = pos
  }
  /** 清除所有自定义位置，恢复按顺序横向排列 */
  function arrangePages() {
    for (const page of pages.value) delete page.canvasPos
    delete currentPage.value.canvasPos
    savePage()
  }
  /** 撤销 / 重做时换入历史快照，但保留画框位置（位置不进历史） */
  function restoreCurrentPage(snapshot: PageSchema) {
    snapshot.canvasPos = currentPage.value.canvasPos
    currentPage.value = snapshot
  }
  function setCanvasZoom(value: number) { canvasZoom.value = Math.min(400, Math.max(10, Math.round(value))) }
  function setDeviceMode(value: 'mobile' | 'tablet') { deviceMode.value = value }

  function setCurrentPage(page: PageSchema) {
    currentPage.value = page
    pages.value = [page]
    currentPageIndex.value = 0
    selectedComponentId.value = null
    hoveredComponentId.value = null
    resetHistory(page)
  }
  function clearPage() {
    const empty = createEmptyPageSchema(currentPage.value.name || `页面 ${currentPageIndex.value + 1}`)
    empty.globalStyles = { backgroundColor: '#ffffff' }
    currentPage.value = empty
    syncCurrentPageToProject()
    selectedComponentId.value = null
    hoveredComponentId.value = null
    resetHistory(empty)
  }

  function savePage() {
    try {
      syncCurrentPageToProject()
      const project: StoredProject = { version: 1, currentPageIndex: currentPageIndex.value, pages: pages.value }
      localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(project))
      localStorage.setItem(PAGE_STORAGE_KEY, JSON.stringify(currentPage.value))
      return true
    }
    catch (error) {
      console.error('保存页面失败:', error)
      return false
    }
  }
  function loadPage() {
    try {
      const storedProject = localStorage.getItem(PROJECT_STORAGE_KEY)
      if (storedProject) {
        const project = JSON.parse(storedProject) as StoredProject
        if (Array.isArray(project.pages) && project.pages.length) {
          pages.value = project.pages
          currentPageIndex.value = Math.min(Math.max(project.currentPageIndex || 0, 0), pages.value.length - 1)
          currentPage.value = pages.value[currentPageIndex.value]
          selectedComponentId.value = null
          hoveredComponentId.value = null
          resetHistory(currentPage.value)
          return true
        }
      }
      const saved = localStorage.getItem(PAGE_STORAGE_KEY)
      if (!saved) return false
      const page = JSON.parse(saved) as PageSchema
      setCurrentPage(page)
      return true
    }
    catch (error) {
      console.error('加载页面失败:', error)
      return false
    }
  }

  return {
    currentPage,
    pages,
    currentPageIndex,
    selectedComponentId,
    hoveredComponentId,
    canvasZoom,
    deviceMode,
    selectedComponent,
    hoveredComponent,
    addPage,
    duplicatePage,
    renamePage,
    movePage,
    deletePage,
    switchPage,
    addComponent,
    deleteComponent,
    moveComponentUp,
    moveComponentDown,
    updateComponent,
    updateComponentProps,
    updateComponentStyles,
    updateComponentsOrder,
    commitPageTransform,
    updateGlobalStyles,
    agentSelectionIds,
    setAgentSelection,
    toggleMultiSelect,
    bulkUpdate,
    bulkDelete,
    textEditing,
    snapGuides,
    setSnapGuides,
    setFree,
    toggleFree,
    nudgeFree,
    alignFree,
    undo,
    redo,
    duplicateSelection,
    copySelection,
    pasteClipboard,
    deleteSelection,
    selectComponent,
    hoverComponent,
    setCanvasZoom,
    setPagePosition,
    arrangePages,
    restoreCurrentPage,
    setDeviceMode,
    setCurrentPage,
    clearPage,
    savePage,
    loadPage,
  }
})
