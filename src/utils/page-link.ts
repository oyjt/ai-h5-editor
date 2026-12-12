import QRCode from 'qrcode'
import type { PageSchema } from '@/types/schema'
import { validatePageSchema } from './schema-generator'
import { inlineAssets } from './export'

const encoder = new TextEncoder()
const MAX_URL = 2_000_000
const MAX_DOCUMENT = 20 * 1024 * 1024

// 使用 URL 片段携带固定版本的页面快照。加密包按盐、IV、密文顺序排列。
async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>) {
  if (!globalThis.crypto?.subtle) throw new Error('密码访问需要 HTTPS 或本机环境')
  const base = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

function encode(bytes: Uint8Array) {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_')
}

export async function createPageLink(page: PageSchema, slug = '', password = '') {
  const json = new Blob([JSON.stringify(await inlineAssets(page))])
  if (json.size > MAX_DOCUMENT) throw new Error('页面过大，请压缩图片或导出项目文件')
  const gzip = json.stream().pipeThrough(new CompressionStream('gzip'))
  let data = await new Response(gzip).arrayBuffer()
  if (password) {
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const key = await deriveKey(password, salt)
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)
    data = await new Blob([salt, iv, ciphertext]).arrayBuffer()
  }
  const url = new URL(import.meta.env.BASE_URL + 'preview', window.location.origin)
  if (slug) url.searchParams.set('from', slug)
  url.hash = (password ? 'locked1=' : 'page1=') + encode(new Uint8Array(data))
  if (url.href.length > MAX_URL) throw new Error('链接过长，请减小图片体积或导出项目文件')
  return url.href
}

export async function createPageQr(url: string) {
  if (url.length > 3000) return ''
  try {
    return await QRCode.toDataURL([{ data: encoder.encode(url), mode: 'byte' }], { width: 660, margin: 3 })
  } catch {
    return ''
  }
}

export async function readPageLink(url: URL, password = ''): Promise<PageSchema> {
  const hash = new URLSearchParams(url.hash.slice(1))
  const encoded = hash.get('locked1') || hash.get('page1')
  let json: string
  if (!encoded) {
    // URLSearchParams 已完成解码，再次 decodeURIComponent 会破坏 100% 等合法内容。
    const legacy = new URLSearchParams(url.hash.split('?')[1])
    json = url.searchParams.get('data') || legacy.get('data') || ''
  } else {
    if (encoded.length > MAX_URL) throw new Error('链接过长')
    const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'))
    let data = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    if (hash.has('locked1')) {
      const key = await deriveKey(password, data.subarray(0, 16))
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: data.subarray(16, 28) },
        key,
        data.subarray(28),
      )
      data = new Uint8Array(decrypted)
    }
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
    let size = 0
    const limited = stream.pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          size += chunk.byteLength
          if (size > MAX_DOCUMENT) throw new Error('页面内容过大')
          controller.enqueue(chunk)
        },
      }),
    )
    json = await new Response(limited).text()
  }
  const page = JSON.parse(json) as PageSchema
  if (!validatePageSchema(page).valid) throw new Error('无效的页面数据')
  return page
}
