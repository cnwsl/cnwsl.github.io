import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { createSeedData, UNCATEGORIZED_ID } from '../data/seed'
import type { AppData, Bookmark, Note, Profile, ProfileLink, Project, QuickTool, ThemeMode } from '../types'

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
  const categories = (input.categories ?? []).map((c) => ({ ...c }))
  if (!categories.length) categories.push(...seed.categories)
  if (!categories.some((c) => c.id === UNCATEGORIZED_ID)) {
    categories.push({ id: UNCATEGORIZED_ID, name: '未分类', color: '#94a3b8' })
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
    version: 1,
    siteName: input.siteName ?? 'Webside',
    theme: input.theme ?? 'auto',
    profile: normalizeProfile(input.profile),
    categories,
    bookmarks: bookmarks.map((b) => ({ ...b, order: orders.get(b.id) ?? 0 })),
    tools: input.tools ?? [],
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
      if (parsed && Array.isArray(parsed.bookmarks)) return normalizeData(parsed)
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
  addCategory: (name: string) => string
  renameCategory: (id: string, name: string) => void
  deleteCategory: (id: string) => void
  addBookmark: (input: BookmarkInput) => void
  updateBookmark: (id: string, patch: Partial<Bookmark>) => void
  deleteBookmark: (id: string) => void
  toggleFavorite: (id: string) => void
  moveBookmark: (id: string, dir: -1 | 1) => void
  addTool: (tool: Omit<QuickTool, 'id'>) => void
  updateTool: (id: string, patch: Partial<QuickTool>) => void
  deleteTool: (id: string) => void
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
  resetToSeed: () => void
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
      addCategory: (name) => {
        const id = uid('cat')
        update((prev) => ({ ...prev, categories: [...prev.categories, { id, name, color: tileColor(name) }] }))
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
          return {
            ...prev,
            categories: prev.categories.filter((c) => c.id !== id),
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
      addTool: (tool) =>
        update((prev) => ({ ...prev, tools: [...prev.tools, { ...tool, id: uid('tool') }] })),
      updateTool: (id, patch) =>
        update((prev) => ({
          ...prev,
          tools: prev.tools.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),
      deleteTool: (id) => update((prev) => ({ ...prev, tools: prev.tools.filter((t) => t.id !== id) })),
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
          tools: parsed.tools ?? [],
          projects: parsed.projects ?? [],
          notes: parsed.notes ?? [],
        })
        setData(next)
      },
      importBrowserBookmarks: (html) => {
        const parsed = parseBrowserBookmarks(html)
        if (!parsed.length) return 0
        setData((prev) => {
          const categories = [...prev.categories]
          const categoryMap = new Map(categories.map((c) => [c.name, c.id]))
          const bookmarks: Bookmark[] = []
          let base = Math.min(...prev.bookmarks.map((b) => b.order), 0)
          for (const item of parsed) {
            let categoryId = categoryMap.get(item.folder)
            if (!categoryId) {
              categoryId = uid('cat')
              categoryMap.set(item.folder, categoryId)
              categories.push({ id: categoryId, name: item.folder, color: tileColor(item.folder) })
            }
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
      resetToSeed: () => setData(normalizeData(createSeedData())),
    }
  }, [data, update])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore 必须在 StoreProvider 内使用')
  return ctx
}

export type ParsedBookmark = { folder: string; title: string; url: string }

export function parseBrowserBookmarks(html: string): ParsedBookmark[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const out: ParsedBookmark[] = []
  const walk = (dl: Element, folder: string | null) => {
    let current = folder
    for (const child of Array.from(dl.children)) {
      const tag = child.tagName.toUpperCase()
      if (tag === 'DT') {
        const h3 = Array.from(child.children).find((c) => c.tagName.toUpperCase() === 'H3')
        const a = Array.from(child.children).find((c) => c.tagName.toUpperCase() === 'A')
        if (h3) {
          current = (h3.textContent ?? '').trim() || '书签栏'
          const nested = Array.from(child.children).find((c) => c.tagName.toUpperCase() === 'DL')
          if (nested) walk(nested, current)
        } else if (a) {
          const href = a.getAttribute('href') ?? ''
          if (href && !href.startsWith('javascript:')) {
            const title = (a.textContent ?? '').trim() || href
            out.push({ folder: current ?? '导入的书签', title, url: href })
          }
        }
      } else if (tag === 'DL') {
        walk(child, current)
      }
    }
  }
  const root = doc.querySelector('dl')
  if (root) walk(root, null)
  return out
}
