import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import '../../styles/toolbox.css'
import {
  Base64Tool,
  ColorTool,
  HashTool,
  JsonTool,
  MarkdownTool,
  PasswordTool,
  RandomTool,
  RegexTool,
  TextCleanTool,
  TextStatTool,
  TimestampTool,
  UrlTool,
} from './tools'

export type ToolboxToolId =
  | 'json'
  | 'timestamp'
  | 'base64'
  | 'url'
  | 'hash'
  | 'color'
  | 'stat'
  | 'clean'
  | 'password'
  | 'regex'
  | 'markdown'
  | 'random'

type ToolMeta = {
  id: ToolboxToolId
  name: string
  desc: string
  render: () => ReactNode
}

const TOOLS: ToolMeta[] = [
  { id: 'json', name: 'JSON 格式化', desc: '美化、压缩与校验 JSON', render: () => <JsonTool /> },
  { id: 'timestamp', name: '时间戳转换', desc: '时间戳与日期时间互转', render: () => <TimestampTool /> },
  { id: 'base64', name: 'Base64 编解码', desc: 'UTF-8 安全的编解码', render: () => <Base64Tool /> },
  { id: 'url', name: 'URL 编解码', desc: '链接参数转义与还原', render: () => <UrlTool /> },
  { id: 'hash', name: '哈希计算', desc: 'SHA-1 与 SHA-256 摘要', render: () => <HashTool /> },
  { id: 'color', name: '颜色转换', desc: 'HEX / RGB / HSL 互转', render: () => <ColorTool /> },
  { id: 'stat', name: '文本统计', desc: '字符、单词与词频统计', render: () => <TextStatTool /> },
  { id: 'clean', name: '文本清洗', desc: '去空格、去重、排序等', render: () => <TextCleanTool /> },
  { id: 'password', name: '密码生成', desc: '可配置长度与字符集', render: () => <PasswordTool /> },
  { id: 'regex', name: '正则测试', desc: '实时查看匹配与分组', render: () => <RegexTool /> },
  { id: 'markdown', name: 'Markdown 预览', desc: '内置迷你 Markdown 解析', render: () => <MarkdownTool /> },
  { id: 'random', name: '随机选择', desc: '从列表或书签中抽取', render: () => <RandomTool /> },
]

export type ToolboxToolEntry = { id: ToolboxToolId; name: string; desc: string }

export const TOOLBOX_TOOLS: ToolboxToolEntry[] = TOOLS.map((tool) => ({
  id: tool.id,
  name: tool.name,
  desc: tool.desc,
}))

const CURRENT_KEY = 'webside:toolbox:current'
const RECENT_KEY = 'webside:toolbox:recent'
const RECENT_LIMIT = 6

function isToolId(value: string): value is ToolboxToolId {
  return TOOLS.some((tool) => tool.id === value)
}

function readCurrent(): ToolboxToolId {
  try {
    const raw = localStorage.getItem(CURRENT_KEY)
    if (raw && isToolId(raw)) return raw
  } catch {
    // 本地存储不可用时使用默认值
  }
  return 'json'
}

function readRecent(): ToolboxToolId[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const list = parsed as unknown[]
    const result: ToolboxToolId[] = []
    for (const value of list) {
      if (typeof value === 'string' && isToolId(value)) result.push(value)
    }
    return result.slice(0, RECENT_LIMIT)
  } catch {
    return []
  }
}

export function ToolboxView() {
  const [current, setCurrent] = useState<ToolboxToolId>(readCurrent)
  const [recent, setRecent] = useState<ToolboxToolId[]>(readRecent)

  useEffect(() => {
    try {
      localStorage.setItem(CURRENT_KEY, current)
    } catch {
      // 本地存储不可用时忽略
    }
    setRecent((prev) => [current, ...prev.filter((id) => id !== current)].slice(0, RECENT_LIMIT))
  }, [current])

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent))
    } catch {
      // 本地存储不可用时忽略
    }
  }, [recent])

  const active = useMemo(() => TOOLS.find((tool) => tool.id === current) ?? TOOLS[0], [current])

  return (
    <div className='tb-root'>
      <div className='tb-head'>
        <div className='tb-head-text'>
          <h1 className='tb-title'>工具箱</h1>
          <div className='tb-sub'>{TOOLS.length} 个纯前端小工具，数据只在本地浏览器里计算。</div>
        </div>
        <div className='tb-recent'>
          <span className='tb-recent-label'>最近使用</span>
          {recent.length ? (
            recent.map((id) => {
              const meta = TOOLS.find((tool) => tool.id === id)
              if (!meta) return null
              return (
                <button
                  key={id}
                  className={'chip' + (id === current ? ' active' : '')}
                  onClick={() => setCurrent(id)}
                  title={meta.desc}
                >
                  {meta.name}
                </button>
              )
            })
          ) : (
            <span className='tb-recent-empty'>暂无</span>
          )}
        </div>
      </div>

      <div className='tb-body'>
        <div className='tb-side'>
          {TOOLS.map((tool) => (
            <button
              key={tool.id}
              className={'tb-tool-item' + (tool.id === current ? ' active' : '')}
              onClick={() => setCurrent(tool.id)}
              title={tool.desc}
            >
              <span className='tb-tool-item-name'>{tool.name}</span>
              <span className='tb-tool-item-desc'>{tool.desc}</span>
            </button>
          ))}
        </div>

        <div className='tb-panel'>{active.render()}</div>
      </div>
    </div>
  )
}
