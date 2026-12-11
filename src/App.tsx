import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from './store/store'
import type { Bookmark, ThemeMode, View } from './types'
import { BookmarkEditor } from './components/BookmarkEditor'
import { BookmarkView } from './components/BookmarkView'
import { HomeView } from './components/HomeView'
import { NotesView } from './components/NotesView'
import { ProfileEditor } from './components/ProfileEditor'
import { ProjectsView } from './components/ProjectsView'
import { SearchPalette } from './components/SearchPalette'
import { Sidebar } from './components/Sidebar'
import { ToolboxView } from './components/toolbox/ToolboxView'
import { DirectoryView } from './components/DirectoryView'
import { GamesView } from './components/games/GamesView'
import { Topbar } from './components/Topbar'
import { ALL_DIRECTORY_SITES, DIRECTORY } from './data/directory'
import { descendantCategoryIds } from './utils/group'
import { hashToView, viewToHash } from './utils/route'

type BookmarkPayload = {
  title: string
  url: string
  description: string
  categoryId: string
  tags: string[]
  favorite: boolean
}

export default function App() {
  const { data, setTheme, addBookmark, updateBookmark, importBackup, importBrowserBookmarks, clearAll } = useStore()
  // 当前视图写进地址栏 hash，刷新或分享链接都能回到同一个页面
  const [view, setViewState] = useState<View>(() => hashToView(window.location.hash) ?? { kind: 'home' })
  const setView = useCallback((next: View) => {
    setViewState(next)
    const hash = viewToHash(next)
    if (window.location.hash !== hash) window.history.replaceState(null, '', hash)
  }, [])
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Bookmark | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteSeed, setPaletteSeed] = useState('')
  const [profileOpen, setProfileOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [focusNoteId, setFocusNoteId] = useState<string | null>(null)
  const [toolboxVersion, setToolboxVersion] = useState(0)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number>(0)

  const showToast = (message: string) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2400)
  }

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = data.theme === 'dark' || (data.theme === 'auto' && media.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [data.theme])

  // 浏览器前进/后退时同步视图
  useEffect(() => {
    const onHashChange = () => {
      const next = hashToView(window.location.hash)
      if (next) setViewState(next)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // 分组被删除后不要停留在空分组上
  useEffect(() => {
    if (view.kind === 'bookmarks' && view.categoryId && !data.categories.some((c) => c.id === view.categoryId)) {
      setView({ kind: 'bookmarks' })
    }
  }, [view, data.categories])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const items = useMemo(() => {
    if (view.kind === 'favorites') return data.bookmarks.filter((b) => b.favorite)
    if (view.kind === 'bookmarks' && view.categoryId) {
      // 选中父分组时，列表包含它下面所有子分组的书签
      const ids = descendantCategoryIds(data.categories, view.categoryId)
      return data.bookmarks.filter((b) => ids.has(b.categoryId))
    }
    return data.bookmarks
  }, [data.bookmarks, view])

  const category = data.categories.find((c) => c.id === view.categoryId)

  const heading =
    view.kind === 'home'
      ? '首页'
      : view.kind === 'favorites'
        ? '我的收藏'
        : view.kind === 'directory'
          ? '网站聚合'
          : view.kind === 'toolbox'
            ? '工具箱'
            : view.kind === 'projects'
              ? '作品与项目'
              : view.kind === 'notes'
                ? '备忘便签'
                : view.kind === 'games'
                  ? '游戏中心'
                  : category?.name ?? '全部书签'

  const subtitle =
    view.kind === 'home'
      ? '收藏 · 工具 · 热搜，打开就能用'
      : view.kind === 'directory'
        ? ALL_DIRECTORY_SITES.length + ' 个站点 · ' + DIRECTORY.length + ' 个分类'
        : view.kind === 'toolbox'
          ? 'JSON、时间戳、Base64 等本地小工具'
          : view.kind === 'projects'
            ? data.projects.length + ' 个项目'
            : view.kind === 'notes'
              ? data.notes.length + ' 条便签'
              : view.kind === 'games'
                ? '打开就能玩的小游戏'
                : items.length + ' 个书签'

  const cycleTheme = () => {
    const order: ThemeMode[] = ['auto', 'light', 'dark']
    const index = order.indexOf(data.theme)
    setTheme(order[(index + 1) % order.length])
  }

  const openCreate = () => {
    setEditing(null)
    setEditorOpen(true)
  }

  const openEdit = (bookmark: Bookmark) => {
    setEditing(bookmark)
    setEditorOpen(true)
  }

  const handleSubmit = (payload: BookmarkPayload) => {
    if (editing) {
      updateBookmark(editing.id, payload)
      showToast('书签已更新')
    } else {
      addBookmark(payload)
      showToast('书签已添加')
    }
    setEditorOpen(false)
    setEditing(null)
  }

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'webside-backup-' + new Date().toISOString().slice(0, 10) + '.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    showToast('备份已导出到下载目录')
  }

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text()
      importBackup(text)
      showToast('备份已导入')
    } catch {
      showToast('导入失败：不是有效的备份文件')
    }
  }

  const handleImportBookmarks = async (file: File) => {
    const text = await file.text()
    const count = importBrowserBookmarks(text)
    showToast(count ? '已导入 ' + count + ' 个书签' : '没有从这个文件解析出书签')
  }

  const handleClear = () => {
    if (!window.confirm('清空全部个人数据？书签、项目和便签都会被删除，资料与站点目录不受影响。')) return
    clearAll()
    showToast('已清空个人数据')
  }

  const openSiteSearch = (query: string) => {
    setPaletteSeed(query)
    setPaletteOpen(true)
  }

  return (
    <div className='app'>
      {sidebarOpen ? <div className='sidebar-backdrop' onClick={() => setSidebarOpen(false)} /> : null}

      <Sidebar
        view={view}
        open={sidebarOpen}
        onNavigate={(next) => {
          setView(next)
          setSidebarOpen(false)
        }}
        onExport={handleExport}
        onImportJson={handleImportJson}
        onImportBookmarks={handleImportBookmarks}
        onClear={handleClear}
      />

      <div className='main'>
        <Topbar
          title={heading}
          subtitle={subtitle}
          theme={data.theme}
          onToggleTheme={cycleTheme}
          onOpenSearch={() => openSiteSearch('')}
          onAddBookmark={openCreate}
          onOpenMenu={() => setSidebarOpen((v) => !v)}
        />

        <div className='content'>
          {view.kind === 'home' ? (
            <HomeView
              onSiteSearch={openSiteSearch}
              onEditProfile={() => setProfileOpen(true)}
              onNavigate={(next) => setView(next)}
            />
          ) : null}
          {view.kind === 'bookmarks' || view.kind === 'favorites' ? (
            <BookmarkView
              items={items}
              categories={data.categories}
              categoryId={view.kind === 'bookmarks' ? view.categoryId : undefined}
              onSelectCategory={(id) => setView({ kind: 'bookmarks', categoryId: id || undefined })}
              onAdd={openCreate}
              onEdit={openEdit}
            />
          ) : null}
          {view.kind === 'directory' ? <DirectoryView /> : null}
          {view.kind === 'toolbox' ? <ToolboxView key={'toolbox-' + toolboxVersion} /> : null}
          {view.kind === 'projects' ? <ProjectsView /> : null}
          {view.kind === 'notes' ? <NotesView focusNoteId={focusNoteId} /> : null}
          {view.kind === 'games' ? <GamesView /> : null}
        </div>
      </div>

      {editorOpen ? (
        <BookmarkEditor
          bookmark={editing}
          categories={data.categories}
          defaultCategoryId={view.kind === 'bookmarks' ? view.categoryId : undefined}
          onClose={() => {
            setEditorOpen(false)
            setEditing(null)
          }}
          onSubmit={handleSubmit}
        />
      ) : null}

      {profileOpen ? <ProfileEditor onClose={() => setProfileOpen(false)} /> : null}

      <SearchPalette
        open={paletteOpen}
        initialQuery={paletteSeed}
        onClose={() => setPaletteOpen(false)}
        onOpenUrl={(url) => window.open(url, '_blank', 'noopener')}
        onOpenNote={(id) => {
          setFocusNoteId(id)
          setView({ kind: 'notes' })
        }}
        onOpenToolbox={(toolId) => {
          try {
            localStorage.setItem('webside:toolbox:current', toolId)
          } catch {
            // 忽略存储异常
          }
          setToolboxVersion((v) => v + 1)
          setView({ kind: 'toolbox' })
        }}
      />

      {toast ? <div className='toast'>{toast}</div> : null}
    </div>
  )
}
