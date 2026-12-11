import { useMemo, useState } from 'react'
import { ALL_DIRECTORY_SITES, DIRECTORY } from '../data/directory'
import { hostOf } from '../store/store'
import { Favicon } from './Favicon'
import { Icon } from './Icon'

export function DirectoryView() {
  const [categoryId, setCategoryId] = useState('all')
  const [query, setQuery] = useState('')

  const active = DIRECTORY.find((c) => c.id === categoryId)

  const sites = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = active ? active.sites : ALL_DIRECTORY_SITES
    if (!q) return base
    return base.filter(
      (site) =>
        site.name.toLowerCase().includes(q) ||
        site.desc.toLowerCase().includes(q) ||
        site.url.toLowerCase().includes(q) ||
        site.tags.some((tag) => tag.toLowerCase().includes(q)),
    )
  }, [active, query])

  return (
    <div>
      <div className='toolbar'>
        <div className='search-field'>
          <span className='icon'><Icon name='search' size={15} /></span>
          <input
            className='input'
            placeholder='搜索站点名称、用途或标签'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className='grid-meta'>
          {sites.length} / {active ? active.sites.length : ALL_DIRECTORY_SITES.length} 个站点
        </span>
      </div>

      <div className='chips dir-chips'>
        <button
          className={'chip' + (categoryId === 'all' ? ' active' : '')}
          onClick={() => setCategoryId('all')}
        >
          全部 <span className='chip-count'>{ALL_DIRECTORY_SITES.length}</span>
        </button>
        {DIRECTORY.map((category) => (
          <button
            key={category.id}
            className={'chip' + (category.id === categoryId ? ' active' : '')}
            onClick={() => setCategoryId(category.id)}
          >
            {category.name} <span className='chip-count'>{category.sites.length}</span>
          </button>
        ))}
      </div>

      {active ? (
        <div className='dir-intro'>
          <h3>{active.name}</h3>
          <p>{active.desc}</p>
        </div>
      ) : null}

      {sites.length ? (
        <div className='grid dir-grid'>
          {sites.map((site) => (
            <a
              key={site.url}
              className='card dir-card'
              href={site.url}
              target='_blank'
              rel='noreferrer noopener'
            >
              <div className='card-head'>
                <div className='tile tile-icon'>
                  <Favicon host={hostOf(site.url)} name={site.name} size={24} fill />
                </div>
                <div className='card-main'>
                  <div className='card-title'>{site.name}</div>
                  <div className='card-host'>{hostOf(site.url)}</div>
                </div>
              </div>
              <p className='card-desc'>{site.desc}</p>
              {site.tags.length ? (
                <div className='tag-list'>
                  {site.tags.map((tag) => (
                    <span className='tag' key={tag}>{tag}</span>
                  ))}
                </div>
              ) : null}
            </a>
          ))}
        </div>
      ) : (
        <div className='empty'>
          <div className='empty-icon'><Icon name='search' size={30} /></div>
          <div className='empty-title'>没有匹配的站点</div>
          <div className='empty-text'>换个关键词，或点上面的分类标签看看。</div>
        </div>
      )}
    </div>
  )
}
