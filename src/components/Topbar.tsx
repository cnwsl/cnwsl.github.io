import type { ThemeMode } from '../types'
import { Icon } from './Icon'

type Props = {
  title: string
  subtitle: string
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenSearch: () => void
  onAddBookmark: () => void
  onOpenMenu: () => void
}

export function Topbar({ title, subtitle, theme, onToggleTheme, onOpenSearch, onAddBookmark, onOpenMenu }: Props) {
  const themeIcon = theme === 'light' ? 'sun' : theme === 'dark' ? 'moon' : 'sun'
  const themeLabel = theme === 'light' ? '浅色主题' : theme === 'dark' ? '深色主题' : '跟随系统'

  return (
    <header className='topbar'>
      <div className='topbar-inner'>
        <button className='icon-btn menu-btn' onClick={onOpenMenu} aria-label='打开菜单'>
          <Icon name='menu' />
        </button>
        <div>
          <div className='topbar-title'>{title}</div>
          <div className='topbar-sub'>{subtitle}</div>
        </div>
        <div className='topbar-actions'>
          <button className='search-btn' onClick={onOpenSearch}>
            <Icon name='search' size={15} />
            <span>搜索书签与内容</span>
            <span className='kbd'>Ctrl K</span>
          </button>
          <button className='icon-btn' onClick={onToggleTheme} title={'当前：' + themeLabel + '，点击切换'}>
            <Icon name={themeIcon} />
          </button>
          <button className='btn btn-primary' onClick={onAddBookmark}>
            <Icon name='plus' size={15} /> 添加书签
          </button>
        </div>
      </div>
    </header>
  )
}
