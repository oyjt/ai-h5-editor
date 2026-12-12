import { cloneSchema, createComponentSchema } from '@/utils/schema-generator'
import type { ComponentRegistry, ComponentCategory } from '@/types/component'
import { componentRegistry as baseComponentRegistry } from './components'
import { marketingComponentRegistry } from './marketing-components'
import { extraComponentRegistry } from './extra-components'

export const componentRegistry: ComponentRegistry = {
  ...baseComponentRegistry,
  ...marketingComponentRegistry,
  ...extraComponentRegistry,
}

export function getComponentConfig(type: string) {
  return componentRegistry[type]
}

export function getComponentsByCategory(category: ComponentCategory) {
  return Object.values(componentRegistry).filter(component => component.category === category)
}

export function getAllComponents() {
  return Object.values(componentRegistry)
}

/** 点击添加与拖拽克隆共用，避免不同组件实例共享默认数组或对象。 */
export function createRegisteredComponent(type: string, props: Record<string, unknown> = {}, styles: Record<string, unknown> = {}) {
  const config = getComponentConfig(type)
  if (!config) throw new Error(`未注册的组件：${type}`)
  return createComponentSchema(type, { ...cloneSchema(config.defaultProps), ...props }, { ...cloneSchema(config.defaultStyles), ...styles })
}
