<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElButton, ElMessageBox, ElTabPane, ElTabs } from 'element-plus'
import { useUiStore } from '@/stores/ui'
import type { ClickAction } from '@/types/schema'
import ImagePanel from './panels/ImagePanel.vue'
import { useEditorStore } from '@/stores/editor'
import { getComponentConfig } from '@/config/component-registry'
import PropsPanel from './panels/PropsPanel.vue'
import StylePanel from './panels/StylePanel.vue'
import AnimationPanel from './panels/AnimationPanel.vue'
import EventPanel from './panels/EventPanel.vue'

const editorStore = useEditorStore()
const activeTab = ref<'content' | 'style' | 'interaction' | 'animation'>('content')

const ui = useUiStore()
const selectedComponent = computed(() => editorStore.selectedComponent)
const componentConfig = computed(() => selectedComponent.value && getComponentConfig(selectedComponent.value.type))

function updateProp(key: string, value: unknown) {
  if (selectedComponent.value) editorStore.updateComponentProps(selectedComponent.value.id, { [key]: value })
}
function updateStyle(key: string, value: unknown) {
  if (selectedComponent.value) editorStore.updateComponentStyles(selectedComponent.value.id, { [key]: value })
}
function updateEvent(key: 'clickAction', value: ClickAction | null) {
  const item = selectedComponent.value
  if (!item) return
  editorStore.updateComponent(item.id, { events: { ...item.events, [key]: value ?? undefined } })
}
async function handleDelete() {
  const item = selectedComponent.value
  if (!item || item.locked) return
  const confirmed = await ElMessageBox.confirm('删除后可通过撤销恢复，确定删除当前组件吗？', '删除组件', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    confirmButtonClass: 'el-button--danger',
  }).catch(() => false)
  if (confirmed && selectedComponent.value === item) editorStore.deleteComponent(item.id)
}
watch(
  () => editorStore.selectedComponentId,
  () => {
    activeTab.value = 'content'
  },
)
</script>

<template>
  <aside v-if="selectedComponent" class="property-panel">
    <header class="inspector">
      <i :class="componentConfig?.icon || 'i-tabler-box'" />
      <strong :title="selectedComponent.id">{{
        selectedComponent.name || componentConfig?.name || selectedComponent.type
      }}</strong>
      <span>{{ selectedComponent.locked ? '已锁定' : selectedComponent.free ? '自由定位' : '流式布局' }}</span>
      <button title="收起属性面板" @click="ui.propsHidden = true">
        <i class="i-tabler-layout-sidebar-right-collapse" />
      </button>
    </header>
    <ElTabs v-model="activeTab" class="property-tabs" stretch>
      <ElTabPane label="内容" name="content" lazy>
        <ImagePanel v-if="selectedComponent.type === 'image'" />
        <PropsPanel
          v-else-if="componentConfig"
          :component="selectedComponent"
          :config="componentConfig"
          @update-prop="updateProp"
        />
        <p v-else class="panel-empty">该组件尚未注册</p>
      </ElTabPane>
      <ElTabPane label="样式" name="style" lazy>
        <StylePanel :component="selectedComponent" @update-style="updateStyle" />
      </ElTabPane>
      <ElTabPane label="交互" name="interaction" lazy>
        <EventPanel :component="selectedComponent" @update-event="updateEvent" />
      </ElTabPane>
      <ElTabPane label="动画" name="animation" lazy>
        <AnimationPanel :component="selectedComponent" @update-style="updateStyle" />
      </ElTabPane>
    </ElTabs>
    <footer>
      <ElButton :disabled="selectedComponent.locked" @click="editorStore.duplicateSelection()"
        ><i class="i-tabler-copy mr-4px" />复制</ElButton
      >
      <ElButton :disabled="selectedComponent.locked" type="danger" plain @click="handleDelete"
        ><i class="i-tabler-trash mr-4px" />删除组件</ElButton
      >
    </footer>
  </aside>
</template>

<style scoped>
.property-panel {
  width: var(--property-panel-width);
  flex: none;
  display: flex;
  flex-direction: column;
  background: var(--surface-1);
  border-left: 1px solid var(--border-default);
  --tab-height: 44px;
}
.inspector {
  height: 54px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 14px 0 18px;
  flex: none;
  border-bottom: 1px solid var(--border-subtle);
}
.inspector > i {
  font-size: 19px;
  color: var(--brand-600);
}
.inspector strong {
  font-size: 15px;
  color: var(--text-strong);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.inspector span {
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--surface-3);
  border-radius: var(--radius-xs);
  padding: 3px 6px;
  white-space: nowrap;
}
.inspector button {
  margin-left: auto;
  width: 30px;
  height: 30px;
  color: var(--text-secondary);
  display: grid;
  place-items: center;
  cursor: pointer;
  border: none;
  border-radius: var(--radius-sm);
  background: none;
  font-size: 18px;
}
.inspector button:hover {
  color: var(--brand-600);
  background: var(--brand-50);
}
.property-tabs {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
:deep(.el-tabs__header) {
  margin: 0;
  padding: 0 16px;
  border-bottom: 1px solid var(--border-subtle);
}
:deep(.el-tabs__nav-wrap::after) {
  display: none;
}
:deep(.el-tabs__item) {
  height: var(--tab-height);
  font-size: 13px;
  color: var(--text-secondary);
}
:deep(.el-tabs__item.is-active),
:deep(.el-tabs__item:hover) {
  color: var(--brand-600);
  font-weight: 600;
}
:deep(.el-tabs__content) {
  flex: 1;
  overflow: auto;
  padding: 4px 18px 20px;
}
footer {
  display: flex;
  border-top: 1px solid var(--border-subtle);
  padding: 12px 16px;
}
footer :deep(.el-button) {
  flex: 1;
  font-size: 13px;
}
@media (max-width: 1280px) {
  .property-panel {
    --property-panel-width: 300px;
  }
  :deep(.el-tabs__content) {
    padding-inline: 12px;
  }
}
@media (max-height: 620px) {
  .inspector {
    height: 44px;
  }
  .property-panel {
    --tab-height: 38px;
  }
  footer {
    padding-block: 7px;
  }
}
</style>
