import type { AppData, Bookmark, Category, Note, Profile, Project } from '../types'

export const UNCATEGORIZED_ID = 'uncat'

const PROFILE: Profile = {
  name: '',
  bio: '',
  emoji: '🌐',
  links: [],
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

const BOOKMARKS: Bookmark[] = []

const PROJECTS: Project[] = []

const NOTES: Note[] = []

export function createSeedData(): AppData {
  return {
    version: 2,
    siteName: 'Webside',
    theme: 'auto',
    profile: { ...PROFILE, links: [] },
    categories: CATEGORIES.map((c) => ({ ...c })),
    bookmarks: BOOKMARKS.map((b) => ({ ...b })),
    projects: PROJECTS.map((p) => ({ ...p })),
    notes: NOTES.map((n) => ({ ...n })),
  }
}
