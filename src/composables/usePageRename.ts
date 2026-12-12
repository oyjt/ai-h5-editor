import { ElMessageBox } from 'element-plus'
import { useEditorStore } from '@/stores/editor'

export function usePageRename() {
  const editor = useEditorStore()
  return async (index: number) => {
    const page = editor.pages[index]
    const result = await ElMessageBox.prompt('请输入页面名称', '重命名页面', {
      inputValue: page.name,
      inputPattern: /\S+/,
      inputErrorMessage: '页面名称不能为空',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    }).catch(() => null)
    if (result && result.value.trim() !== page.name) {
      editor.renamePage(
        editor.pages.findIndex((item) => item.id === page.id),
        result.value,
      )
    }
  }
}
