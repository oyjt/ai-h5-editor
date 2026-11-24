import { ref } from 'vue'
import { defineStore } from 'pinia'

/** 全局界面状态：快速发起弹层 */
export const useUiStore = defineStore('ui', () => {
  const launcherVisible = ref(false)
  function toggleLauncher(value = !launcherVisible.value) { launcherVisible.value = value }
  /** 左侧面板折叠后只剩图标栏，给画布让出空间 */
  const leftCollapsed = ref(false)
  /** 属性面板：选中组件时自动出现，也可手动收起 */
  const propsHidden = ref(false)
  return { launcherVisible, toggleLauncher, leftCollapsed, propsHidden }
})
