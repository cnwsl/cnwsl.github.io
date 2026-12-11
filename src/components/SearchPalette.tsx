import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { hostOf, tileColor, useStore } from '../store/store'
import { TOOLBOX_TOOLS } from './toolbox/ToolboxView'
import { Icon } from './Icon'

type Hit = {
  key: string
  group: string
  title: string
  sub: string
  mark: string
  seed: string
  action: () => void
}

type Props = {
  open: boolean
  initialQuery?: string
  onClose: () => void
  onOpenUrl: (url: string) => void
  onOpenNote: (noteId: string) => void
  onOpenToolbox: (toolId: string) => void
}

export function SearchPalette({ open, initialQuery, onClose, onOpenUrl, onOpenNote, onOpenToolbox }: Props) {
  const { data } = useStore()
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setQuery(initialQuery ?? '')
    setIndex(0)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20)
    return () => window.clearTimeout(timer)
  }, [open, initialQuery])

  const hits = useMemo<Hit[]>(() => {
    const q = query.trim().toLowerCase()
    const out: Hit[] = []
    const match = (...fields: string[]) => !q || fields.some((f) => (f ?? '').toLowerCase().includes(q))

    const bookmarks = data.bookmarks.filter((b) => match(b.title, b.url, b.description, b.tags.join(' ')))
    for (const b of (q ? bookmarks : bookmarks.slice(0, 6))) {
      out.push({
        key: 'bm-' + b.id,
        group: '书签',
        title: b.title,
        sub: hostOf(b.url) + (b.description ? ' · ' + b.description : ''),
        mark: (b.title || '?').slice(0, 1),
        seed: hostOf(b.url) || b.title,
        action: () => onOpenUrl(b.url),
      })
    }

    for (const t of data.tools.filter((t) => match(t.name, t.url, t.description))) {
      out.push({
        key: 'tool-' + t.id,
        group: '工具',
        title: t.name,
        sub: hostOf(t.url) + (t.description ? ' · ' + t.description : ''),
        mark: (t.name || '?').slice(0, 1),
        seed: t.name,
        action: () => onOpenUrl(t.url),
      })
    }

    for (const p of data.projects.filter((p) => match(p.name, p.description, p.tags.join(' ')))) {
      out.push({
        key: 'proj-' + p.id,
        group: '项目',
        title: p.name,
        sub: p.status + (p.description ? ' · ' + p.description : ''),
        mark: (p.name || '?').slice(0, 1),
        seed: p.name,
        action: () => {
          if (p.url) onOpenUrl(p.url)
        },
      })
    }

    for (const tool of TOOLBOX_TOOLS.filter((t) => match(t.name, t.desc, t.id))) {
      out.push({
        key: 'tb-' + tool.id,
        group: '工具箱',
        title: tool.name,
        sub: tool.desc,
        mark: tool.name.slice(0, 1),
        seed: tool.name,
        action: () => onOpenToolbox(tool.id),
      })
    }

    for (const n of data.notes.filter((n) => match(n.title, n.content))) {
      out.push({
        key: 'note-' + n.id,
        group: '便签',
        title: n.title || '未命名便签',
        sub: n.content.slice(0, 46).replace(/\n/g, ' '),
        mark: (n.title || '便').slice(0, 1),
        seed: n.title,
        action: () => onOpenNote(n.id),
      })
    }

    return out
  }, [query, data, onOpenUrl, onOpenNote, onOpenToolbox])

  if (!open) return null

  const active = Math.min(index, Math.max(hits.length - 1, 0))

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setIndex((i) => Math.min(i + 1, hits.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setIndex((i) => Math.max(i - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const hit = hits[active]
      if (hit) {
        hit.action()
        onClose()
      }
    } else if (event.key === 'Escape') {
      onClose()
    }
  }

  let lastGroup = ''

  return (
    <div className='palette' onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className='palette-box'>
        <div className='palette-input-row'>
          <Icon name='search' size={17} />
          <input
            ref={inputRef}
            className='palette-input'
            placeholder='搜索书签、工具、项目与便签…'
            value={query}
            onChange={(e) => { setQuery(e.target.value); setIndex(0) }}
            onKeyDown={handleKey}
          />
          <span className='kbd'>Esc</span>
        </div>
        <div className='palette-list'>
          {hits.length ? (
            hits.map((hit, i) => {
              const showGroup = hit.group !== lastGroup
              lastGroup = hit.group
              return (
                <div key={hit.key}>
                  {showGroup ? <div className='palette-group'>{hit.group}</div> : null}
                  <button
                    className={'palette-item' + (i === active ? ' active' : '')}
                    onMouseEnter={() => setIndex(i)}
                    onClick={() => { hit.action(); onClose() }}
                  >
                    <span className='palette-mark' style={{ background: tileColor(hit.seed) }}>{hit.mark}</span>
                    <span style={{ minWidth: 0 }}>
                      <span className='palette-item-title' style={{ display: 'block' }}>{hit.title}</span>
                      <span className='palette-item-sub' style={{ display: 'block' }}>{hit.sub}</span>
                    </span>
                  </button>
                </div>
              )
            })
          ) : (
            <div className='palette-empty'>没有找到匹配的内容</div>
          )}
        </div>
      </div>
    </div>
  )
}
