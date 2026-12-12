<script setup lang="ts">
import { ElMessageBox } from 'element-plus'
import { useEditorStore } from '@/stores/editor'
import { usePageRename } from '@/composables/usePageRename'

const editor = useEditorStore()
const rename = usePageRename()

async function remove(index: number) {
  const page = editor.pages[index]
  const confirmed = await ElMessageBox.confirm(`确定删除“${page.name}”吗？`, '删除页面', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    confirmButtonClass: 'el-button--danger',
  }).catch(() => false)
  if (confirmed) editor.deletePage(editor.pages.findIndex((item) => item.id === page.id))
}
</script>

<template>
  <div class="panel-bar">
    共 {{ editor.pages.length }} 页
    <button @click="editor.addPage()"><i class="i-tabler-plus" />新增页面</button>
  </div>
  <div class="page-manager-list">
    <article
      v-for="(page, index) in editor.pages"
      :key="page.id"
      class="page-manager-item"
      :class="{ active: editor.currentPageIndex === index }"
    >
      <button
        class="page-copy"
        :aria-current="index === editor.currentPageIndex"
        @click="editor.switchPage(index)"
        @dblclick="rename(index)"
      >
        <span>{{ String(index + 1).padStart(2, '0') }}</span>
        <strong>{{ page.name }}</strong><small>{{ page.components.length }} 个组件</small>
      </button>
      <div class="page-actions">
        <button title="重命名" @click="rename(index)"><i class="i-tabler-pencil" /></button>
        <button title="页面上移" :disabled="index === 0" @click="editor.movePage(index, 'up')">
          <i class="i-tabler-arrow-up" />
        </button>
        <button title="页面下移" :disabled="index === editor.pages.length - 1" @click="editor.movePage(index, 'down')">
          <i class="i-tabler-arrow-down" />
        </button>
        <button title="复制页面" @click="editor.duplicatePage(index)"><i class="i-tabler-copy" /></button>
        <button title="删除页面" :disabled="editor.pages.length === 1" @click="remove(index)">
          <i class="i-tabler-trash" />
        </button>
      </div>
    </article>
  </div>
</template>

<style scoped>
.page-manager-list {
  overflow: auto;
  padding: 0 14px 12px;
}
.page-manager-item {
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-default);
  margin-bottom: 10px;
}
.page-manager-item:hover {
  background: var(--surface-2);
}
.page-manager-item.active {
  border-color: var(--border-brand);
  background: var(--brand-50);
}
button {
  border: 0;
  background: none;
  cursor: pointer;
  color: var(--text-secondary);
  border-radius: var(--radius-sm);
}
.page-copy {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr);
  align-items: center;
  gap: 4px 10px;
  padding: 12px;
  width: 100%;
  text-align: left;
}
.page-copy span {
  grid-row: span 2;
  background: var(--surface-3);
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 600;
}
.active .page-copy span {
  background: var(--brand-600);
  color: var(--text-inverse);
}
.page-copy strong {
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text-strong);
}
.page-copy small {
  font-size: 11px;
}
.page-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  padding: 0 10px 8px;
  opacity: 0;
}
.page-manager-item:is(:hover, :focus-within, .active) .page-actions {
  opacity: 1;
}
.page-actions button {
  display: grid;
  place-items: center;
  width: 28px;
  height: 26px;
  font-size: 16px;
}
.page-actions button:hover:enabled {
  color: var(--brand-600);
  background: var(--brand-100);
}
.page-actions button:last-child:hover:enabled {
  color: var(--danger-500);
  background: var(--danger-50);
}
.page-actions button:disabled {
  opacity: 0.32;
  cursor: not-allowed;
}
</style>
