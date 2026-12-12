<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import { ElButton, ElInput, ElEmpty } from 'element-plus'
import { readPageLink } from '@/utils/page-link'
import type { PageSchema } from '@/types/schema'
import PageRenderer from '@/components/renderer/PageRenderer.vue'

const url = new URL(window.location.href)
const locked = url.hash.startsWith('#locked1=')
const page = shallowRef<PageSchema>()
const password = ref('')
const loading = ref(false)
const error = ref('')

async function openPage() {
  loading.value = true
  error.value = ''
  try {
    page.value = await readPageLink(url, password.value)
    password.value = ''
    document.title = page.value.name
  } catch {
    error.value = locked ? '密码错误或链接已损坏' : '预览链接无效，请重新生成'
  } finally {
    loading.value = false
  }
}
if (!locked) void openPage()
</script>

<template>
  <main class="preview-view">
    <div v-if="page" class="preview-container"><PageRenderer :schema="page" /></div>
    <form v-else-if="locked" @submit.prevent="openPage">
      <strong>请输入访问密码</strong>
      <ElInput v-model="password" aria-label="访问密码" type="password" show-password />
      <p v-if="error" role="alert">{{ error }}</p>
      <ElButton type="primary" native-type="submit" :loading="loading" :disabled="!password">查看页面</ElButton>
    </form>
    <ElEmpty v-else-if="error" :description="error" />
  </main>
</template>

<style scoped>
.preview-view {
  height: 100%;
  overflow: auto;
  background: var(--surface-0);
}
.preview-container {
  width: 100%;
  max-width: 750px;
  min-height: 100%;
  margin: auto;
  background: var(--surface-1);
  box-shadow: var(--shadow-xs);
}
form {
  display: grid;
  width: min(360px, 92%);
  margin: 20vh auto;
  padding: 24px;
  gap: 16px;
  background: var(--surface-1);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
}
p {
  color: var(--danger-700);
  font-size: 13px;
}
</style>
