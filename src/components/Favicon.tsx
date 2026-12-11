import { useEffect, useMemo, useRef, useState } from 'react'
import { tileColor } from '../store/store'
import { isPrivateHost } from '../utils/net'

type Props = {
  host: string
  name: string
  size?: number
  className?: string
  fill?: boolean
}

/** 单个来源最多等待时间，超时自动换下一个源，避免图标一直空着 */
const TIMEOUT_MS = 4000

/**
 * 站点图标取值顺序：站点自身 favicon → 根域名 favicon → 公共图标服务 → 彩色字母兜底。
 * 站点自身排在最前面：公共图标服务在国内可能很慢甚至不通，而站点自己的 /favicon.ico 最快最可靠；
 * 部分站点只在根域名下提供图标（如 chat.deepseek.com 的图标在 deepseek.com 上），所以再加一层根域名兜底。
 */
export function Favicon({ host, name, size = 18, className, fill = false }: Props) {
  const [stage, setStage] = useState(0)
  const [armed, setArmed] = useState(false)
  const [broken, setBroken] = useState(false)
  const timer = useRef<number | null>(null)
  const holder = useRef<HTMLImageElement>(null)

  const clean = (host ?? '').replace(/^www\./, '').trim().toLowerCase()
  const root = clean.includes('.') ? clean.split('.').slice(-2).join('.') : ''
  // 内网地址不发起任何请求，否则浏览器会反复询问是否允许访问本地网络中的设备
  const local = isPrivateHost(clean)

  const sources = useMemo(() => {
    if (!clean || local) return []
    const list = ['https://' + clean + '/favicon.ico']
    if (root && root !== clean) list.push('https://' + root + '/favicon.ico')
    list.push('https://icons.duckduckgo.com/ip3/' + clean + '.ico')
    if (root && root !== clean) list.push('https://icons.duckduckgo.com/ip3/' + root + '.ico')
    list.push('https://favicon.im/' + clean + '?larger=true')
    return list
  }, [clean, root, local])

  // 进入视口后才开始计时：懒加载的图标在未滚动到时不能判定为超时
  useEffect(() => {
    const el = holder.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setArmed(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setArmed(true)
          io.disconnect()
        }
      },
      { rootMargin: '300px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!armed || stage >= sources.length) return
    timer.current = window.setTimeout(() => {
      setStage((s) => (s < sources.length ? s + 1 : s))
    }, TIMEOUT_MS)
    return () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current)
        timer.current = null
      }
    }
  }, [armed, stage, sources.length])

  if (stage < sources.length) {
    return (
      <img
        ref={holder}
        className={'favicon' + (className ? ' ' + className : '')}
        src={sources[stage]}
        alt=''
        width={size}
        height={size}
        loading='lazy'
        decoding='async'
        referrerPolicy='no-referrer'
        style={broken ? { opacity: 0 } : undefined}
        onLoad={() => {
          setBroken(false)
          if (timer.current !== null) {
            window.clearTimeout(timer.current)
            timer.current = null
          }
        }}
        onError={() => {
          setBroken(true)
          setStage((s) => Math.min(s + 1, sources.length))
        }}
      />
    )
  }

  return (
    <span
      className={'favicon-letter' + (fill ? ' fill' : '') + (className ? ' ' + className : '')}
      style={fill ? { background: tileColor(name) } : { background: tileColor(name), width: size, height: size, fontSize: Math.round(size * 0.52) }}
      title={local ? '内网地址，不请求站点图标' : undefined}
      aria-hidden='true'
    >
      {name.slice(0, 1)}
    </span>
  )
}