import { fileURLToPath } from 'node:url'
import { after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { createPinia, setActivePinia } from 'pinia'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false,
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => server.close())
const { useEditorStore } = await server.ssrLoadModule('/src/stores/editor.ts')
const { createEmptyPageSchema } = await server.ssrLoadModule('/src/utils/schema-generator.ts')
const data = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  },
})
beforeEach(() => {
  data.clear()
  setActivePinia(createPinia())
})

test('复制前页和删除非活动页不会覆盖其他页面或带入旧选区', () => {
  const editor = useEditorStore()
  editor.setCurrentPage(createEmptyPageSchema('A'))
  editor.addPage(createEmptyPageSchema('B'))
  editor.addPage(createEmptyPageSchema('C'))
  editor.setAgentSelection(['old'])
  editor.duplicatePage(0)
  assert.deepEqual(
    editor.pages.map((p) => p.name),
    ['A', 'A 副本', 'B', 'C'],
  )
  assert.deepEqual(editor.agentSelectionIds, [])
  editor.deletePage(0)
  assert.equal(editor.currentPage.name, 'A 副本')
})

test('旧版单页恢复后应用模板只影响当前页，撤销重做和重新加载保持一致', () => {
  data.set('h5-editor-page', JSON.stringify(createEmptyPageSchema('A')))
  const editor = useEditorStore()
  assert.ok(editor.loadPage())
  editor.addPage(createEmptyPageSchema('B'))
  const id = editor.currentPage.id
  editor.setPagePosition(1, 30, 42)
  editor.applyTemplate(createEmptyPageSchema('T'))
  editor.undo()
  assert.equal(editor.pages[1].name, 'B')
  editor.redo()
  editor.savePage()
  editor.loadPage()
  assert.deepEqual(
    editor.pages.map((p) => p.name),
    ['A', 'T'],
  )
  assert.equal(editor.currentPage.id, id)
  assert.deepEqual(editor.currentPage.canvasPos, { x: 30, y: 42 })
})

test('切换作品后保存只更新目标作品，损坏的文档不会被示例页覆盖', () => {
  const editor = useEditorStore()
  editor.setCurrentPage(createEmptyPageSchema('A'))
  editor.savePage()
  data.set('h5-editor-project:b', JSON.stringify({ pages: [createEmptyPageSchema('B')] }))
  assert.ok(editor.loadPage('b'))
  editor.renamePage(0, 'B2')
  assert.equal(JSON.parse(data.get('h5-editor-project')).pages[0].name, 'A')
  assert.equal(JSON.parse(data.get('h5-editor-project:b')).pages[0].name, 'B2')
  data.set('h5-editor-project:b', '{"pages":[]}')
  assert.equal(editor.loadPage(), false)
  assert.equal(editor.savePage(), false)
  assert.equal(data.get('h5-editor-project:b'), '{"pages":[]}')
})

test('分享链接保留中文和百分号，密码保护的快照拒绝错误密码', async () => {
  const { createPageLink, readPageLink } = await server.ssrLoadModule('/src/utils/page-link.ts')
  globalThis.window = { location: { origin: 'https://example.com' } }
  const page = createEmptyPageSchema('活动 100%')
  const legacy = new URL('https://example.com/preview')
  legacy.searchParams.set('data', JSON.stringify(page))
  assert.deepEqual(await readPageLink(legacy), page)
  assert.deepEqual(await readPageLink(new URL(await createPageLink(page))), page)
  const url = new URL(await createPageLink(page, 'sale', 'test-pass'))
  assert.equal(url.href.includes('test-pass'), false)
  await assert.rejects(readPageLink(url, 'wrong'))
  assert.deepEqual(await readPageLink(url, 'test-pass'), page)
})

test('旧版营销页恢复内置图片，保留用户外链和原文档', async () => {
  const { resolveImagesDeep } = await server.ssrLoadModule('/src/design/images.ts')
  const page = {
    src: '/ai-h5-editor/marketing/summer-hero.jpg',
    products: ['/marketing/product-sunscreen.jpg', 'marketing/product-headphones.jpg'],
    custom: 'https://example.org/marketing/summer-hero.jpg',
  }
  assert.deepEqual(resolveImagesDeep(page, 'remote'), {
    src: '/marketing/summer-hero.svg',
    products: ['/marketing/product-sunscreen.svg', '/marketing/product-headphones.svg'],
    custom: page.custom,
  })
  assert.ok(page.src.endsWith('.jpg'))
})
