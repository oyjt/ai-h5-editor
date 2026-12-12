<script setup lang="ts">
import type { ComponentSchema } from '@/types/schema'
import type { ComponentConfig } from '@/types/component'
import FormItem from '../FormItem.vue'

interface Props { component: ComponentSchema; config: ComponentConfig }
defineProps<Props>()
const emit = defineEmits<{ updateProp: [key: string, value: any] }>()
</script>

<template>
  <div class="props-panel">
    <section v-if="config.propSchema.length" class="section">
      <div class="section-head"><div><strong>内容属性</strong><span>配置当前组件的数据与展示内容</span></div><em>{{ config.propSchema.length }}</em></div>
      <FormItem v-for="propSchema in config.propSchema" :key="propSchema.key" :schema="propSchema" :model-value="component.props[propSchema.key]" @update:model-value="emit('updateProp', propSchema.key, $event)" />
    </section>
    <div v-else class="empty-props"><i class="i-tabler-adjustments-off" /><strong>暂无可配置内容</strong><span>该组件暂未定义内容属性，可前往样式或交互面板继续配置。</span></div>
  </div>
</template>

<style scoped>
.props-panel{padding:14px 0}.section-head{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:14px}.section-head>div{display:flex;flex-direction:column;gap:3px}.section-head strong{font-size:var(--font-size-md);color:var(--text-primary)}.section-head span{font-size:var(--font-size-xs);color:var(--text-muted)}.section-head em{min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:var(--brand-50);color:var(--brand-600);font-size:var(--font-size-xs);font-style:normal;display:grid;place-items:center}.empty-props{min-height:210px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:var(--text-muted)}.empty-props i{font-size:30px;color:var(--brand-300);margin-bottom:9px}.empty-props strong{font-size:var(--font-size-md);color:var(--text-secondary)}.empty-props span{max-width:220px;margin-top:5px;font-size:var(--font-size-xs);line-height:1.6}
</style>
