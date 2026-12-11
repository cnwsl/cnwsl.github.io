import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store/store'
import {
  buildCategoryTree,
  categoryPath,
  flattenCategoryTree,
  type CategoryNode,
} from '../utils/group'
import type { Bookmark, Category } from '../types'
import { BookmarkCard } from './BookmarkCard'
import { BookmarkRow } from './BookmarkRow'
import { GroupTree } from './GroupTree'
import { Icon } from './Icon'

type SortMode = 'manual' | 'name' | 'recent'
type ViewMode = 'list' | 'cards'

const MODE_KEY = 'webside:bookmark-mode'

type Props = {
  items: Bookmark[]
  categories: Category[]
  categoryId?: string
  onSelectCategory: (id: string) => void
  onAdd: () => void
  onEdit: (bookmark: Bookmark) => void
}

export function BookmarkView({ items, categories, categoryId, onSelectCategory, onAdd, onEdit }: Props) {
  const { data, deleteBookmark, toggleFavorite, moveBookmark, addCategory } = useStore()
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('')
  const [sort, setSort] = useState<SortMode>('manual')
  const [showAllTags, setShowAllTags] = useState(false)
  const [mode, setMode] = useState<ViewMode>(() => {
    try {
      return localStorage.getItem(MODE_KEY) === 'list' ? 'list' : 'cards'
    } catch {
      return 'cards'
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(MODE_KEY, mode)
    } catch {
      // 忽略存储异常
    }
  }, [mode])

  const allTags = useMemo(() => {
    const set = new Set<string>()
    for (const b of items) for (const t of b.tags) set.add(t)
    return Array.from(set).sort()
  }, [items])

  const shownTags = showAllTags ? allTags : allTags.slice(0, 10)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = items.filter((b) => {
      const matchQuery =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.url.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q))
      const matchTag = !tag || b.tags.includes(tag)
      return matchQuery && matchTag
    })
    if (sort === 'name') {
      return [...filtered].sort((a, b) => a.title.localeCompare(b.title, 'zh-Hans-CN'))
    }
    if (sort === 'recent') {
      return [...filtered].sort((a, b) => b.createdAt - a.createdAt)
    }
    return filtered
  }, [items, query, tag, sort])

  const tree = useMemo(() => buildCategoryTree(categories), [categories])
  const flatCategories = useMemo(() => flattenCategoryTree(tree), [tree])
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  // 分组在树中的先后顺序，决定卡片分区与列表分组的排列
  const orderedIds = useMemo(() => {
    const out: string[] = []
    const walk = (nodes: CategoryNode[]) => {
      for (const node of nodes) {
        out.push(node.category.id)
        walk(node.children)
      }
    }
    walk(tree)
    return out
  }, [tree])

  const sections = useMemo(() => {
    const groups = new Map<string, Bookmark[]>()
    for (const b of visible) {
      const list = groups.get(b.categoryId) ?? []
      list.push(b)
      groups.set(b.categoryId, list)
    }
    const ids = orderedIds.filter((id) => groups.has(id))
    for (const id of groups.keys()) if (!orderedIds.includes(id)) ids.push(id)
    return ids.map((id) => ({ id, bookmarks: groups.get(id) ?? [] }))
  }, [visible, orderedIds])

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const b of data.bookmarks) map.set(b.categoryId, (map.get(b.categoryId) ?? 0) + 1)
    return map
  }, [data.bookmarks])

  const categoryPeers = (bookmark: Bookmark) =>
    data.bookmarks
      .filter((b) => b.categoryId === bookmark.categoryId)
      .sort((a, b) => a.order - b.order)

  const handleDelete = (bookmark: Bookmark) => {
    if (window.confirm('删除书签「' + bookmark.title + '」？')) deleteBookmark(bookmark.id)
  }

  const handleAddChild = (parentId: string) => {
    const name = window.prompt('新分组名称')
    if (name && name.trim()) addCategory(name.trim(), parentId)
  }

  const renderGroupHead = (id: string, count: number, variant: 'section' | 'group') => {
    const category = categoryById.get(id)
    const path = category ? categoryPath(categories, id) : []
    return (
      <header className={'bm-head bm-head-' + variant}>
        <span className='bm-dot' style={{ background: category?.color ?? '#94a3b8' }} />
        <span className='bm-head-name'>{category?.name ?? '未分类'}</span>
        {path.length > 1 ? <span className='bm-head-path'>{path.slice(0, -1).join(' / ')}</span> : null}
        <span className='bm-head-count'>{count}</span>
      </header>
    )
  }

  return (
    <div>
      <div className='toolbar'>
        <div className='search-field'>
          <span className='icon'><Icon name='search' size={15} /></span>
          <input
            className='input'
            placeholder='在当前范围内搜索名称、网址或标签'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className='mode-switch'>
          <button
            className={'seg' + (mode === 'list' ? ' active' : '')}
            onClick={() => setMode('list')}
            title='列表菜单模式'
          >
            <Icon name='menu' size={13} /> 列表
          </button>
          <button
            className={'seg' + (mode === 'cards' ? ' active' : '')}
            onClick={() => setMode('cards')}
            title='卡片分组模式'
          >
            <Icon name='grid' size={13} /> 卡片
          </button>
        </div>
        <button className='btn btn-primary' onClick={onAdd}>
          <Icon name='plus' size={15} /> 添加
        </button>
        <select
          className='select'
          value={categoryId ?? ''}
          onChange={(e) => onSelectCategory(e.target.value)}
          aria-label='选择分组'
        >
          <option value=''>全部分组</option>
          {flatCategories.map(({ node, label }) => (
            <option key={node.category.id} value={node.category.id}>{label}</option>
          ))}
        </select>
        <select
          className='select'
          value={sort}
          onChange={(e) => setSort(e.target.value as SortMode)}
          aria-label='排序方式'
        >
          <option value='manual'>手动排序</option>
          <option value='name'>按名称</option>
          <option value='recent'>最近添加</option>
        </select>
        {allTags.length ? (
          <div className='chips'>
            <button
              className={'chip' + (tag === '' ? ' active' : '')}
              onClick={() => setTag('')}
            >
              全部标签
            </button>
            {shownTags.map((t) => (
              <button
                key={t}
                className={'chip' + (tag === t ? ' active' : '')}
                onClick={() => setTag(tag === t ? '' : t)}
              >
                #{t}
              </button>
            ))}
            {allTags.length > 10 ? (
              <button className='chip' onClick={() => setShowAllTags((v) => !v)}>
                {showAllTags ? '收起标签' : '更多 +' + (allTags.length - 10)}
              </button>
            ) : null}
          </div>
        ) : null}
        <span className='grid-meta'>{visible.length} / {items.length}</span>
      </div>

      {visible.length ? (
        mode === 'list' ? (
          <div className='bm-layout'>
            <aside className='bm-tree-panel'>
              <GroupTree
                categories={categories}
                counts={counts}
                selectedId={categoryId}
                totalCount={data.bookmarks.length}
                onSelect={(id) => onSelectCategory(id ?? '')}
                onAddChild={handleAddChild}
              />
            </aside>
            <div className='bm-list-panel'>
              {sections.map((section) => (
                <section className='bm-list-group' key={section.id}>
                  {renderGroupHead(section.id, section.bookmarks.length, 'group')}
                  <div className='bm-rows'>
                    {section.bookmarks.map((bookmark) => {
                      const peers = categoryPeers(bookmark)
                      const index = peers.findIndex((b) => b.id === bookmark.id)
                      return (
                        <BookmarkRow
                          key={bookmark.id}
                          bookmark={bookmark}
                          canMoveUp={index > 0}
                          canMoveDown={index >= 0 && index < peers.length - 1}
                          onEdit={onEdit}
                          onDelete={handleDelete}
                          onToggleFavorite={(b) => toggleFavorite(b.id)}
                          onMove={(b, dir) => moveBookmark(b.id, dir)}
                        />
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        ) : (
          <div className='bm-sections'>
            {sections.map((section) => (
              <section className='bm-section' key={section.id}>
                {renderGroupHead(section.id, section.bookmarks.length, 'section')}
                <div className='grid'>
                  {section.bookmarks.map((bookmark) => {
                    const peers = categoryPeers(bookmark)
                    const index = peers.findIndex((b) => b.id === bookmark.id)
                    return (
                      <BookmarkCard
                        key={bookmark.id}
                        bookmark={bookmark}
                        canMoveUp={index > 0}
                        canMoveDown={index >= 0 && index < peers.length - 1}
                        onOpen={() => undefined}
                        onEdit={onEdit}
                        onDelete={handleDelete}
                        onToggleFavorite={(b) => toggleFavorite(b.id)}
                        onMove={(b, dir) => moveBookmark(b.id, dir)}
                      />
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )
      ) : (
        <div className='empty'>
          <div className='empty-icon'><Icon name='search' size={30} /></div>
          <div className='empty-title'>{items.length ? '没有匹配的书签' : '还没有书签'}</div>
          <div className='empty-text'>
            {items.length
              ? '换个关键词或清除筛选条件试试。'
              : '点击右上角「添加书签」，或从左侧导入浏览器书签（原有文件夹层级会完整保留）。'}
          </div>
        </div>
      )}
    </div>
  )
}
