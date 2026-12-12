import { ElMessage, ElMessageBox } from 'element-plus'
import { useTemplatesStore } from '@/stores/templates'
import { useEditorStore } from '@/stores/editor'

export function useTemplateAction() {
  const editor = useEditorStore()
  const templates = useTemplatesStore()
  return async (id: string) => {
    const template = templates.getTemplateById(id)
    if (!template) {
      ElMessage.error('模板不存在')
      return false
    }
    const pageId = editor.currentPage.id
    const confirmed = await ElMessageBox.confirm(
      `使用“${template.name}”将替换当前页“${editor.currentPage.name}”的内容，其他页面不受影响。`,
      '使用模板',
      {
        confirmButtonText: '使用模板',
        cancelButtonText: '取消',
        type: 'warning',
      },
    ).catch(() => false)
    if (!confirmed || editor.currentPage.id !== pageId) return false
    editor.applyTemplate(template.schema)
    ElMessage.success('已应用模板，可撤销')
    return true
  }
}
