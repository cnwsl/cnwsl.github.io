# Webside · 个人主页 + 站点聚合

一个可以每天打开、也能分享给别人看的个人站点：内置 **422 个精选站点**的聚合导航、12 个纯前端小工具箱、**16 款按题材分组的小游戏**、实时热搜榜、大搜索框，外加你自己的书签、项目与便签。

所有数据存在浏览器本地，无需后端与账号；站点目录与游戏本体随代码发布，所有访客都能看到同一份导航，打开即玩、无广告、无第三方追踪。

## 功能

| 模块 | 说明 |
| --- | --- |
| 首页 | 问候语与个人资料、网页/站内双模式大搜索框、实时热搜榜（微博/知乎/抖音/头条/B站/百度）、精选网站、每日 60 秒与今日一句 |
| 网站聚合 | 422 个站点、18 个分类，支持分类筛选与全文搜索 |
| 工具箱 | JSON 格式化、时间戳、Base64、URL 编解码、SHA 哈希、颜色转换、文本统计/清洗、密码生成、正则测试、Markdown 预览、随机选择等 12 个本地工具 |
| 我的书签 | 树形分组、标签、收藏、排序、导入浏览器书签（保留文件夹层级） |
| 游戏中心 | 16 款中文可玩游戏，按 FC 怀旧 / 棋牌类 / 休闲益智 / 模拟经营分组，源码随站点打包，直接在站内打开玩，支持重新开始、全屏与新窗口打开，并标注作者与开源协议 |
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

游戏中心按题材分成四组：**FC 怀旧 / 棋牌类 / 休闲益智 / 模拟经营**。
除本站自研的斗地主外，其余均为 GitHub 上可直接运行的静态网页游戏：源码放在 `public/games/<游戏>/`，
由游戏中心用 `iframe` 载入，游戏清单与来源标注在 `src/components/games/registry.ts`。
所有游戏均为纯静态、可离线、无广告与无第三方追踪。

### FC 怀旧

| 游戏 | 说明 | 作者 | 协议 | 来源 |
| --- | --- | --- | --- | --- |
| 超级玛丽 | 红白机经典横版复刻 | ffx0s | MIT | [ffx0s/mario-html5](https://github.com/ffx0s/mario-html5) |
| 坦克大战 | FC 坦克大战复刻 | wang-junjian | MIT | [wang-junjian/tank-game](https://github.com/wang-junjian/tank-game) |
| 飞机大战 | 纵版飞行射击，带 Boss 战 | starquakee | MIT | [starquakee/aircraft-battle](https://github.com/starquakee/aircraft-battle) |
| 合金弹头 | 横版像素射击 | Hongbozhu22 | MIT | [Hongbozhu22/pixel_alloy](https://github.com/Hongbozhu22/pixel_alloy) |
| FC 游戏机 | 网页版红白机模拟器 | bfirsh | Apache-2.0 | [bfirsh/jsnes](https://github.com/bfirsh/jsnes) |

> **FC 游戏机**是本站自研的模拟器页面（`public/games/fc/`），用 jsnes（Apache-2.0）搭建，
> 内置三款**自由授权**的 FC 原创游戏（LJ65 · Concentration Room · AccuracyCoin），也可以载入本地 `.nes` 卡带。
> 站内**不包含任何任天堂商业 ROM**。

### 棋牌类

| 游戏 | 说明 | 作者 | 协议 | 来源 |
| --- | --- | --- | --- | --- |
| 中国象棋 | Canvas 实现，全 JS 计算 AI | itlwei | MIT | [itlwei/Chess](https://github.com/itlwei/Chess) |
| 五子棋 | 经典人机五子棋 | mumuy | MIT | [mumuy/gobang](https://github.com/mumuy/gobang) |
| 国际象棋 × 中国象棋 | 一盘棋两种走法，可切换棋种 | silversystem04-coder | MIT | [silversystem04-coder/chess-vs-xiangqi](https://github.com/silversystem04-coder/chess-vs-xiangqi) |
| 立直麻将 | 日式麻将，和牌判定与牌河显示 | olkorhon | MIT | [olkorhon/js-mahjong](https://github.com/olkorhon/js-mahjong) |
| 斗地主 | 单机 AI 斗地主，13 种牌型判定 | 本站自研 | MIT | 本仓库 `public/games/doudizhu/` |

### 休闲益智

| 游戏 | 说明 | 作者 | 协议 | 来源 |
| --- | --- | --- | --- | --- |
| 连连看 | 宝可梦主题连连看 | intelKANG | MIT | [intelKANG/pokemon-link](https://github.com/intelKANG/pokemon-link) |
| 打砖块 | 砖块一关比一关难 | yangyunhe369 | MIT | [yangyunhe369/h5-game-blockBreaker](https://github.com/yangyunhe369/h5-game-blockBreaker) |
| 扫雷 | Web Audio 实时合成音效 | Mobius0705 | MIT | [Mobius0705/minesweeper-web](https://github.com/Mobius0705/minesweeper-web) |
| 2048 | 滑动合并相同数字 | gd4Ark | MIT | [gd4Ark/2048](https://github.com/gd4Ark/2048) |
| 泡泡龙 | 三个同色即消 | gamelabz | MIT | [gamelabz/html5-game-bubble-shooter](https://github.com/gamelabz/html5-game-bubble-shooter) |

### 模拟经营

| 游戏 | 说明 | 作者 | 协议 | 来源 |
| --- | --- | --- | --- | --- |
| 城市经营 | 等距视角盖房子，规划一座小城 | victorqribeiro | MIT | [victorqribeiro/isocity](https://github.com/victorqribeiro/isocity) |

每个游戏目录下都保留了原项目的许可证文件；`FC 游戏机` 与 `斗地主` 为本站自研，同样按 MIT 发布。
为保证纯离线、无追踪，做了以下必要改动：

- `gobang`：重做为独立页面，移除原博客模板的站外跳转脚本、passer-by.com 外链与统计
- `mario`：删除仓库外的额外音频格式，只保留仓库内的 ogg 音效
- `pixelalloy`：大图量化压缩（9.3MB → 4.6MB），音频重编码（6MB → 1.6MB）
- `plane`：移除版权不明的背景音乐及其引用
- `game2048`、`bubble`：界面文案汉化
- `link`、`xiangqi`：补齐子目录资源，移除 Cordova 运行环境引用
- `fc`：本站自研页面，模拟器与三个自由授权 ROM 的授权各自独立标注
- `doudizhu`：本站自研，纯原生 JS，无外部依赖

## 部署

`main` 分支保存源码，推送后由 GitHub Actions 自动构建并发布到 GitHub Pages。

## 数据说明

- 个人内容存放在浏览器 localStorage（键名 `webside:v1`），换设备不会同步
- 侧栏「导出备份 JSON」生成快照，「导入备份 JSON」恢复，「导入浏览器书签」支持 Chrome/Edge/Firefox 的 `bookmarks.html`
- 「清空个人数据」会删除书签、项目与便签，不影响站点目录与游戏
