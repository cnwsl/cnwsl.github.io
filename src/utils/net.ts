const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/

/** 只在局域网/保留网段使用的域名后缀 */
const LOCAL_SUFFIXES = [
  '.local',
  '.lan',
  '.home',
  '.home.arpa',
  '.internal',
  '.intranet',
  '.corp',
  '.private',
  '.test',
  '.localhost',
  '.localdomain',
  '.in-addr.arpa',
]

/** 把整数/八进制/十六进制形式的 IPv4 还原成四段十进制 */
function toIpv4(raw: string): number[] | null {
  if (IPV4_RE.test(raw)) {
    const parts = raw.split('.').map(Number)
    if (parts.some((p) => p > 255)) return null
    return parts
  }
  let num: number | null = null
  if (/^\d+$/.test(raw)) num = Number(raw)
  else if (/^0x[0-9a-f]+$/.test(raw)) num = parseInt(raw, 16)
  else if (/^0[0-7]+$/.test(raw)) num = parseInt(raw, 8)
  if (num === null || !Number.isFinite(num) || num < 0 || num > 0xffffffff) return null
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255]
}

function isPrivateIpv4(parts: number[]): boolean {
  const a = parts[0]
  const b = parts[1]
  if (a === 0) return true // 0.0.0.0/8 本网络
  if (a === 10) return true // 10/8 私有
  if (a === 127) return true // 127/8 回环
  if (a === 169 && b === 254) return true // 169.254/16 链路本地
  if (a === 172 && b >= 16 && b <= 31) return true // 172.16/12 私有
  if (a === 192 && b === 168) return true // 192.168/16 私有
  if (a === 100 && b >= 64 && b <= 127) return true // 100.64/10 运营商 NAT
  if (a === 192 && b === 0) return true // 192.0.0.0/24
  if (a === 198 && (b === 18 || b === 19)) return true // 198.18/15 基准测试
  if (a === 198 && b === 51) return true // 198.51.100/24 文档
  if (a === 203 && b === 0) return true // 203.0.113/24 文档
  if (a >= 224) return true // 组播与保留
  return false
}

function isPrivateIpv6(raw: string): boolean {
  if (raw === '::1' || raw === '::') return true
  if (raw.startsWith('fe80')) return true // fe80::/10 链路本地
  if (/^f[cd]/.test(raw)) return true // fc00::/7 唯一本地地址
  const mapped = raw.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/)
  if (mapped) {
    const parts = toIpv4(mapped[1])
    if (parts) return isPrivateIpv4(parts)
  }
  return false
}

/**
 * 判断主机是否位于本地网络或保留网段。
 * 这类地址不应该由页面自动发起请求，否则浏览器会弹出「允许访问本地网络中的设备」。
 */
export function isPrivateHost(host: string): boolean {
  const raw = (host ?? '').trim().toLowerCase().replace(/^\[/, '').replace(/\]$/, '')
  if (!raw) return false
  if (raw.includes(':')) return isPrivateIpv6(raw)

  const ipv4 = toIpv4(raw)
  if (ipv4) return isPrivateIpv4(ipv4)

  if (raw === 'localhost' || raw === 'localhost.localdomain') return true
  if (raw === 'ip6-localhost' || raw === 'ip6-loopback') return true
  if (LOCAL_SUFFIXES.some((suffix) => raw.endsWith(suffix))) return true
  // 没有点号的裸主机名只可能是局域网里的设备名（nas、router 之类）
  if (!raw.includes('.')) return true
  return false
}
