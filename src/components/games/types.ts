export type GameCategory = '经典街机' | '益智挑战' | '休闲反应' | '棋类对弈' | '模拟经营'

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