import { useMemo, useState } from 'react'
import { useStore } from '../store/store'
import type { Bookmark, Category } from '../types'
import { BookmarkCard } from './BookmarkCard'
import { Icon } from './Icon'

type SortMode = 'manual' | 'name' | 'recent'

type Props = {
  items: Bookmark[]
  categories: Category[]
  categoryId?: string
  onSelectCategory: (id: string) => void
  onAdd: () => void
  onEdit: (bookmark: Bookmark) => void
}

export function BookmarkView({ items, categories, categoryId, onSelectCategory, onAdd, onEdit }: Props) {
  const { data, deleteBookmark, toggleFavorite, moveBookmark } = useStore()
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('')
  const [sort, setSort] = useState<SortMode>('manual')
  const [showAllTags, setShowAllTags] = useState(false)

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

  const categoryPeers = (bookmark: Bookmark) =>
    data.bookmarks
      .filter((b) => b.categoryId === bookmark.categoryId)
      .sort((a, b) => a.order - b.order)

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
        <button className='btn btn-primary' onClick={onAdd}>
          <Icon name='plus' size={15} /> 添加
        </button>
        <select
          className='select'
          value={categoryId ?? ''}
          onChange={(e) => onSelectCategory(e.target.value)}
          aria-label='选择分类'
        >
          <option value=''>全部分类</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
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
        <div className='grid'>
          {visible.map((bookmark) => {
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
                onDelete={(b) => {
                  if (window.confirm('删除书签「' + b.title + '」？')) deleteBookmark(b.id)
                }}
                onToggleFavorite={(b) => toggleFavorite(b.id)}
                onMove={(b, dir) => moveBookmark(b.id, dir)}
              />
            )
          })}
        </div>
      ) : (
        <div className='empty'>
          <div className='empty-icon'><Icon name='search' size={30} /></div>
          <div className='empty-title'>{items.length ? '没有匹配的书签' : '还没有书签'}</div>
          <div className='empty-text'>
            {items.length
              ? '换个关键词或清除筛选条件试试。'
              : '点击右上角「添加书签」，把第一个常用网站收进来。'}
          </div>
        </div>
      )}
    </div>
  )
}
