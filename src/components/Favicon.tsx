import { useState } from 'react'
import { tileColor } from '../store/store'

type Props = {
  host: string
  name: string
  size?: number
  className?: string
  fill?: boolean
}

/** 站点图标：先用公共图标服务，取不到再回落到站点自身 favicon，最后回落到字母色块 */
export function Favicon({ host, name, size = 18, className, fill = false }: Props) {
  const [stage, setStage] = useState(0)
  const clean = (host ?? '').replace(/^www\./, '').trim()
  const sources = clean
    ? ['https://icons.duckduckgo.com/ip3/' + clean + '.ico', 'https://' + clean + '/favicon.ico']
    : []

  if (stage < sources.length) {
    return (
      <img
        className={className}
        src={sources[stage]}
        alt=''
        width={size}
        height={size}
        loading='lazy'
        decoding='async'
        onError={() => setStage((s) => s + 1)}
      />
    )
  }

  return (
    <span
      className={'favicon-letter' + (fill ? ' fill' : '') + (className ? ' ' + className : '')}
      style={fill ? { background: tileColor(name) } : { background: tileColor(name), width: size, height: size, fontSize: Math.round(size * 0.52) }}
      aria-hidden='true'
    >
      {name.slice(0, 1)}
    </span>
  )
}
