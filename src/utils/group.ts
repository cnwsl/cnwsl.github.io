import type { Category } from '../types'

export type CategoryNode = {
  category: Category
  children: CategoryNode[]
  depth: number
}

/** 按父子关系构建分组树，父级缺失的分组会退回到顶级 */
export function buildCategoryTree(categories: Category[]): CategoryNode[] {
  const nodes = new Map<string, CategoryNode>()
  for (const c of categories) nodes.set(c.id, { category: c, children: [], depth: 0 })
  const roots: CategoryNode[] = []
  for (const node of nodes.values()) {
    const parentId = node.category.parentId
    const parent = parentId ? nodes.get(parentId) : undefined
    if (parent && parent !== node) parent.children.push(node)
    else roots.push(node)
  }
  const byName = (a: CategoryNode, b: CategoryNode) =>
    a.category.name.localeCompare(b.category.name, 'zh-Hans-CN')
  const walk = (node: CategoryNode, depth: number) => {
    node.depth = depth
    node.children.sort(byName)
    node.children.forEach((child) => walk(child, depth + 1))
  }
  roots.sort(byName)
  roots.forEach((root) => walk(root, 0))
  return roots
}

/** 某分组及其所有后代分组的 id */
export function descendantCategoryIds(categories: Category[], rootId: string): Set<string> {
  const childrenOf = new Map<string, string[]>()
  for (const c of categories) {
    const key = c.parentId ?? ''
    const list = childrenOf.get(key) ?? []
    list.push(c.id)
    childrenOf.set(key, list)
  }
  const out = new Set<string>()
  const stack = [rootId]
  while (stack.length) {
    const id = stack.pop() as string
    if (out.has(id)) continue
    out.add(id)
    for (const child of childrenOf.get(id) ?? []) stack.push(child)
  }
  return out
}

/** 分组的完整路径，例如 ['书签栏', '工作', '项目A'] */
export function categoryPath(categories: Category[], id: string): string[] {
  const map = new Map(categories.map((c) => [c.id, c]))
  const out: string[] = []
  const seen = new Set<string>()
  let cur = map.get(id)
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id)
    out.unshift(cur.name)
    cur = cur.parentId ? map.get(cur.parentId) : undefined
  }
  return out
}

/**
 * 按完整路径补齐分组：同一父级下同名分组复用，否则新建，
 * 保证浏览器书签的文件夹层级原样保留。
 */
export function ensureCategoryPath(
  categories: Category[],
  path: string[],
  makeId: () => string,
  makeColor: (key: string) => string,
): string {
  let parentId: string | null = null
  let key = ''
  for (const segment of path) {
    key = key ? key + '/' + segment : segment
    let node = categories.find((c) => (c.parentId ?? null) === parentId && c.name === segment)
    if (!node) {
      node = { id: makeId(), name: segment, color: makeColor(key), parentId }
      categories.push(node)
    }
    parentId = node.id
  }
  return parentId ?? ''
}

/** 树拍平成带层级的平铺列表，用于下拉选择 */
export function flattenCategoryTree(nodes: CategoryNode[]): { node: CategoryNode; label: string }[] {
  const out: { node: CategoryNode; label: string }[] = []
  const walk = (list: CategoryNode[], prefix: string) => {
    for (const node of list) {
      const label = prefix ? prefix + ' / ' + node.category.name : node.category.name
      out.push({ node, label })
      walk(node.children, label)
    }
  }
  walk(nodes, '')
  return out
}
