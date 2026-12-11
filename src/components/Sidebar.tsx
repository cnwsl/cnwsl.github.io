import { useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useStore } from '../store/store'
import { UNCATEGORIZED_ID } from '../data/seed'
import { ALL_DIRECTORY_SITES } from '../data/directory'
import { buildCategoryTree, type CategoryNode } from '../utils/group'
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
  const tree = useMemo(() => buildCategoryTree(data.categories), [data.categories])
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  // 父级数量 = 自身 + 所有子分组
  const inclusiveCounts = useMemo(() => {
    const map = new Map<string, number>()
    const walk = (node: CategoryNode): number => {
      let total = counts.get(node.category.id) ?? 0
      for (const child of node.children) total += walk(child)
      map.set(node.category.id, total)
      return total
    }
    tree.forEach(walk)
    return map
  }, [tree, counts])

  const toggleGroup = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const isActive = (target: View) =>
  view.kind === target.kind && (target.categoryId ?? '') === (view.categoryId ?? '')

  const handleAddCategory = () => {
    const name = window.prompt('新分组名称')
    if (name && name.trim()) addCategory(name.trim())
  }

  const handleAddChild = (parentId: string) => {
    const name = window.prompt('新子分组名称')
    if (name && name.trim()) addCategory(name.trim(), parentId)
  }

  const handleRename = (id: string, current: string) => {
    const name = window.prompt('重命名分组', current)
    if (name && name.trim()) renameCategory(id, name.trim())
  }

  const renderGroups = (nodes: CategoryNode[]): ReactNode =>
    nodes.map((node) => {
      const hasChildren = node.children.length > 0
      const isCollapsed = collapsed.has(node.category.id)
      return (
        <div key={node.category.id}>
          <div className='nav-row' style={{ paddingLeft: node.depth * 12 }}>
            <button
              className='nav-toggle'
              onClick={() => toggleGroup(node.category.id)}
              disabled={!hasChildren}
              aria-label={hasChildren ? (isCollapsed ? '展开分组' : '收起分组') : undefined}
            >
              {hasChildren ? <Icon name={isCollapsed ? 'chevronRight' : 'chevronDown'} size={13} /> : null}
            </button>
            <button
              className={'nav-item' + (isActive({ kind: 'bookmarks', categoryId: node.category.id }) ? ' active' : '')}
              onClick={() => onNavigate({ kind: 'bookmarks', categoryId: node.category.id })}
            >
              <span className='nav-icon'><span className='nav-dot' style={{ background: node.category.color }} /></span>
              <span className='nav-text'>{node.category.name}</span>
              <span className='nav-count'>{inclusiveCounts.get(node.category.id) ?? 0}</span>
            </button>
            {node.category.id !== UNCATEGORIZED_ID ? (
              <div className='nav-edit'>
                <button className='act' title='新建子分组' onClick={() => handleAddChild(node.category.id)}>
                  <Icon name='plus' size={14} />
                </button>
                <button className='act' title='重命名分组' onClick={() => handleRename(node.category.id, node.category.name)}>
                  <Icon name='edit' size={14} />
                </button>
                <button
                  className='act danger'
                  title='删除分组（书签将移入未分类）'
                  onClick={() => {
                    if (window.confirm('删除分组「' + node.category.name + '」？其中的书签会移到未分类，子分组会上移一层。')) deleteCategory(node.category.id)
                  }}
                >
                  <Icon name='trash' size={14} />
                </button>
              </div>
            ) : null}
          </div>
          {hasChildren && !isCollapsed ? renderGroups(node.children) : null}
        </div>
      )
    })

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
          <span>分组</span>
          <button className='nav-label-btn' onClick={handleAddCategory} title='新建顶级分组'>
            <Icon name='plus' size={14} />
          </button>
        </div>
        {renderGroups(tree)}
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
        <button
          className={'nav-item' + (isActive({ kind: 'games' }) ? ' active' : '')}
          onClick={() => onNavigate({ kind: 'games' })}
        >
          <span className='nav-icon'><Icon name='game' /></span>
          <span className='nav-text'>游戏中心</span>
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
