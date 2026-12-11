export type ThemeMode = 'auto' | 'light' | 'dark'

export type ProfileLink = {
  id: string
  label: string
  url: string
}

export type Profile = {
  name: string
  bio: string
  emoji: string
  links: ProfileLink[]
}

export type Category = {
  id: string
  name: string
  color: string
  /** 父分组；null 表示顶级分组 */
  parentId: string | null
}

export type Bookmark = {
  id: string
  title: string
  url: string
  description: string
  categoryId: string
  tags: string[]
  favorite: boolean
  order: number
  createdAt: number
}


export type ProjectStatus = '进行中' | '已完成' | '规划中'

export type Project = {
  id: string
  name: string
  url: string
  description: string
  tags: string[]
  status: ProjectStatus
}

export type Note = {
  id: string
  title: string
  content: string
  updatedAt: number
}

export type ViewKind =
  | 'home'
  | 'bookmarks'
  | 'favorites'
  | 'directory'
  | 'toolbox'
  | 'projects'
  | 'notes'
  | 'games'

export type View = {
  kind: ViewKind
  categoryId?: string
}

export type AppData = {
  version: number
  siteName: string
  theme: ThemeMode
  profile: Profile
  categories: Category[]
  bookmarks: Bookmark[]
  projects: Project[]
  notes: Note[]
}
