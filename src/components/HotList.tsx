import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchHot, HOT_SOURCES, prefetchHotSources } from '../services/hot'
import type { HotItem } from '../services/hot'
import { Icon } from './Icon'

type Props = { limit?: number }

export function HotList({ limit = 15 }: Props) {
  const [sourceId, setSourceId] = useState(HOT_SOURCES[0].id)
  const [items, setItems] = useState<HotItem[]>([])
  // 已加载数据的来源，切换时立刻隐藏上一份榜单，避免看到错位的内容
  const [loadedSource, setLoadedSource] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatedAt, setUpdatedAt] = useState(0)
  const [fromCache, setFromCache] = useState(false)
  const requestId = useRef(0)
  const prefetched = useRef(false)

  const load = useCallback(
    async (force: boolean) => {
      const id = requestId.current + 1
      requestId.current = id
      const target = sourceId
      setLoading(true)
      setError('')
      try {
        const result = await fetchHot(target, force)
        if (id !== requestId.current) return
        setItems(result.items)
        setLoadedSource(target)
        setUpdatedAt(result.updatedAt)
        setFromCache(result.fromCache)
      } catch (err) {
        if (id !== requestId.current) return
        setError(err instanceof Error ? err.message : '获取失败')
      } finally {
        if (id === requestId.current) setLoading(false)
      }
    },
    [sourceId],
  )

  useEffect(() => {
    void load(false)
  }, [load])

  // 首次拿到数据后后台预取其它榜单，切换标签时直接命中缓存
  useEffect(() => {
    if (prefetched.current || !items.length) return
    prefetched.current = true
    void prefetchHotSources(sourceId)
  }, [items.length, sourceId])

  const visible = loadedSource === sourceId ? items.slice(0, limit) : []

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
        <button
          className={'icon-btn small' + (loading ? ' spinning' : '')}
          onClick={() => void load(true)}
          title='刷新当前榜单'
          aria-label='刷新当前榜单'
        >
          <Icon name='refresh' size={14} />
        </button>
      </div>

      {loading && !visible.length ? (
        <div className='hotlist-state'>正在加载榜单…</div>
      ) : null}

      {error && !visible.length ? (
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

      {error && visible.length ? (
        <div className='hotlist-state error'>{error}</div>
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
