import { useState } from 'react'
import { Icon } from './Icon'

type Engine = { id: string; label: string; url: string }

const ENGINES: Engine[] = [
  { id: 'baidu', label: '百度', url: 'https://www.baidu.com/s?wd=' },
  { id: 'bing', label: 'Bing', url: 'https://www.bing.com/search?q=' },
  { id: 'google', label: 'Google', url: 'https://www.google.com/search?q=' },
  { id: 'duckduckgo', label: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  { id: 'sogou', label: '搜狗', url: 'https://www.sogou.com/web?query=' },
]

type Props = {
  onSiteSearch: (query: string) => void
  large?: boolean
}

export function SearchBox({ onSiteSearch, large = true }: Props) {
  const [engine, setEngine] = useState(ENGINES[0].id)
  const [mode, setMode] = useState<'web' | 'site'>('web')
  const [query, setQuery] = useState('')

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
    const target = ENGINES.find((e) => e.id === engine) ?? ENGINES[0]
    window.open(target.url + encodeURIComponent(value), '_blank', 'noopener')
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
        <span className='searchbox-icon'><Icon name='search' size={17} /></span>
        <input
          className='searchbox-input'
          placeholder={mode === 'web' ? '搜索整个互联网，或输入网址直接访问' : '搜索我的书签、工具、项目与便签'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit() }}
        />
        {mode === 'web' ? (
          <select
            className='searchbox-engine'
            value={engine}
            onChange={(e) => setEngine(e.target.value)}
            aria-label='搜索引擎'
          >
            {ENGINES.map((e) => (
              <option key={e.id} value={e.id}>{e.label}</option>
            ))}
          </select>
        ) : null}
        <button className='searchbox-go' onClick={submit}>
          <Icon name='search' size={16} />
        </button>
      </div>
    </div>
  )
}
