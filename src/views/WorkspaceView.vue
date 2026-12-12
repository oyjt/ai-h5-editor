<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import PlatformHeader from '@/components/platform/PlatformHeader.vue'
import { useEditorStore } from '@/stores/editor'
import { useUiStore } from '@/stores/ui'
import { useProjects } from '@/composables/useProjects'
import { listAssets } from '@/utils/asset-db'

const router = useRouter()
const ui = useUiStore()
const editor = useEditorStore()
const keyword = ref('')
const { visibleProjects, openProject, createProject } = useProjects()
const recent = computed(() =>
  visibleProjects.value
    .filter((item) => item.name.toLowerCase().includes(keyword.value.trim().toLowerCase()))
    .slice(0, 8),
)
const published = computed(() => visibleProjects.value.filter((item) => item.status === '已发布').length)
const stats = computed(() => [
  { title: '我的作品', value: visibleProjects.value.length, icon: 'i-tabler-folder', path: '/projects' },
  { title: '已发布', value: published.value, icon: 'i-tabler-circle-check', path: '/projects?status=已发布' },
  {
    title: '草稿',
    value: visibleProjects.value.length - published.value,
    icon: 'i-tabler-edit',
    path: '/projects?status=草稿',
  },
  { title: '上传素材', value: listAssets().length, icon: 'i-tabler-photo', path: '/assets?tab=uploads' },
])
</script>

<template>
  <div class="page-shell">
    <PlatformHeader />
    <main class="workspace-page">
      <section class="heading">
        <div>
          <h1>工作台</h1>
          <p>作品与上传素材保存在当前浏览器中</p>
        </div>
        <div class="actions">
          <button @click="router.push('/templates')"><i class="i-tabler-template" />浏览模板</button>
          <button @click="createProject"><i class="i-tabler-plus" />新建作品</button>
          <button class="primary" @click="ui.toggleLauncher(true)"><i class="i-tabler-sparkles" />AI 设计</button>
        </div>
      </section>
      <section class="stats" aria-label="作品概览">
        <button v-for="item in stats" :key="item.title" @click="router.push(item.path)">
          <span class="symbol"><i :class="item.icon" /></span>{{ item.title }}<strong>{{ item.value }}</strong>
        </button>
      </section>
      <section class="recent">
        <div class="heading">
          <h2>最近作品</h2>
          <label class="ds-search-field"
            ><i class="i-tabler-search" /><input v-model="keyword" type="search" placeholder="搜索作品名称"
          /></label>
          <button class="all" @click="router.push('/projects')">全部作品<i class="i-tabler-chevron-right" /></button>
        </div>
        <div v-if="recent.length || !keyword" class="project-grid">
          <button v-for="item in recent" :key="item.id" class="project" @click="openProject(item.id)">
            <span class="cover">
              <img v-if="item.cover" :src="item.cover" alt="" />
              <i v-else class="i-tabler-device-mobile" />
              <em v-if="editor.projectId === item.id">当前作品</em>
            </span>
            <span class="title"
              ><strong>{{ item.name }}</strong
              ><small>{{ item.status }}</small></span
            >
            <span class="info">{{ item.pages }} 页 · {{ item.date }}</span>
          </button>
          <button class="new" @click="createProject"><i class="i-tabler-plus" />新建空白作品</button>
        </div>
        <div v-else class="panel-empty">
          <i class="i-tabler-search-off" />没有找到相关作品<button @click="keyword = ''">清空搜索</button>
        </div>
      </section>
      <section class="links">
        <button @click="router.push('/templates')">
          <i class="i-tabler-template" /><span><strong>模板中心</strong>挑选适合活动的页面布局</span
          ><i class="i-tabler-arrow-up-right" />
        </button>
        <button @click="router.push('/assets')">
          <i class="i-tabler-photo" /><span><strong>素材管理</strong>上传图片并添加到当前页面</span
          ><i class="i-tabler-arrow-up-right" />
        </button>
      </section>
    </main>
  </div>
</template>
<style scoped>
.workspace-page {
  width: min(1320px, calc(100% - 56px));
  margin: auto;
  padding: 30px 0 44px;
}
.heading,
.actions,
button,
.ds-search-field,
.title {
  display: flex;
  align-items: center;
  gap: 10px;
}
.heading {
  margin-bottom: 20px;
}
h1 {
  font-size: 23px;
  color: var(--text-strong);
}
h2 {
  font-size: 17px;
}
p {
  margin-top: 6px;
  color: var(--text-secondary);
  font-size: 13px;
}
.actions,
.ds-search-field {
  margin-left: auto;
}
button {
  font-size: 13px;
  color: var(--text-primary);
  cursor: pointer;
  background: var(--surface-1);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  transition: all var(--motion-base);
  text-align: left;
}
button:hover {
  color: var(--brand-600);
  border-color: var(--brand-300);
  box-shadow: var(--shadow-xs);
}
button i {
  font-size: 17px;
}
.actions button {
  height: 36px;
  padding: 0 14px;
  gap: 6px;
}
.primary {
  background: var(--brand-600);
  color: var(--text-inverse);
  border-color: var(--brand-600);
}
.primary:hover {
  background: var(--brand-700);
  color: var(--text-inverse);
}
.stats,
.project-grid,
.links {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}
.stats button,
.links button {
  padding: 20px;
  border-radius: var(--radius-xl);
}
.symbol {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-lg);
  color: var(--brand-600);
  background: var(--brand-50);
  font-size: 21px;
}
.stats button:nth-child(2) .symbol {
  background: var(--success-50);
  color: var(--success-500);
}
.stats button:nth-child(3) .symbol {
  background: var(--warning-50);
  color: var(--warning-700);
}
.stats strong {
  margin-left: auto;
  font-size: 24px;
  font-weight: 600;
}
.recent {
  margin: 22px 0;
  border-radius: var(--radius-xl);
  background: var(--surface-1);
  border: 1px solid var(--border-default);
  padding: 22px 24px;
}
.ds-search-field {
  height: 34px;
  padding: 0 10px;
  font-size: 13px;
}
.ds-search-field input {
  width: 180px;
}
.all {
  color: var(--brand-600);
  border: 0;
  gap: 4px;
  padding: 7px;
}
.all:hover {
  background: var(--brand-50);
}
.project,
.new {
  display: flex;
  align-items: stretch;
  flex-direction: column;
  border-radius: var(--radius-lg);
  overflow: hidden;
  gap: 8px;
}
.cover {
  display: grid;
  place-items: center;
  position: relative;
  aspect-ratio: 1.85;
  background: linear-gradient(145deg, var(--brand-50), var(--brand-100));
  color: var(--brand-400);
}
.cover > i {
  font-size: 54px;
}
.cover img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 38%;
}
.cover em {
  position: absolute;
  left: 10px;
  top: 10px;
  font-style: normal;
  font-size: 11px;
  padding: 4px 8px;
  color: var(--brand-700);
  background: var(--surface-1);
  border-radius: var(--radius-sm);
}
.title {
  padding: 5px 14px 0;
  font-size: 14px;
}
.title strong {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.title small {
  margin-left: auto;
  white-space: nowrap;
  color: var(--text-secondary);
  font-size: 11px;
}
.info {
  padding: 0 14px 15px;
  color: var(--text-secondary);
  font-size: 12px;
}
.new {
  min-height: 190px;
  border: 1px dashed var(--border-strong);
  background: var(--surface-2);
  justify-content: center;
  align-items: center;
}
.new:hover {
  background: var(--brand-50);
  border-color: var(--brand-400);
}
.links {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.links span {
  display: grid;
  gap: 5px;
  font-size: 12px;
  color: var(--text-secondary);
}
.links button > i:first-child,
.new i {
  font-size: 26px;
  color: var(--brand-600);
}
.links strong {
  font-size: 14px;
  color: var(--text-strong);
}
.links i:last-child {
  margin-left: auto;
  color: var(--text-secondary);
}
@media (max-width: 1200px) {
  .project-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 1024px) {
  .stats,
  .project-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 760px) {
  .workspace-page {
    width: calc(100% - 24px);
    padding-block: 18px;
  }
  .heading {
    flex-wrap: wrap;
  }
  .actions {
    margin: 0;
    gap: 5px;
    flex-wrap: wrap;
  }
  .actions button {
    padding-inline: 8px;
  }
  .recent {
    padding: 14px;
  }
  .project-grid,
  .links {
    grid-template-columns: 1fr;
  }
  .ds-search-field {
    order: 3;
    flex-basis: 100%;
  }
  .all {
    margin-left: auto;
  }
  .stats {
    gap: 8px;
  }
  .stats button {
    padding: 10px;
    gap: 6px;
  }
  .stats strong {
    font-size: 17px;
  }
}
</style>
