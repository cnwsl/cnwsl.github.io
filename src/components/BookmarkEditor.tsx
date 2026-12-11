import { useMemo, useState } from 'react'
import type { Bookmark, Category } from '../types'
import { buildCategoryTree, flattenCategoryTree } from '../utils/group'
import { Modal } from './Modal'

type Props = {
  bookmark: Bookmark | null
  categories: Category[]
  defaultCategoryId?: string
  onClose: () => void
  onSubmit: (payload: {
    title: string
    url: string
    description: string
    categoryId: string
    tags: string[]
    favorite: boolean
  }) => void
}

function parseTags(raw: string): string[] {
  const parts = raw.split(/[,，;；\s]+/).map((t) => t.trim()).filter(Boolean)
  return Array.from(new Set(parts))
}

export function BookmarkEditor({ bookmark, categories, defaultCategoryId, onClose, onSubmit }: Props) {
  const [title, setTitle] = useState(bookmark?.title ?? '')
  const [url, setUrl] = useState(bookmark?.url ?? '')
  const [description, setDescription] = useState(bookmark?.description ?? '')
  const [categoryId, setCategoryId] = useState(
    bookmark?.categoryId ?? defaultCategoryId ?? categories[0]?.id ?? 'uncat',
  )
  const [tags, setTags] = useState((bookmark?.tags ?? []).join(' '))
  const [favorite, setFavorite] = useState(bookmark?.favorite ?? false)
  const [error, setError] = useState('')
  const flatCategories = useMemo(() => flattenCategoryTree(buildCategoryTree(categories)), [categories])

  const handleSubmit = () => {
    if (!title.trim()) {
      setError('请填写名称')
      return
    }
    if (!url.trim()) {
      setError('请填写网址')
      return
    }
    setError('')
    onSubmit({
      title: title.trim(),
      url: url.trim(),
      description: description.trim(),
      categoryId,
      tags: parseTags(tags),
      favorite,
    })
  }

  return (
    <Modal
      title={bookmark ? '编辑书签' : '添加书签'}
      onClose={onClose}
      footer={
        <>
          <button className='btn' onClick={onClose}>取消</button>
          <button className='btn btn-primary' onClick={handleSubmit}>
            {bookmark ? '保存修改' : '添加'}
          </button>
        </>
      }
    >
      <div className='field'>
        <label className='field-label' htmlFor='bm-title'>名称</label>
        <input
          id='bm-title'
          className='input'
          autoFocus
          value={title}
          placeholder='例如：GitHub'
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className='field'>
        <label className='field-label' htmlFor='bm-url'>网址</label>
        <input
          id='bm-url'
          className='input'
          value={url}
          placeholder='example.com 或 https://example.com'
          onChange={(e) => setUrl(e.target.value)}
        />
        <span className='field-hint'>没写 https:// 也没关系，会自动补全。</span>
      </div>
      <div className='field-row'>
        <div className='field'>
          <label className='field-label' htmlFor='bm-cat'>分组</label>
          <select
            id='bm-cat'
            className='select'
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {flatCategories.map(({ node, label }) => (
              <option key={node.category.id} value={node.category.id}>{label}</option>
            ))}
          </select>
          <span className='field-hint'>分组支持嵌套，会显示完整路径。</span>
        </div>
        <div className='field'>
          <label className='field-label' htmlFor='bm-tags'>标签</label>
          <input
            id='bm-tags'
            className='input'
            value={tags}
            placeholder='用空格或逗号分隔'
            onChange={(e) => setTags(e.target.value)}
          />
        </div>
      </div>
      <div className='field'>
        <label className='field-label' htmlFor='bm-desc'>描述</label>
        <textarea
          id='bm-desc'
          className='textarea'
          style={{ minHeight: 78 }}
          value={description}
          placeholder='一句话说明这个链接是做什么的'
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <label className='checkbox-row'>
        <input
          type='checkbox'
          checked={favorite}
          onChange={(e) => setFavorite(e.target.checked)}
        />
        加入收藏
      </label>
      {error ? <div className='error-text'>{error}</div> : null}
    </Modal>
  )
}
