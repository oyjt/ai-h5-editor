import type { ComponentSchema } from '@/types/schema'

export type FreeRect = NonNullable<ComponentSchema['free']>

/** 自由定位组件对应的行内样式：相对页面绝对定位 */
export function freeStyles(free: FreeRect | undefined): Record<string, string | number> {
  if (!free) return {}
  const style: Record<string, string | number> = {
    position: 'absolute',
    left: `${Math.round(free.x)}px`,
    top: `${Math.round(free.y)}px`,
    width: `${Math.round(free.w)}px`,
    margin: 0,
    boxSizing: 'border-box',
  }
  if (free.h !== undefined) style.height = `${Math.round(free.h)}px`
  return style
}
