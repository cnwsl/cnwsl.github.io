import { useMemo, useState } from 'react'
import { GAME_CATEGORIES, GAMES } from './registry'
import { GameStage } from './GameStage'
import { Icon } from '../Icon'
import type { GameCategory } from './types'
import '../../styles/games.css'

type Filter = '全部' | GameCategory

export function GamesView() {
  const [category, setCategory] = useState<Filter>('全部')
  const [query, setQuery] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)

  const q = query.trim().toLowerCase()
  const list = useMemo(
    () =>
      GAMES.filter((game) => {
        const matchCategory = category === '全部' || game.category === category
        const matchQuery =
          !q ||
          game.name.toLowerCase().includes(q) ||
          game.desc.toLowerCase().includes(q) ||
          game.category.includes(q)
        return matchCategory && matchQuery
      }),
    [q, category]
  )

  const active = GAMES.find((game) => game.id === activeId)
  if (active) return <GameStage entry={active} onExit={() => setActiveId(null)} />

  return (
    <div>
      <div className='toolbar'>
        <div className='search-field'>
          <span className='icon'><Icon name='search' size={15} /></span>
          <input
            className='input'
            placeholder='搜索游戏名称或玩法'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className='chips'>
          {(['全部', ...GAME_CATEGORIES] as Filter[]).map((item) => (
            <button
              key={item}
              className={'chip' + (category === item ? ' active' : '')}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <span className='grid-meta'>{list.length} / {GAMES.length}</span>
      </div>

      {list.length ? (
        <div className='game-grid'>
          {list.map((game) => (
            <button key={game.id} className='game-card' onClick={() => setActiveId(game.id)}>
              <span
                className='game-card-mark'
                style={{ background: game.accent + '22', color: game.accent }}
              >
                {game.emoji}
              </span>
              <span className='game-card-body'>
                <span className='game-card-name'>{game.name}</span>
                <span className='game-card-desc'>{game.desc}</span>
                <span className='game-card-meta'>
                  {game.category} · {game.license} · {game.author}
                </span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className='empty'>
          <div className='empty-icon'><Icon name='search' size={30} /></div>
          <div className='empty-title'>没有匹配的游戏</div>
          <div className='empty-text'>换个关键词，或点上面的分类标签看看。</div>
        </div>
      )}
    </div>
  )
}