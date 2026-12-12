<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import PlatformHeader from '@/components/platform/PlatformHeader.vue'
import { useProjects } from '@/composables/useProjects'

const { projects, createProject, openProject, duplicateProject, toggleTrash } = useProjects()
const keyword = ref('')
const statuses = ['全部', '已发布', '草稿', '回收站'] as const
const initialStatus = useRoute().query.status
const status = ref<(typeof statuses)[number]>(statuses.find((s) => s === initialStatus) ?? '全部')
const filtered = computed(() =>
  projects.value.filter((item) => {
    const matches =
      status.value === '回收站'
        ? item.trashed
        : !item.trashed && (status.value === '全部' || item.status === status.value)
    return matches && item.name.toLowerCase().includes(keyword.value.trim().toLowerCase())
  }),
)
</script>

<template>
  <div class="page-shell">
    <PlatformHeader />
    <main class="page">
      <div class="page-head">
        <div class="page-title">
          <h1>我的作品</h1>
          <p>管理所有 H5 营销项目与发布状态</p>
        </div>
        <button class="primary" @click="createProject"><i class="i-tabler-plus" /> 新建作品</button>
      </div>

      <section class="panel">
        <div class="filters">
          <div class="tabs" role="tablist">
            <button v-for="item in statuses" :key="item" :class="{ active: status === item }" @click="status = item">
              {{ item }}
            </button>
          </div>
          <label class="search ds-search-field"
            ><i class="i-tabler-search" /><input v-model="keyword" placeholder="搜索作品名称"
          /></label>
        </div>

        <div v-if="filtered.length" class="projects-table">
          <div class="project-row project-row-head">
            <span>作品名称</span><span>状态</span><span>页面数</span><span>更新时间</span
            ><span class="operation-head">操作</span>
          </div>
          <div v-for="item in filtered" :key="item.id" class="project-row">
            <span class="project-cell">
              <span class="thumb"
                ><img v-if="item.cover" :src="item.cover" alt="" /><i v-else class="i-tabler-device-mobile"
              /></span>
              <span class="project-name"
                ><strong>{{ item.name }}</strong
                ><small>H5 营销页面</small></span
              >
            </span>
            <span
              ><em :class="{ draft: item.status === '草稿' }">{{ item.status }}</em></span
            >
            <span>{{ item.pages }} 页</span>
            <span class="updated-at">{{ item.date }}</span>
            <span class="ops">
              <button v-if="item.trashed" @click="toggleTrash(item)">恢复</button>
              <template v-else>
                <button @click="openProject(item.id)">编辑</button>
                <button @click="duplicateProject(item.id)">复制</button>
                <button class="danger" @click="toggleTrash(item)">删除</button>
              </template>
            </span>
          </div>
        </div>

        <div v-else class="empty">
          <i :class="status === '回收站' ? 'i-tabler-trash' : 'i-tabler-search-off'" /><strong>{{
            status === '回收站' ? '回收站暂无作品' : '没有找到相关作品'
          }}</strong
          ><span>{{ status === '回收站' ? '删除的作品会暂存在这里' : '换一个关键词或状态试试' }}</span>
        </div>

        <footer v-if="filtered.length" class="table-footer">
          <span>共 {{ filtered.length }} 个作品</span>
          <span>仅保存在当前浏览器</span>
        </footer>
      </section>
    </main>
  </div>
</template>

<style scoped>
.page-shell {
  min-height: 100%;
  background: var(--surface-0);
}
.page {
  width: min(1320px, calc(100% - 48px));
  margin: 0 auto;
  padding: 24px 0 48px;
}
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.page-title h1 {
  margin: 0 0 5px;
  color: var(--text-strong);
  font-size: 22px;
  line-height: 1.25;
}
.page-title p {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--font-size-md);
}
.primary {
  height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--radius-md);
  background: var(--brand-600);
  color: var(--text-inverse);
  box-shadow: var(--shadow-brand);
  cursor: pointer;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}
.primary:hover {
  background: var(--brand-500);
}
.panel {
  width: 100%;
  background: var(--surface-1);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xl);
  overflow: hidden;
  box-shadow: var(--shadow-xs);
}
.filters {
  min-height: 58px;
  padding: 0 16px;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}
.tabs {
  display: flex;
  gap: 4px;
  align-items: center;
}
.tabs button {
  height: 32px;
  padding: 0 13px;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: var(--font-size-md);
  transition: all var(--motion-base) var(--ease-standard);
}
.tabs button:hover {
  color: var(--brand-600);
  background: var(--brand-50);
}
.tabs button.active {
  background: var(--brand-100);
  color: var(--brand-600);
  font-weight: 600;
}
.search {
  width: 260px;
  height: 34px;
  display: flex;
  align-items: center;
  padding: 0 10px;
  color: var(--text-muted);
  flex: 0 0 auto;
}
.search input {
  width: 100%;
  margin-left: 6px;
  font-size: var(--font-size-md);
}
.projects-table {
  width: 100%;
  display: block;
  overflow: hidden;
}
.project-row {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(280px, 2.3fr) minmax(100px, 0.75fr) minmax(90px, 0.65fr) minmax(170px, 1.15fr) minmax(
      210px,
      1fr
    );
  align-items: center;
  min-height: 68px;
  padding: 0 18px;
  border-bottom: 1px solid var(--border-subtle);
  font-size: var(--font-size-md);
  color: var(--text-secondary);
  box-sizing: border-box;
}
.project-row:last-child {
  border-bottom: 0;
}
.project-row-head {
  min-height: 42px;
  background: var(--surface-2);
  color: var(--text-muted);
  font-size: var(--font-size-sm);
  font-weight: 500;
}
.operation-head {
  text-align: left;
}
.project-cell {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}
.project-name {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.project-name strong {
  overflow: hidden;
  color: var(--text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--font-size-md);
  font-weight: 600;
}
.project-name small {
  font-size: 9px;
  color: var(--text-muted);
}
.thumb {
  width: 38px;
  height: 44px;
  flex: 0 0 38px;
  border-radius: 7px;
  display: grid;
  place-items: center;
  color: #fff;
  font-size: 18px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.16);
}
.thumb {
  background: var(--brand-100);
  color: var(--brand-600);
  overflow: hidden;
}
.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.project-row em {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 11px;
  font-style: normal;
  font-size: var(--font-size-xs);
  background: var(--success-50);
  color: var(--success-500);
}
.project-row em.draft {
  background: var(--surface-3);
  color: var(--text-muted);
}
.updated-at {
  font-variant-numeric: tabular-nums;
}
.ops {
  display: flex;
  align-items: center;
  gap: 4px;
  justify-content: flex-start;
  white-space: nowrap;
}
.ops button {
  height: 28px;
  padding: 0 9px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--brand-600);
  cursor: pointer;
  font-size: var(--font-size-sm);
  transition:
    background-color var(--motion-base),
    color var(--motion-base);
}
.ops button:hover {
  background: var(--brand-50);
}
.ops .danger {
  color: var(--danger-500);
}
.ops .danger:hover {
  background: var(--danger-50);
}
.table-footer {
  height: 46px;
  padding: 0 18px;
  border-top: 1px solid var(--border-subtle);
  background: var(--surface-2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--text-muted);
  font-size: var(--font-size-xs);
}
.empty {
  height: 300px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
}
.empty i {
  font-size: 34px;
  color: var(--brand-300);
}
.empty strong {
  margin-top: 10px;
  color: var(--text-secondary);
  font-size: var(--font-size-base);
}
.empty span {
  margin-top: 5px;
  font-size: var(--font-size-sm);
}
@media (max-width: 1180px) {
  .page {
    width: calc(100% - 40px);
  }
  .project-row {
    grid-template-columns: minmax(240px, 2fr) 100px 90px 160px 180px;
  }
  .projects-table {
    overflow-x: auto;
  }
  .project-row {
    min-width: 930px;
  }
}
@media (max-width: 760px) {
  .page {
    width: calc(100% - 28px);
    padding-top: 18px;
  }
  .page-head {
    align-items: flex-start;
    gap: 12px;
  }
  .filters {
    align-items: stretch;
    flex-direction: column;
    padding: 12px;
  }
  .tabs {
    overflow: auto;
  }
  .search {
    width: 100%;
    box-sizing: border-box;
  }
}
</style>
