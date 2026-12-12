<script setup lang="ts">
import { watch } from 'vue'
import WorkspaceToolbar from '@/components/editor/WorkspaceToolbar.vue'
import EditorSidebar from '@/components/editor/EditorSidebar.vue'
import Canvas from '@/components/editor/Canvas.vue'
import PropertyPanel from '@/components/editor/PropertyPanel.vue'
import { useEditorStore } from '@/stores/editor'
import { useUiStore } from '@/stores/ui'

const editor = useEditorStore()
const ui = useUiStore()
watch(
  () => editor.selectedComponentId,
  (id) => {
    if (id) ui.propsHidden = false
  },
)
</script>

<template>
  <div class="editor-view">
    <WorkspaceToolbar />
    <main class="editor-main">
      <EditorSidebar />
      <Canvas />
      <template v-if="editor.selectedComponent">
        <button v-if="ui.propsHidden" class="reopen" title="展开属性面板" @click="ui.propsHidden = false">
          <i class="i-tabler-layout-sidebar-right-expand" /> 属性
        </button>
        <PropertyPanel v-else />
      </template>
    </main>
  </div>
</template>

<style scoped>
.editor-view {
  height: 100%;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  background: var(--surface-0);
}
.editor-main {
  display: flex;
  min-width: 0;
  position: relative;
  overflow: hidden;
}
.reopen {
  position: absolute;
  right: 12px;
  top: 84px;
  z-index: 21;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: var(--surface-1);
  color: var(--text-secondary);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 12px;
}
.reopen:hover {
  color: var(--brand-600);
}
@media (max-width: 1100px) {
  .editor-view {
    --left-panel-width: 252px;
    --editor-rail-width: 54px;
  }
}
@media (max-width: 899px) {
  .editor-view::before {
    content: '请使用宽度至少为 900px 的桌面窗口编辑';
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    background: var(--surface-0);
    z-index: 9999;
    font-size: 14px;
  }
}
</style>
