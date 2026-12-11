export type HotItem = {
  title: string
  link: string
  hot: string
  rank: number
}

export type HotSource = {
  id: string
  label: string
  /** 60s 接口的路径 */
  path: string
  /** uapis 接口的榜单类型 */
  uapis: string
}

export const HOT_SOURCES: HotSource[] = [
  { id: 'weibo', label: '微博', path: 'weibo', uapis: 'weibo' },
  { id: 'zhihu', label: '知乎', path: 'zhihu', uapis: 'zhihu' },
  { id: 'douyin', label: '抖音', path: 'douyin', uapis: 'douyin' },
  { id: 'toutiao', label: '头条', path: 'toutiao', uapis: 'toutiao' },
  { id: 'bili', label: '哔哩哔哩', path: 'bili', uapis: 'bilibili' },
  { id: 'baidu', label: '百度', path: 'baidu', uapis: 'baidu' },
]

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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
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

/** uapis 的热度藏在 extra.info 里，例如「热度: 1502 万热度」 */
function normalizeUapisItems(raw: unknown): HotItem[] {
  if (!Array.isArray(raw)) return []
  const out: HotItem[] = []
  raw.forEach((entry: unknown, index: number) => {
    if (!entry || typeof entry !== 'object') return
    const item = entry as Record<string, unknown>
    const title = String(item.title ?? '').trim()
    if (!title) return
    const link = String(item.url ?? item.link ?? '')
    let hotValue: number | string = String(item.hot_value ?? '').trim()
    if (!hotValue) {
      const extra = item.extra as { info?: unknown } | undefined
      const info = Array.isArray(extra?.info) ? String(extra?.info[0] ?? '') : ''
      const match = info.match(/([\d.]+)\s*([万亿]?)/)
      if (match) {
        const num = Number(match[1])
        if (Number.isFinite(num)) {
          hotValue = match[2] === '万' ? num * 10000 : match[2] === '亿' ? num * 100000000 : num
        }
      }
    }
    out.push({ title, link, hot: formatHot(hotValue), rank: index + 1 })
  })
  return out
}

type Provider = {
  id: string
  urls: (source: HotSource) => string[]
  parse: (json: unknown) => HotItem[]
}

/** 两个互不相关的公共接口互为备份，任一被限流时自动切换到另一个 */
const PROVIDERS: Provider[] = [
  {
    id: '60s',
    urls: (s) => ['https://60s.viki.moe/v2/' + s.path, 'https://60s-api.viki.moe/v2/' + s.path],
    parse: (json) => normalizeItems((json as Record<string, unknown>)?.data),
  },
  {
    id: 'uapis',
    urls: (s) => ['https://uapis.cn/api/v1/misc/hotboard?type=' + s.uapis],
    parse: (json) => normalizeUapisItems((json as Record<string, unknown>)?.list),
  },
]

export type HotResult = { items: HotItem[]; updatedAt: number; fromCache: boolean }

function friendlyError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  if (/failed to fetch|networkerror|load failed|ERR_FAILED/i.test(message)) return '网络请求失败'
  if (/请求太频繁/.test(message)) return '请求太频繁，请稍后重试'
  if (/HTTP 5/.test(message)) return '服务暂时不可用'
  return message
}

export async function fetchHot(sourceId: string, force = false): Promise<HotResult> {
  const source = HOT_SOURCES.find((s) => s.id === sourceId)
  if (!source) throw new Error('未知榜单来源')
  const cacheKey = CACHE_PREFIX + sourceId
  const cached = readCache(cacheKey)
  if (!force && cached && Date.now() - cached.updatedAt < CACHE_TTL) {
    return { items: cached.items, updatedAt: cached.updatedAt, fromCache: true }
  }
  let lastError: unknown = new Error('获取失败')
  for (const provider of PROVIDERS) {
    for (const url of provider.urls(source)) {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const controller = new AbortController()
          const timer = window.setTimeout(() => controller.abort(), 9000)
          const response = await fetch(url, { signal: controller.signal })
          window.clearTimeout(timer)
          if (response.status === 429) {
            // 公共接口限流：稍等片刻重试一次，再换下一个地址
            if (attempt === 0) {
              await sleep(1200)
              continue
            }
            throw new Error('请求太频繁')
          }
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const json = (await response.json()) as Record<string, unknown>
          const items = provider.parse(json).slice(0, 20)
          if (!items.length) throw new Error('没有返回数据')
          const entry: CacheEntry = { items, updatedAt: Date.now() }
          writeCache(cacheKey, entry)
          return { items, updatedAt: entry.updatedAt, fromCache: false }
        } catch (error) {
          lastError = error
        }
      }
    }
  }
  if (cached) return { items: cached.items, updatedAt: cached.updatedAt, fromCache: true }
  throw new Error(friendlyError(lastError))
}

/** 后台预取其它榜单，用户切换标签时直接命中缓存 */
export async function prefetchHotSources(excludeId: string): Promise<void> {
  for (const source of HOT_SOURCES) {
    if (source.id === excludeId) continue
    try {
      await fetchHot(source.id, false)
    } catch {
      // 预取失败不影响主流程
    }
    await sleep(600)
  }
}

const BRIEF_MIRRORS = ['https://60s.viki.moe/v2/', 'https://60s-api.viki.moe/v2/']
const BRIEF_CACHE_KEY = 'webside:brief'
const HITOKOTO_CACHE_KEY = 'webside:hitokoto'
const BRIEF_TTL = 30 * 60 * 1000

type JsonCache<T> = { value: T; updatedAt: number }

function readJsonCache<T>(key: string): JsonCache<T> | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as JsonCache<T>
    if (!parsed || typeof parsed !== 'object' || !('value' in parsed)) return null
    return parsed
  } catch {
    return null
  }
}

function writeJsonCache<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify({ value, updatedAt: Date.now() }))
  } catch {
    /* 存储不可用时忽略 */
  }
}

export type DailyBrief = { date: string; news: string[]; tip: string }

export async function fetchDailyBrief(): Promise<DailyBrief> {
  const cached = readJsonCache<DailyBrief>(BRIEF_CACHE_KEY)
  if (cached && Date.now() - cached.updatedAt < BRIEF_TTL) return cached.value
  for (const base of BRIEF_MIRRORS) {
    try {
      const response = await fetch(base + '60s')
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const json = (await response.json()) as Record<string, unknown>
      const data = (json?.data ?? {}) as Record<string, unknown>
      const news = Array.isArray(data.news) ? data.news.map((n) => String(n)) : []
      if (!news.length) throw new Error('没有返回数据')
      const value: DailyBrief = {
        date: String(data.date ?? ''),
        news: news.slice(0, 8),
        tip: String(data.tip ?? ''),
      }
      writeJsonCache(BRIEF_CACHE_KEY, value)
      return value
    } catch {
      continue
    }
  }
  if (cached) return cached.value
  throw new Error('获取失败')
}

export type Hitokoto = { text: string; from: string }

export async function fetchHitokoto(): Promise<Hitokoto> {
  const cached = readJsonCache<Hitokoto>(HITOKOTO_CACHE_KEY)
  if (cached && Date.now() - cached.updatedAt < BRIEF_TTL) return cached.value
  for (const base of BRIEF_MIRRORS) {
    try {
      const response = await fetch(base + 'hitokoto')
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const json = (await response.json()) as Record<string, unknown>
      const data = (json?.data ?? {}) as Record<string, unknown>
      const text = String(data.hitokoto ?? '')
      if (!text) throw new Error('没有返回数据')
      const value: Hitokoto = { text, from: String(data.from ?? '') }
      writeJsonCache(HITOKOTO_CACHE_KEY, value)
      return value
    } catch {
      continue
    }
  }
  if (cached) return cached.value
  throw new Error('获取失败')
}
