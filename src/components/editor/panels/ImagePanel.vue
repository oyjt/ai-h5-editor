<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { useImageRetry } from '@/composables/useImageRetry'
import { computed, nextTick, ref, watch } from 'vue'
import { ElImageViewer, ElMessage } from 'element-plus'
import { useEditorStore } from '@/stores/editor'
import { resolveImagesInString } from '@/design/images'
import { useSettingsStore } from '@/stores/settings'
import { MAX_ASSET_SIZE, assetRef, listAssets, saveAsset } from '@/utils/asset-db'

import PropsPanel from './PropsPanel.vue'
import { getComponentConfig } from '@/config/component-registry'

const editorStore = useEditorStore()
const pickingBackground = ref(false)
const imageInput = ref<HTMLInputElement | null>(null)
const assetName = ref('图片素材')
const viewerOpen = ref(false)
// 在查看器卸载前消费 Esc，避免同一次按键清空画布选区。
useEventListener(window, 'keydown', (event) => {
  if (viewerOpen.value && event.key === 'Escape') {
    event.stopPropagation()
    viewerOpen.value = false
  }
}, { capture: true })
const cropSelect = ref<HTMLSelectElement>()
function focusCrop() {
  sections.value.style = true
  nextTick(() => cropSelect.value?.focus())
}
const imageFailed = ref(false)
const retry = useImageRetry()
function retryImage() {
  if (!previewSrc.value) return chooseImage()
  imageFailed.value = false
  retry.emit(previewSrc.value)
}
const assetDimensions = ref('')
const assetSize = ref('图片素材')
const sections = ref<Record<string, boolean>>({
  image: true,
  link: true,
  style: true,
  background: true,
  advanced: false,
})

const selectedComponent = computed(() => editorStore.selectedComponent)
const componentConfig = computed(() =>
  selectedComponent.value ? getComponentConfig(selectedComponent.value.type) : null,
)
const selectedImageSrc = computed(() => String(selectedComponent.value?.props?.src || ''))
const imageWidth = computed(() => String(selectedComponent.value?.props?.width || '100%').replace('%', ''))
const imageHeight = computed(() => String(selectedComponent.value?.props?.height || 'auto').replace('px', ''))
const imageRadius = computed(() => String(selectedComponent.value?.props?.borderRadius || '0').replace('px', ''))
const imageObjectFit = computed(() => String(selectedComponent.value?.props?.objectFit || 'cover'))
const imageObjectPosition = computed(() => String(selectedComponent.value?.props?.objectPosition || 'center center'))
const imageOpacity = computed(() => Math.round(Number(selectedComponent.value?.styles?.opacity ?? 1) * 100))
const imageBackground = computed(() => String(selectedComponent.value?.styles?.backgroundColor || '#FFFFFF'))
const imageAlign = computed(() => String(selectedComponent.value?.styles?.textAlign || 'center'))
const imageLinkMode = computed(() =>
  selectedComponent.value?.events?.clickAction?.type === 'navigate' ? 'navigate' : 'none',
)
const imageLinkTarget = computed(() => String(selectedComponent.value?.events?.clickAction?.url || '/activity-detail'))
const imageMargin = computed(() => {
  const parts = String(selectedComponent.value?.styles?.margin || '0')
    .trim()
    .split(/\s+/)
  if (parts.length === 1) parts.push(parts[0])
  if (parts.length === 2)
    return {
      top: parseFloat(parts[0]) || 0,
      right: parseFloat(parts[1]) || 0,
      bottom: parseFloat(parts[0]) || 0,
      left: parseFloat(parts[1]) || 0,
    }
  if (parts.length === 3)
    return {
      top: parseFloat(parts[0]) || 0,
      right: parseFloat(parts[1]) || 0,
      bottom: parseFloat(parts[2]) || 0,
      left: parseFloat(parts[1]) || 0,
    }
  return {
    top: parseFloat(parts[0]) || 0,
    right: parseFloat(parts[1]) || 0,
    bottom: parseFloat(parts[2]) || 0,
    left: parseFloat(parts[3]) || 0,
  }
})

function toggleSection(key: string) {
  sections.value[key] = !sections.value[key]
}
function updateImageProp(key: string, value: unknown) {
  if (selectedComponent.value) editorStore.updateComponentProps(selectedComponent.value.id, { [key]: value })
}
function updateImageStyle(key: string, value: string | number) {
  if (selectedComponent.value) editorStore.updateComponentStyles(selectedComponent.value.id, { [key]: value })
}
function updateImageMargin(edge: 'top' | 'bottom', value: string) {
  if (!selectedComponent.value) return
  const numeric = Math.max(0, Number(value) || 0)
  const current = imageMargin.value
  const next = edge === 'top' ? { ...current, top: numeric } : { ...current, bottom: numeric }
  editorStore.updateComponentStyles(selectedComponent.value.id, {
    margin: `${next.top}px ${next.right}px ${next.bottom}px ${next.left}px`,
  })
}
function updateImageOpacity(value: string) {
  updateImageStyle('opacity', Math.min(100, Math.max(0, Number(value) || 0)) / 100)
}
function updateImageLink(mode: string, target = imageLinkTarget.value) {
  if (!selectedComponent.value) return
  const events = { ...selectedComponent.value.events }
  if (mode === 'navigate') events.clickAction = { type: 'navigate', url: target }
  else delete events.clickAction
  editorStore.updateComponent(selectedComponent.value.id, { events })
}
function chooseImage(background = false) {
  pickingBackground.value = background
  imageInput.value?.click()
}
function resetCrop() {
  if (!selectedComponent.value) return
  editorStore.updateComponentProps(selectedComponent.value.id, { objectFit: 'cover', objectPosition: 'center center' })
  ElMessage.success('已重置裁切区域')
}
async function handleImageChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !selectedComponent.value) return
  if (!file.type.startsWith('image/')) return ElMessage.error('请选择图片文件')
  if (file.size > MAX_ASSET_SIZE) return ElMessage.error('图片不能超过 10MB')
  const target = selectedComponent.value
  const background = pickingBackground.value
  try {
    const meta = await saveAsset(file)
    if (target !== selectedComponent.value) return
    if (background) {
      editorStore.updateComponentStyles(target.id, {
        backgroundImage: `url("${assetRef(meta.id)}")`,
        backgroundSize: 'cover',
      })
    } else editorStore.updateComponentProps(target.id, { src: assetRef(meta.id), alt: file.name })
    ElMessage.success('图片已保存到本机素材库')
  } catch (error) {
    console.error(error)
    ElMessage.error('保存图片失败，浏览器可能禁用了本地存储')
  }
}
const settingsStore = useSettingsStore()
const previewSrc = computed(() =>
  resolveImagesInString(String(selectedImageSrc.value || ''), settingsStore.imageSource),
)
function refreshAssetMeta(rawSrc: string) {
  assetDimensions.value = ''
  assetName.value = '图片素材'
  assetSize.value = '图片素材'
  if (!rawSrc) return
  const src = resolveImagesInString(rawSrc, settingsStore.imageSource)
  const local = rawSrc.startsWith('asset://') ? listAssets().find((item) => item.id === rawSrc.slice(8)) : undefined
  if (local) {
    assetName.value = local.name
    assetSize.value = `${(local.size / 1024).toFixed(local.size > 1024 * 1024 ? 0 : 1)}KB`
    if (local.width && local.height) assetDimensions.value = `${local.width} × ${local.height}`
    return
  }
  if (!src.startsWith('data:')) {
    const clean = src.split('?')[0]
    assetName.value = clean.split('/').pop() || '图片素材'
    try {
      assetName.value = decodeURIComponent(assetName.value)
    } catch {
      /* 保留原始文件名 */
    }
    assetSize.value = '图片素材'
  }
}

function onImageLoad(event: Event) {
  const image = event.target as HTMLImageElement
  assetDimensions.value = `${image.naturalWidth} × ${image.naturalHeight}`
}

watch([selectedImageSrc, previewSrc], ([raw]) => {
  viewerOpen.value = false
  imageFailed.value = false
  refreshAssetMeta(raw)
}, { immediate: true })
</script>
<template>
  <div v-if="selectedComponent && componentConfig" class="image-panel">
    <input ref="imageInput" class="hidden-file" type="file" accept="image/*" @change="handleImageChange" />
    <section class="setting-section">
      <button class="section-caption" :aria-expanded="sections.image" @click="toggleSection('image')">
        <strong>图片设置</strong><i :class="sections.image ? 'i-tabler-chevron-up' : 'i-tabler-chevron-down'" />
      </button>
      <div v-show="sections.image" class="section-content">
        <div class="asset-row">
          <button v-if="imageFailed || !previewSrc" class="retry" @click="retryImage">
            <i class="i-tabler-photo-off" />{{ previewSrc ? '点击重试' : '选择图片' }}
          </button>
          <button v-else class="asset-preview" title="查看大图" aria-label="查看大图" @click="viewerOpen = true">
            <img :key="previewSrc" :src="previewSrc" alt="当前图片" @load="onImageLoad" @error="imageFailed = true" />
            <i class="i-tabler-zoom-in" />
          </button>
          <ElImageViewer v-if="viewerOpen" teleported :url-list="[previewSrc]" @close="viewerOpen = false" />
          <div class="asset-info">
            <strong :title="assetName">{{ assetName }}</strong
            ><span>{{ imageFailed ? '图片加载失败' : [assetDimensions, assetSize].filter(Boolean).join(' · ') }}</span>
            <div class="asset-actions">
              <button @click="chooseImage()"><i class="i-tabler-replace" />更换图片</button
              ><button title="调整裁切方式和图片位置" @click="focusCrop"><i class="i-tabler-crop" />裁切</button>
              <button title="重置图片裁切" aria-label="重置图片裁切" @click="resetCrop"><i class="i-tabler-restore" /></button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="setting-section">
      <button class="section-caption" :aria-expanded="sections.link" @click="toggleSection('link')">
        <strong>链接设置</strong><i :class="sections.link ? 'i-tabler-chevron-up' : 'i-tabler-chevron-down'" />
      </button>
      <div v-show="sections.link" class="section-content">
        <label class="field-row"
          ><span>跳转链接</span
          ><select :value="imageLinkMode" @change="updateImageLink(($event.target as HTMLSelectElement).value)">
            <option value="navigate">自定义页面</option>
            <option value="none">无跳转</option>
          </select></label
        >
        <label v-if="imageLinkMode === 'navigate'" class="field-row"
          ><span>选择页面</span
          ><select
            :value="imageLinkTarget"
            @change="updateImageLink('navigate', ($event.target as HTMLSelectElement).value)"
          >
            <option value="/activity-detail">活动详情页</option>
            <option value="/goods">商品列表页</option>
            <option value="/signup">报名页面</option>
          </select></label
        >
        <label class="field-row"
          ><span>内容对齐</span>
          <div class="align-group">
            <button
              title="左对齐"
              :class="{ active: imageAlign === 'left' }"
              @click.prevent="updateImageStyle('textAlign', 'left')"
            >
              <i class="i-tabler-align-left" /></button
            ><button
              title="居中"
              :class="{ active: imageAlign === 'center' }"
              @click.prevent="updateImageStyle('textAlign', 'center')"
            >
              <i class="i-tabler-align-center" /></button
            ><button
              title="右对齐"
              :class="{ active: imageAlign === 'right' }"
              @click.prevent="updateImageStyle('textAlign', 'right')"
            >
              <i class="i-tabler-align-right" /></button
            ><button
              title="拉伸填充"
              :class="{ active: imageObjectFit === 'fill' }"
              @click.prevent="updateImageProp('objectFit', 'fill')"
            >
              <i class="i-tabler-align-justified" />
            </button></div
        ></label>
      </div>
    </section>

    <section class="setting-section">
      <button class="section-caption" :aria-expanded="sections.style" @click="toggleSection('style')">
        <strong>样式设置</strong><i :class="sections.style ? 'i-tabler-chevron-up' : 'i-tabler-chevron-down'" />
      </button>
      <div v-show="sections.style" class="section-content">
        <div class="sub-caption">尺寸与位置</div>
        <div class="two-col">
          <label class="field-row compact"
            ><span>宽度</span>
            <div class="unit-input">
              <input
                :value="imageWidth"
                type="number"
                min="1"
                max="100"
                @input="updateImageProp('width', `${($event.target as HTMLInputElement).value}%`)"
              /><em>%</em>
            </div></label
          ><label class="field-row compact"
            ><span>高度</span>
            <div class="unit-input">
              <input
                :value="imageHeight"
                placeholder="自动"
                @change="
                  updateImageProp(
                    'height',
                    ($event.target as HTMLInputElement).value === 'auto'
                      ? 'auto'
                      : `${($event.target as HTMLInputElement).value.replace('px', '')}px`,
                  )
                "
              /><em v-if="imageHeight !== 'auto'">px</em>
            </div></label
          ><label class="field-row compact"
            ><span>上边距</span>
            <div class="unit-input">
              <input
                :value="imageMargin.top"
                type="number"
                min="0"
                @input="updateImageMargin('top', ($event.target as HTMLInputElement).value)"
              /><em>px</em>
            </div></label
          ><label class="field-row compact"
            ><span>下边距</span>
            <div class="unit-input">
              <input
                :value="imageMargin.bottom"
                type="number"
                min="0"
                @input="updateImageMargin('bottom', ($event.target as HTMLInputElement).value)"
              /><em>px</em>
            </div></label
          >
        </div>
        <label class="field-row"
          ><span>圆角</span>
          <div class="unit-input">
            <input
              :value="imageRadius"
              type="number"
              min="0"
              max="80"
              @input="updateImageProp('borderRadius', `${($event.target as HTMLInputElement).value}px`)"
            /><em>px</em>
          </div></label
        >
        <label class="field-row"
          ><span>图片位置</span
          ><select
            :value="imageObjectPosition"
            @change="updateImageProp('objectPosition', ($event.target as HTMLSelectElement).value)"
          >
            <option value="center center">居中</option>
            <option value="center top">顶部</option>
            <option value="center bottom">底部</option>
            <option value="left center">左侧</option>
            <option value="right center">右侧</option>
          </select></label
        >
        <label class="field-row"
          ><span>裁切方式</span
          ><select
            ref="cropSelect"
            :value="imageObjectFit"
            @change="updateImageProp('objectFit', ($event.target as HTMLSelectElement).value)"
          >
            <option value="cover">填充裁切</option>
            <option value="contain">完整显示</option>
            <option value="fill">拉伸填充</option>
          </select></label
        >
      </div>
    </section>

    <section class="setting-section">
      <button class="section-caption" :aria-expanded="sections.background" @click="toggleSection('background')">
        <strong>背景设置</strong><i :class="sections.background ? 'i-tabler-chevron-up' : 'i-tabler-chevron-down'" />
      </button>
      <div v-show="sections.background" class="section-content">
        <label class="field-row"
          ><span>背景颜色</span>
          <div class="color-control">
            <input
              :value="imageBackground"
              type="color"
              @input="updateImageStyle('backgroundColor', ($event.target as HTMLInputElement).value)"
            /><input
              :value="imageBackground"
              @change="updateImageStyle('backgroundColor', ($event.target as HTMLInputElement).value)"
            /></div></label
        ><label class="field-row"
          ><span>背景图片</span
          ><button class="upload-bg" @click.prevent="chooseImage(true)">
            <i class="i-tabler-plus" />上传背景图
          </button></label
        ><label class="field-row"
          ><span>不透明度</span>
          <div class="range-editor">
            <input
              :value="imageOpacity"
              type="range"
              min="0"
              max="100"
              @input="updateImageOpacity(($event.target as HTMLInputElement).value)"
            />
            <div class="unit-input opacity-input">
              <input
                :value="imageOpacity"
                type="number"
                min="0"
                max="100"
                @input="updateImageOpacity(($event.target as HTMLInputElement).value)"
              /><em>%</em>
            </div>
          </div></label
        >
      </div>
    </section>

    <section class="setting-section advanced-content">
      <button class="section-caption compact" :aria-expanded="sections.advanced" @click="toggleSection('advanced')">
        <strong>高级内容</strong><i :class="sections.advanced ? 'i-tabler-chevron-up' : 'i-tabler-chevron-down'" />
      </button>
      <div v-show="sections.advanced" class="section-content">
        <PropsPanel :component="selectedComponent" :config="componentConfig" @update-prop="updateImageProp" />
      </div>
    </section>
  </div>
</template>
<style scoped>
.hidden-file {
  display: none;
}
.setting-section {
  border-bottom: 1px solid var(--border-subtle);
}
.setting-section:last-child {
  border-bottom: 0;
}
.section-caption {
  width: 100%;
  height: 40px;
  padding: 0;
  border: 0;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--text-muted);
  cursor: pointer;
}
.section-caption.static {
  cursor: default;
}
.section-caption strong {
  font-size: 13px;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}
.section-caption i {
  font-size: 12px;
  transition: transform var(--motion-base) var(--ease-standard);
}
.section-caption:hover strong,
.section-caption:hover i {
  color: var(--brand-600);
}
.section-caption.compact {
  height: 38px;
}
.section-content {
  padding-bottom: 14px;
}
.sub-caption {
  height: 28px;
  padding: 6px 8px;
  margin: 0 -4px 6px;
  border-radius: var(--radius-sm);
  background: var(--surface-3);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: var(--font-weight-semibold);
}
.asset-row {
  display: grid;
  grid-template-columns: 94px 1fr;
  gap: 11px;
  align-items: start;
}
.asset-row .retry, .asset-row img {
  width: 94px;
  height: 77px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-default);
  background: var(--surface-2);
}
.asset-preview {
  position: relative;
  border: 0;
  padding: 0;
  background: transparent;
  cursor: zoom-in;
}
.asset-preview img { display: block; }
.asset-preview i {
  position: absolute;
  bottom: 6px;
  right: 6px;
  font-size: 18px;
  color: white;
  filter: drop-shadow(0 1px 2px black);
}
.asset-row .retry {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 6px;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 12px;
}
.asset-row .retry:hover { color: var(--brand-600); border-color: currentColor; }
.asset-info {
  min-width: 0;
}
.asset-info > strong {
  display: block;
  font-size: 12px;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.asset-info > span {
  display: block;
  margin: 4px 0 8px;
  font-size: 11px;
  color: var(--text-muted);
}
.asset-actions {
  display: flex;
  gap: 6px;
}
.asset-actions button,
.upload-bg {
  min-height: var(--control-height-sm);
  border: 1px solid var(--border-default);
  background: var(--surface-1);
  color: var(--text-secondary);
  border-radius: var(--radius-sm);
  padding: 0 8px;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  transition: all var(--motion-base) var(--ease-standard);
}
.asset-actions button:hover,
.upload-bg:hover {
  border-color: var(--border-brand);
  color: var(--brand-600);
  background: var(--brand-50);
}
.field-row {
  min-height: 40px;
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-secondary);
}
.field-row.compact {
  grid-template-columns: 44px minmax(0, 1fr);
}
.field-row select,
.field-row input {
  width: 100%;
  height: var(--control-height-md);
  border: 1px solid var(--border-default);
  background: var(--surface-1);
  border-radius: var(--radius-md);
  color: var(--text-primary);
  padding: 0 9px;
  font-size: 12px;
  outline: 0;
  transition:
    border-color var(--motion-fast),
    box-shadow var(--motion-fast);
}
.field-row select:hover,
.field-row input:hover {
  border-color: var(--border-brand);
}
.field-row select:focus,
.field-row input:focus {
  border-color: var(--brand-500);
  box-shadow: var(--focus-ring);
}
.align-group {
  height: var(--control-height-md);
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  overflow: hidden;
}
.align-group button {
  border: 0;
  border-right: 1px solid var(--border-subtle);
  background: var(--surface-1);
  color: var(--text-muted);
  cursor: pointer;
  transition: all var(--motion-fast);
}
.align-group button:last-child {
  border-right: 0;
}
.align-group button:hover {
  background: var(--surface-2);
  color: var(--brand-600);
}
.align-group button.active {
  color: var(--brand-600);
  background: var(--brand-100);
}
.two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 11px;
}
.unit-input,
.color-control {
  position: relative;
  min-width: 0;
}
.unit-input em {
  position: absolute;
  right: 8px;
  top: 10px;
  font-style: normal;
  font-size: 11px;
  color: var(--text-muted);
}
.unit-input input {
  padding-right: 22px;
  appearance: textfield;
}
.unit-input input::-webkit-inner-spin-button {
  appearance: none;
}
.color-control {
  display: grid;
  grid-template-columns: 34px 1fr;
  gap: 6px;
}
.color-control input[type='color'] {
  padding: 4px;
  cursor: pointer;
}
.upload-bg {
  width: 100%;
  border-style: dashed;
}
.range-editor {
  display: grid;
  grid-template-columns: 1fr 72px;
  gap: 8px;
  align-items: center;
}
.range-editor > input[type='range'] {
  height: 3px;
  padding: 0;
  border: 0;
  box-shadow: none;
  accent-color: var(--brand-600);
}
.opacity-input input {
  padding-right: 22px;
}
.advanced-content :deep(.el-form-item) {
  margin-bottom: 13px;
}
@media (max-width: 1150px) {
  .field-row {
    grid-template-columns: 65px 1fr;
  }
  .field-row.compact {
    grid-template-columns: 40px 1fr;
  }
  .asset-row {
    grid-template-columns: 76px 1fr;
  }
  .asset-row .retry, .asset-row img {
    width: 76px;
  }
  .asset-actions button {
    padding: 0 5px;
  }
}
</style>
