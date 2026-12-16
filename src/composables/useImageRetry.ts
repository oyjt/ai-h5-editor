import { useEventBus } from '@vueuse/core'

const retryKey = Symbol('image-retry')

/** 同步重试相同来源的图片，不修改作品数据或撤销记录。 */
export function useImageRetry() {
  return useEventBus<string>(retryKey)
}
