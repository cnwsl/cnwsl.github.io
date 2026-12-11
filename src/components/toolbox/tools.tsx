import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useStore } from '../../store/store'
import type { Bookmark } from '../../types'

/* ---------------- 通用辅助 ---------------- */

function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-1000px'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // 剪贴板 API 不可用（权限或非安全上下文）时降级
  }
  return legacyCopy(text)
}

function useCopy() {
  const [message, setMessage] = useState('')
  const copy = useCallback(async (text: string) => {
    if (!text) {
      setMessage('没有可复制的内容')
    } else {
      const ok = await writeClipboard(text)
      setMessage(ok ? '已复制到剪贴板' : '复制失败，请手动选中文本复制')
    }
    window.setTimeout(() => setMessage(''), 2200)
  }, [])
  return { copy, message }
}

type ToolFrameProps = {
  title: string
  desc: string
  status?: string
  onCopy?: () => void
  onClear?: () => void
  extra?: ReactNode
  children: ReactNode
}

function ToolFrame({ title, desc, status, onCopy, onClear, extra, children }: ToolFrameProps) {
  return (
    <div className='tb-tool'>
      <div className='tb-tool-head'>
        <div>
          <div className='tb-tool-title'>{title}</div>
          <div className='tb-tool-desc'>{desc}</div>
        </div>
        {status ? <div className='tb-tool-status'>{status}</div> : null}
      </div>
      <div className='tb-tool-body'>{children}</div>
      <div className='tb-tool-foot'>
        {onCopy ? (
          <button className='btn' onClick={onCopy}>复制结果</button>
        ) : null}
        {onClear ? (
          <button className='btn' onClick={onClear}>清空</button>
        ) : null}
        <span className='tb-spacer' />
        {extra}
      </div>
    </div>
  )
}

function jsonTypeName(value: unknown): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return '数组'
  switch (typeof value) {
    case 'object':
      return '对象'
    case 'string':
      return '字符串'
    case 'number':
      return '数字'
    case 'boolean':
      return '布尔值'
    default:
      return typeof value
  }
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function formatLocalDate(date: Date): string {
  const week = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()]
  return (
    date.getFullYear() +
    '-' +
    pad2(date.getMonth() + 1) +
    '-' +
    pad2(date.getDate()) +
    ' ' +
    pad2(date.getHours()) +
    ':' +
    pad2(date.getMinutes()) +
    ':' +
    pad2(date.getSeconds()) +
    ' 星期' +
    week
  )
}

/* ---------------- 1. JSON ---------------- */

export function JsonTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const { copy, message } = useCopy()

  const run = (indent: number | null) => {
    if (!input.trim()) {
      setOutput('')
      setError('请先输入 JSON 内容')
      return
    }
    try {
      const value: unknown = JSON.parse(input)
      setOutput(indent === null ? JSON.stringify(value) : JSON.stringify(value, null, indent))
      setError('')
    } catch (err) {
      setOutput('')
      setError('解析失败：' + (err instanceof Error ? err.message : '未知错误'))
    }
  }

  const validate = () => {
    if (!input.trim()) {
      setOutput('')
      setError('请先输入 JSON 内容')
      return
    }
    try {
      const value: unknown = JSON.parse(input)
      setOutput('校验通过：合法的 JSON，顶层类型为 ' + jsonTypeName(value))
      setError('')
    } catch (err) {
      setOutput('')
      setError('校验失败：' + (err instanceof Error ? err.message : '未知错误'))
    }
  }

  const clear = () => {
    setInput('')
    setOutput('')
    setError('')
  }

  return (
    <ToolFrame
      title='JSON 格式化'
      desc='美化、压缩与校验 JSON，解析失败会显示具体错误位置。'
      status={message}
      onCopy={() => copy(output || error)}
      onClear={clear}
    >
      <div className='field'>
        <label className='field-label'>JSON 内容</label>
        <textarea
          className='textarea tb-mono'
          style={{ minHeight: 180 }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='{ "hello": "world" }'
          spellCheck={false}
        />
      </div>
      <div className='tb-row'>
        <button className='btn btn-primary' onClick={() => run(2)}>美化</button>
        <button className='btn' onClick={() => run(null)}>压缩</button>
        <button className='btn' onClick={validate}>校验</button>
      </div>
      {error ? <div className='error-text'>{error}</div> : null}
      {output ? <pre className='tb-out tb-mono'>{output}</pre> : null}
    </ToolFrame>
  )
}

/* ---------------- 2. 时间戳 ---------------- */

export function TimestampTool() {
  const [stamp, setStamp] = useState('')
  const [dateText, setDateText] = useState('')
  const [stampOut, setStampOut] = useState('')
  const [dateOut, setDateOut] = useState('')
  const [error, setError] = useState('')
  const { copy, message } = useCopy()

  const convertStamp = () => {
    const raw = stamp.trim()
    if (!raw) {
      setStampOut('')
      setError('请输入时间戳')
      return
    }
    const num = Number(raw)
    if (!Number.isFinite(num)) {
      setStampOut('')
      setError('时间戳必须是数字')
      return
    }
    const ms = Math.abs(num) < 1e11 ? num * 1000 : num
    const date = new Date(ms)
    if (Number.isNaN(date.getTime())) {
      setStampOut('')
      setError('时间戳超出可表示的范围')
      return
    }
    setStampOut(
      '本地时间：' +
        formatLocalDate(date) +
        '\nUTC 时间：' +
        date.toISOString() +
        '\n识别类型：' +
        (Math.abs(num) < 1e11 ? '秒' : '毫秒'),
    )
    setError('')
  }

  const fillNow = () => {
    const now = Date.now()
    setStamp(String(now))
    const date = new Date(now)
    setStampOut(
      '本地时间：' +
        formatLocalDate(date) +
        '\nUTC 时间：' +
        date.toISOString() +
        '\n识别类型：毫秒',
    )
    setError('')
  }

  const convertDate = () => {
    const raw = dateText.trim()
    if (!raw) {
      setDateOut('')
      setError('请输入日期时间')
      return
    }
    let normalized = raw.replace(/\//g, '-').replace(' ', 'T')
    if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) normalized += 'T00:00:00'
    const date = new Date(normalized)
    if (Number.isNaN(date.getTime())) {
      setDateOut('')
      setError('无法解析该日期时间，请使用 2024-01-01 12:00:00 这类格式')
      return
    }
    const ms = date.getTime()
    setDateOut(
      '秒级时间戳：' +
        Math.floor(ms / 1000) +
        '\n毫秒级时间戳：' +
        ms +
        '\n本地时间：' +
        formatLocalDate(date),
    )
    setError('')
  }

  const clear = () => {
    setStamp('')
    setDateText('')
    setStampOut('')
    setDateOut('')
    setError('')
  }

  return (
    <ToolFrame
      title='时间戳转换'
      desc='秒级或毫秒级时间戳与本地日期时间互转。'
      status={message}
      onCopy={() => copy(stampOut || dateOut)}
      onClear={clear}
    >
      <div className='tb-blocks'>
        <div className='tb-block'>
          <div className='tb-block-label'>时间戳 → 日期时间</div>
          <div className='tb-row'>
            <input
              className='input tb-grow tb-mono'
              value={stamp}
              onChange={(e) => setStamp(e.target.value)}
              placeholder='1714521600 或 1714521600000'
            />
            <button className='btn' onClick={convertStamp}>转换</button>
            <button className='btn' onClick={fillNow}>当前时间戳</button>
          </div>
          {stampOut ? <pre className='tb-out tb-mono'>{stampOut}</pre> : null}
        </div>
        <div className='tb-block'>
          <div className='tb-block-label'>日期时间 → 时间戳</div>
          <div className='tb-row'>
            <input
              className='input tb-grow tb-mono'
              value={dateText}
              onChange={(e) => setDateText(e.target.value)}
              placeholder='2024-01-01 12:00:00'
            />
            <button className='btn' onClick={convertDate}>转换</button>
          </div>
          {dateOut ? <pre className='tb-out tb-mono'>{dateOut}</pre> : null}
        </div>
      </div>
      {error ? <div className='error-text'>{error}</div> : null}
    </ToolFrame>
  )
}

/* ---------------- 3. Base64 ---------------- */

function bytesToBinary(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 8192
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return binary
}

export function base64Encode(text: string): string {
  const bytes = new TextEncoder().encode(text)
  return btoa(bytesToBinary(bytes))
}

export function base64Decode(value: string): string {
  const cleaned = value.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
  if (!cleaned) throw new Error('请输入要解码的 Base64 内容')
  const padded = cleaned + '='.repeat((4 - (cleaned.length % 4)) % 4)
  let binary: string
  try {
    binary = atob(padded)
  } catch {
    throw new Error('不是有效的 Base64 字符串')
  }
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder('utf-8').decode(bytes)
}

export function Base64Tool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const { copy, message } = useCopy()

  const encode = () => {
    try {
      setOutput(base64Encode(input))
      setError('')
    } catch (err) {
      setOutput('')
      setError('编码失败：' + (err instanceof Error ? err.message : '未知错误'))
    }
  }

  const decode = () => {
    try {
      setOutput(base64Decode(input))
      setError('')
    } catch (err) {
      setOutput('')
      setError('解码失败：' + (err instanceof Error ? err.message : '未知错误'))
    }
  }

  const clear = () => {
    setInput('')
    setOutput('')
    setError('')
  }

  return (
    <ToolFrame
      title='Base64 编解码'
      desc='按 UTF-8 处理中文内容，大文本分块编码避免爆栈。'
      status={message}
      onCopy={() => copy(output || error)}
      onClear={clear}
    >
      <div className='field'>
        <label className='field-label'>输入</label>
        <textarea
          className='textarea tb-mono'
          style={{ minHeight: 150 }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='输入明文或 Base64 文本'
          spellCheck={false}
        />
      </div>
      <div className='tb-row'>
        <button className='btn btn-primary' onClick={encode}>编码</button>
        <button className='btn' onClick={decode}>解码</button>
      </div>
      {error ? <div className='error-text'>{error}</div> : null}
      {output ? <pre className='tb-out tb-mono'>{output}</pre> : null}
    </ToolFrame>
  )
}

/* ---------------- 4. URL 编解码 ---------------- */

export function UrlTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const { copy, message } = useCopy()

  const encode = () => {
    try {
      setOutput(encodeURIComponent(input))
      setError('')
    } catch {
      setOutput('')
      setError('编码失败：输入包含无法处理的字符')
    }
  }

  const decode = () => {
    try {
      setOutput(decodeURIComponent(input))
      setError('')
    } catch {
      setOutput('')
      setError('解码失败：存在无效的百分号转义序列')
    }
  }

  const clear = () => {
    setInput('')
    setOutput('')
    setError('')
  }

  return (
    <ToolFrame
      title='URL 编解码'
      desc='使用 encodeURIComponent / decodeURIComponent 处理链接参数。'
      status={message}
      onCopy={() => copy(output || error)}
      onClear={clear}
    >
      <div className='field'>
        <label className='field-label'>输入</label>
        <input
          className='input tb-mono'
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='https://example.com/?q=你好 世界'
        />
      </div>
      <div className='tb-row'>
        <button className='btn btn-primary' onClick={encode}>编码</button>
        <button className='btn' onClick={decode}>解码</button>
      </div>
      {error ? <div className='error-text'>{error}</div> : null}
      {output ? <pre className='tb-out tb-mono'>{output}</pre> : null}
    </ToolFrame>
  )
}

/* ---------------- 5. 哈希 ---------------- */

function getSubtle(): SubtleCrypto | null {
  const globalCrypto = typeof crypto === 'undefined' ? null : crypto
  return globalCrypto && globalCrypto.subtle ? globalCrypto.subtle : null
}

async function digestHex(algorithm: 'SHA-1' | 'SHA-256', text: string): Promise<string> {
  const subtle = getSubtle()
  if (!subtle) {
    throw new Error('当前环境不支持 crypto.subtle，请在 https 或 localhost 下打开页面')
  }
  const bytes = new TextEncoder().encode(text)
  const buffer = await subtle.digest(algorithm, bytes)
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export function HashTool() {
  const [input, setInput] = useState('')
  const [sha1, setSha1] = useState('')
  const [sha256, setSha256] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { copy, message } = useCopy()

  const run = async () => {
    setBusy(true)
    try {
      const results = await Promise.all([digestHex('SHA-1', input), digestHex('SHA-256', input)])
      setSha1(results[0])
      setSha256(results[1])
      setError('')
    } catch (err) {
      setSha1('')
      setSha256('')
      setError(err instanceof Error ? err.message : '计算失败')
    } finally {
      setBusy(false)
    }
  }

  const clear = () => {
    setInput('')
    setSha1('')
    setSha256('')
    setError('')
  }

  return (
    <ToolFrame
      title='哈希计算'
      desc='SHA-1 与 SHA-256 摘要，基于 Web Crypto 的 crypto.subtle。'
      status={message}
      onCopy={() => copy(sha256 || sha1 || error)}
      onClear={clear}
    >
      <div className='field'>
        <label className='field-label'>待计算文本</label>
        <textarea
          className='textarea tb-mono'
          style={{ minHeight: 130 }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='输入需要计算摘要的文本'
          spellCheck={false}
        />
      </div>
      <div className='tb-row'>
        <button className='btn btn-primary' onClick={run} disabled={busy}>
          {busy ? '计算中…' : '计算哈希'}
        </button>
      </div>
      {error ? <div className='error-text'>{error}</div> : null}
      {sha1 ? (
        <div className='tb-block'>
          <div className='tb-block-label'>SHA-1</div>
          <pre className='tb-out tb-mono'>{sha1}</pre>
        </div>
      ) : null}
      {sha256 ? (
        <div className='tb-block'>
          <div className='tb-block-label'>SHA-256</div>
          <pre className='tb-out tb-mono'>{sha256}</pre>
        </div>
      ) : null}
    </ToolFrame>
  )
}

/* ---------------- 6. 颜色转换 ---------------- */

export type Rgb = { r: number; g: number; b: number }
type Hsl = { h: number; s: number; l: number }

function parseHexColor(raw: string): Rgb | null {
  const value = raw.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(value)) {
    return {
      r: parseInt(value[0] + value[0], 16),
      g: parseInt(value[1] + value[1], 16),
      b: parseInt(value[2] + value[2], 16),
    }
  }
  if (/^[0-9a-f]{6}$/i.test(value)) {
    return {
      r: parseInt(value.slice(0, 2), 16),
      g: parseInt(value.slice(2, 4), 16),
      b: parseInt(value.slice(4, 6), 16),
    }
  }
  return null
}

function parseRgbColor(raw: string): Rgb | null {
  const match = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*[\d.]+\s*)?\)$/i.exec(raw.trim())
  if (!match) return null
  const r = Number(match[1])
  const g = Number(match[2])
  const b = Number(match[3])
  if (r > 255 || g > 255 || b > 255) return null
  return { r, g, b }
}

function parseHslColor(raw: string): Hsl | null {
  const match = /^hsla?\(\s*(-?\d{1,3})\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%\s*(?:,\s*[\d.]+\s*)?\)$/i.exec(raw.trim())
  if (!match) return null
  const h = ((Number(match[1]) % 360) + 360) % 360
  const s = Math.min(100, Math.max(0, Number(match[2])))
  const l = Math.min(100, Math.max(0, Number(match[3])))
  return { h, s, l }
}

function hslToRgb(hsl: Hsl): Rgb {
  const h = hsl.h / 360
  const s = hsl.s / 100
  const l = hsl.l / 100
  if (s === 0) {
    const value = Math.round(l * 255)
    return { r: value, g: value, b: value }
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const channel = (t: number): number => {
    let value = t
    if (value < 0) value += 1
    if (value > 1) value -= 1
    if (value < 1 / 6) return p + (q - p) * 6 * value
    if (value < 1 / 2) return q
    if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6
    return p
  }
  return {
    r: Math.round(channel(h + 1 / 3) * 255),
    g: Math.round(channel(h) * 255),
    b: Math.round(channel(h - 1 / 3) * 255),
  }
}

function rgbToHsl(rgb: Rgb): Hsl {
  const r = rgb.r / 255
  const g = rgb.g / 255
  const b = rgb.b / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
    else if (max === g) h = ((b - r) / d + 2) / 6
    else h = ((r - g) / d + 4) / 6
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) }
}

function toHex(rgb: Rgb): string {
  const part = (value: number): string => value.toString(16).padStart(2, '0')
  return ('#' + part(rgb.r) + part(rgb.g) + part(rgb.b)).toUpperCase()
}

export function parseColor(raw: string): Rgb | null {
  const value = raw.trim()
  if (!value) return null
  return parseHexColor(value) ?? parseRgbColor(value) ?? (() => {
    const hsl = parseHslColor(value)
    return hsl ? hslToRgb(hsl) : null
  })()
}

export function ColorTool() {
  const [input, setInput] = useState('#4f46e5')
  const { copy, message } = useCopy()

  const rgb = useMemo(() => parseColor(input), [input])
  const hex = useMemo(() => (rgb ? toHex(rgb) : ''), [rgb])
  const rgbText = useMemo(() => (rgb ? 'rgb(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ')' : ''), [rgb])
  const hsl = useMemo(() => (rgb ? rgbToHsl(rgb) : null), [rgb])
  const hslText = useMemo(
    () => (hsl ? 'hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)' : ''),
    [hsl],
  )

  const clear = () => setInput('')

  return (
    <ToolFrame
      title='颜色转换'
      desc='支持 HEX、rgb()、hsl() 输入，实时换算三种表示。'
      status={message}
      onCopy={() => copy([hex, rgbText, hslText].filter(Boolean).join('\n'))}
      onClear={clear}
    >
      <div className='field'>
        <label className='field-label'>颜色值</label>
        <input
          className='input tb-mono'
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='#4f46e5 / rgb(79, 70, 229) / hsl(243, 75%, 59%)'
        />
      </div>
      {rgb ? (
        <>
          <div className='tb-swatch' style={{ background: hex }} />
          <div className='tb-color-grid'>
            <div className='tb-color-item'>
              <div className='tb-color-text'>
                <div className='tb-color-key'>HEX</div>
                <div className='tb-color-value'>{hex}</div>
              </div>
              <button className='btn' onClick={() => copy(hex)}>复制</button>
            </div>
            <div className='tb-color-item'>
              <div className='tb-color-text'>
                <div className='tb-color-key'>RGB</div>
                <div className='tb-color-value'>{rgbText}</div>
              </div>
              <button className='btn' onClick={() => copy(rgbText)}>复制</button>
            </div>
            <div className='tb-color-item'>
              <div className='tb-color-text'>
                <div className='tb-color-key'>HSL</div>
                <div className='tb-color-value'>{hslText}</div>
              </div>
              <button className='btn' onClick={() => copy(hslText)}>复制</button>
            </div>
          </div>
        </>
      ) : (
        <div className='error-text'>无法识别的颜色格式，请输入 HEX、rgb() 或 hsl()。</div>
      )}
    </ToolFrame>
  )
}

/* ---------------- 7. 文本统计 ---------------- */

export type TextStats = {
  total: number
  withoutSpace: number
  chinese: number
  lines: number
  words: number
  paragraphs: number
  top: { word: string; count: number }[]
}

function tokenize(text: string): string[] {
  const tokens: string[] = []
  const pattern = /[A-Za-z][A-Za-z'-]*|[\u4e00-\u9fff]+/g
  let match = pattern.exec(text)
  while (match !== null) {
    const token = match[0]
    if (/^[\u4e00-\u9fff]+$/.test(token)) {
      if (token.length === 1) {
        tokens.push(token)
      } else {
        for (let i = 0; i + 1 < token.length; i += 1) tokens.push(token.slice(i, i + 2))
      }
    } else {
      tokens.push(token.toLowerCase())
    }
    match = pattern.exec(text)
  }
  return tokens
}

export function computeStats(text: string): TextStats {
  const tokens = tokenize(text)
  const counts = new Map<string, number>()
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1)
  const top = Array.from(counts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  const paragraphs = text
    .split(/\n\s*\n/)
    .filter((item) => item.trim().length > 0).length

  return {
    total: text.length,
    withoutSpace: text.replace(/\s/g, '').length,
    chinese: (text.match(/[\u4e00-\u9fff]/g) ?? []).length,
    lines: text.length === 0 ? 0 : text.split('\n').length,
    words: (text.match(/[A-Za-z][A-Za-z'-]*/g) ?? []).length,
    paragraphs,
    top,
  }
}

export function TextStatTool() {
  const [text, setText] = useState('')
  const stats = useMemo(() => computeStats(text), [text])
  const { copy, message } = useCopy()

  const maxCount = stats.top.length ? stats.top[0].count : 0

  return (
    <ToolFrame
      title='文本统计'
      desc='词频按英文单词与中文连续 2 字词组统计，取前十名（并列时按出现先后）。'
      status={message}
      onCopy={() =>
        copy(
          [
            '字符数：' + stats.total,
            '不含空白字符：' + stats.withoutSpace,
            '中文字符数：' + stats.chinese,
            '行数：' + stats.lines,
            '英文单词数：' + stats.words,
            '段落数：' + stats.paragraphs,
            '',
            '词频 Top 10：',
            ...stats.top.map((item) => item.word + ' × ' + item.count),
          ].join('\n'),
        )
      }
      onClear={() => setText('')}
    >
      <div className='field'>
        <label className='field-label'>文本内容</label>
        <textarea
          className='textarea'
          style={{ minHeight: 170 }}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='粘贴或输入需要统计的文本'
          spellCheck={false}
        />
      </div>
      <div className='tb-stats'>
        <div className='tb-stat'>
          <div className='tb-stat-value'>{stats.total}</div>
          <div className='tb-stat-label'>字符总数</div>
        </div>
        <div className='tb-stat'>
          <div className='tb-stat-value'>{stats.withoutSpace}</div>
          <div className='tb-stat-label'>不含空白字符</div>
        </div>
        <div className='tb-stat'>
          <div className='tb-stat-value'>{stats.chinese}</div>
          <div className='tb-stat-label'>中文字符数</div>
        </div>
        <div className='tb-stat'>
          <div className='tb-stat-value'>{stats.lines}</div>
          <div className='tb-stat-label'>行数</div>
        </div>
        <div className='tb-stat'>
          <div className='tb-stat-value'>{stats.words}</div>
          <div className='tb-stat-label'>英文单词数</div>
        </div>
        <div className='tb-stat'>
          <div className='tb-stat-value'>{stats.paragraphs}</div>
          <div className='tb-stat-label'>段落数</div>
        </div>
      </div>
      <div className='tb-block'>
        <div className='tb-block-label'>词频 Top 10</div>
        {stats.top.length ? (
          <div className='tb-freq'>
            {stats.top.map((item) => (
              <div className='tb-freq-row' key={item.word}>
                <span className='tb-freq-name' title={item.word}>{item.word}</span>
                <span className='tb-freq-bar'>
                  <span
                    className='tb-freq-fill'
                    style={{ width: Math.round((item.count / maxCount) * 100) + '%' }}
                  />
                </span>
                <span className='tb-freq-count'>{item.count}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className='field-hint'>暂无词频数据</div>
        )}
      </div>
    </ToolFrame>
  )
}

/* ---------------- 8. 文本清洗 ---------------- */

export function TextCleanTool() {
  const [text, setText] = useState('')
  const { copy, message } = useCopy()

  const lines = (): string[] => text.split('\n')

  const trimEdges = () => setText(text.trim())
  const dropEmpty = () => setText(lines().filter((line) => line.trim().length > 0).join('\n'))
  const uniqueLines = () => {
    const seen = new Set<string>()
    const result: string[] = []
    for (const line of lines()) {
      const key = line.trim()
      if (seen.has(key)) continue
      seen.add(key)
      result.push(line)
    }
    setText(result.join('\n'))
  }
  const sortLines = (asc: boolean) => {
    const sorted = lines().slice().sort((a, b) => (asc ? 1 : -1) * a.localeCompare(b, 'zh-Hans-CN'))
    setText(sorted.join('\n'))
  }
  const upper = () => setText(text.toUpperCase())
  const lower = () => setText(text.toLowerCase())
  const stripSpaces = () => setText(text.replace(/\s+/g, ''))

  return (
    <ToolFrame
      title='文本清洗'
      desc='逐个动作处理文本框内容，可叠加使用。'
      status={message}
      onCopy={() => copy(text)}
      onClear={() => setText('')}
    >
      <div className='field'>
        <label className='field-label'>文本内容</label>
        <textarea
          className='textarea'
          style={{ minHeight: 190 }}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='在这里粘贴需要清洗的文本'
          spellCheck={false}
        />
      </div>
      <div className='tb-row'>
        <button className='btn' onClick={trimEdges}>去首尾空格</button>
        <button className='btn' onClick={dropEmpty}>去空行</button>
        <button className='btn' onClick={uniqueLines}>行去重</button>
        <button className='btn' onClick={() => sortLines(true)}>按行升序</button>
        <button className='btn' onClick={() => sortLines(false)}>按行降序</button>
        <button className='btn' onClick={upper}>转大写</button>
        <button className='btn' onClick={lower}>转小写</button>
        <button className='btn' onClick={stripSpaces}>去除所有空白</button>
      </div>
      <div className='field-hint'>当前 {text.length} 个字符 · {text.length === 0 ? 0 : text.split('\n').length} 行</div>
    </ToolFrame>
  )
}

/* ---------------- 9. 密码生成 ---------------- */

function randomIndex(max: number): number {
  try {
    const limit = Math.floor(0x100000000 / max) * max
    const buffer = new Uint32Array(1)
    let value = 0
    do {
      crypto.getRandomValues(buffer)
      value = buffer[0]
    } while (value >= limit)
    return value % max
  } catch {
    return Math.floor(Math.random() * max)
  }
}

const LOWER_POOL = 'abcdefghijklmnopqrstuvwxyz'
const UPPER_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const DIGIT_POOL = '0123456789'
const SYMBOL_POOL = '!@#$%^&*()-_=+[]{}<>?/'

export function PasswordTool() {
  const [length, setLength] = useState(16)
  const [useUpper, setUseUpper] = useState(true)
  const [useLower, setUseLower] = useState(true)
  const [useDigit, setUseDigit] = useState(true)
  const [useSymbol, setUseSymbol] = useState(true)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { copy, message } = useCopy()

  const pools: string[] = []
  if (useLower) pools.push(LOWER_POOL)
  if (useUpper) pools.push(UPPER_POOL)
  if (useDigit) pools.push(DIGIT_POOL)
  if (useSymbol) pools.push(SYMBOL_POOL)
  const poolSize = pools.reduce((sum, pool) => sum + pool.length, 0)

  const bits = password.length > 0 && poolSize > 0 ? password.length * Math.log2(poolSize) : 0
  const level: 'weak' | 'mid' | 'strong' = bits < 45 ? 'weak' : bits < 75 ? 'mid' : 'strong'
  const levelText = bits === 0 ? '—' : level === 'weak' ? '弱' : level === 'mid' ? '中' : '强'

  const generate = () => {
    if (!pools.length) {
      setPassword('')
      setError('请至少勾选一种字符集')
      return
    }
    const all = pools.join('')
    const chars: string[] = []
    for (const pool of pools) chars.push(pool.charAt(randomIndex(pool.length)))
    while (chars.length < length) chars.push(all.charAt(randomIndex(all.length)))
    for (let i = chars.length - 1; i > 0; i -= 1) {
      const j = randomIndex(i + 1)
      const temp = chars[i]
      chars[i] = chars[j]
      chars[j] = temp
    }
    setPassword(chars.join(''))
    setError('')
  }

  const clear = () => {
    setPassword('')
    setError('')
  }

  return (
    <ToolFrame
      title='密码生成'
      desc='使用 crypto.getRandomValues 生成，并保证每种字符集至少出现一次。'
      status={message}
      onCopy={() => copy(password || error)}
      onClear={clear}
      extra={
        <button className='btn btn-primary' onClick={generate}>生成密码</button>
      }
    >
      <div className='field'>
        <label className='field-label'>长度：{length}</label>
        <input
          type='range'
          min={8}
          max={64}
          value={length}
          onChange={(e) => setLength(Number(e.target.value))}
          style={{ width: '100%' }}
        />
      </div>
      <div className='tb-row'>
        <label className='checkbox-row'>
          <input
            type='checkbox'
            checked={useLower}
            onChange={(e) => setUseLower(e.target.checked)}
          />
          小写字母
        </label>
        <label className='checkbox-row'>
          <input
            type='checkbox'
            checked={useUpper}
            onChange={(e) => setUseUpper(e.target.checked)}
          />
          大写字母
        </label>
        <label className='checkbox-row'>
          <input
            type='checkbox'
            checked={useDigit}
            onChange={(e) => setUseDigit(e.target.checked)}
          />
          数字
        </label>
        <label className='checkbox-row'>
          <input
            type='checkbox'
            checked={useSymbol}
            onChange={(e) => setUseSymbol(e.target.checked)}
          />
          符号
        </label>
      </div>
      {error ? <div className='error-text'>{error}</div> : null}
      {password ? (
        <>
          <div className='tb-password'>{password}</div>
          <div className='tb-block'>
            <div className='tb-block-label'>
              强度：{levelText}（字符集 {poolSize} 种 · 约 {Math.round(bits)} bit）
            </div>
            <div className='tb-strength'>
              <div
                className={'tb-strength-fill tb-strength-' + level}
                style={{ width: Math.min(100, Math.round((bits / 100) * 100)) + '%' }}
              />
            </div>
          </div>
        </>
      ) : (
        <div className='field-hint'>点击右下角「生成密码」得到一个随机密码。</div>
      )}
    </ToolFrame>
  )
}

/* ---------------- 10. 正则测试 ---------------- */

export type MatchInfo = {
  index: number
  text: string
  groups: string[]
  named: { name: string; value: string }[]
}

export function matchPattern(pattern: string, flags: string, text: string): { matches: MatchInfo[]; error: string } {
  if (!pattern) return { matches: [], error: '' }
  if (!/^[gimsuy]*$/.test(flags)) {
    return { matches: [], error: '标志只能使用 g i m s u y 及其组合' }
  }
  try {
    const scanFlags = flags.indexOf('g') >= 0 ? flags : flags + 'g'
    const regex = new RegExp(pattern, scanFlags)
    const matches: MatchInfo[] = []
    let guard = 0
    while (guard < 5000) {
      const result = regex.exec(text)
      if (result === null) break
      const named = result.groups
        ? Object.keys(result.groups).map((name) => ({
            name,
            value: result.groups ? result.groups[name] ?? '' : '',
          }))
        : []
      matches.push({
        index: result.index,
        text: result[0],
        groups: result.slice(1),
        named,
      })
      if (result[0] === '') regex.lastIndex += 1
      guard += 1
    }
    return { matches, error: '' }
  } catch (err) {
    return { matches: [], error: err instanceof Error ? err.message : '正则表达式无效' }
  }
}

export function RegexTool() {
  const [pattern, setPattern] = useState('')
  const [flags, setFlags] = useState('g')
  const [text, setText] = useState('')
  const { copy, message } = useCopy()

  const result = useMemo(() => matchPattern(pattern, flags, text), [pattern, flags, text])

  return (
    <ToolFrame
      title='正则测试'
      desc='实时列出所有匹配位置与捕获分组，标志支持 g i m s u y。'
      status={message}
      onCopy={() =>
        copy(
          result.matches
            .map(
              (item) =>
                '#' +
                item.index +
                '  ' +
                item.text +
                (item.groups.length
                  ? '  组：' + item.groups.map((group, index) => '[' + (index + 1) + ']=' + group).join(' ')
                  : ''),
            )
            .join('\n'),
        )
      }
      onClear={() => {
        setPattern('')
        setFlags('g')
        setText('')
      }}
    >
      <div className='tb-row'>
        <input
          className='input tb-grow tb-mono'
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder='正则表达式，如 (\w+)@(\w+\.\w+)'
          spellCheck={false}
        />
        <input
          className='input tb-mono'
          style={{ width: 92 }}
          value={flags}
          onChange={(e) => setFlags(e.target.value)}
          placeholder='gim'
          spellCheck={false}
        />
      </div>
      <div className='field'>
        <label className='field-label'>测试文本</label>
        <textarea
          className='textarea tb-mono'
          style={{ minHeight: 140 }}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='输入用于匹配的文本'
          spellCheck={false}
        />
      </div>
      {result.error ? <div className='error-text'>{result.error}</div> : null}
      {!result.error && pattern ? (
        <div className='tb-block'>
          <div className='tb-block-label'>匹配结果：{result.matches.length} 处</div>
          {result.matches.length ? (
            <div className='tb-matches'>
              {result.matches.map((item, index) => (
                <div className='tb-match' key={item.index + '-' + index}>
                  <div className='tb-match-head'>
                    <span className='tb-match-index'>#{index + 1}</span>
                    <span>位置 {item.index}</span>
                  </div>
                  <div className='tb-match-text'>{item.text === '' ? '（空匹配）' : item.text}</div>
                  {item.groups.length ? (
                    <div className='tb-match-groups'>
                      {item.groups.map((group, groupIndex) => (
                        <span key={groupIndex}>组 {groupIndex + 1}：{group === '' ? '（未匹配）' : group}</span>
                      ))}
                    </div>
                  ) : null}
                  {item.named.length ? (
                    <div className='tb-match-groups'>
                      {item.named.map((entry) => (
                        <span key={entry.name}>{entry.name}：{entry.value === '' ? '（未匹配）' : entry.value}</span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <div className='field-hint'>没有匹配的项，换个表达式或测试文本试试。</div>
          )}
        </div>
      ) : null}
    </ToolFrame>
  )
}

/* ---------------- 11. Markdown 预览 ---------------- */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function safeUrl(url: string): string | null {
  const value = url.trim()
  if (/^(javascript|vbscript|data|file):/i.test(value)) return null
  return value
}

function inlineMarkdown(raw: string): string {
  const pattern = /`([^`]+)`|\[([^\]]*)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|_([^_]+)_/g
  let out = ''
  let last = 0
  let match = pattern.exec(raw)
  while (match !== null) {
    const groups: (string | undefined)[] = match
    out += escapeHtml(raw.slice(last, match.index))
    if (groups[1] !== undefined) {
      out += '<code>' + escapeHtml(groups[1]) + '</code>'
    } else if (groups[2] !== undefined && groups[3] !== undefined) {
      const href = safeUrl(groups[3])
      out +=
        href === null
          ? escapeHtml(groups[2])
          : '<a href="' +
              escapeHtml(href) +
              '" target="_blank" rel="noreferrer noopener">' +
              inlineMarkdown(groups[2]) +
              '</a>'
    } else if (groups[4] !== undefined) {
      out += '<strong>' + escapeHtml(groups[4]) + '</strong>'
    } else if (groups[5] !== undefined) {
      out += '<strong>' + escapeHtml(groups[5]) + '</strong>'
    } else if (groups[6] !== undefined) {
      out += '<em>' + escapeHtml(groups[6]) + '</em>'
    } else if (groups[7] !== undefined) {
      out += '<em>' + escapeHtml(groups[7]) + '</em>'
    }
    last = match.index + match[0].length
    match = pattern.exec(raw)
  }
  out += escapeHtml(raw.slice(last))
  return out
}

const LIST_ITEM = /^\s*(?:[-*+]|\d+[.)])\s+/
const HEADING = /^\s*#{1,6}\s+(.*)$/
const RULE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/
const QUOTE = /^\s*>\s?/
const FENCE = /^\s*```/

function renderBlocks(text: string): string {
  const lines = text.split('\n')
  const out: string[] = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index]

    if (FENCE.test(line)) {
      const lang = /^\s*```\s*([\w+-]*)\s*$/.exec(line)
      const buffer: string[] = []
      index += 1
      while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) {
        buffer.push(lines[index])
        index += 1
      }
      if (index < lines.length) index += 1
      const code = buffer.join('\n')
      const attr = lang && lang[1] ? ' class="tb-md-lang-' + lang[1] + '"' : ''
      out.push('<pre><code' + attr + '>' + escapeHtml(code) + '</code></pre>')
      continue
    }

    const heading = HEADING.exec(line)
    if (heading) {
      const level = heading[0].indexOf('#') + 1
      out.push('<h' + level + '>' + inlineMarkdown(heading[1]) + '</h' + level + '>')
      index += 1
      continue
    }

    if (RULE.test(line)) {
      out.push('<hr />')
      index += 1
      continue
    }

    if (QUOTE.test(line)) {
      const buffer: string[] = []
      while (index < lines.length && QUOTE.test(lines[index])) {
        buffer.push(lines[index].replace(QUOTE, ''))
        index += 1
      }
      out.push('<blockquote>' + renderBlocks(buffer.join('\n')) + '</blockquote>')
      continue
    }

    if (LIST_ITEM.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line)
      const items: string[] = []
      while (index < lines.length && LIST_ITEM.test(lines[index])) {
        items.push(lines[index].replace(LIST_ITEM, ''))
        index += 1
      }
      const tag = ordered ? 'ol' : 'ul'
      const body = items.map((item) => '<li>' + inlineMarkdown(item) + '</li>').join('')
      out.push('<' + tag + '>' + body + '</' + tag + '>')
      continue
    }

    if (line.trim() === '') {
      index += 1
      continue
    }

    const buffer: string[] = []
    while (
      index < lines.length &&
      lines[index].trim() !== '' &&
      !HEADING.test(lines[index]) &&
      !FENCE.test(lines[index]) &&
      !QUOTE.test(lines[index]) &&
      !LIST_ITEM.test(lines[index]) &&
      !RULE.test(lines[index])
    ) {
      buffer.push(lines[index])
      index += 1
    }
    out.push('<p>' + inlineMarkdown(buffer.join('\n')).replace(/\n/g, '<br />') + '</p>')
  }

  return out.join('\n')
}

export function renderMarkdown(source: string): string {
  return renderBlocks(source.replace(/\r\n?/g, '\n'))
}

const MD_SAMPLE = [
  '# 工具箱 Markdown 预览',
  '',
  '支持 **粗体**、*斜体*、`行内代码` 和 [链接](https://example.com)。',
  '',
  '- 无序列表第一项',
  '- 无序列表第二项',
  '',
  '1. 有序列表第一项',
  '2. 有序列表第二项',
  '',
  '> 这是一段引用。',
  '',
  '---',
  '',
  '```js',
  'const hello = "world"',
  '```',
].join('\n')

export function MarkdownTool() {
  const [source, setSource] = useState(MD_SAMPLE)
  const { copy, message } = useCopy()
  const html = useMemo(() => renderMarkdown(source), [source])

  return (
    <ToolFrame
      title='Markdown 预览'
      desc='内置迷你解析器，原始 HTML 会被转义后再渲染。'
      status={message}
      onCopy={() => copy(html)}
      onClear={() => setSource('')}
    >
      <div className='tb-md-layout'>
        <textarea
          className='textarea tb-md-editor'
          value={source}
          onChange={(e) => setSource(e.target.value)}
          placeholder='在这里写 Markdown'
          spellCheck={false}
        />
        <div className='tb-md-preview' dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </ToolFrame>
  )
}

/* ---------------- 12. 随机选择 ---------------- */

export function RandomTool() {
  const { data } = useStore()
  const [mode, setMode] = useState<'list' | 'bookmark'>('list')
  const [listText, setListText] = useState('')
  const [picked, setPicked] = useState('')
  const [pickedBookmark, setPickedBookmark] = useState<Bookmark | null>(null)
  const [error, setError] = useState('')
  const { copy, message } = useCopy()

  const candidates = listText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  const pickList = () => {
    if (!candidates.length) {
      setPicked('')
      setError('请先输入至少一个候选项，每行一条')
      return
    }
    setPicked(candidates[Math.floor(Math.random() * candidates.length)])
    setError('')
  }

  const pickBookmark = () => {
    if (!data.bookmarks.length) {
      setPickedBookmark(null)
      setError('书签列表为空，先去添加一些书签')
      return
    }
    setPickedBookmark(data.bookmarks[Math.floor(Math.random() * data.bookmarks.length)])
    setError('')
  }

  const draw = () => {
    if (mode === 'list') pickList()
    else pickBookmark()
  }

  const clear = () => {
    setListText('')
    setPicked('')
    setPickedBookmark(null)
    setError('')
  }

  return (
    <ToolFrame
      title='随机选择'
      desc='从自定义列表或书签中随机抽取一条。'
      status={message}
      onCopy={() => copy(picked || (pickedBookmark ? pickedBookmark.url : error))}
      onClear={clear}
      extra={
        <button className='btn btn-primary' onClick={draw}>重新抽取</button>
      }
    >
      <div className='tb-row'>
        <button
          className={'chip' + (mode === 'list' ? ' active' : '')}
          onClick={() => setMode('list')}
        >
          从列表抽取
        </button>
        <button
          className={'chip' + (mode === 'bookmark' ? ' active' : '')}
          onClick={() => setMode('bookmark')}
        >
          从书签抽取
        </button>
      </div>

      {mode === 'list' ? (
        <>
          <div className='field'>
            <label className='field-label'>候选项（每行一条）</label>
            <textarea
              className='textarea'
              style={{ minHeight: 170 }}
              value={listText}
              onChange={(e) => setListText(e.target.value)}
              placeholder={'咖啡\n奶茶\n气泡水'}
              spellCheck={false}
            />
            <div className='field-hint'>共 {candidates.length} 个候选项</div>
          </div>
          {picked ? (
            <div className='tb-block'>
              <div className='tb-block-label'>抽中</div>
              <div className='tb-out'>{picked}</div>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <div className='field-hint'>共 {data.bookmarks.length} 个书签可抽取</div>
          {pickedBookmark ? (
            <div className='tb-block'>
              <div className='tb-block-label'>抽中</div>
              <div className='tb-out'>
                <div style={{ fontWeight: 600 }}>{pickedBookmark.title || '未命名书签'}</div>
                <div className='tb-mono' style={{ color: 'var(--text-muted)', marginTop: 4 }}>
                  {pickedBookmark.url}
                </div>
              </div>
              <div className='tb-row'>
                <button
                  className='btn btn-primary'
                  onClick={() => window.open(pickedBookmark.url, '_blank', 'noopener')}
                >
                  打开链接
                </button>
              </div>
            </div>
          ) : null}
        </>
      )}

      {error ? <div className='error-text'>{error}</div> : null}
    </ToolFrame>
  )
}
