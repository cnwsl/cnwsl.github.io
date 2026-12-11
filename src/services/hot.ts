export type HotItem = {
  title: string
  link: string
  hot: string
  rank: number
}

export type HotSource = {
  id: string
  label: string
  path: string
}

export const HOT_SOURCES: HotSource[] = [
  { id: 'weibo', label: '微博', path: 'weibo' },
  { id: 'zhihu', label: '知乎', path: 'zhihu' },
  { id: 'douyin', label: '抖音', path: 'douyin' },
  { id: 'toutiao', label: '头条', path: 'toutiao' },
  { id: 'bili', label: '哔哩哔哩', path: 'bili' },
  { id: 'baidu', label: '百度', path: 'baidu' },
]

const MIRRORS = ['https://60s.viki.moe/v2/', 'https://60s-api.viki.moe/v2/']
const CACHE_PREFIX = 'webside:hot:'
const CACHE_TTL = 10 * 60 * 1000

type CacheEntry = { items: HotItem[]; updatedAt: number }

function readCache(key: string): CacheEntry | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CacheEntry
    if (!parsed || !Array.isArray(parsed.items)) return null
    return parsed
  } catch {
    return null
  }
}

function writeCache(key: string, entry: CacheEntry) {
  try {
    localStorage.setItem(key, JSON.stringify(entry))
  } catch {
    /* 存储不可用时忽略 */
  }
}

function formatHot(value: unknown): string {
  if (value === null || value === undefined || value === '') return ''
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return String(value)
  if (num >= 100000000) return (num / 100000000).toFixed(1) + '亿'
  if (num >= 10000) return (num / 10000).toFixed(1) + '万'
  return String(num)
}

function normalizeItems(raw: unknown): HotItem[] {
  if (!Array.isArray(raw)) return []
  const out: HotItem[] = []
  raw.forEach((entry: unknown, index: number) => {
    if (!entry || typeof entry !== 'object') return
    const item = entry as Record<string, unknown>
    const title = String(item.title ?? item.word ?? item.name ?? item.query ?? '').trim()
    if (!title) return
    const link = String(
      item.link ?? item.url ?? item.mobil_url ?? item.mobileUrl ?? item.hot_url ?? '',
    )
    const hotValue = item.hot_value ?? item.hot ?? item.hot_num ?? item.num ?? item.index ?? ''
    out.push({ title, link, hot: formatHot(hotValue), rank: index + 1 })
  })
  return out
}

export type HotResult = { items: HotItem[]; updatedAt: number; fromCache: boolean }

export async function fetchHot(sourceId: string, force = false): Promise<HotResult> {
  const source = HOT_SOURCES.find((s) => s.id === sourceId)
  if (!source) throw new Error('未知榜单来源')
  const cacheKey = CACHE_PREFIX + sourceId
  const cached = readCache(cacheKey)
  if (!force && cached && Date.now() - cached.updatedAt < CACHE_TTL) {
    return { items: cached.items, updatedAt: cached.updatedAt, fromCache: true }
  }
  let lastError: unknown = new Error('获取失败')
  for (const base of MIRRORS) {
    try {
      const controller = new AbortController()
      const timer = window.setTimeout(() => controller.abort(), 9000)
      const response = await fetch(base + source.path, { signal: controller.signal })
      window.clearTimeout(timer)
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const json = (await response.json()) as Record<string, unknown>
      const items = normalizeItems(json?.data).slice(0, 20)
      if (!items.length) throw new Error('没有返回数据')
      const entry: CacheEntry = { items, updatedAt: Date.now() }
      writeCache(cacheKey, entry)
      return { items, updatedAt: entry.updatedAt, fromCache: false }
    } catch (error) {
      lastError = error
    }
  }
  if (cached) return { items: cached.items, updatedAt: cached.updatedAt, fromCache: true }
  throw lastError instanceof Error ? lastError : new Error('获取失败')
}

export type DailyBrief = { date: string; news: string[]; tip: string }

export async function fetchDailyBrief(): Promise<DailyBrief> {
  for (const base of MIRRORS) {
    try {
      const response = await fetch(base + '60s')
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const json = (await response.json()) as Record<string, unknown>
      const data = (json?.data ?? {}) as Record<string, unknown>
      const news = Array.isArray(data.news) ? data.news.map((n) => String(n)) : []
      return {
        date: String(data.date ?? ''),
        news: news.slice(0, 8),
        tip: String(data.tip ?? ''),
      }
    } catch {
      continue
    }
  }
  throw new Error('获取失败')
}

export type Hitokoto = { text: string; from: string }

export async function fetchHitokoto(): Promise<Hitokoto> {
  for (const base of MIRRORS) {
    try {
      const response = await fetch(base + 'hitokoto')
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const json = (await response.json()) as Record<string, unknown>
      const data = (json?.data ?? {}) as Record<string, unknown>
      return {
        text: String(data.hitokoto ?? ''),
        from: String(data.from ?? ''),
      }
    } catch {
      continue
    }
  }
  throw new Error('获取失败')
}
