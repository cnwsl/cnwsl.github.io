import { useCallback, useEffect, useRef, useState } from 'react'
import { gameUrl, type GameEntry } from './registry'

type Props = {
  entry: GameEntry
  onExit: () => void
}

export function GameStage({ entry, onExit }: Props) {
  const [runKey, setRunKey] = useState(0)
  const [ready, setReady] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const url = gameUrl(entry.folder)

  const reload = useCallback(() => {
    setReady(false)
    setRunKey((k) => k + 1)
  }, [])

  const openStandalone = useCallback(() => {
    window.open(url, '_blank', 'noopener')
  }, [url])

  const toggleFullscreen = useCallback(() => {
    const el = wrapRef.current
    if (!el) return
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {})
    } else {
      void el.requestFullscreen?.().catch(() => {})
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onExit])

  return (
    <div className='game-stage'>
      <div className='game-bar'>
        <button className='btn' onClick={onExit}>← 游戏中心</button>
        <span className='game-bar-title'>
          <span className='game-bar-emoji'>{entry.emoji}</span>
          {entry.name}
        </span>
        <span className='game-bar-stat'>{entry.category}</span>
        <span className='game-bar-spacer' />
        <button className='btn' onClick={reload}>重新开始</button>
        <button className='btn' onClick={toggleFullscreen}>全屏</button>
        <button className='btn' onClick={openStandalone}>新窗口打开</button>
      </div>
      <div className='game-frame-wrap' ref={wrapRef}>
        {ready ? null : <div className='game-loading'>游戏加载中…</div>}
        <iframe
          key={runKey}
          className='game-frame'
          src={url}
          title={entry.name}
          allow='autoplay; fullscreen'
          onLoad={() => setReady(true)}
        />
      </div>
      <div className='game-meta-bar'>
        <span>{entry.controls}</span>
        <span className='game-bar-spacer' />
        <a href={entry.source} target='_blank' rel='noreferrer noopener'>
          源码：{entry.author} · {entry.license}
        </a>
      </div>
    </div>
  )
}