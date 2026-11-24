<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import WorkspaceToolbar from '@/components/editor/WorkspaceToolbar.vue'
import ComponentPanel from '@/components/editor/ComponentPanel.vue'
import Canvas from '@/components/editor/Canvas.vue'
import PropertyPanel from '@/components/editor/PropertyPanel.vue'
import { useEditorStore } from '@/stores/editor'
import { useUiStore } from '@/stores/ui'
import { createMarketingDemoPage } from '@/config/demo-page'

const editorStore = useEditorStore()
const ui = useUiStore()
// 选中组件时才显示属性面板；手动收起后再选中其它组件会重新展开
const showProps = computed(() => !!editorStore.selectedComponentId && !ui.propsHidden)
watch(() => editorStore.selectedComponentId, (id) => { if (id) ui.propsHidden = false })
const DEMO_VERSION = '2026-09-10-high-fidelity-v9-page-manager'
const DEMO_VERSION_KEY = 'h5-editor-demo-version'

function selectHero() {
  const hero = editorStore.currentPage.components[0]
  if (hero) editorStore.selectComponent(hero.id)
}

onMounted(() => {
  const versionMatched = localStorage.getItem(DEMO_VERSION_KEY) === DEMO_VERSION
  const restored = versionMatched ? editorStore.loadPage() : false

  if (!restored) {
    editorStore.setCurrentPage(createMarketingDemoPage())
    editorStore.savePage()
    localStorage.setItem(DEMO_VERSION_KEY, DEMO_VERSION)
  }

  selectHero()
})
</script>

<template>
  <div class="editor-view">
    <div class="editor-main">
      <ComponentPanel />
      <section class="workspace-column">
        <WorkspaceToolbar />
        <div class="workspace-content">
          <Canvas />
          <PropertyPanel v-if="showProps" />
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.editor-view{width:100%;height:100%;display:flex;flex-direction:column;background:var(--editor-bg-primary);min-width:1280px}.editor-main{flex:1;min-height:0;display:flex;overflow:hidden}.workspace-column{flex:1;min-width:0;display:flex;flex-direction:column;overflow:hidden}.workspace-content{flex:1;min-height:0;display:flex;overflow:hidden}@media(max-width:1380px){.editor-view{min-width:1180px}}
</style>
