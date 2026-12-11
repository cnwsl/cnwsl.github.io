import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { createSeedData, UNCATEGORIZED_ID } from '../data/seed'
import { ensureCategoryPath } from '../utils/group'
import type { AppData, Bookmark, Category, Note, Profile, ProfileLink, Project, ThemeMode } from '../types'

const STORAGE_KEY = 'webside:v1'

export function uid(prefix: string): string {
  return prefix + '-' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)
}

export function normalizeUrl(raw: string): string {
  const value = (raw ?? '').trim()
  if (!value) return ''
  if (/^(https?:|mailto:|tel:|ftp:)/i.test(value)) return value
  return 'https://' + value.replace(/^\/+/, '')
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return (url ?? '').replace(/^(https?:)?\/\//, '').split('/')[0]
  }
}

const TILE_COLORS = [
  '#6366f1', '#ec4899', '#14b8a6', '#f59e0b', '#8b5cf6',
  '#0ea5e9', '#ef4444', '#22c55e', '#a855f7', '#eab308',
]

export function tileColor(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 9973
  return TILE_COLORS[hash % TILE_COLORS.length]
}

export function normalizeData(input: AppData): AppData {
  const seed = createSeedData()
  const raw = (input.categories ?? []).map((c) => ({ ...c, parentId: c.parentId ?? null }))
  const categories: Category[] = raw.length ? raw : seed.categories.map((c) => ({ ...c }))
  const ids = new Set(categories.map((c) => c.id))
  for (const c of categories) {
    if (c.id === UNCATEGORIZED_ID) {
      c.parentId = null
      continue
    }
    if (c.parentId && !ids.has(c.parentId)) c.parentId = null
  }
  // 父级成环时断开，保证树结构安全
  for (const c of categories) {
    const seen = new Set<string>([c.id])
    let parentId = c.parentId
    while (parentId) {
      if (seen.has(parentId)) {
        c.parentId = null
        break
      }
      seen.add(parentId)
      parentId = categories.find((x) => x.id === parentId)?.parentId ?? null
    }
  }
  if (!categories.some((c) => c.id === UNCATEGORIZED_ID)) {
    categories.push({ id: UNCATEGORIZED_ID, name: '未分类', color: '#94a3b8', parentId: null })
  }
  const bookmarks = (input.bookmarks ?? []).map((b) => ({
    ...b,
    description: b.description ?? '',
    tags: b.tags ?? [],
    favorite: !!b.favorite,
  }))
  const groups = new Map<string, Bookmark[]>()
  for (const b of bookmarks) {
    const list = groups.get(b.categoryId) ?? []
    list.push(b)
    groups.set(b.categoryId, list)
  }
  const orders = new Map<string, number>()
  for (const list of groups.values()) {
    list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.createdAt - b.createdAt)
    list.forEach((b, index) => orders.set(b.id, index))
  }
  return {
    version: 3,
    siteName: input.siteName ?? 'Webside',
    theme: input.theme ?? 'auto',
    profile: normalizeProfile(input.profile),
    categories,
    bookmarks: bookmarks.map((b) => ({ ...b, order: orders.get(b.id) ?? 0 })),
    projects: input.projects ?? [],
    notes: input.notes ?? [],
  }
}

function normalizeProfile(input?: Partial<Profile>): Profile {
  const fallback = createSeedData().profile
  if (!input) return fallback
  return {
    name: input.name ?? fallback.name,
    bio: input.bio ?? fallback.bio,
    emoji: input.emoji ?? fallback.emoji,
    links: (input.links ?? []).map((l) => ({ ...l })),
  }
}

function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppData
      if (parsed && Array.isArray(parsed.bookmarks)) {
        if ((parsed.version ?? 1) < 2) {
          return normalizeData({
            ...parsed,
            version: 2,
            bookmarks: [],
            projects: [],
            notes: [],
            profile: { name: '', bio: '', emoji: '🌐', links: [] },
          })
        }
        return normalizeData(parsed)
      }
    }
  } catch (err) {
    console.warn('读取本地数据失败，回退到示例数据', err)
  }
  return normalizeData(createSeedData())
}

export type BookmarkInput = {
  title: string
  url: string
  description?: string
  categoryId?: string
  tags?: string[]
  favorite?: boolean
}

export type StoreValue = {
  data: AppData
  setSiteName: (name: string) => void
  setTheme: (theme: ThemeMode) => void
  addCategory: (name: string, parentId?: string | null) => string
  renameCategory: (id: string, name: string) => void
  deleteCategory: (id: string) => void
  addBookmark: (input: BookmarkInput) => void
  updateBookmark: (id: string, patch: Partial<Bookmark>) => void
  deleteBookmark: (id: string) => void
  toggleFavorite: (id: string) => void
  moveBookmark: (id: string, dir: -1 | 1) => void
  addProject: (project: Omit<Project, 'id'>) => void
  updateProject: (id: string, patch: Partial<Project>) => void
  deleteProject: (id: string) => void
  addNote: (title: string) => string
  updateNote: (id: string, patch: Partial<Note>) => void
  deleteNote: (id: string) => void
  importBackup: (raw: string) => void
  importBrowserBookmarks: (html: string) => number
  setProfile: (patch: Partial<Profile>) => void
  addProfileLink: () => void
  updateProfileLink: (id: string, patch: Partial<ProfileLink>) => void
  deleteProfileLink: (id: string) => void
  clearAll: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData())

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch (err) {
      console.warn('保存本地数据失败', err)
    }
  }, [data])

  const update = useCallback((fn: (prev: AppData) => AppData) => setData((prev) => fn(prev)), [])

  const value = useMemo<StoreValue>(() => {
    return {
      data,
      setSiteName: (name) => update((prev) => ({ ...prev, siteName: name })),
      setTheme: (theme) => update((prev) => ({ ...prev, theme })),
      addCategory: (name, parentId) => {
        const id = uid('cat')
        update((prev) => ({
          ...prev,
          categories: [
            ...prev.categories,
            { id, name, color: tileColor(name), parentId: parentId ?? null },
          ],
        }))
        return id
      },
      renameCategory: (id, name) =>
        update((prev) => ({
          ...prev,
          categories: prev.categories.map((c) => (c.id === id ? { ...c, name } : c)),
        })),
      deleteCategory: (id) =>
        update((prev) => {
          if (id === UNCATEGORIZED_ID) return prev
          const parentId = prev.categories.find((c) => c.id === id)?.parentId ?? null
          return {
            ...prev,
            categories: prev.categories
              .filter((c) => c.id !== id)
              .map((c) => (c.parentId === id ? { ...c, parentId } : c)),
            bookmarks: prev.bookmarks.map((b) =>
              b.categoryId === id ? { ...b, categoryId: UNCATEGORIZED_ID } : b),
          }
        }),
      addBookmark: (input) =>
        update((prev) => {
          const categoryId = input.categoryId ?? UNCATEGORIZED_ID
          const inCategory = prev.bookmarks.filter((b) => b.categoryId === categoryId)
          const minOrder = inCategory.length ? Math.min(...inCategory.map((b) => b.order)) : 0
          const bookmark: Bookmark = {
            id: uid('bm'),
            title: input.title.trim(),
            url: normalizeUrl(input.url),
            description: input.description ?? '',
            categoryId,
            tags: input.tags ?? [],
            favorite: !!input.favorite,
            order: inCategory.length ? minOrder - 1 : 0,
            createdAt: Date.now(),
          }
          return { ...prev, bookmarks: [bookmark, ...prev.bookmarks] }
        }),
      updateBookmark: (id, patch) =>
        update((prev) => ({
          ...prev,
          bookmarks: prev.bookmarks.map((b) =>
            b.id === id
              ? { ...b, ...patch, url: patch.url !== undefined ? normalizeUrl(patch.url) : b.url }
              : b),
        })),
      deleteBookmark: (id) =>
        update((prev) => ({ ...prev, bookmarks: prev.bookmarks.filter((b) => b.id !== id) })),
      toggleFavorite: (id) =>
        update((prev) => ({
          ...prev,
          bookmarks: prev.bookmarks.map((b) => (b.id === id ? { ...b, favorite: !b.favorite } : b)),
        })),
      moveBookmark: (id, dir) =>
        update((prev) => {
          const target = prev.bookmarks.find((b) => b.id === id)
          if (!target) return prev
          const siblings = prev.bookmarks
            .filter((b) => b.categoryId === target.categoryId)
            .sort((a, b) => a.order - b.order)
          const index = siblings.findIndex((b) => b.id === id)
          const swapWith = siblings[index + dir]
          if (!swapWith) return prev
          return {
            ...prev,
            bookmarks: prev.bookmarks.map((b) => {
              if (b.id === id) return { ...b, order: swapWith.order }
              if (b.id === swapWith.id) return { ...b, order: target.order }
              return b
            }),
          }
        }),
      addProject: (project) =>
        update((prev) => ({ ...prev, projects: [{ ...project, id: uid('proj') }, ...prev.projects] })),
      updateProject: (id, patch) =>
        update((prev) => ({
          ...prev,
          projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        })),
      deleteProject: (id) =>
        update((prev) => ({ ...prev, projects: prev.projects.filter((p) => p.id !== id) })),
      addNote: (title) => {
        const id = uid('note')
        update((prev) => ({
          ...prev,
          notes: [{ id, title, content: '', updatedAt: Date.now() }, ...prev.notes],
        }))
        return id
      },
      updateNote: (id, patch) =>
        update((prev) => ({
          ...prev,
          notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
        })),
      deleteNote: (id) => update((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) })),
      importBackup: (raw) => {
        const parsed = JSON.parse(raw) as Partial<AppData>
        if (!parsed || !Array.isArray(parsed.bookmarks)) throw new Error('备份文件格式不正确')
        const next = normalizeData({
          version: 1,
          siteName: parsed.siteName ?? data.siteName,
          theme: parsed.theme ?? data.theme,
          profile: normalizeProfile(parsed.profile),
          categories: (parsed.categories ?? []) as AppData['categories'],
          bookmarks: parsed.bookmarks,
          projects: parsed.projects ?? [],
          notes: parsed.notes ?? [],
        })
        setData(next)
      },
      importBrowserBookmarks: (html) => {
        const parsed = parseBrowserBookmarks(html)
        if (!parsed.length) return 0
        setData((prev) => {
          const categories: Category[] = prev.categories.map((c) => ({ ...c }))
          // 按完整路径补齐分组，保留浏览器原有的文件夹层级
          const ensurePath = (path: string[]): string =>
            ensureCategoryPath(categories, path, () => uid('cat'), (key) => tileColor(key)) || UNCATEGORIZED_ID
          const bookmarks: Bookmark[] = []
          let base = Math.min(...prev.bookmarks.map((b) => b.order), 0)
          for (const item of parsed) {
            const categoryId = item.path.length ? ensurePath(item.path) : UNCATEGORIZED_ID
            base -= 1
            bookmarks.push({
              id: uid('bm'),
              title: item.title,
              url: normalizeUrl(item.url),
              description: '',
              categoryId,
              tags: [],
              favorite: false,
              order: base,
              createdAt: Date.now(),
            })
          }
          return { ...prev, categories, bookmarks: [...bookmarks, ...prev.bookmarks] }
        })
        return parsed.length
      },
      setProfile: (patch) =>
        update((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } })),
      addProfileLink: () =>
        update((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            links: [...prev.profile.links, { id: uid('link'), label: '', url: '' }],
          },
        })),
      updateProfileLink: (id, patch) =>
        update((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            links: prev.profile.links.map((l) => (l.id === id ? { ...l, ...patch } : l)),
          },
        })),
      deleteProfileLink: (id) =>
        update((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            links: prev.profile.links.filter((l) => l.id !== id),
          },
        })),
      clearAll: () =>
        update((prev) => ({
          ...prev,
          bookmarks: [],
          projects: [],
          notes: [],
        })),
    }
  }, [data, update])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore 必须在 StoreProvider 内使用')
  return ctx
}

export type ParsedBookmark = { path: string[]; title: string; url: string }

/** 解析浏览器导出的 bookmarks.html，保留完整的文件夹层级路径 */
export function parseBrowserBookmarks(html: string): ParsedBookmark[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const out: ParsedBookmark[] = []
  const walk = (dl: Element, path: string[]) => {
    let current = path
    let pending: string[] | null = null
    for (const child of Array.from(dl.children)) {
      const tag = child.tagName.toUpperCase()
      if (tag === 'DT') {
        const h3 = Array.from(child.children).find((c) => c.tagName.toUpperCase() === 'H3')
        const a = Array.from(child.children).find((c) => c.tagName.toUpperCase() === 'A')
        if (h3) {
          const name = (h3.textContent ?? '').trim() || '书签栏'
          const next = [...current, name]
          const nested = Array.from(child.children).find((c) => c.tagName.toUpperCase() === 'DL')
          if (nested) {
            walk(nested, next)
            pending = null
          } else {
            pending = next
          }
        } else if (a) {
          const href = a.getAttribute('href') ?? ''
          if (href && !href.startsWith('javascript:')) {
            const title = (a.textContent ?? '').trim() || href
            out.push({ path: current, title, url: href })
          }
        }
      } else if (tag === 'DL') {
        walk(child, pending ?? current)
        pending = null
      }
    }
  }
  const root = doc.querySelector('dl')
  if (root) walk(root, [])
  return out
}
