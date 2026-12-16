<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { RULE_LABELS } from '@/design/spec-validator'
import { useAgentStore } from '@/stores/agent'
import { useEditorStore } from '@/stores/editor'
import { getComponentConfig } from '@/config/component-registry'
import { findComponentById } from '@/utils/schema-generator'

const agent = useAgentStore()
const editor = useEditorStore()
const input = ref('')
const listRef = ref<HTMLElement | null>(null)
const showViolations = ref(false)

const modeHint = computed(() =>
  agent.mode === 'spec' ? '优先使用风格库中的颜色和间距' : '你的描述优先，偏离规范的项会记入偏离清单',
)
const scopeNames = computed(() => {
  const ids = editor.agentSelectionIds.length
    ? editor.agentSelectionIds
    : editor.selectedComponentId
      ? [editor.selectedComponentId]
      : []
  return ids
    .map((id) => findComponentById(editor.currentPage.components, id))
    .filter((item): item is NonNullable<typeof item> => !!item)
    .map((item) => getComponentConfig(item.type)?.name ?? item.type)
})
const examples = [
  {
    icon: 'i-tabler-shopping-bag',
    title: '生成夏日促销活动页',
    prompt: '做一个夏日促销活动页，包含优惠券和热门商品，主色用蓝色',
  },
  { icon: 'i-tabler-forms', title: '设计新品发布报名页', prompt: '做一个新品发布报名页，主色用紫色' },
  {
    icon: 'i-tabler-stack-2',
    title: '创建多页商城',
    prompt: '做一个冬促服饰频道：聚合页、店铺页、详情页，冬促标签用蓝色',
  },
]

function scrollToEnd() {
  nextTick(() => {
    if (listRef.value) listRef.value.scrollTop = listRef.value.scrollHeight
  })
}
watch(
  () =>
    agent.active.messages
      .map((item) => `${item.id}${item.steps?.filter((step) => step.done).length}${item.status}`)
      .join(),
  scrollToEnd,
  { flush: 'post' },
)

async function submit(text = input.value) {
  if (!text.trim() || agent.active.running) return
  input.value = ''
  await agent.send(text)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    submit()
  }
}
function fixAll() {
  const fixed = agent.autofixViolations()
  ElMessage.success(fixed ? `已修正 ${fixed} 处，可用撤销回到修正前` : '没有需要修正的内容')
}
function focusViolation(componentId: string) {
  if (componentId !== 'page') editor.selectComponent(componentId)
}
function clearScope() {
  editor.setAgentSelection([])
  editor.selectComponent(null)
}
</script>

<template>
  <section class="agent-panel" aria-label="AI 对话">
    <header class="agent-head">
      <div class="session-row">
        <select
          :value="agent.activeId"
          aria-label="切换会话"
          @change="agent.switchSession(($event.target as HTMLSelectElement).value)"
        >
          <option v-for="item in agent.sessions" :key="item.id" :value="item.id">
            {{ item.running ? '● ' : '' }}{{ item.title }}
          </option>
        </select>
        <button class="icon-btn" title="新建会话" @click="agent.newSession()"><i class="i-tabler-plus" /></button>
      </div>
      <div class="mode-row">
        <div class="segmented" role="group" aria-label="生成模式" :title="modeHint">
          <button
            :class="{ active: agent.mode === 'spec' }"
            :aria-pressed="agent.mode === 'spec'"
            @click="agent.setMode('spec')"
          >
            规范优先
          </button>
          <button
            :class="{ active: agent.mode === 'prompt' }"
            :aria-pressed="agent.mode === 'prompt'"
            @click="agent.setMode('prompt')"
          >
            描述优先
          </button>
        </div>
      </div>
    </header>

    <div ref="listRef" class="message-list">
      <div v-if="!agent.active.messages.length" class="empty">
        <div class="welcome-mark"><i class="i-tabler-sparkles" /></div>
        <strong>想设计什么页面？</strong>
        <p>输入需求生成页面，或框选组件修改。</p>
        <small>快速开始</small>
        <button v-for="item in examples" :key="item.title" :title="item.prompt" @click="submit(item.prompt)">
          <i :class="item.icon" />{{ item.title }}<i class="i-tabler-arrow-up-right" />
        </button>
      </div>

      <template v-for="message in agent.active.messages" :key="message.id">
        <div v-if="message.role === 'user'" class="bubble user">
          <span v-if="message.scope" class="scope">{{ message.scope }}</span>
          {{ message.text }}
        </div>
        <div v-else class="bubble agent" :class="message.status">
          <ul v-if="message.steps?.length" class="steps">
            <li v-for="step in message.steps" :key="step.label" :class="{ done: step.done }">
              <i :class="step.done ? 'i-tabler-check' : 'i-tabler-loader-2 spin'" />{{ step.label }}
            </li>
          </ul>
          <p>{{ message.text }}</p>
          <div v-if="message.deviations?.length" class="deviations">
            <strong>偏离清单</strong>
            <span v-for="item in message.deviations" :key="item.text" :class="item.kind">{{ item.text }}</span>
          </div>
          <div v-else-if="message.status === 'done' && message.deviations" class="deviations ok">
            <strong>偏离清单</strong><span>无偏离项，遵守当前风格库</span>
          </div>
          <div v-if="message.followUps?.length" class="chips">
            <button
              v-for="item in message.followUps"
              :key="item"
              :disabled="agent.active.running"
              @click="submit(item)"
            >
              {{ item }}
            </button>
          </div>
        </div>
      </template>
    </div>

    <div class="spec-card" :class="{ warn: agent.violations.length }">
      <button class="spec-head" :aria-expanded="showViolations" @click="showViolations = !showViolations">
        <i :class="agent.violations.length ? 'i-tabler-alert-triangle' : 'i-tabler-circle-check'" />
        <span>{{
          agent.violations.length ? `规范校验：${agent.violations.length} 处偏离` : '规范校验：当前页面全部通过'
        }}</span>
        <i :class="showViolations ? 'i-tabler-chevron-down' : 'i-tabler-chevron-up'" />
      </button>
      <div v-if="showViolations && agent.violations.length" class="spec-body">
        <ul>
          <li v-for="item in agent.violations.slice(0, 40)" :key="item.id">
            <button @click="focusViolation(item.componentId)">
              <em>{{ RULE_LABELS[item.rule] }}</em>{{ item.message }}
            </button>
          </li>
        </ul>
        <button class="fix-all" @click="fixAll">一键修正全部</button>
      </div>
    </div>

    <footer class="composer">
      <div v-if="scopeNames.length" class="scope-chip">
        <span><i class="i-tabler-focus-2" /> 已选 {{ scopeNames.join('、') }}</span>
        <button title="取消选区" @click="clearScope"><i class="i-tabler-x" /></button>
      </div>
      <textarea
        v-model="input"
        rows="3"
        :disabled="agent.active.running"
        aria-label="描述需求"
        placeholder="描述页面或修改需求…"
        @keydown="onKeydown"
      />
      <div class="composer-foot">
        <span><i class="i-tabler-cpu" />{{ agent.providerName }}</span
        ><kbd>Ctrl / ⌘ + Enter</kbd>
        <button
          class="send"
          title="发送 (Ctrl/⌘ + Enter)"
          :disabled="!input.trim() || agent.active.running"
          aria-label="发送"
          @click="submit()"
        >
          <i class="i-tabler-arrow-up" />
        </button>
      </div>
    </footer>
  </section>
</template>

<style scoped>
.agent-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--surface-1);
  font-size: 13px;
  color: var(--text-primary);
}
.agent-head {
  padding: 14px 16px 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.session-row {
  display: flex;
  gap: 8px;
}
.session-row select {
  flex: 1;
  min-width: 0;
  height: 32px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  background: var(--surface-1);
  padding: 0 8px;
  color: var(--text-primary);
}
.icon-btn {
  width: 32px;
  height: 32px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  background: var(--surface-1);
  cursor: pointer;
  color: var(--text-secondary);
}
.icon-btn:hover {
  color: var(--brand-600);
  border-color: var(--brand-300);
}
.mode-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.segmented {
  display: flex;
  padding: 2px;
  background: var(--surface-3);
  border-radius: var(--radius-md);
}
.segmented button {
  flex: 1;
  height: 28px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
}
.segmented button.active {
  background: var(--surface-1);
  color: var(--brand-600);
  font-weight: 600;
  box-shadow: var(--shadow-xs);
}
.segmented button:hover {
  color: var(--brand-600);
}
.message-list {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.empty {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  color: var(--text-secondary);
  padding: clamp(4px, 2vh, 20px) 5px 8px;
}
.welcome-mark {
  height: 42px;
  width: 42px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-xl);
  background: linear-gradient(135deg, var(--brand-50), var(--brand-200));
  color: var(--brand-600);
  font-size: 25px;
  margin-bottom: 5px;
}
.empty strong {
  font-size: 18px;
  color: var(--text-strong);
  letter-spacing: -0.3px;
}
.empty p {
  line-height: 1.75;
  font-size: 13px;
}
.empty small {
  font-size: 12px;
  color: var(--text-muted);
  margin: 10px 0 2px;
}
.empty button {
  display: flex;
  align-items: center;
  gap: 9px;
  text-align: left;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  background: var(--surface-1);
  padding: 11px 12px;
  color: var(--text-primary);
  cursor: pointer;
  transition: background-color var(--motion-base), border-color var(--motion-base);
}
.empty button i {
  color: var(--brand-600);
  font-size: 17px;
}
.empty button i:last-child {
  margin-left: auto;
  font-size: 15px;
  color: var(--text-muted);
}
.empty button:hover {
  border-color: var(--brand-300);
  color: var(--brand-600);
  background: var(--brand-50);
}
.bubble {
  max-width: 100%;
  border-radius: var(--radius-lg);
  padding: 8px 12px;
  line-height: 1.6;
  word-break: break-word;
}
.bubble.user {
  align-self: flex-end;
  background: var(--brand-50);
  border: 1px solid var(--brand-200);
}
.scope {
  display: block;
  font-size: 12px;
  color: var(--brand-700);
  margin-bottom: 2px;
}
.bubble.agent {
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
}
.bubble.agent p {
  margin: 0;
}
.bubble.error {
  border-color: var(--danger-200);
  background: var(--danger-50);
}
.steps {
  list-style: none;
  margin: 0 0 6px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  color: var(--text-secondary);
}
.steps li {
  display: flex;
  align-items: center;
  gap: 6px;
}
.steps li.done i {
  color: var(--success-500);
}
.deviations {
  margin-top: 8px;
  padding: 6px 8px;
  border-radius: var(--radius-md);
  background: var(--warning-50);
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
}
.deviations.ok {
  background: var(--success-50);
}
.deviations strong {
  color: var(--text-strong);
}
.deviations .kept {
  color: var(--warning-700);
}
.deviations .ignored {
  color: var(--text-secondary);
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.chips button {
  border: 1px solid var(--border-default);
  border-radius: 999px;
  background: var(--surface-1);
  padding: 2px 10px;
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
}
.chips button:hover:not(:disabled) {
  border-color: var(--brand-400);
  color: var(--brand-600);
}
.chips button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.spec-card {
  margin: 0 14px 10px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--success-50);
}
.spec-card.warn {
  background: var(--warning-50);
  border-color: var(--warning-200);
}
.spec-head {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--text-primary);
  text-align: left;
}
.spec-head span {
  flex: 1;
  font-size: 12px;
}
.spec-head:hover {
  color: var(--brand-600);
}
.warn .spec-head i:first-child {
  color: var(--warning-700);
}
.spec-body {
  padding: 0 10px 10px;
  max-height: 180px;
  overflow: auto;
}
.spec-body ul {
  list-style: none;
  margin: 0 0 8px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.spec-body li button {
  width: 100%;
  text-align: left;
  border: 0;
  background: transparent;
  padding: 3px 0;
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
}
.spec-body li button:hover {
  color: var(--brand-600);
}
.spec-body em {
  font-style: normal;
  margin-right: 6px;
  padding: 0 6px;
  border-radius: var(--radius-xs);
  background: var(--surface-1);
  color: var(--warning-700);
}
.fix-all {
  width: 100%;
  height: 30px;
  border: 0;
  border-radius: var(--radius-md);
  background: var(--brand-600);
  color: var(--text-inverse);
  cursor: pointer;
}
.fix-all:hover {
  background: var(--brand-700);
}
.composer {
  margin: 0 14px 14px;
  padding: 10px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xl);
  display: flex;
  flex-direction: column;
  gap: 6px;
  box-shadow: var(--shadow-xs);
  background: var(--surface-1);
}
.composer:focus-within {
  border-color: var(--brand-400);
  box-shadow: var(--focus-ring);
}
.scope-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 3px 7px;
  border-radius: var(--radius-sm);
  background: var(--brand-50);
  color: var(--brand-600);
  font-size: 12px;
  max-width: 100%;
  align-self: flex-start;
}
.scope-chip span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.scope-chip button {
  border: 0;
  background: transparent;
  cursor: pointer;
  color: inherit;
  display: grid;
}
.scope-chip button:hover {
  color: var(--danger-500);
}
.composer textarea {
  width: 100%;
  resize: none;
  border: 0;
  outline: none;
  padding: 2px;
  font: inherit;
  line-height: 1.6;
  color: var(--text-primary);
  background: transparent;
}
.composer textarea::placeholder {
  color: var(--text-muted);
}
.composer-foot,
.composer-foot span {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--text-secondary);
}
.composer-foot span {
  margin-right: auto;
}
.composer-foot span i {
  font-size: 15px;
}
.composer-foot kbd {
  color: var(--text-muted);
  font: 10px var(--font-family-sans);
  margin-right: 3px;
}
.send {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: var(--radius-md);
  background: var(--brand-600);
  color: var(--text-inverse);
  cursor: pointer;
  font-size: 18px;
}
.send:hover:enabled {
  background: var(--brand-700);
}
.send:disabled {
  background: var(--brand-200);
  cursor: not-allowed;
}
@media (max-height: 790px) {
  .empty {
    padding-top: 8px;
  }
  .empty button {
    padding: 10px;
  }
  .empty small {
    margin-top: 6px;
  }
  .welcome-mark {
    display: none;
  }
  .composer textarea {
    height: 46px;
  }
  .spec-body {
    max-height: 100px;
  }
}
@media (max-height: 660px) {
  .empty p,
  .empty small {
    display: none;
  }
  .empty strong {
    font-size: 15px;
  }
  .empty button {
    padding: 7px;
  }
  .agent-head {
    gap: 5px;
    padding-top: 8px;
  }
  .composer {
    margin-bottom: 8px;
  }
  .spec-body {
    max-height: 72px;
  }
}
.spin {
  animation: agent-spin 1s linear infinite;
}
@keyframes agent-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
