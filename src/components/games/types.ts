export type GameCategory = 'FC 怀旧' | '棋牌类' | '休闲益智' | '模拟经营'

export type GameMeta = {
  id: string
  name: string
  category: GameCategory
  desc: string
  emoji: string
  accent: string
  /** 静态资源目录，位于 public/games 下 */
  folder: string
  /** 原始开源项目地址 */
  source: string
  author: string
  license: string
  /** 操作说明 */
  controls: string
}