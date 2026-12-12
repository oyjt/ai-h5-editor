/**
 * JSON Schema 类型定义
 * 用于描述页面和组件的数据结构
 */

// 组件 Schema
export interface ComponentSchema {
  id: string // 组件唯一标识
  type: string // 组件类型：'text' | 'image' | 'button' | 'form' | ...
  props: Record<string, any> // 组件属性
  styles: Record<string, any> // 组件样式
  events?: { clickAction?: ClickAction } // 事件绑定
  children?: ComponentSchema[] // 子组件
  name?: string // 图层名称，未设置时按组件类型显示
  hidden?: boolean // 隐藏：编辑、预览、导出都不显示
  locked?: boolean // 锁定：不能在画布上选中、移动或删除
  free?: { x: number; y: number; w: number; h?: number } // 自由定位：相对页面左上角的绝对位置，仅顶层组件可用；缺省为流式布局
}

// 页面 Schema
export interface PageSchema {
  id: string // 页面唯一标识
  name: string // 页面名称
  version: string // Schema 版本
  components: ComponentSchema[] // 页面组件列表
  globalStyles?: Record<string, any> // 全局样式
  meta?: PageMeta // 页面元信息
  canvasPos?: { x: number, y: number } // 画布上画框的位置，未设置时按顺序自动排列
}

// 页面元信息
export interface PageMeta {
  title: string // 页面标题
  description: string // 页面描述
  keywords: string[] // 关键词
  author?: string // 作者
  createTime?: number // 创建时间
  updateTime?: number // 更新时间
}

// Schema 验证结果
export interface SchemaValidationResult {
  valid: boolean // 是否有效
  errors: string[] // 错误信息列表
}

export interface ClickAction {
  type: 'none' | 'navigate' | 'call' | 'submit' | 'custom'
  url?: string
  phone?: string
  customJs?: string
}
