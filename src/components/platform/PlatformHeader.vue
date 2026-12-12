<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { ElPopover } from 'element-plus'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore } from '@/stores/ui'
import { useAgentStore } from '@/stores/agent'
import { navItems } from '@/config/navigation'
import BrandMark from './BrandMark.vue'

const route = useRoute()
const router = useRouter()
const settings = useSettingsStore()
const ui = useUiStore()
const agent = useAgentStore()
</script>

<template>
  <header class="platform-header">
    <button class="brand" aria-label="返回工作台" @click="router.push('/workspace')">
      <BrandMark /><strong>AI H5 Editor</strong>
    </button>
    <nav class="top-nav" aria-label="平台导航">
      <button
        v-for="item in navItems"
        :key="item.path"
        :title="item.label"
        :aria-label="item.label"
        :aria-current="route.path === item.path ? 'page' : undefined"
        @click="router.push(item.path)"
      >
        <i :class="item.icon" /><span>{{ item.label }}</span>
      </button>
    </nav>
    <label class="global-search ds-search-field">
      <i class="i-tabler-search" />
      <input
        placeholder="描述需求，发起 AI 设计"
        readonly
        @click="ui.toggleLauncher(true)"
        @keydown.enter="ui.toggleLauncher(true)"
      />
      <kbd>⌘ K</kbd>
    </label>
    <div class="header-actions">
      <ElPopover trigger="click" placement="bottom-end" title="任务通知" :width="248">
        <template #reference>
          <button title="任务通知" aria-label="任务通知">
            <i class="i-tabler-bell" /><em v-if="agent.hasRunning" />
          </button>
        </template>
        <p>{{ agent.hasRunning ? 'AI 设计任务正在执行' : '当前没有进行中的任务' }}</p>
        <button class="tasks" @click="ui.toggleLauncher(true)">查看最近任务</button>
      </ElPopover>
      <button title="本机设置" aria-label="设置" @click="settings.openDialog()"><i class="i-tabler-settings" /></button>
      <button class="editor-link" title="打开编辑器" aria-label="打开编辑器" @click="router.push('/')">
        <i class="i-tabler-pencil" /><span>编辑器</span>
      </button>
    </div>
  </header>
</template>

<style scoped>
.platform-header,
.top-nav,
.header-actions,
.global-search,
button {
  display: flex;
  align-items: center;
}
.platform-header {
  height: 64px;
  gap: 22px;
  padding: 0 24px;
  background: var(--surface-1);
  border-bottom: 1px solid var(--border-default);
  position: sticky;
  top: 0;
  z-index: 60;
}
button {
  flex: none;
  gap: 6px;
  height: 34px;
  border: 0;
  background: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  color: var(--text-secondary);
  font-size: 13px;
  justify-content: center;
  white-space: nowrap;
  position: relative;
}
button:hover {
  background: var(--brand-50);
  color: var(--brand-600);
}
.brand {
  font-size: 16px;
  color: var(--text-strong);
  gap: 9px;
}
.brand:hover {
  background: none;
}
.top-nav {
  gap: 2px;
  white-space: nowrap;
  height: 100%;
}
.top-nav button {
  padding: 0 12px;
}
.top-nav button i {
  font-size: 16px;
}
.top-nav button[aria-current='page'] {
  color: var(--brand-600);
  font-weight: 600;
}
.top-nav button[aria-current='page']::after {
  position: absolute;
  content: '';
  bottom: -15px;
  height: 2px;
  left: 10px;
  right: 10px;
  background: var(--brand-600);
}
.global-search {
  margin-left: auto;
  gap: 7px;
  min-width: 0;
  width: min(300px, 20vw);
  height: 34px;
  padding: 0 10px;
}
.global-search input {
  min-width: 0;
  flex: 1;
  font-size: 12px;
  cursor: pointer;
}
.global-search kbd {
  font: 11px var(--font-family-sans);
  padding: 2px 5px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xs);
}
.header-actions {
  gap: 5px;
}
.header-actions button {
  width: 34px;
}
.header-actions i {
  font-size: 18px;
}
.header-actions em {
  position: absolute;
  right: 6px;
  top: 6px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--danger-500);
}
.header-actions .editor-link {
  margin-left: 8px;
  background: var(--brand-600);
  color: var(--text-inverse);
  width: auto;
  padding: 0 12px;
}
.header-actions .editor-link:hover {
  background: var(--brand-700);
}
.editor-link i {
  font-size: 15px;
}
.tasks {
  color: var(--brand-600);
  margin-top: 6px;
}
@media (max-width: 1280px) {
  .platform-header {
    gap: 10px;
    padding-inline: 16px;
  }
  .top-nav button {
    padding: 0 8px;
  }
  .global-search kbd {
    display: none;
  }
}
@media (max-width: 1120px) {
  .global-search {
    display: none;
  }
  .header-actions {
    margin-left: auto;
  }
}
@media (max-width: 960px) {
  .top-nav button span {
    display: none;
  }
  .top-nav button {
    width: 36px;
  }
  .top-nav button[aria-current='page']::after {
    left: 2px;
    right: 2px;
  }
}
@media (max-width: 620px) {
  .platform-header {
    padding-inline: 7px;
    gap: 5px;
  }
  .brand strong,
  .editor-link span {
    display: none;
  }
  .top-nav {
    overflow-x: auto;
  }
  .top-nav button {
    width: 30px;
  }
  .header-actions {
    gap: 1px;
  }
  .header-actions button {
    width: 29px;
  }
  .header-actions .editor-link {
    margin-left: 0;
    padding-inline: 7px;
  }
}
</style>
