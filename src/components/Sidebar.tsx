import { useRef } from 'react'
import { useStore } from '../store/store'
import { UNCATEGORIZED_ID } from '../data/seed'
import { ALL_DIRECTORY_SITES } from '../data/directory'
import type { View } from '../types'
import { Icon } from './Icon'

type Props = {
  view: View
  open: boolean
  onNavigate: (view: View) => void
  onExport: () => void
  onImportJson: (file: File) => void
  onImportBookmarks: (file: File) => void
  onClear: () => void
}

export function Sidebar({ view, open, onNavigate, onExport, onImportJson, onImportBookmarks, onClear }: Props) {
  const { data, addCategory, renameCategory, deleteCategory, setSiteName } = useStore()
  const jsonInput = useRef<HTMLInputElement>(null)
  const htmlInput = useRef<HTMLInputElement>(null)

  const counts = new Map<string, number>()
  for (const b of data.bookmarks) counts.set(b.categoryId, (counts.get(b.categoryId) ?? 0) + 1)
  const favCount = data.bookmarks.filter((b) => b.favorite).length

  const isActive = (target: View) =>
  view.kind === target.kind && (target.categoryId ?? '') === (view.categoryId ?? '')

  const handleAddCategory = () => {
    const name = window.prompt('新分类名称')
    if (name && name.trim()) addCategory(name.trim())
  }

  const handleRename = (id: string, current: string) => {
    const name = window.prompt('重命名分类', current)
    if (name && name.trim()) renameCategory(id, name.trim())
  }

  return (
    <aside className={'sidebar' + (open ? ' open' : '')}>
      <div className='brand'>
        <div className='brand-mark'>{data.siteName.slice(0, 1).toUpperCase()}</div>
        <div className='brand-text'>
          <input
            className='site-name-input'
            value={data.siteName}
            aria-label='站点名称'
            onChange={(e) => setSiteName(e.target.value)}
          />
          <div className='brand-tag'>个人主页 · 书签管理台</div>
        </div>
      </div>

      <nav className='nav-group'>
        <div className='nav-label'>开始</div>
        <button
          className={'nav-item' + (isActive({ kind: 'home' }) ? ' active' : '')}
          onClick={() => onNavigate({ kind: 'home' })}
        >
          <span className='nav-icon'><Icon name='home' /></span>
          <span className='nav-text'>首页</span>
        </button>
      </nav>

      <nav className='nav-group'>
        <div className='nav-label'>书签</div>
        <button
          className={'nav-item' + (isActive({ kind: 'bookmarks' }) ? ' active' : '')}
          onClick={() => onNavigate({ kind: 'bookmarks' })}
        >
          <span className='nav-icon'><Icon name='folder' /></span>
          <span className='nav-text'>全部书签</span>
          <span className='nav-count'>{data.bookmarks.length}</span>
        </button>
        <button
          className={'nav-item' + (isActive({ kind: 'favorites' }) ? ' active' : '')}
          onClick={() => onNavigate({ kind: 'favorites' })}
        >
          <span className='nav-icon'><Icon name='star' /></span>
          <span className='nav-text'>我的收藏</span>
          <span className='nav-count'>{favCount}</span>
        </button>
      </nav>

      <nav className='nav-group'>
        <div className='nav-label'>
          <span>分类</span>
          <button className='nav-label-btn' onClick={handleAddCategory} title='新建分类'>
            <Icon name='plus' size={14} />
          </button>
        </div>
        {data.categories.map((c) => (
          <div key={c.id} className='nav-row'>
            <button
              className={'nav-item' + (isActive({ kind: 'bookmarks', categoryId: c.id }) ? ' active' : '')}
              onClick={() => onNavigate({ kind: 'bookmarks', categoryId: c.id })}
            >
              <span className='nav-icon'><span className='nav-dot' style={{ background: c.color }} /></span>
              <span className='nav-text'>{c.name}</span>
              <span className='nav-count'>{counts.get(c.id) ?? 0}</span>
            </button>
            {c.id !== UNCATEGORIZED_ID ? (
              <div className='nav-edit'>
                <button
                  className='act'
                  title='重命名分类'
                  onClick={() => handleRename(c.id, c.name)}
                >
                  <Icon name='edit' size={14} />
                </button>
                <button
                  className='act danger'
                  title='删除分类（书签将移入未分类）'
                  onClick={() => {
                    if (window.confirm('删除分类「' + c.name + '」？其中的书签会移到未分类。')) deleteCategory(c.id)
                  }}
                >
                  <Icon name='trash' size={14} />
                </button>
              </div>
            ) : null}
          </div>
        ))}
      </nav>

      <nav className='nav-group'>
        <div className='nav-label'>板块</div>
        <button
          className={'nav-item' + (isActive({ kind: 'directory' }) ? ' active' : '')}
          onClick={() => onNavigate({ kind: 'directory' })}
        >
          <span className='nav-icon'><Icon name='grid' /></span>
          <span className='nav-text'>网站聚合</span>
          <span className='nav-count'>{ALL_DIRECTORY_SITES.length}</span>
        </button>
        <button
          className={'nav-item' + (isActive({ kind: 'toolbox' }) ? ' active' : '')}
          onClick={() => onNavigate({ kind: 'toolbox' })}
        >
          <span className='nav-icon'><Icon name='wrench' /></span>
          <span className='nav-text'>工具箱</span>
        </button>
        <button
          className={'nav-item' + (isActive({ kind: 'projects' }) ? ' active' : '')}
          onClick={() => onNavigate({ kind: 'projects' })}
        >
          <span className='nav-icon'><Icon name='layers' /></span>
          <span className='nav-text'>作品与项目</span>
          <span className='nav-count'>{data.projects.length}</span>
        </button>
        <button
          className={'nav-item' + (isActive({ kind: 'notes' }) ? ' active' : '')}
          onClick={() => onNavigate({ kind: 'notes' })}
        >
          <span className='nav-icon'><Icon name='note' /></span>
          <span className='nav-text'>备忘便签</span>
          <span className='nav-count'>{data.notes.length}</span>
        </button>
      </nav>

      <div className='sidebar-foot'>
        <button className='side-btn' onClick={onExport}>
          <Icon name='download' size={15} /> 导出备份 JSON
        </button>
        <button className='side-btn' onClick={() => jsonInput.current?.click()}>
          <Icon name='upload' size={15} /> 导入备份 JSON
        </button>
        <button className='side-btn' onClick={() => htmlInput.current?.click()}>
          <Icon name='folder' size={15} /> 导入浏览器书签
        </button>
        <button className='side-btn danger' onClick={onClear}>
          <Icon name='trash' size={15} /> 清空个人数据
        </button>
      </div>

      <input
        ref={jsonInput}
        type='file'
        accept='.json,application/json'
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onImportJson(file)
          e.target.value = ''
        }}
      />
      <input
        ref={htmlInput}
        type='file'
        accept='.html,.htm'
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onImportBookmarks(file)
          e.target.value = ''
        }}
      />
    </aside>
  )
}
