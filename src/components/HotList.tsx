import { useCallback, useEffect, useState } from 'react'
import { fetchHot, HOT_SOURCES } from '../services/hot'
import type { HotItem } from '../services/hot'
import { Icon } from './Icon'

type Props = { limit?: number }

export function HotList({ limit = 15 }: Props) {
  const [sourceId, setSourceId] = useState(HOT_SOURCES[0].id)
  const [items, setItems] = useState<HotItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatedAt, setUpdatedAt] = useState(0)
  const [fromCache, setFromCache] = useState(false)

  const load = useCallback(
    async (force: boolean) => {
      setLoading(true)
      setError('')
      try {
        const result = await fetchHot(sourceId, force)
        setItems(result.items)
        setUpdatedAt(result.updatedAt)
        setFromCache(result.fromCache)
      } catch (err) {
        setError(err instanceof Error ? err.message : '获取失败')
      } finally {
        setLoading(false)
      }
    },
    [sourceId],
  )

  useEffect(() => {
    void load(false)
  }, [load])

  const visible = items.slice(0, limit)

  return (
    <div className='hotlist'>
      <div className='hotlist-bar'>
        <div className='chips'>
          {HOT_SOURCES.map((s) => (
            <button
              key={s.id}
              className={'chip' + (s.id === sourceId ? ' active' : '')}
              onClick={() => setSourceId(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <button className='icon-btn small' onClick={() => void load(true)} title='刷新'>
          <Icon name='refresh' size={14} />
        </button>
      </div>

      {loading && !items.length ? (
        <div className='hotlist-state'>正在加载榜单…</div>
      ) : null}

      {error && !items.length ? (
        <div className='hotlist-state error'>
          {error}，稍后再试
        </div>
      ) : null}

      {visible.length ? (
        <ol className='hotlist-items'>
          {visible.map((item) => (
            <li key={item.rank + '-' + item.title}>
              <span className={'hotlist-rank r' + Math.min(item.rank, 4)}>{item.rank}</span>
              <a
                className='hotlist-title'
                href={item.link}
                target='_blank'
                rel='noreferrer noopener'
                title={item.title}
              >
                {item.title}
              </a>
              {item.hot ? <span className='hotlist-hot'>{item.hot}</span> : null}
            </li>
          ))}
        </ol>
      ) : null}

      {updatedAt ? (
        <div className='hotlist-foot'>
          {fromCache ? '本地缓存 · ' : ''}
          {new Date(updatedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })} 更新
        </div>
      ) : null}
    </div>
  )
}
