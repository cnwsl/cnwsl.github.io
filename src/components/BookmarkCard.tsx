import { hostOf } from '../store/store'
import { isPrivateHost } from '../utils/net'
import { Favicon } from './Favicon'
import type { Bookmark } from '../types'
import { Icon } from './Icon'

type Props = {
  bookmark: Bookmark
  onOpen: (bookmark: Bookmark) => void
  onEdit: (bookmark: Bookmark) => void
  onDelete: (bookmark: Bookmark) => void
  onToggleFavorite: (bookmark: Bookmark) => void
  onMove: (bookmark: Bookmark, dir: -1 | 1) => void
  canMoveUp: boolean
  canMoveDown: boolean
}

export function BookmarkCard({
  bookmark,
  onOpen,
  onEdit,
  onDelete,
  onToggleFavorite,
  onMove,
  canMoveUp,
  canMoveDown,
}: Props) {
  return (
    <article className='card'>
      <div className='card-head'>
        <div className='tile tile-icon'>
          <Favicon host={hostOf(bookmark.url)} name={bookmark.title} size={28} fill />
        </div>
        <div className='card-main'>
          <a
            className='card-title'
            href={bookmark.url}
            target='_blank'
            rel='noreferrer noopener'
            onClick={() => onOpen(bookmark)}
            title={bookmark.url}
          >
            {bookmark.title}
          </a>
          <div className='card-host'>
            {hostOf(bookmark.url) || bookmark.url}
            {isPrivateHost(hostOf(bookmark.url)) ? <span className='net-tag'>内网</span> : null}
          </div>
        </div>
      </div>
      {bookmark.description ? <p className='card-desc'>{bookmark.description}</p> : null}
      {bookmark.tags.length ? (
        <div className='tag-list'>
          {bookmark.tags.map((tag) => (
            <span className='tag' key={tag}>#{tag}</span>
          ))}
        </div>
      ) : null}
      <div className='card-actions'>
        <button
          className={'act' + (bookmark.favorite ? ' star-on' : '')}
          title={bookmark.favorite ? '取消收藏' : '加入收藏'}
          onClick={() => onToggleFavorite(bookmark)}
        >
          <Icon name={bookmark.favorite ? 'starFilled' : 'star'} size={16} />
        </button>
        <button className='act' title='编辑' onClick={() => onEdit(bookmark)}>
          <Icon name='edit' size={16} />
        </button>
        <button
          className='act'
          title='上移'
          disabled={!canMoveUp}
          style={canMoveUp ? undefined : { opacity: 0.35, cursor: 'not-allowed' }}
          onClick={() => onMove(bookmark, -1)}
        >
          <Icon name='arrowUp' size={16} />
        </button>
        <button
          className='act'
          title='下移'
          disabled={!canMoveDown}
          style={canMoveDown ? undefined : { opacity: 0.35, cursor: 'not-allowed' }}
          onClick={() => onMove(bookmark, 1)}
        >
          <Icon name='arrowDown' size={16} />
        </button>
        <span className='spacer' />
        <button
          className='act danger'
          title='删除'
          onClick={() => onDelete(bookmark)}
        >
          <Icon name='trash' size={16} />
        </button>
      </div>
    </article>
  )
}
