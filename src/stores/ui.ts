import { ref } from 'vue'
import { defineStore } from 'pinia'

export type EditorPanel = 'ai' | 'components' | 'pages' | 'layers' | 'templates' | 'assets' | 'icons'

export const useUiStore = defineStore('ui', () => {
  const launcherVisible = ref(false)
  const activePanel = ref<EditorPanel>('ai')
  const leftCollapsed = ref(false)
  const propsHidden = ref(false)

  function toggleLauncher(value = !launcherVisible.value) {
    launcherVisible.value = value
  }
  function openPanel(panel: EditorPanel) {
    activePanel.value = panel
    leftCollapsed.value = false
  }
  function togglePanel(panel: EditorPanel) {
    if (activePanel.value === panel) leftCollapsed.value = !leftCollapsed.value
    else openPanel(panel)
  }

  return { launcherVisible, toggleLauncher, activePanel, leftCollapsed, openPanel, togglePanel, propsHidden }
})
