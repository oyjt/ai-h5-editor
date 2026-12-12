<script setup lang="ts">
import { useUiStore, type EditorPanel } from '@/stores/ui'
import { useSettingsStore } from '@/stores/settings'
import AgentPanel from '@/components/agent/AgentPanel.vue'
import ComponentPanel from './ComponentPanel.vue'
import LayerPanel from './LayerPanel.vue'
import PagePanel from './PagePanel.vue'
import ResourcePanel from './ResourcePanel.vue'

const ui = useUiStore()
const settings = useSettingsStore()
const panels = {
  ai: { label: 'AI', title: 'AI 助手', icon: 'i-tabler-sparkles', view: AgentPanel },
  components: { label: '组件', title: '组件库', icon: 'i-tabler-layout-grid', view: ComponentPanel },
  pages: { label: '页面', title: '页面管理', icon: 'i-tabler-files', view: PagePanel },
  layers: { label: '图层', title: '图层', icon: 'i-tabler-stack-2', view: LayerPanel },
  templates: { label: '模板', title: '推荐模板', icon: 'i-tabler-template', view: ResourcePanel },
  assets: { label: '素材', title: '素材库', icon: 'i-tabler-photo', view: ResourcePanel },
  icons: { label: '图标', title: '图标库', icon: 'i-tabler-icons', view: ResourcePanel },
} satisfies Record<EditorPanel, { label: string; title: string; icon: string; view: object }>
</script>

<template>
  <aside class="left-workspace">
    <nav class="left-rail" aria-label="编辑工具">
      <button
        v-for="(item, key) in panels"
        :key="key"
        :title="item.title"
        :aria-pressed="ui.activePanel === key && !ui.leftCollapsed"
        @click="ui.togglePanel(key)"
      >
        <i :class="item.icon" />{{ item.label }}
      </button>
      <button class="settings" title="设置" @click="settings.openDialog()"><i class="i-tabler-settings" />设置</button>
    </nav>
    <div v-show="!ui.leftCollapsed" class="library-panel">
      <header>
        <strong>{{ panels[ui.activePanel].title }}</strong>
        <button title="收起左侧面板" @click="ui.leftCollapsed = true">
          <i class="i-tabler-layout-sidebar-left-collapse" />
        </button>
      </header>
      <KeepAlive>
        <component :is="panels[ui.activePanel].view" :key="ui.activePanel" />
      </KeepAlive>
    </div>
  </aside>
</template>

<style scoped>
.left-workspace {
  display: flex;
  background: var(--surface-1);
  border-right: 1px solid var(--border-default);
  flex: none;
}
.left-rail {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: var(--editor-rail-width);
  border-right: 1px solid var(--border-subtle);
  padding: 12px 7px;
  gap: 5px;
  overflow: auto;
  background: var(--surface-2);
}
button {
  border: 0;
  background: transparent;
  border-radius: var(--radius-md);
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  color: var(--text-secondary);
  transition:
    background var(--motion-fast),
    color var(--motion-fast);
}
.left-rail button {
  flex: none;
  flex-direction: column;
  gap: 4px;
  height: 56px;
  font-size: 11px;
  position: relative;
}
.left-rail button i {
  font-size: 21px;
}
button:hover {
  background: var(--brand-50);
  color: var(--brand-600);
}
.left-rail button[aria-pressed='true'] {
  background: var(--brand-100);
  color: var(--brand-600);
  font-weight: 600;
}
.left-rail button[aria-pressed='true']::before {
  content: '';
  position: absolute;
  left: -7px;
  width: 3px;
  top: 12px;
  bottom: 12px;
  background: var(--brand-600);
  border-radius: 0 3px 3px 0;
}
.settings {
  margin-top: auto;
}
.library-panel {
  display: flex;
  flex-direction: column;
  width: var(--left-panel-width);
  min-height: 0;
  overflow: hidden;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: none;
  height: 54px;
  padding: 0 12px 0 18px;
  border-bottom: 1px solid var(--border-subtle);
  font-size: 15px;
  color: var(--text-strong);
}
header button {
  width: 30px;
  height: 30px;
  font-size: 18px;
}
@media (max-height: 620px) {
  .left-rail {
    padding-block: 6px;
    gap: 2px;
  }
  .left-rail button {
    height: 48px;
  }
  .left-rail button i {
    font-size: 18px;
  }
}
</style>
