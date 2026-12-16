<script setup lang="ts">
import { ref } from 'vue'
import { ElButton, ElDropdown, ElDropdownItem, ElDropdownMenu, ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { useEditorStore } from '@/stores/editor'
import { useHistoryStore } from '@/stores/history'
import { useUiStore } from '@/stores/ui'
import { navItems } from '@/config/navigation'
import { usePageRename } from '@/composables/usePageRename'
import BrandMark from '@/components/platform/BrandMark.vue'
import PublishDialog from '@/components/dialogs/PublishDialog.vue'
import PreviewDialog from '@/components/dialogs/PreviewDialog.vue'

const router = useRouter()
const settings = useSettingsStore()
const editor = useEditorStore()
const ui = useUiStore()
const history = useHistoryStore()
const rename = usePageRename()
const showPublish = ref(false)
const showPreview = ref(false)
const devices = [
  { mode: 'mobile', name: '手机', icon: 'i-tabler-device-mobile' },
  { mode: 'tablet', name: '平板', icon: 'i-tabler-device-tablet' },
] as const
const states = {
  saved: { label: '已保存到本机', icon: 'i-tabler-cloud-check' },
  pending: { label: '正在保存', icon: 'i-tabler-cloud-upload' },
  failed: { label: '保存失败，请重试', icon: 'i-tabler-alert-triangle' },
  unreadable: { label: '读取失败，已暂停保存', icon: 'i-tabler-alert-triangle' },
}
function save() {
  if (editor.savePage()) ElMessage.success('已保存到本机')
  else ElMessage.error('无法保存，请检查浏览器存储空间及权限')
}
</script>

<template>
  <header class="workspace-toolbar">
    <div class="document">
      <ElDropdown
        trigger="click"
        placement="bottom-start"
        @command="(path: string) => (path === '#settings' ? settings.openDialog() : router.push(path))"
      >
        <button class="menu-button" aria-label="菜单" title="菜单">
          <BrandMark /><i class="i-tabler-chevron-down" />
        </button>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem v-for="item in navItems" :key="item.path" :command="item.path"
              ><i :class="item.icon" class="mr-8px" />{{ item.label }}</ElDropdownItem
            >
            <ElDropdownItem command="#settings" divided><i class="i-tabler-settings mr-8px" />设置</ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
      <div class="divider" />
      <button class="page-title" title="重命名页面" @click="rename(editor.currentPageIndex)">
        <span>{{ editor.currentPage.name || '未命名页面' }}</span><i class="i-tabler-pencil" />
      </button>
      <span class="save-state" :class="editor.saveState" role="status" :title="states[editor.saveState].label">
        <i :class="states[editor.saveState].icon" /> <span>{{ states[editor.saveState].label }}</span>
      </span>
    </div>
    <div class="view-tools" role="group" aria-label="编辑与设备">
      <button title="撤销 (Ctrl/⌘ Z)" :disabled="!history.canUndo" @click="editor.undo">
        <i class="i-tabler-arrow-back-up" />
      </button>
      <button title="重做 (Ctrl/⌘ Shift Z)" :disabled="!history.canRedo" @click="editor.redo">
        <i class="i-tabler-arrow-forward-up" />
      </button>
      <div class="divider" />
      <div class="device-switch">
        <button
          v-for="item in devices"
          :key="item.mode"
          :aria-pressed="editor.deviceMode === item.mode"
          :title="item.name + '预览'"
          @click="editor.setDeviceMode(item.mode)"
        >
          <i :class="item.icon" /><span>{{ item.name }}</span>
        </button>
      </div>
    </div>
    <div class="document-actions">
      <button class="launcher" title="快速发起设计 (Ctrl/⌘ K)" @click="ui.toggleLauncher(true)">
        <i class="i-tabler-sparkles" /><span>AI 设计</span><kbd>⌘ K</kbd>
      </button>
      <div class="divider" />
      <button class="save" title="保存" :disabled="editor.saveState === 'unreadable'" @click="save">
        <i class="i-tabler-device-floppy" /><span>保存</span>
      </button>
      <ElButton @click="showPreview = true"><i class="i-tabler-player-play" />预览</ElButton>
      <ElButton type="primary" @click="showPublish = true"><i class="i-tabler-send" />发布</ElButton>
    </div>
  </header>
  <PublishDialog v-model="showPublish" />
  <PreviewDialog v-model="showPreview" />
</template>

<style scoped>
.workspace-toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  height: var(--workspace-toolbar-height);
  padding: 0 18px 0 14px;
  background: var(--surface-1);
  border-bottom: 1px solid var(--border-default);
  z-index: 55;
}
.document,
.view-tools,
.document-actions,
.device-switch,
.save-state,
button {
  display: flex;
  align-items: center;
  gap: 6px;
}
.document {
  min-width: 0;
}
button:not(.el-button) {
  border: none;
  background: none;
  color: var(--text-secondary);
  height: 34px;
  padding: 0 8px;
  border-radius: var(--radius-md);
  font-size: 13px;
  cursor: pointer;
  justify-content: center;
}
button:not(.el-button):hover:enabled {
  background: var(--brand-50);
  color: var(--brand-600);
}
button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
button i {
  font-size: 17px;
  flex: none;
}
button.menu-button {
  padding: 0;
  height: 34px;
}
.menu-button i {
  font-size: 13px;
}
.divider {
  height: 20px;
  width: 1px;
  background: var(--border-default);
  margin: 0 5px;
  flex: none;
}
button.page-title {
  min-width: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-strong);
}
.page-title span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.page-title i {
  color: var(--text-muted);
  font-size: 14px;
}
.save-state {
  color: var(--text-secondary);
  font-size: 12px;
  white-space: nowrap;
  gap: 4px;
}
.save-state i {
  font-size: 16px;
}
.saved i {
  color: var(--success-500);
}
.pending {
  color: var(--brand-600);
}
.failed,
.unreadable {
  color: var(--danger-700);
}
.view-tools {
  gap: 3px;
}
.view-tools > .divider {
  margin: 0 6px;
}
.view-tools > button i {
  font-size: 20px;
}
.device-switch {
  padding: 3px;
  background: var(--surface-3);
  border-radius: var(--radius-md);
  gap: 2px;
}
.device-switch button {
  height: 28px;
  padding: 0 12px;
  border-radius: var(--radius-sm);
  font-size: 12px;
}
.device-switch button[aria-pressed='true'] {
  background: var(--surface-1);
  box-shadow: var(--shadow-xs);
  color: var(--brand-600);
  font-weight: 600;
}
.document-actions {
  justify-content: flex-end;
  gap: 6px;
  white-space: nowrap;
}
.document-actions .el-button {
  height: 34px;
  min-width: 74px;
  margin: 0;
  font-size: 13px;
  padding: 0 13px;
}
.document-actions i {
  font-size: 16px;
}
button.launcher {
  color: var(--brand-600);
  font-weight: 600;
}
kbd {
  font: 11px var(--font-family-sans);
  color: var(--text-secondary);
  padding: 2px 4px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xs);
}
@media (max-width: 1200px) {
  kbd,
  .save-state.saved span,
  .save-state.pending span,
  .save span {
    display: none;
  }
  .document-actions {
    gap: 4px;
  }
}
@media (max-width: 1020px) {
  .device-switch span,
  .launcher span,
  .document-actions .divider {
    display: none;
  }
  .document-actions .el-button {
    min-width: 62px;
    padding: 0 8px;
  }
  .save-state {
    font-size: 11px;
  }
}
</style>
