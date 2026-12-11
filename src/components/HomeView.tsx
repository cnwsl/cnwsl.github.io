import { useEffect, useMemo, useState } from 'react'
import { hostOf, useStore } from '../store/store'
import { fetchDailyBrief, fetchHitokoto } from '../services/hot'
import { ALL_DIRECTORY_SITES, FEATURED_SITES } from '../data/directory'
import type { DailyBrief, Hitokoto } from '../services/hot'
import type { View } from '../types'
import { HotList } from './HotList'
import { Favicon } from './Favicon'
import { Icon } from './Icon'
import { SearchBox } from './SearchBox'

type Props = {
  onSiteSearch: (query: string) => void
  onEditProfile: () => void
  onNavigate: (view: View) => void
}

function greetingByHour(): string {
  const hour = new Date().getHours()
  if (hour < 5) return '夜深了'
  if (hour < 11) return '早上好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

export function HomeView({ onSiteSearch, onEditProfile, onNavigate }: Props) {
  const { data } = useStore()
  const [brief, setBrief] = useState<DailyBrief | null>(null)
  const [quote, setQuote] = useState<Hitokoto | null>(null)
  const [briefError, setBriefError] = useState('')

  useEffect(() => {
    let alive = true
    fetchDailyBrief()
      .then((result) => { if (alive) setBrief(result) })
      .catch(() => { if (alive) setBriefError('暂时无法获取') })
    fetchHitokoto()
      .then((result) => { if (alive) setQuote(result) })
      .catch(() => undefined)
    return () => { alive = false }
  }, [])

  const recent = useMemo(
    () => [...data.bookmarks].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6),
    [data.bookmarks],
  )

  const greeting = greetingByHour()

  return (
    <div className='home'>
      <section className='home-hero'>
        <div className='home-hero-top'>
          <div className='home-avatar'>{data.profile.emoji || '🌐'}</div>
          <div className='home-hero-text'>
            <h1 className='home-greeting'>
              {greeting}
              {data.profile.name ? '，' + data.profile.name : ''}
            </h1>
            <p className='home-bio'>
              {data.profile.bio || '还没有写简介，点「编辑资料」写一句话让别人认识你。'}
            </p>
            <div className='home-links'>
              {data.profile.links
                .filter((link) => link.label || link.url)
                .map((link) => (
                  <a
                    key={link.id}
                    className='home-link-chip'
                    href={link.url}
                    target='_blank'
                    rel='noreferrer noopener'
                  >
                    {link.label || link.url}
                  </a>
                ))}
              <button className='home-link-chip ghost' onClick={onEditProfile}>
                <Icon name='edit' size={13} /> 编辑资料
              </button>
            </div>
          </div>
        </div>

        <SearchBox onSiteSearch={onSiteSearch} />

        <div className='home-stats'>
          <span><b>{data.bookmarks.length}</b> 书签</span>
          <span><b>{data.categories.length}</b> 分类</span>
          <span><b>{ALL_DIRECTORY_SITES.length}</b> 精选站点</span>
          <span><b>{data.projects.length}</b> 项目</span>
          <span><b>{data.notes.length}</b> 便签</span>
          <button className='home-stat-link' onClick={() => onNavigate({ kind: 'toolbox' })}>
            <Icon name='grid' size={14} /> 打开工具箱
          </button>
        </div>
      </section>

      <div className='home-grid'>
        <section className='home-card home-card-wide'>
          <header className='home-card-head'>
            <h2>热搜榜</h2>
            <span className='home-card-sub'>实时聚合，10 分钟缓存</span>
          </header>
          <HotList limit={12} />
        </section>

        <section className='home-card'>
          <header className='home-card-head'>
            <h2>精选网站</h2>
            <button className='home-card-link' onClick={() => onNavigate({ kind: 'directory' })}>
              全部 {ALL_DIRECTORY_SITES.length}
            </button>
          </header>
          <div className='home-tiles'>
            {FEATURED_SITES.slice(0, 9).map((site) => (
              <a
                key={site.url}
                className='home-tile'
                href={site.url}
                target='_blank'
                rel='noreferrer noopener'
                title={site.desc}
              >
                <span className='home-tile-mark icon-tile'>
                  <Favicon host={hostOf(site.url)} name={site.name} size={24} fill />
                </span>
                <span className='home-tile-name'>{site.name}</span>
              </a>
            ))}
          </div>
        </section>

        <section className='home-card home-card-wide'>
          <header className='home-card-head'>
            <h2>最近添加</h2>
            <button className='home-card-link' onClick={() => onNavigate({ kind: 'bookmarks' })}>
              全部书签
            </button>
          </header>
          {recent.length ? (
            <ul className='home-recent'>
              {recent.map((bookmark) => (
                <li key={bookmark.id}>
                  <a href={bookmark.url} target='_blank' rel='noreferrer noopener'>
                    <span className='home-recent-title'>{bookmark.title}</span>
                    <span className='home-recent-desc'>{bookmark.description}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className='hotlist-state'>还没有书签</div>
          )}
        </section>

        <section className='home-card'>
          <header className='home-card-head'>
            <h2>每日 60 秒</h2>
            {brief?.date ? <span className='home-card-sub'>{brief.date}</span> : null}
          </header>
          {briefError ? (
            <div className='hotlist-state error'>{briefError}</div>
          ) : null}
          {brief ? (
            <ul className='home-brief'>
              {brief.news.slice(0, 5).map((news) => (
                <li key={news}>{news}</li>
              ))}
            </ul>
          ) : (
            <div className='hotlist-state'>正在加载…</div>
          )}
          {quote?.text ? (
            <div className='home-quote'>
              <p>{quote.text}</p>
              {quote.from ? <span>— {quote.from}</span> : null}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}
