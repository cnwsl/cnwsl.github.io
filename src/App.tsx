import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from './store/store'
import type { Bookmark, ThemeMode, View } from './types'
import { BookmarkEditor } from './components/BookmarkEditor'
import { BookmarkView } from './components/BookmarkView'
import { NotesView } from './components/NotesView'
import { ProjectsView } from './components/ProjectsView'
import { SearchPalette } from './components/SearchPalette'
import { Sidebar } from './components/Sidebar'
import { ToolsView } from './components/ToolsView'
import { Topbar } from './components/Topbar'

type BookmarkPayload = {
  title: string
  url: string
  description: string
  categoryId: string
  tags: string[]
  favorite: boolean
}

export default function App() {
  const { data, setTheme, addBookmark, updateBookmark, importBackup, importBrowserBookmarks, resetToSeed } = useStore()
  const [view, setView] = useState<View>({ kind: 'bookmarks' })
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Bookmark | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [focusNoteId, setFocusNoteId] = useState<string | null>(null)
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
      return data.bookmarks.filter((b) => b.categoryId === view.categoryId)
    }
    return data.bookmarks
  }, [data.bookmarks, view])

  const category = data.categories.find((c) => c.id === view.categoryId)

  const heading =
    view.kind === 'favorites'
      ? '我的收藏'
      : view.kind === 'tools'
        ? '常用工具'
        : view.kind === 'projects'
          ? '作品与项目'
          : view.kind === 'notes'
            ? '备忘便签'
            : category?.name ?? '全部书签'

  const subtitle =
    view.kind === 'tools'
      ? data.tools.length + ' 个快捷入口'
      : view.kind === 'projects'
        ? data.projects.length + ' 个项目'
        : view.kind === 'notes'
          ? data.notes.length + ' 条便签'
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

  const handleReset = () => {
    if (!window.confirm('恢复为示例数据？当前所有内容都会被覆盖。')) return
    resetToSeed()
    showToast('已恢复示例数据')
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
        onReset={handleReset}
      />

      <div className='main'>
        <Topbar
          title={heading}
          subtitle={subtitle}
          theme={data.theme}
          onToggleTheme={cycleTheme}
          onOpenSearch={() => setPaletteOpen(true)}
          onAddBookmark={openCreate}
          onOpenMenu={() => setSidebarOpen((v) => !v)}
        />

        <div className='content'>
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
          {view.kind === 'tools' ? <ToolsView /> : null}
          {view.kind === 'projects' ? <ProjectsView /> : null}
          {view.kind === 'notes' ? <NotesView focusNoteId={focusNoteId} /> : null}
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

      <SearchPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onOpenUrl={(url) => window.open(url, '_blank', 'noopener')}
        onOpenNote={(id) => {
          setFocusNoteId(id)
          setView({ kind: 'notes' })
        }}
      />

      {toast ? <div className='toast'>{toast}</div> : null}
    </div>
  )
}
