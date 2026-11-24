<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'
import { ElMessage } from 'element-plus'
import { getComponentConfig } from '@/config/component-registry'
import { useEditorStore } from '@/stores/editor'
import type { ComponentSchema } from '@/types/schema'

const editor = useEditorStore()
const renamingId = ref<string | null>(null)
const renameValue = ref('')
let renameOriginal = ''
const renameInput = ref<HTMLInputElement[] | HTMLInputElement | null>(null)

interface Row { item: ComponentSchema, depth: number }

const top = computed({
  get: () => editor.currentPage.components,
  set: (list: ComponentSchema[]) => editor.updateComponentsOrder(list),
})

function flatten(list: ComponentSchema[], depth = 0): Row[] {
  return list.flatMap(item => [{ item, depth }, ...flatten(item.children ?? [], depth + 1)])
}
const rows = computed(() => flatten(editor.currentPage.components))
/** 每个顶层组件连同它的子层级为一组，拖动排序只在顶层进行 */
const groups = computed(() => editor.currentPage.components.map(item => ({ item, rows: flatten([item]) })))
const multi = computed(() => editor.agentSelectionIds)

function labelOf(item: ComponentSchema) {
  if (item.name) return item.name
  const base = getComponentConfig(item.type)?.name ?? item.type
  const text = [item.props?.content, item.props?.text, item.props?.title, item.props?.label].find(v => typeof v === 'string' && v.trim())
  return text ? `${base} · ${String(text).trim().slice(0, 12)}` : base
}
function iconOf(item: ComponentSchema) { return getComponentConfig(item.type)?.icon ?? 'i-tabler-box' }
function isPicked(id: string) { return multi.value.includes(id) || (!multi.value.length && editor.selectedComponentId === id) }

function pick(item: ComponentSchema, event: MouseEvent) {
  if (event.shiftKey || event.metaKey || event.ctrlKey) { editor.toggleMultiSelect(item.id); return }
  editor.setAgentSelection([])
  editor.selectComponent(item.id)
}
function toggle(item: ComponentSchema, key: 'hidden' | 'locked') {
  editor.updateComponent(item.id, { [key]: !item[key] })
}
async function startRename(item: ComponentSchema) {
  renamingId.value = item.id
  renameOriginal = item.name ?? labelOf(item)
  renameValue.value = renameOriginal
  await nextTick()
  const el = Array.isArray(renameInput.value) ? renameInput.value[0] : renameInput.value
  el?.focus()
  el?.select()
}
function commitRename(item: ComponentSchema) {
  if (renamingId.value !== item.id) return
  renamingId.value = null
  const name = renameValue.value.trim()
  if (name !== renameOriginal) editor.updateComponent(item.id, { name: name || undefined })
}

function bulkAlign(value: 'left' | 'center' | 'right') {
  editor.bulkUpdate(multi.value, (c) => { c.styles = { ...c.styles, textAlign: value } })
  ElMessage.success(`已将 ${multi.value.length} 个组件设为${{ left: '左', center: '居中', right: '右' }[value]}对齐`)
}
function bulkFlag(key: 'hidden' | 'locked') {
  const items = rows.value.filter(r => multi.value.includes(r.item.id)).map(r => r.item)
  const next = !items.every(item => item[key])
  editor.bulkUpdate(multi.value, (c) => { c[key] = next })
}
const freeCount = computed(() => editor.currentPage.components.filter(c => multi.value.includes(c.id) && c.free).length)
type AlignMode = Parameters<typeof editor.alignFree>[1]
const freeAligns: { mode: AlignMode; icon: string; title: string }[] = [
  { mode: 'left', icon: 'i-tabler-align-box-left-middle', title: '左对齐' },
  { mode: 'hcenter', icon: 'i-tabler-align-box-center-middle', title: '水平居中' },
  { mode: 'right', icon: 'i-tabler-align-box-right-middle', title: '右对齐' },
  { mode: 'top', icon: 'i-tabler-align-box-top-center', title: '顶对齐' },
  { mode: 'vmiddle', icon: 'i-tabler-align-box-center-middle', title: '垂直居中' },
  { mode: 'bottom', icon: 'i-tabler-align-box-bottom-center', title: '底对齐' },
  { mode: 'distH', icon: 'i-tabler-layout-distribute-vertical', title: '水平等间距（3 个以上）' },
  { mode: 'distV', icon: 'i-tabler-layout-distribute-horizontal', title: '垂直等间距（3 个以上）' },
]
function bulkRemove() {
  const count = multi.value.length
  editor.bulkDelete(multi.value)
  ElMessage.success(`已删除 ${count} 个组件（锁定的组件会保留）`)
}
</script>

<template>
  <div class="layer-panel">
    <div class="rail-panel-title"><div><strong>图层</strong><span>点击选中，Shift / Ctrl 多选，双击重命名</span></div><i class="i-tabler-stack-2" /></div>

    <div v-if="!rows.length" class="layer-empty"><i class="i-tabler-stack-2" /><strong>当前页面还没有组件</strong><span>从组件库拖入，或让 AI 生成</span></div>

    <VueDraggable v-else v-model="top" class="layer-list" :animation="150" handle=".drag-handle" item-key="id">
      <div v-for="group in groups" :key="group.item.id" class="layer-group">
        <template v-for="r in group.rows" :key="r.item.id">
          <div
            class="layer-row"
            :class="{ picked: isPicked(r.item.id), hidden: r.item.hidden }"
            :style="{ paddingLeft: `${8 + r.depth * 16}px` }"
            @click="pick(r.item, $event)"
            @dblclick="startRename(r.item)"
            @mouseenter="editor.hoverComponent(r.item.id)"
            @mouseleave="editor.hoverComponent(null)"
          >
            <i v-if="r.depth === 0" class="i-tabler-grip-vertical drag-handle" aria-hidden="true" />
            <i v-else class="i-tabler-corner-down-right sub" aria-hidden="true" />
            <i class="type-icon" :class="iconOf(r.item)" aria-hidden="true" />
            <input v-if="renamingId === r.item.id" ref="renameInput" v-model="renameValue" class="rename" aria-label="图层名称" @click.stop @keydown.enter="commitRename(r.item)" @keydown.esc="renamingId = null" @blur="commitRename(r.item)">
            <span v-else class="name">{{ labelOf(r.item) }}</span>
            <button type="button" class="flag" :class="{ on: r.item.hidden }" :title="r.item.hidden ? '显示' : '隐藏'" :aria-label="r.item.hidden ? '显示图层' : '隐藏图层'" @click.stop="toggle(r.item, 'hidden')"><i :class="r.item.hidden ? 'i-tabler-eye-off' : 'i-tabler-eye'" /></button>
            <button type="button" class="flag" :class="{ on: r.item.locked }" :title="r.item.locked ? '解锁' : '锁定'" :aria-label="r.item.locked ? '解锁图层' : '锁定图层'" @click.stop="toggle(r.item, 'locked')"><i :class="r.item.locked ? 'i-tabler-lock' : 'i-tabler-lock-open-2'" /></button>
          </div>
        </template>
      </div>
    </VueDraggable>

    <div v-if="multi.length > 1" class="bulk-bar" role="toolbar" aria-label="多选操作">
      <strong>已选 {{ multi.length }} 项</strong>
      <div>
        <template v-if="freeCount > 1"><button v-for="a in freeAligns" :key="a.mode" type="button" :title="a.title" @click="editor.alignFree(multi, a.mode)"><i :class="a.icon" /></button></template>
        <button type="button" title="文字左对齐" @click="bulkAlign('left')"><i class="i-tabler-align-left" /></button>
        <button type="button" title="文字居中" @click="bulkAlign('center')"><i class="i-tabler-align-center" /></button>
        <button type="button" title="文字右对齐" @click="bulkAlign('right')"><i class="i-tabler-align-right" /></button>
        <button type="button" title="隐藏 / 显示" @click="bulkFlag('hidden')"><i class="i-tabler-eye-off" /></button>
        <button type="button" title="锁定 / 解锁" @click="bulkFlag('locked')"><i class="i-tabler-lock" /></button>
        <button type="button" class="danger" title="删除" @click="bulkRemove"><i class="i-tabler-trash" /></button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.layer-panel{flex:1;min-height:0;display:flex;flex-direction:column}
.bulk-bar{margin:0 12px 12px;padding:8px 10px;border:1px solid var(--border-brand);border-radius:var(--radius-md);background:var(--brand-50);display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:var(--brand-600)}
.bulk-bar{flex-wrap:wrap}.bulk-bar>div{display:flex;gap:2px;flex-wrap:wrap}.bulk-bar button{width:28px;height:28px;border:0;border-radius:6px;background:transparent;color:var(--brand-600);cursor:pointer;display:grid;place-items:center}.bulk-bar button:hover{background:var(--brand-100)}.bulk-bar button.danger{color:#ef4444}
.layer-list{flex:1;overflow:auto;padding:10px 8px}
.layer-row{height:34px;display:flex;align-items:center;gap:6px;padding-right:6px;border-radius:6px;cursor:default;color:var(--text-secondary);font-size:12px}
.layer-row:hover{background:var(--surface-3)}.layer-row.picked{background:var(--brand-100);color:var(--brand-600)}.layer-row.hidden .name{opacity:.45;text-decoration:line-through}
.drag-handle{cursor:grab;color:var(--text-muted);font-size:14px}.sub{color:var(--text-muted);font-size:13px}.type-icon{font-size:15px;flex:none}
.name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rename{flex:1;min-width:0;height:24px;border:1px solid var(--brand-500);border-radius:4px;padding:0 6px;font-size:12px;outline:0;background:#fff}
.flag{width:24px;height:24px;border:0;border-radius:4px;background:transparent;color:var(--text-muted);cursor:pointer;display:grid;place-items:center;opacity:0}.layer-row:hover .flag,.flag.on,.layer-row.picked .flag{opacity:1}.flag:hover{background:var(--brand-50);color:var(--brand-600)}.flag.on{color:#ad6800}
.layer-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--text-muted);font-size:12px;text-align:center;padding:24px}.layer-empty i{font-size:34px;color:var(--brand-300)}.layer-empty strong{color:var(--text-primary);font-size:14px}
</style>
