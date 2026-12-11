import type { AppData, Bookmark, Category, Note, Profile, Project, QuickTool } from '../types'

export const UNCATEGORIZED_ID = 'uncat'

const PROFILE: Profile = {
  name: '我的个人主页',
  bio: '把常用站点、作品与灵感都收在这里，随时打开就能用。',
  emoji: '🚀',
  links: [{ id: 'link-github', label: 'GitHub', url: 'https://github.com/cnwsl' }],
}

const CATEGORIES: Category[] = [
  { id: 'dev', name: '开发工具', color: '#6366f1' },
  { id: 'design', name: '设计灵感', color: '#ec4899' },
  { id: 'learn', name: '阅读学习', color: '#14b8a6' },
  { id: 'office', name: '效率办公', color: '#f59e0b' },
  { id: 'media', name: '影音娱乐', color: '#8b5cf6' },
  { id: 'life', name: '生活日常', color: '#0ea5e9' },
  { id: UNCATEGORIZED_ID, name: '未分类', color: '#94a3b8' },
]

function bm(
  title: string,
  url: string,
  categoryId: string,
  description: string,
  tags: string[],
  favorite = false,
  ageDays = 0
): Bookmark {
  return {
    id: 'bm-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) + '-' + ageDays,
    title,
    url,
    description,
    categoryId,
    tags,
    favorite,
    order: 0,
    createdAt: Date.now() - ageDays * 86400000,
  }
}

const BOOKMARKS: Bookmark[] = [
  bm('GitHub', 'https://github.com', 'dev', '代码托管与开源协作平台', ['code', 'git'], true, 1),
  bm('MDN Web Docs', 'https://developer.mozilla.org', 'dev', '前端 Web API 权威参考文档', ['docs', 'web'], true, 2),
  bm('React 官方文档', 'https://react.dev', 'dev', 'Hooks、并发特性与最佳实践', ['react', 'docs'], false, 3),
  bm('TypeScript Playground', 'https://www.typescriptlang.org/play', 'dev', '在线编译与类型实验场', ['ts', 'tool'], false, 4),
  bm('Vercel', 'https://vercel.com', 'dev', '前端项目一键部署与预览环境', ['deploy'], false, 8),
  bm('Stack Overflow', 'https://stackoverflow.com', 'dev', '编程问题提问与检索', ['qa'], false, 9),
  bm('Dribbble', 'https://dribbble.com', 'design', '界面设计灵感与作品集', ['ui', 'inspiration'], true, 5),
  bm('Behance', 'https://www.behance.net', 'design', 'Adobe 创意作品社区', ['ui', 'portfolio'], false, 6),
  bm('Figma 社区文件', 'https://www.figma.com/community', 'design', '可复用的组件与设计系统', ['ui', 'design-system'], false, 7),
  bm('Coolors', 'https://coolors.co', 'design', '快速生成配色方案', ['color'], false, 10),
  bm('少数派', 'https://sspai.com', 'learn', '高质量数字生活与效率内容', ['reading'], true, 11),
  bm('MDN 学习区', 'https://developer.mozilla.org/zh-CN/docs/Learn', 'learn', '系统化的 Web 前端学习路径', ['learning'], false, 12),
  bm('Hacker News', 'https://news.ycombinator.com', 'learn', '技术圈每日资讯流', ['news', 'tech'], false, 13),
  bm('阮一峰的网络日志', 'https://www.ruanyifeng.com/blog', 'learn', '技术与科技趋势周刊', ['reading'], false, 14),
  bm('Notion', 'https://www.notion.so', 'office', '笔记、知识库与项目管理', ['note', 'wiki'], true, 15),
  bm('飞书', 'https://www.feishu.cn', 'office', '团队文档、消息与日历', ['office'], false, 16),
  bm('Google 翻译', 'https://translate.google.com', 'office', '多语言即时翻译', ['translate'], false, 17),
  bm('Bilibili', 'https://www.bilibili.com', 'media', '视频与知识区内容', ['video'], true, 18),
  bm('YouTube', 'https://www.youtube.com', 'media', '全球视频库', ['video'], false, 19),
  bm('Spotify', 'https://open.spotify.com', 'media', '音乐与播客', ['music'], false, 20),
  bm('豆瓣电影', 'https://movie.douban.com', 'media', '影单与评分', ['movie'], false, 21),
  bm('Unsplash', 'https://unsplash.com', 'life', '免费高清图库', ['image'], false, 22),
  bm('中国天气网', 'https://www.weather.com.cn', 'life', '天气查询与预警', ['life'], false, 23),
]

const TOOLS: QuickTool[] = [
  { id: 'tool-github', name: 'GitHub', url: 'https://github.com', description: '代码仓库' },
  { id: 'tool-chatgpt', name: 'ChatGPT', url: 'https://chat.openai.com', description: 'AI 对话' },
  { id: 'tool-figma', name: 'Figma', url: 'https://www.figma.com', description: '设计协作' },
  { id: 'tool-notion', name: 'Notion', url: 'https://www.notion.so', description: '知识库' },
  { id: 'tool-vercel', name: 'Vercel', url: 'https://vercel.com', description: '部署' },
  { id: 'tool-translate', name: '翻译', url: 'https://translate.google.com', description: '多语言' },
  { id: 'tool-drive', name: '云盘', url: 'https://drive.google.com', description: '文件管理' },
  { id: 'tool-mail', name: '邮箱', url: 'https://mail.google.com', description: '收发邮件' },
  { id: 'tool-mdn', name: 'MDN', url: 'https://developer.mozilla.org', description: '文档' },
]

const PROJECTS: Project[] = [
  {
    id: 'proj-webside',
    name: 'Webside 个人主页',
    url: '',
    description: '个人主页与书签管理台，支持分类、搜索、导入导出与本地持久化。',
    tags: ['React', 'Vite', '静态站点'],
    status: '进行中',
  },
  {
    id: 'proj-demo',
    name: '项目占位 A',
    url: '',
    description: '在这里替换成你的项目简介，一句话说明它解决什么问题。',
    tags: ['待补充'],
    status: '规划中',
  },
  {
    id: 'proj-demo2',
    name: '项目占位 B',
    url: '',
    description: '点开卡片上的编辑按钮即可替换成真实项目。',
    tags: ['待补充'],
    status: '已完成',
  },
]

const NOTES: Note[] = [
  {
    id: 'note-welcome',
    title: '欢迎使用 Webside',
    content:
      '这是你的个人主页与书签管理台。\n\n- 首页有大搜索框、热搜榜和常用入口\n- 工具箱里有 JSON、时间戳、Base64 等小工具\n- 左侧切换分类、收藏与各个板块\n- 顶栏搜索框或 Ctrl/⌘ + K 打开全局搜索\n- 所有内容保存在浏览器本地，记得定期用「导出备份」保存 JSON',
    updatedAt: Date.now(),
  },
  {
    id: 'note-todo',
    title: '待办清单',
    content: '[ ] 整理收藏夹并分类\n[ ] 补全工具入口\n[ ] 替换示例项目\n[ ] 导出一次备份',
    updatedAt: Date.now() - 3600000,
  },
]

export function createSeedData(): AppData {
  const bookmarks = BOOKMARKS.map((b, index) => ({ ...b, order: index }))
  return {
    version: 1,
    siteName: 'Webside',
    theme: 'auto',
    profile: { ...PROFILE, links: PROFILE.links.map((l) => ({ ...l })) },
    categories: CATEGORIES.map((c) => ({ ...c })),
    bookmarks,
    tools: TOOLS.map((t) => ({ ...t })),
    projects: PROJECTS.map((p) => ({ ...p })),
    notes: NOTES.map((n) => ({ ...n })),
  }
}
