import type { View } from '../types'

const KINDS = ['home', 'bookmarks', 'favorites', 'directory', 'toolbox', 'projects', 'notes', 'games'] as const

/** 把当前视图编码成地址栏 hash，刷新后可以回到同一个页面 */
export function viewToHash(view: View): string {
  if (view.kind === 'bookmarks') {
    return view.categoryId ? '#/bookmarks/' + view.categoryId : '#/bookmarks'
  }
  return '#/' + view.kind
}

/** 解析地址栏 hash，非法值返回 null */
export function hashToView(hash: string): View | null {
  const raw = (hash ?? '').replace(/^#\/?/, '').trim()
  if (!raw) return null
  const parts = raw.split('/')
  const kind = parts[0]
  if (kind === 'bookmarks') {
    const categoryId = parts[1] ? decodeURIComponent(parts[1]) : undefined
    return categoryId ? { kind: 'bookmarks', categoryId } : { kind: 'bookmarks' }
  }
  if (KINDS.indexOf(kind as (typeof KINDS)[number]) >= 0) {
    return { kind } as View
  }
  return null
}
