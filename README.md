# Webside · 个人主页 + 站点聚合

一个可以每天打开、也能分享给别人看的个人站点：内置 **422 个精选站点**的聚合导航、12 个纯前端小工具箱、**15 款开源小游戏**、实时热搜榜、大搜索框，外加你自己的书签、项目与便签。

所有数据存在浏览器本地，无需后端与账号；站点目录与游戏本体随代码发布，所有访客都能看到同一份导航，打开即玩、无广告、无第三方追踪。

## 功能

| 模块 | 说明 |
| --- | --- |
| 首页 | 问候语与个人资料、网页/站内双模式大搜索框、实时热搜榜（微博/知乎/抖音/头条/B站/百度）、精选网站、每日 60 秒与今日一句 |
| 网站聚合 | 422 个站点、18 个分类，支持分类筛选与全文搜索 |
| 工具箱 | JSON 格式化、时间戳、Base64、URL 编解码、SHA 哈希、颜色转换、文本统计/清洗、密码生成、正则测试、Markdown 预览、随机选择等 12 个本地工具 |
| 我的书签 | 树形分组、标签、收藏、排序、导入浏览器书签（保留文件夹层级） |
| 游戏中心 | 15 款 GitHub 开源小游戏，直接打包进站点本体游玩，支持重新开始、全屏与新窗口打开，并标注作者与开源协议 |
| 作品与项目 / 备忘便签 | 记录项目进展与随手笔记 |
| 全局搜索 | `Ctrl/⌘ + K` 跨书签、工具箱、项目与便签检索 |

## 技术栈

- Vite 5 + React 18 + TypeScript（strict）
- 无后端、无账号、无运行时第三方依赖
- 构建产物为纯静态文件，托管在 GitHub Pages

## 本地开发

```bash
npm install
npm run dev        # 开发服务器
npm run build      # 产出 dist/
npm run preview    # 预览构建产物
npm run typecheck  # 类型检查
```

## 维护站点目录

站点清单在 `src/data/directory.ts`，每个站点包含名称、网址、一句话说明、标签与是否精选。
改动后可以跑一次可达性检查（会列出失效链接，便于修正）：

```bash
node scripts/check-urls.mjs
```

## 游戏中心

游戏中心不自己实现游戏，而是收录 GitHub 上可直接运行的静态网页游戏：源码放在 `public/games/<游戏>/`，
由游戏中心用 `iframe` 载入，游戏清单与来源标注在 `src/components/games/registry.ts`。

| 游戏 | 类型 | 作者 | 协议 | 来源 |
| --- | --- | --- | --- | --- |
| 太空侵略者 | 经典街机 | susam | MIT | [susam/invaders](https://github.com/susam/invaders) |
| 俄罗斯方块 | 经典街机 | jakesgordon | MIT | [jakesgordon/javascript-tetris](https://github.com/jakesgordon/javascript-tetris) |
| 极速方块 | 经典街机 | dionyziz | MIT | [dionyziz/canvas-tetris](https://github.com/dionyziz/canvas-tetris) |
| 吃豆人 | 经典街机 | mumuy | MIT | [mumuy/pacman](https://github.com/mumuy/pacman) |
| 弹幕射击 | 经典街机 | selenebun | MIT | [selenebun/bullethell](https://github.com/selenebun/bullethell) |
| 2048 | 益智挑战 | gabrielecirulli | MIT | [gabrielecirulli/2048](https://github.com/gabrielecirulli/2048) |
| 数字华容道 | 益智挑战 | Kirilllive | MIT | [Kirilllive/Fifteen_puzzle_maker](https://github.com/Kirilllive/Fifteen_puzzle_maker) |
| 推箱子 | 益智挑战 | taniarascia | MIT | [taniarascia/sokoban](https://github.com/taniarascia/sokoban) |
| 生命游戏 | 益智挑战 | pmav | MIT | [pmav/game-of-life](https://github.com/pmav/game-of-life) |
| 扫雷 | 休闲反应 | muan | MIT | [muan/emoji-minesweeper](https://github.com/muan/emoji-minesweeper) |
| 记忆翻牌 | 休闲反应 | mmenavas | MIT | [mmenavas/memory-game](https://github.com/mmenavas/memory-game) |
| 小鸟向前 | 休闲反应 | flynngao | MIT | [flynngao/FlappyTube](https://github.com/flynngao/FlappyTube) |
| 五子棋 | 棋类对弈 | yyjhao | MIT | [yyjhao/HTML5-Gomoku](https://github.com/yyjhao/HTML5-Gomoku) |
| 井字棋 | 棋类对弈 | ramazancetinkaya | MIT | [ramazancetinkaya/tictactoe](https://github.com/ramazancetinkaya/tictactoe) |
| 城市经营 | 模拟经营 | victorqribeiro | MIT | [victorqribeiro/isocity](https://github.com/victorqribeiro/isocity) |

每个游戏目录下都保留了原项目的 `LICENSE.txt`。为保证纯离线、无追踪，做了少量必要改动：

- `gomoku`：jQuery 改为本地内置，避免 HTTPS 页面加载 HTTP 资源被浏览器拦截
- `minesweeper`：移除 Google Analytics 统计与 Service Worker 注册
- `game2048`：字体只保留 woff 格式，删掉用不到的 eot/svg
- `pacman`：重做为独立页面，移除原博客的站外跳转、统计脚本与外链样式

## 部署

`main` 分支保存源码，推送后由 GitHub Actions 自动构建并发布到 GitHub Pages。

## 数据说明

- 个人内容存放在浏览器 localStorage（键名 `webside:v1`），换设备不会同步
- 侧栏「导出备份 JSON」生成快照，「导入备份 JSON」恢复，「导入浏览器书签」支持 Chrome/Edge/Firefox 的 `bookmarks.html`
- 「清空个人数据」会删除书签、项目与便签，不影响站点目录与游戏
