import { useEffect, useRef, useState } from 'react'
import { Favicon } from './Favicon'
import { Icon } from './Icon'

type Engine = { id: string; label: string; url: string; host: string }

const ENGINES: Engine[] = [
  { id: 'baidu', label: '百度', url: 'https://www.baidu.com/s?wd=', host: 'www.baidu.com' },
  { id: 'bing', label: 'Bing', url: 'https://www.bing.com/search?q=', host: 'cn.bing.com' },
  { id: 'google', label: 'Google', url: 'https://www.google.com/search?q=', host: 'www.google.com' },
  { id: 'duckduckgo', label: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=', host: 'duckduckgo.com' },
  { id: 'sogou', label: '搜狗', url: 'https://www.sogou.com/web?query=', host: 'www.sogou.com' },
]

type Props = {
  onSiteSearch: (query: string) => void
  large?: boolean
}

export function SearchBox({ onSiteSearch, large = true }: Props) {
  const [engine, setEngine] = useState(ENGINES[0].id)
  const [mode, setMode] = useState<'web' | 'site'>('web')
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)

  const current = ENGINES.find((e) => e.id === engine) ?? ENGINES[0]

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const submit = () => {
    const value = query.trim()
    if (!value) {
      if (mode === 'site') onSiteSearch('')
      return
    }
    if (mode === 'site') {
      onSiteSearch(value)
      return
    }
    window.open(current.url + encodeURIComponent(value), '_blank', 'noopener')
  }

  return (
    <div className={'searchbox' + (large ? ' large' : '')}>
      <div className='searchbox-modes'>
        <button
          className={'seg' + (mode === 'web' ? ' active' : '')}
          onClick={() => setMode('web')}
        >
          网页
        </button>
        <button
          className={'seg' + (mode === 'site' ? ' active' : '')}
          onClick={() => setMode('site')}
        >
          站内
        </button>
      </div>
      <div className='searchbox-field'>
        {mode === 'web' ? (
          <div className='engine-picker' ref={pickerRef}>
            <button
              className='engine-trigger'
              onClick={() => setMenuOpen((v) => !v)}
              title={'搜索引擎：' + current.label}
              aria-label={'切换搜索引擎，当前 ' + current.label}
            >
              <Favicon host={current.host} name={current.label} size={18} />
              <Icon name='chevronDown' size={11} className='engine-caret' />
            </button>
            {menuOpen ? (
              <div className='engine-menu'>
                {ENGINES.map((item) => (
                  <button
                    key={item.id}
                    className={'engine-item' + (item.id === engine ? ' active' : '')}
                    onClick={() => {
                      setEngine(item.id)
                      setMenuOpen(false)
                    }}
                  >
                    <Favicon host={item.host} name={item.label} size={16} />
                    <span>{item.label}</span>
                    {item.id === engine ? <Icon name='check' size={13} className='engine-check' /> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        <input
          className='searchbox-input'
          placeholder={mode === 'web' ? '搜索整个互联网，或输入网址直接访问' : '搜索我的书签、工具、项目与便签'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit() }}
        />
        <button className='searchbox-go' onClick={submit} aria-label='搜索'>
          <Icon name='search' size={16} />
        </button>
      </div>
    </div>
  )
}
