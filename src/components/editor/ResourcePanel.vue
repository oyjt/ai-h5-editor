<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useEditorStore } from '@/stores/editor'
import { useUiStore } from '@/stores/ui'
import { useSettingsStore } from '@/stores/settings'
import { useTemplatesStore } from '@/stores/templates'
import { useTemplateAction } from '@/composables/useTemplateAction'
import { createRegisteredComponent } from '@/config/component-registry'
import { resolveImagesInString } from '@/design/images'
import { assetRef, listAssets } from '@/utils/asset-db'

const editor = useEditorStore()
const templates = useTemplatesStore()
const settings = useSettingsStore()
const ui = useUiStore()
const applyTemplate = useTemplateAction()
const keyword = ref('')
const iconItems = [
  'i-tabler-home',
  'i-tabler-heart',
  'i-tabler-shopping-bag',
  'i-tabler-user',
  'i-tabler-gift',
  'i-tabler-ticket',
  'i-tabler-bell',
  'i-tabler-star',
  'i-tabler-calendar',
  'i-tabler-map-pin',
  'i-tabler-phone',
  'i-tabler-share',
]
const samples = [
  { name: '夏日活动主视觉', file: 'summer-hero.svg', height: '298px' },
  { name: '防晒商品图', file: 'product-sunscreen.svg', height: '180px' },
  { name: '耳机商品图', file: 'product-headphones.svg', height: '180px' },
].map((item) => ({ ...item, src: `${import.meta.env.BASE_URL}marketing/${item.file}` }))
const assets = computed(() =>
  [...listAssets().map((item) => ({ name: item.name, src: assetRef(item.id), height: 'auto' })), ...samples].filter(
    (item) => item.name.toLowerCase().includes(keyword.value.trim().toLowerCase()),
  ),
)

function addAsset(item: (typeof assets.value)[number]) {
  editor.addComponent(
    createRegisteredComponent(
      'image',
      {
        src: item.src,
        alt: item.name,
        width: '100%',
        height: item.height,
        objectFit: 'cover',
        borderRadius: '10px',
      },
      { margin: '8px 10px', textAlign: 'center' },
    ),
  )
}
async function copyIcon(icon: string) {
  try {
    await navigator.clipboard.writeText(icon)
    ElMessage.success(`已复制 ${icon}`)
  } catch {
    ElMessage.info(icon)
  }
}
onMounted(() => templates.loadCustomTemplates())
</script>

<template>
  <div class="resource-panel">
    <template v-if="ui.activePanel === 'templates'">
      <div class="panel-bar">
        应用后替换当前页<button @click="$router.push('/templates')">
          全部模板<i class="i-tabler-chevron-right" />
        </button>
      </div>
      <div class="resources">
        <article v-for="item in templates.getAllTemplatesList().slice(0, 8)" :key="item.id">
          <img :src="resolveImagesInString(item.thumbnail, settings.imageSource)" alt="" loading="lazy" />
          <div>
            <strong>{{ item.name }}</strong
            ><small>{{ item.description }}</small
            ><button @click="applyTemplate(item.id)">应用模板</button>
          </div>
        </article>
      </div>
    </template>
    <template v-else-if="ui.activePanel === 'assets'">
      <div class="panel-bar">
        点击图片添加到画布<button @click="$router.push('/assets')">管理素材<i class="i-tabler-chevron-right" /></button>
      </div>
      <label class="panel-search ds-search-field"
        ><i class="i-tabler-search" /><input v-model="keyword" type="search" placeholder="搜索素材"
      /></label>
      <div v-if="assets.length" class="resources assets">
        <button v-for="item in assets" :key="item.src" @click="addAsset(item)">
          <img :src="resolveImagesInString(item.src, settings.imageSource)" alt="" /><span>{{ item.name }}</span>
        </button>
      </div>
      <div v-else class="panel-empty"><i class="i-tabler-photo-off" />没有找到素材</div>
    </template>
    <template v-else>
      <div class="panel-bar">点击复制图标类名</div>
      <div class="resources icons">
        <button v-for="icon in iconItems" :key="icon" :title="icon" @click="copyIcon(icon)"><i :class="icon" /></button>
      </div>
    </template>
  </div>
</template>
<style scoped>
.resource-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.resources {
  padding: 0 14px 16px;
  display: grid;
  gap: 10px;
  overflow: auto;
}
article,
.resources button {
  border: 1px solid var(--border-default);
  background: var(--surface-1);
  border-radius: var(--radius-md);
  padding: 8px;
  font-size: 13px;
}
article {
  display: grid;
  grid-template-columns: 78px minmax(0, 1fr);
  gap: 12px;
}
img {
  display: block;
  width: 100%;
  height: 104px;
  object-fit: cover;
  border-radius: var(--radius-sm);
}
article div {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
small {
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.5;
}
.resources button {
  cursor: pointer;
  color: var(--text-primary);
}
.resources article button {
  margin-top: auto;
  font-size: 12px;
  padding: 5px;
  color: var(--brand-600);
}
.resources button:hover {
  background: var(--brand-50);
  border-color: var(--brand-300);
}
.assets {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.assets span {
  display: block;
  margin-top: 6px;
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
  font-size: 12px;
}
.icons {
  grid-template-columns: repeat(4, 1fr);
}
.icons button {
  font-size: 22px;
  aspect-ratio: 1;
  display: grid;
  place-items: center;
}
</style>
