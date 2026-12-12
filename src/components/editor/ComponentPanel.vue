<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'
import { getAllComponents, createRegisteredComponent } from '@/config/component-registry'
import { useEditorStore } from '@/stores/editor'
import type { ComponentCategory } from '@/types/component'

const editor = useEditorStore()
const keyword = ref('')
const collapsed = ref(new Set<ComponentCategory>())
const categories = {
  basic: '基础组件',
  business: '营销组件',
  display: '展示组件',
  form: '表单组件',
  layout: '布局组件',
  navigation: '导航组件',
  feedback: '反馈组件',
} satisfies Record<ComponentCategory, string>
const groups = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  return (Object.keys(categories) as ComponentCategory[])
    .map((category) => ({
      category,
      label: categories[category],
      items: getAllComponents()
        .filter(
          (item) =>
            item.category === category &&
            `${item.name} ${item.type} ${categories[category]}`.toLowerCase().includes(query),
        )
        .map(({ name, icon, type }) => ({ name, icon, type })),
    }))
    .filter((group) => group.items.length)
})

watch(keyword, () => collapsed.value.clear())
function toggle(category: ComponentCategory) {
  if (collapsed.value.has(category)) collapsed.value.delete(category)
  else collapsed.value.add(category)
}
function clone(item: { type: string }) {
  return createRegisteredComponent(item.type)
}
</script>

<template>
  <label class="panel-search ds-search-field">
    <i class="i-tabler-search" /><input v-model="keyword" type="search" placeholder="搜索组件名称或类型" />
  </label>
  <div class="library-scroll">
    <section v-for="group in groups" :key="group.category">
      <button class="section-title" :aria-expanded="!collapsed.has(group.category)" @click="toggle(group.category)">
        {{ group.label }} <span>{{ group.items.length }}</span>
        <i :class="collapsed.has(group.category) ? 'i-tabler-chevron-right' : 'i-tabler-chevron-down'" />
      </button>
      <VueDraggable
        v-show="!collapsed.has(group.category)"
        :model-value="group.items"
        :group="{ name: 'components', pull: 'clone', put: false }"
        :clone="clone"
        :sort="false"
        item-key="type"
        class="component-grid"
      >
        <button
          v-for="item in group.items"
          :key="item.type"
          class="component-card"
          :title="'点击添加或拖入画布 · ' + item.name"
          @click="editor.addComponent(clone(item))"
        >
          <i :class="item.icon" />{{ item.name }}
        </button>
      </VueDraggable>
    </section>
    <div v-if="!groups.length" class="panel-empty">
      <i class="i-tabler-search-off" />没有找到相关组件
      <button @click="keyword = ''">清空搜索</button>
    </div>
  </div>
</template>

<style scoped>
.library-scroll {
  overflow: auto;
  padding: 0 16px 20px;
}
section + section {
  margin-top: 14px;
}
button {
  display: flex;
  align-items: center;
  border: 0;
  background: none;
  cursor: pointer;
}
.section-title {
  height: 36px;
  width: 100%;
  font-weight: 600;
  color: var(--text-strong);
  font-size: 13px;
  gap: 6px;
}
.section-title span {
  font-size: 11px;
  font-weight: 400;
  color: var(--text-muted);
}
.section-title i {
  margin-left: auto;
  color: var(--text-secondary);
}
.section-title:hover {
  color: var(--brand-600);
}
.component-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.component-card {
  flex-direction: column;
  justify-content: center;
  gap: 7px;
  min-height: 68px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-2);
  font-size: 12px;
  color: var(--text-secondary);
  cursor: grab;
  transition: all var(--motion-fast);
}
.component-card i {
  font-size: 21px;
  color: var(--text-primary);
}
.component-card:hover {
  border-color: var(--brand-300);
  background: var(--brand-50);
  box-shadow: var(--shadow-xs);
}
.component-card:hover,
.component-card:hover i {
  color: var(--brand-600);
}
</style>
