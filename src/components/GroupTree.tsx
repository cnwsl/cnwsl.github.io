import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { buildCategoryTree, type CategoryNode } from '../utils/group'
import type { Category } from '../types'
import { Icon } from './Icon'

type Props = {
  categories: Category[]
  counts: Map<string, number>
  selectedId?: string
  totalCount: number
  onSelect: (id?: string) => void
  onAddChild?: (parentId: string) => void
}

/** 分组菜单树：保留浏览器书签原有的文件夹层级 */
export function GroupTree({ categories, counts, selectedId, totalCount, onSelect, onAddChild }: Props) {
  const tree = useMemo(() => buildCategoryTree(categories), [categories])
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  // 父级数量 = 自身 + 所有子分组
  const inclusive = useMemo(() => {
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

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const renderNode = (node: CategoryNode): ReactNode => {
    const hasChildren = node.children.length > 0
    const isCollapsed = collapsed.has(node.category.id)
    const active = selectedId === node.category.id
    return (
      <div className='tree-node' key={node.category.id}>
        <div className={'tree-row' + (active ? ' active' : '')}>
          <button
            className='tree-toggle'
            onClick={() => toggle(node.category.id)}
            disabled={!hasChildren}
            aria-label={hasChildren ? (isCollapsed ? '展开分组' : '收起分组') : undefined}
            aria-expanded={hasChildren ? !isCollapsed : undefined}
          >
            {hasChildren ? <Icon name={isCollapsed ? 'chevronRight' : 'chevronDown'} size={12} /> : null}
          </button>
          <span className='tree-dot' style={{ background: node.category.color }} />
          <button className='tree-name' onClick={() => onSelect(node.category.id)} title={node.category.name}>
            {node.category.name}
          </button>
          <span className='tree-count'>{inclusive.get(node.category.id) ?? 0}</span>
          {onAddChild ? (
            <button
              className='tree-add'
              title='新建子分组'
              onClick={() => onAddChild(node.category.id)}
            >
              <Icon name='plus' size={12} />
            </button>
          ) : null}
        </div>
        {hasChildren && !isCollapsed ? (
          <div className='tree-children'>{node.children.map(renderNode)}</div>
        ) : null}
      </div>
    )
  }

  return (
    <div className='tree'>
      <button
        className={'tree-row tree-all' + (selectedId ? '' : ' active')}
        onClick={() => onSelect(undefined)}
      >
        <span className='tree-toggle' />
        <Icon name='layers' size={14} />
        <span className='tree-name'>全部书签</span>
        <span className='tree-count'>{totalCount}</span>
      </button>
      {tree.map(renderNode)}
    </div>
  )
}
