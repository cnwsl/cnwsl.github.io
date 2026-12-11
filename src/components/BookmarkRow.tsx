import { hostOf } from '../store/store'
import { isPrivateHost } from '../utils/net'
import { Favicon } from './Favicon'
import type { Bookmark } from '../types'
import { Icon } from './Icon'

type Props = {
  bookmark: Bookmark
  onEdit: (bookmark: Bookmark) => void
  onDelete: (bookmark: Bookmark) => void
  onToggleFavorite: (bookmark: Bookmark) => void
  onMove: (bookmark: Bookmark, dir: -1 | 1) => void
  canMoveUp: boolean
  canMoveDown: boolean
}

/** 列表模式下的紧凑书签行 */
export function BookmarkRow({
  bookmark,
  onEdit,
  onDelete,
  onToggleFavorite,
  onMove,
  canMoveUp,
  canMoveDown,
}: Props) {
  return (
    <div className='bm-row'>
      <a
        className='bm-row-link'
        href={bookmark.url}
        target='_blank'
        rel='noreferrer noopener'
        title={bookmark.url}
      >
        <span className='bm-row-icon'>
          <Favicon host={hostOf(bookmark.url)} name={bookmark.title} size={18} />
        </span>
        <span className='bm-row-text'>
          <span className='bm-row-title'>{bookmark.title}</span>
          <span className='bm-row-host'>
            {hostOf(bookmark.url) || bookmark.url}
            {isPrivateHost(hostOf(bookmark.url)) ? <span className='net-tag'>内网</span> : null}
          </span>
        </span>
      </a>
      {bookmark.tags.length ? (
        <span className='bm-row-tags'>
          {bookmark.tags.map((t) => (
            <span className='tag' key={t}>#{t}</span>
          ))}
        </span>
      ) : null}
      <div className='bm-row-actions'>
        <button
          className={'act' + (bookmark.favorite ? ' star-on' : '')}
          title={bookmark.favorite ? '取消收藏' : '加入收藏'}
          onClick={() => onToggleFavorite(bookmark)}
        >
          <Icon name={bookmark.favorite ? 'starFilled' : 'star'} size={15} />
        </button>
        <button className='act' title='编辑' onClick={() => onEdit(bookmark)}>
          <Icon name='edit' size={15} />
        </button>
        <button
          className='act'
          title='上移'
          disabled={!canMoveUp}
          style={canMoveUp ? undefined : { opacity: 0.35, cursor: 'not-allowed' }}
          onClick={() => onMove(bookmark, -1)}
        >
          <Icon name='arrowUp' size={15} />
        </button>
        <button
          className='act'
          title='下移'
          disabled={!canMoveDown}
          style={canMoveDown ? undefined : { opacity: 0.35, cursor: 'not-allowed' }}
          onClick={() => onMove(bookmark, 1)}
        >
          <Icon name='arrowDown' size={15} />
        </button>
        <button className='act danger' title='删除' onClick={() => onDelete(bookmark)}>
          <Icon name='trash' size={15} />
        </button>
      </div>
    </div>
  )
}
