<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ComponentSchema } from '@/types/schema'
import { getComponentConfig } from '@/config/component-registry'
import { resolveTokensDeep } from '@/design/tokens'
import { resolveImagesDeep } from '@/design/images'
import { freeStyles } from '@/design/free-layout'
import { useEditorStore } from '@/stores/editor'
import { useSettingsStore } from '@/stores/settings'

interface Props { schema: ComponentSchema; isEditing?: boolean; selectedId?: string | null; hoveredId?: string | null }
const props = withDefaults(defineProps<Props>(), { isEditing:false, selectedId:null, hoveredId:null })
const emit = defineEmits<{ select:[id:string]; hover:[id:string|null] }>()
const componentConfig=computed(()=>getComponentConfig(props.schema.type))
const mergedStyles=computed(()=>resolveImagesDeep(resolveTokensDeep({ ...props.schema.styles, ...freeStyles(props.schema.free) }),settings.imageSource))
const resolvedProps=computed(()=>resolveImagesDeep(resolveTokensDeep(props.schema.props),settings.imageSource))
const editorStore=useEditorStore()
const settings=useSettingsStore()
const isAgentSelected=computed(()=>props.isEditing&&editorStore.agentSelectionIds.includes(props.schema.id))
const isSelected=computed(()=>props.isEditing&&props.selectedId===props.schema.id)
const isHovered=computed(()=>props.isEditing&&props.hoveredId===props.schema.id&&!isSelected.value)

function executeRuntimeAction(e:Event){
  const action=props.schema.events?.clickAction
  if(!action||action.type==='none') return
  if(action.type==='navigate'&&action.url){
    const url=String(action.url)
    if(/^https?:\/\//i.test(url)) window.open(url,'_blank','noopener,noreferrer')
    else if (url.startsWith('/') && new URL(url, location.href).origin === location.origin) window.location.href=url
    return
  }
  if(action.type==='call'&&action.phone){ window.location.href=`tel:${String(action.phone).replace(/[^+\d]/g,'')}`;return }
  if(action.type==='submit'){
    e.currentTarget?.dispatchEvent(new CustomEvent('h5:submit',{bubbles:true,detail:{componentId:props.schema.id}}))
    return
  }
  if(action.type==='custom'){
    window.dispatchEvent(new CustomEvent('h5:custom-action',{detail:{componentId:props.schema.id,code:action.customJs||''}}))
    console.info('[H5 Editor] custom action dispatched; arbitrary JavaScript is not executed for security.')
  }
}
function handleClick(e:Event){
  if(props.isEditing){
    e.stopPropagation()
    if(props.schema.locked) return
    if((e as MouseEvent).shiftKey||(e as MouseEvent).metaKey||(e as MouseEvent).ctrlKey){ editorStore.toggleMultiSelect(props.schema.id); return }
    editorStore.setAgentSelection([])
    emit('select',props.schema.id)
    return
  }
  executeRuntimeAction(e)
}

// ---------- 自由定位：拖动与缩放 ----------
const el = ref<HTMLElement | null>(null)
const isFree = computed(() => props.isEditing && !!props.schema.free && !props.schema.locked)
const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const
type Guide = { axis: 'x' | 'y'; pos: number }
const SNAP = 6
function startTransform(e: PointerEvent, mode: 'move' | typeof HANDLES[number]) {
  const node = el.value
  const free = props.schema.free
  const root = node?.closest<HTMLElement>('.page-renderer')
  if (!node || !free || !root || e.button !== 0) return
  if ((e.target as HTMLElement).isContentEditable) return
  e.stopPropagation()
  if (mode !== 'move') e.preventDefault()
  editorStore.selectComponent(props.schema.id)
  const rr = root.getBoundingClientRect()
  const scale = rr.width / root.offsetWidth || 1
  const orig = { x: free.x, y: free.y, w: free.w, h: free.h ?? node.offsetHeight }
  // 吸附目标：页面边缘/中线，以及其它顶层组件的边缘/中线
  const xs = [0, root.offsetWidth / 2, root.offsetWidth]
  const ys = [0, root.offsetHeight / 2, root.offsetHeight]
  root.querySelectorAll<HTMLElement>('[data-component-id]').forEach((n) => {
    if (n === node || n.parentElement?.closest('[data-component-id]')) return
    const r = n.getBoundingClientRect()
    if (!r.width || !r.height) return
    const l = (r.left - rr.left) / scale, t = (r.top - rr.top) / scale
    xs.push(l, l + r.width / scale / 2, l + r.width / scale)
    ys.push(t, t + r.height / scale / 2, t + r.height / scale)
  })
  const snap = (values: number[], targets: number[]) => {
    let best: { d: number; delta: number; pos: number } | null = null
    for (const v of values) for (const t of targets) {
      const d = Math.abs(t - v)
      if (d <= SNAP / scale && (!best || d < best.d)) best = { d, delta: t - v, pos: t }
    }
    return best
  }
  const edge = (guides: Guide[], axis: 'x' | 'y', value: number, targets: number[]) => {
    const s = snap([value], targets)
    if (!s) return value
    guides.push({ axis, pos: s.pos })
    return value + s.delta
  }
  const vertical = mode === 'move' ? free.h !== undefined : /[ns]/.test(mode)
  const startX = e.clientX, startY = e.clientY
  let moved = false
  let last = { ...orig }
  const write = (commit: boolean) => editorStore.setFree(props.schema.id, { x: last.x, y: last.y, w: last.w, ...(vertical || free.h !== undefined ? { h: last.h } : {}) }, commit)
  const onMove = (ev: PointerEvent) => {
    const dx = (ev.clientX - startX) / scale, dy = (ev.clientY - startY) / scale
    if (!moved && Math.hypot(dx, dy) * scale < 3) return
    moved = true
    editorStore.textEditing = true // 拖动期间禁用 Sortable
    let { x, y, w, h } = orig
    const guides: Guide[] = []
    if (mode === 'move') {
      x = orig.x + dx; y = orig.y + dy
      const sx = snap([x, x + w / 2, x + w], xs); if (sx) { x += sx.delta; guides.push({ axis: 'x', pos: sx.pos }) }
      const sy = snap([y, y + h / 2, y + h], ys); if (sy) { y += sy.delta; guides.push({ axis: 'y', pos: sy.pos }) }
    }
    else {
      if (mode.includes('e')) w = Math.max(16, edge(guides, 'x', orig.x + orig.w + dx, xs) - orig.x)
      if (mode.includes('w')) { const l = Math.min(edge(guides, 'x', orig.x + dx, xs), orig.x + orig.w - 16); w = orig.x + orig.w - l; x = l }
      if (mode.includes('s')) h = Math.max(16, edge(guides, 'y', orig.y + orig.h + dy, ys) - orig.y)
      if (mode.includes('n')) { const t = Math.min(edge(guides, 'y', orig.y + dy, ys), orig.y + orig.h - 16); h = orig.y + orig.h - t; y = t }
    }
    last = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }
    write(false)
    editorStore.setSnapGuides(guides)
  }
  const onUp = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    editorStore.setSnapGuides([])
    editorStore.textEditing = false
    if (moved) {
      write(true)
      // 拖动结束后浏览器会补发一次 click，落在别的元素上会误触发“点空白取消选中”，这里吞掉
      const swallow = (ev: Event) => { ev.stopPropagation(); ev.preventDefault() }
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
    }
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}
function handleMouseEnter(){if(props.isEditing)emit('hover',props.schema.id)}
function handleMouseLeave(){if(props.isEditing)emit('hover',null)}
</script>

<template>
  <div ref="el" class="component-renderer" :class="{ 'is-editing':isEditing, 'is-free':!!schema.free,'is-hidden':schema.hidden,'is-locked':isEditing&&schema.locked,'is-selected':isSelected,'is-hovered':isHovered,'is-agent-selected':isAgentSelected,'is-interactive':!isEditing&&schema.events?.clickAction?.type&&schema.events?.clickAction?.type!=='none' }" :style="mergedStyles" :data-component-id="schema.id" @pointerdown="isFree && startTransform($event,'move')" @click="handleClick" @mouseenter="handleMouseEnter" @mouseleave="handleMouseLeave">
    <template v-if="isSelected&&isFree"><i v-for="h in HANDLES" :key="h" class="resize-handle free" :class="`h-${h}`" @pointerdown="startTransform($event,h)" /></template>
    <template v-else-if="isSelected"><i v-for="n in 8" :key="n" class="resize-handle" :class="`handle-${n}`" /></template>
    <component :is="componentConfig?.component" v-if="componentConfig" v-bind="resolvedProps" />
    <div v-else class="unknown-component"><i class="i-tabler-alert-circle" />未知组件类型：{{ schema.type }}</div>
    <ComponentRenderer v-for="child in schema.children" :key="child.id" :schema="child" :is-editing="isEditing" :selected-id="selectedId" :hovered-id="hoveredId" @select="emit('select',$event)" @hover="emit('hover',$event)" />
  </div>
</template>

<style scoped>
/* 编辑时让容器接收命中，组件自身的按钮和表单只在预览时交互。 */
.component-renderer.is-editing > :not(.component-renderer,.resize-handle){pointer-events:none}
.component-renderer.is-editing :deep(.ud-text-editing){pointer-events:auto}

.component-renderer{position:relative;transition:outline-color var(--motion-fast) var(--ease-standard),box-shadow var(--motion-fast) var(--ease-standard),background-color var(--motion-fast) var(--ease-standard);isolation:isolate;cursor:default}.component-renderer.is-interactive{cursor:pointer}.component-renderer.is-hovered{outline:1px dashed var(--brand-500);outline-offset:-1px;background:rgba(23,105,255,.015)}.component-renderer.is-agent-selected{outline:2px dashed var(--brand-600);outline-offset:-2px;background:rgba(23,105,255,.06)}.component-renderer.is-selected{outline:2px solid var(--brand-600);outline-offset:-2px;z-index:8;box-shadow:0 0 0 1px rgba(23,105,255,.03)}.resize-handle{position:absolute;z-index:1001;width:8px;height:8px;border:2px solid var(--brand-600);border-radius:50%;background:var(--surface-1);box-shadow:0 1px 3px rgba(23,105,255,.2);pointer-events:none}.handle-1{left:-4px;top:-4px}.handle-2{left:50%;top:-4px;transform:translateX(-50%)}.handle-3{right:-4px;top:-4px}.handle-4{right:-4px;top:50%;transform:translateY(-50%)}.handle-5{right:-4px;bottom:-4px}.handle-6{left:50%;bottom:-4px;transform:translateX(-50%)}.handle-7{left:-4px;bottom:-4px}.handle-8{left:-4px;top:50%;transform:translateY(-50%)}.is-free{cursor:move}.resize-handle.free{pointer-events:auto;width:10px;height:10px;transform:translate(-50%,-50%);margin:0}.h-nw{left:0;top:0;cursor:nwse-resize}.h-n{left:50%;top:0;cursor:ns-resize}.h-ne{left:100%;top:0;cursor:nesw-resize}.h-e{left:100%;top:50%;cursor:ew-resize}.h-se{left:100%;top:100%;cursor:nwse-resize}.h-s{left:50%;top:100%;cursor:ns-resize}.h-sw{left:0;top:100%;cursor:nesw-resize}.h-w{left:0;top:50%;cursor:ew-resize}.unknown-component{display:flex;align-items:center;justify-content:center;gap:6px;padding:20px;background:var(--surface-2);border:1px dashed var(--border-strong);border-radius:var(--radius-md);text-align:center;color:var(--text-muted);font-size:var(--font-size-md)}
.is-hidden{display:none!important}.is-locked{cursor:default}
</style>
