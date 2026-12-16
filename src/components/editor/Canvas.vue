<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useEditorStore } from '@/stores/editor'
import PageRenderer from '@/components/renderer/PageRenderer.vue'
import { createRegisteredComponent, getComponentConfig } from '@/config/component-registry'
import { useCanvasFrames } from '@/composables/canvas/useCanvasFrames'
import { useCanvasViewport } from '@/composables/canvas/useCanvasViewport'
import { useCanvasShortcuts } from '@/composables/canvas/useCanvasShortcuts'
import { useInlineTextEdit } from '@/composables/canvas/useInlineTextEdit'
import { useMarquee } from '@/composables/canvas/useMarquee'

const shellRef = ref<HTMLElement | null>(null)
const spaceDown = ref(false)
const marquee = useMarquee(shellRef)
const { marqueeOn, marqueeBox, toggleMarquee, onMarqueeDown, onMarqueeMove, onMarqueeUp } = marquee
const layout = useCanvasFrames(spaceDown, marqueeOn)
const { frames, frameSize, guides, scale, startFrameDrag, activateFrame } = layout
const viewport = useCanvasViewport(shellRef, layout, spaceDown, marqueeOn)
const {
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

  arrange,
} = viewport
useInlineTextEdit(shellRef)
useCanvasShortcuts(spaceDown, viewport, marquee)

const editorStore = useEditorStore()
const zoomOptions = computed(() =>
  [...new Set([10, 25, 50, 75, 100, 125, 150, 200, 300, 400, editorStore.canvasZoom])].sort((a, b) => a - b),
)
// 只滚动当前设备的内容，避免 scrollIntoView 改变外层画布的滚动位置。
watch(
  () => editorStore.selectedComponentId,
  (id) => {
    if (!id || editorStore.textEditing) return
    const page = shellRef.value?.querySelector<HTMLElement>('.frame.active .page-content')
    const node = page?.querySelector<HTMLElement>(`[data-component-id="${CSS.escape(id)}"]`)
    if (!page || !node) return
    const bounds = page.getBoundingClientRect()
    const rect = node.getBoundingClientRect()
    const offset =
      rect.top < bounds.top || rect.height > bounds.height
        ? rect.top - bounds.top
        : Math.max(0, rect.bottom - bounds.bottom)
    if (offset) page.scrollBy({ top: offset / scale.value, behavior: 'smooth' })
  },
  { flush: 'post' },
)

const isDragOver = ref(false)
const selectedComponent = computed(() => editorStore.selectedComponent)
const selectedIndex = computed(() => {
  if (!selectedComponent.value) return -1
  return editorStore.currentPage.components.findIndex((item) => item.id === selectedComponent.value?.id)
})
const canMoveUp = computed(() => selectedIndex.value > 0 && !selectedComponent.value?.locked)
const canMoveDown = computed(
  () =>
    selectedIndex.value >= 0 &&
    selectedIndex.value < editorStore.currentPage.components.length - 1 &&
    !selectedComponent.value?.locked,
)

function handleDragOver(e: DragEvent) {
  e.preventDefault()
  isDragOver.value = true
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
}
function handleDragLeave(e: DragEvent) {
  if ((e.currentTarget as HTMLElement)?.contains(e.relatedTarget as Node)) return
  isDragOver.value = false
}
function handleDrop(e: DragEvent) {
  e.preventDefault()
  isDragOver.value = false
  const componentType = e.dataTransfer?.getData('componentType')
  if (!componentType) return
  const config = getComponentConfig(componentType)
  if (!config) return ElMessage.error('组件配置不存在')
  const component = createRegisteredComponent(componentType)
  editorStore.addComponent(component)
  ElMessage.success(`已添加 ${config.name}`)
}
function handleMoveUp() {
  if (selectedComponent.value && canMoveUp.value) editorStore.moveComponentUp(selectedComponent.value.id)
}
function handleMoveDown() {
  if (selectedComponent.value && canMoveDown.value) editorStore.moveComponentDown(selectedComponent.value.id)
}
function handleDelete() {
  if (!selectedComponent.value) return
  editorStore.deleteComponent(selectedComponent.value.id)
  ElMessage.success('组件已删除')
}
</script>

<template>
  <div
    ref="shellRef"
    class="canvas-shell"
    :class="{ 'hand-ready': spaceDown, 'is-panning': panning }"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
  >
    <div class="world" :class="{ animating }" :style="worldStyle">
      <div
        v-for="f in frames"
        :key="f.page.id"
        class="frame"
        :class="{ active: f.active }"
        :style="{ left: `${f.x}px`, top: `${f.y}px`, width: `${frameSize.w}px` }"
      >
        <button
          type="button"
          class="frame-name"
          :style="{ transform: `scale(${1 / scale})` }"
          title="拖动可移动画框，点击切换为当前页"
          @pointerdown="startFrameDrag($event, f.index)"
          @click="activateFrame(f.index)"
        >
          {{ String(f.index + 1).padStart(2, '0') }} · {{ f.page.name }}
        </button>

        <div
          v-if="f.active"
          class="device-frame"
          :class="{ 'drag-over': isDragOver, tablet: editorStore.deviceMode === 'tablet' }"
          :style="{ width: `${frameSize.w}px`, height: `${frameSize.h}px` }"
          @dragover="handleDragOver"
          @dragleave="handleDragLeave"
          @drop="handleDrop"
        >
          <div class="device-screen">
            <div v-if="editorStore.deviceMode === 'mobile'" class="notch">
              <span class="speaker" /><span class="camera" />
            </div>
            <div class="status-bar" :class="{ tablet: editorStore.deviceMode === 'tablet' }">
              <strong>9:41</strong>
              <span
                ><i class="i-tabler-antenna-bars-5" /><i class="i-tabler-wifi" /><i class="i-tabler-battery-4"
              /></span>
            </div>
            <div class="page-content" @click="editorStore.clearSelection">
              <PageRenderer
                :schema="editorStore.currentPage"
                :is-editing="true"
                :selected-id="editorStore.selectedComponentId"
                :hovered-id="editorStore.hoveredComponentId"
                @select-component="editorStore.selectComponent"
                @hover-component="editorStore.hoverComponent"
                @update-order="editorStore.updateComponentsOrder"
              />
            </div>
            <div v-if="isDragOver" class="drop-mask">
              <i class="i-tabler-plus" /><strong>释放以添加组件</strong><span>组件将加入当前页面，可继续拖拽排序</span>
            </div>
          </div>
          <div class="frame-tools" v-if="selectedComponent" :style="toolsStyle">
            <button
              v-if="selectedIndex >= 0"
              :class="{ on: selectedComponent?.free }"
              :title="selectedComponent?.free ? '回到流式布局' : '自由定位：可任意拖动和缩放'"
              :disabled="selectedComponent?.locked"
              @click="editorStore.toggleFree(selectedComponent!.id)"
            >
              <i :class="selectedComponent?.free ? 'i-tabler-layout-list' : 'i-tabler-arrows-move'" /><span>{{
                selectedComponent?.free ? '流式' : '自由'
              }}</span>
            </button>
            <button title="上移模块（Alt+↑）" :disabled="!canMoveUp" @click="handleMoveUp">
              <i class="i-tabler-arrow-up" /><span>上移</span>
            </button>
            <button title="下移模块（Alt+↓）" :disabled="!canMoveDown" @click="handleMoveDown">
              <i class="i-tabler-arrow-down" /><span>下移</span>
            </button>
            <button class="danger" title="删除模块（Delete）" :disabled="selectedComponent?.locked" @click="handleDelete">
              <i class="i-tabler-trash" /><span>删除</span>
            </button>
          </div>
        </div>

        <div
          v-else
          role="button"
          tabindex="0"
          class="device-frame idle"
          :class="{ tablet: editorStore.deviceMode === 'tablet' }"
          :style="{ width: `${frameSize.w}px`, height: `${frameSize.h}px` }"
          :aria-label="`切换到页面：${f.page.name}`"
          @pointerdown="startFrameDrag($event, f.index)"
          @click="activateFrame(f.index)"
          @keydown.enter="activateFrame(f.index)"
        >
          <span class="device-screen idle-screen"
            ><span class="idle-inner"><PageRenderer :schema="f.page" /></span
          ></span>
        </div>
      </div>
      <i
        v-for="g in guides"
        :key="`${g.axis}${g.pos}`"
        class="guide"
        :class="g.axis"
        :style="
          g.axis === 'x'
            ? { left: `${g.pos}px`, width: `${1 / scale}px` }
            : { top: `${g.pos}px`, height: `${1 / scale}px` }
        "
      />
    </div>

    <div class="ruler ruler-corner" />
    <div class="ruler ruler-x">
      <span v-for="t in ticksX" :key="t.label" class="tick" :style="{ left: `${t.pos}px` }">{{ t.label }}</span>
    </div>
    <div class="ruler ruler-y">
      <span v-for="t in ticksY" :key="t.label" class="tick" :style="{ top: `${t.pos}px` }"
        ><b>{{ t.label }}</b></span
      >
    </div>

    <div
      v-if="marqueeOn"
      class="marquee-layer"
      @pointerdown="onMarqueeDown"
      @pointermove="onMarqueeMove"
      @pointerup="onMarqueeUp"
      @pointercancel="toggleMarquee"
    >
      <div v-if="marqueeBox" class="marquee-box" :style="marqueeBox" />
    </div>

    <div class="canvas-controls" role="toolbar" aria-label="画布视图">
      <button class="marquee-toggle" :aria-pressed="marqueeOn" title="框选组件后交给 AI 修改" @click="toggleMarquee">
        <i class="i-tabler-focus-2" /><span>{{ marqueeOn ? '取消框选' : '框选改图' }}</span>
      </button>
      <b />
      <button type="button" title="适应全部页面（Shift+1）" @click="fitAll">
        <i class="i-tabler-arrows-maximize" />
      </button>
      <button type="button" title="定位到当前页（Shift+2）" @click="centerOnPage()">
        <i class="i-tabler-focus-centered" />
      </button>
      <button type="button" title="整理页面：恢复横向排列并适应画布" @click="arrange">
        <i class="i-tabler-layout-distribute-horizontal" />
      </button>
      <b />
      <button title="缩小画布" :disabled="editorStore.canvasZoom <= 10" @click="zoomBy(-10)">
        <i class="i-tabler-minus" />
      </button>
      <select
        class="zoom-text"
        aria-label="画布缩放比例"
        title="选择缩放比例，Shift+0 恢复 100%"
        :value="editorStore.canvasZoom"
        @change="zoomBy(Number(($event.target as HTMLSelectElement).value) - editorStore.canvasZoom)"
      >
        <option v-for="percent in zoomOptions" :key="percent" :value="percent">{{ percent }}%</option>
      </select>
      <button title="放大画布" :disabled="editorStore.canvasZoom >= 400" @click="zoomBy(10)">
        <i class="i-tabler-plus" />
      </button>
    </div>
  </div>
</template>

<style>
.ud-text-editing {
  outline: 2px solid var(--brand-600);
  outline-offset: 2px;
  cursor: text;
  user-select: text;
  -webkit-user-select: text;
  min-width: 1em;
}
</style>

<style scoped>
.canvas-shell {
  flex: 1;
  min-width: 0;
  height: 100%;
  position: relative;
  overflow: hidden;
  background: var(--surface-0);
  container-type: inline-size;
  background-image: radial-gradient(circle, rgba(123, 145, 173, 0.13) 1px, transparent 1px);
  background-size: 18px 18px;
  cursor: default;
  touch-action: none;
  user-select: none;
}
[data-theme='dark'] .canvas-shell {
  background-color: #20242b;
}
.canvas-shell.hand-ready {
  cursor: grab;
}
.canvas-shell.hand-ready .frame {
  pointer-events: none;
}
.canvas-shell.is-panning {
  cursor: grabbing;
}
.world {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  transform-origin: 0 0;
  will-change: transform;
}
.world.animating {
  transition: transform 0.25s ease;
}
.frame {
  position: absolute;
}
.guide {
  position: absolute;
  background: #f0467d;
  pointer-events: none;
  z-index: 30;
}
.guide.x {
  top: -20000px;
  height: 40000px;
}
.guide.y {
  left: -20000px;
  width: 40000px;
}
.frame-name {
  cursor: grab;
  touch-action: none;
  position: absolute;
  left: 0;
  bottom: calc(100% + 8px);
  transform-origin: left bottom;
  border: 0;
  background: transparent;
  color: #65758a;
  font-size: 12px;
  padding: 2px 4px;
  max-width: min(260px, 100%);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.frame.active .frame-name {
  color: var(--brand-600);
  font-weight: 600;
}
.frame-name:hover {
  color: var(--brand-600);
}
.ruler {
  position: absolute;
  z-index: 4;
  color: var(--text-muted);
  font-size: 9px;
  pointer-events: none;
  background: rgba(248, 250, 253, 0.94);
  backdrop-filter: blur(8px);
  overflow: hidden;
}
.ruler-corner {
  left: 0;
  top: 0;
  width: 24px;
  height: 24px;
  z-index: 5;
  border-right: 1px solid #e7edf4;
  border-bottom: 1px solid #e7edf4;
}
.ruler-x {
  left: 0;
  right: 0;
  top: 0;
  height: 24px;
  border-bottom: 1px solid #e7edf4;
}
.ruler-y {
  left: 0;
  top: 0;
  bottom: 0;
  width: 24px;
  border-right: 1px solid #e7edf4;
}
.tick {
  position: absolute;
  white-space: nowrap;
}
.ruler-x .tick {
  top: 0;
  height: 24px;
  padding-left: 3px;
  border-left: 1px solid #d5dde8;
  line-height: 24px;
  transform: translateX(0);
}
.ruler-y .tick {
  left: 0;
  width: 24px;
  border-top: 1px solid #d5dde8;
}
.ruler-y .tick b {
  display: block;
  font-weight: 400;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  padding: 3px 0 0 6px;
}
.device-frame {
  display: block;
  padding: 8px;
  border: 0;
  border-radius: 49px;
  box-sizing: border-box;
  background: linear-gradient(145deg, #121417 0%, #2a2d32 45%, #08090b 100%);
  box-shadow:
    0 28px 60px rgba(36, 48, 66, 0.28),
    0 0 0 1px #08090b,
    inset 0 0 0 1px rgba(255, 255, 255, 0.12);
  position: relative;
}
.device-frame::before,
.device-frame::after {
  content: '';
  position: absolute;
  left: -3px;
  width: 3px;
  background: #191b1f;
  border-radius: 3px 0 0 3px;
}
.device-frame::before {
  top: 168px;
  height: 63px;
}
.device-frame::after {
  top: 246px;
  height: 43px;
}
.device-frame.tablet {
  border-radius: 31px;
  padding: 7px;
  background: linear-gradient(145deg, #202328, #050607);
}
.device-frame.tablet::before,
.device-frame.tablet::after {
  display: none;
}
.device-frame.drag-over {
  box-shadow:
    0 0 0 4px rgba(23, 105, 255, 0.18),
    0 24px 58px rgba(23, 105, 255, 0.28);
}
.device-frame.idle {
  cursor: pointer;
  opacity: 0.86;
  transition: opacity 0.15s;
}
.device-frame.idle:hover,
.device-frame.idle:focus-visible {
  opacity: 1;
}
.device-screen {
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 41px;
  background: #fff;
  position: relative;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.2);
}
.device-frame.tablet .device-screen {
  border-radius: 24px;
}
.idle-screen {
  overflow: hidden;
}
.idle-inner {
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
}
.notch {
  position: absolute;
  z-index: 46;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 154px;
  height: 29px;
  border-radius: 0 0 18px 18px;
  background: #08090b;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  pointer-events: none;
}
.speaker {
  width: 48px;
  height: 4px;
  border-radius: 4px;
  background: #25282d;
}
.camera {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #101722;
  box-shadow: inset 0 0 0 2px #1c2736;
}
.status-bar {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 40px;
  padding: 11px 19px 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  color: #17344c;
  font-size: 10px;
  z-index: 45;
  pointer-events: none;
  text-shadow: 0 1px 1px rgba(255, 255, 255, 0.52);
}
.status-bar strong {
  padding-left: 4px;
}
.status-bar span {
  display: flex;
  gap: 3px;
  align-items: center;
  font-size: 12px;
}
.status-bar.tablet {
  height: 32px;
  padding-top: 8px;
  padding-left: 22px;
  padding-right: 22px;
}
.page-content {
  position: absolute;
  inset: 40px 0 0;
  overscroll-behavior: contain;
  overflow: auto;
  background: #fff;
  scrollbar-width: none;
  cursor: default;
}
.tablet .page-content { top: 32px; }
.page-content::-webkit-scrollbar {
  width: 0;
  height: 0;
}
.drop-mask {
  position: absolute;
  inset: 10px;
  z-index: 48;
  border: 2px dashed #3988ff;
  border-radius: 32px;
  background: rgba(239, 246, 255, 0.9);
  backdrop-filter: blur(3px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--brand-600);
  pointer-events: none;
}
.drop-mask i {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--brand-600);
  color: #fff;
  font-size: 24px;
  box-shadow: 0 8px 20px rgba(23, 105, 255, 0.22);
}
.drop-mask strong {
  font-size: 13px;
  margin-top: 12px;
}
.drop-mask span {
  font-size: 9px;
  color: #7192bd;
  margin-top: 5px;
}

.frame-tools,
.canvas-controls {
  position: absolute;
  display: flex;
  align-items: center;
  background: var(--surface-1);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 4px;
  gap: 2px;
}
.frame-tools {
  left: calc(100% + 16px);
  top: 72px;
  transform-origin: left top;
  flex-direction: column;
  z-index: 2;
}
.frame-tools button,
.canvas-controls button {
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  gap: 5px;
  background: none;
  cursor: pointer;
  color: var(--text-secondary);
  border-radius: var(--radius-sm);
}
.frame-tools button {
  width: 40px;
  height: 48px;
  flex-direction: column;
  font-size: 11px;
}
.frame-tools i,
.canvas-controls i {
  font-size: 17px;
}
.frame-tools button:hover:enabled,
.canvas-controls button:hover:enabled,
.frame-tools button.on,
.canvas-controls button[aria-pressed='true'] {
  background: var(--brand-100);
  color: var(--brand-600);
}
.frame-tools button.danger:hover:enabled {
  background: var(--danger-50);
  color: var(--danger-500);
}
.frame-tools button:disabled,
.canvas-controls button:disabled {
  opacity: 0.34;
  cursor: not-allowed;
}
.canvas-controls {
  bottom: 14px;
  left: calc(50% + 12px);
  transform: translateX(-50%);
  z-index: 20;
  white-space: nowrap;
}
.canvas-controls button {
  height: 32px;
  min-width: 32px;
  font-size: 12px;
}
.canvas-controls b {
  width: 1px;
  height: 18px;
  background: var(--border-default);
  margin: 0 4px;
}
.canvas-controls .marquee-toggle {
  padding: 0 9px;
}
.canvas-controls .zoom-text:hover { background: var(--brand-50); }
.canvas-controls .zoom-text {
  height: 32px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 12px;
  text-align: center;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  min-width: 48px;
  color: var(--text-primary);
}
@container (max-width:420px) {
  .marquee-toggle span {
    display: none;
  }
  .canvas-controls button {
    min-width: 25px;
  }
  .canvas-controls b {
    margin: 0;
  }
  .canvas-controls .marquee-toggle {
    padding: 0 3px;
  }
  .canvas-controls .zoom-text {
    width: 48px;
    appearance: none;
  }
}
.marquee-layer {
  position: absolute;
  inset: 0;
  z-index: 15;
  cursor: crosshair;
  touch-action: none;
}
.marquee-box {
  position: absolute;
  border: 1px dashed var(--brand-600);
  background: rgba(23, 105, 255, 0.1);
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .world.animating {
    transition: none;
  }
}
</style>
