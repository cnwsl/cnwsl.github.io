# Webside · 个人主页与书签管理台

纯前端个人主页站点：书签分类管理 + 常用工具入口 + 作品项目 + 备忘便签。
数据保存在浏览器 localStorage，可随时导出 / 导入 JSON 备份，也支持导入浏览器导出的书签 HTML。

## 技术栈

- Vite 5 + React 18 + TypeScript
- 无后端、无账号、无外部接口
- 构建产物为纯静态文件，可托管在 GitHub Pages 或任意静态空间

## 本地开发

```bash
npm install
npm run dev        # 开发服务器
npm run build      # 产出 dist/
npm run preview    # 预览构建产物
npm run typecheck  # 类型检查
```

## 部署到 GitHub Pages

`main` 分支保存源码，`gh-pages` 分支保存构建产物。推送到 `main` 后由 GitHub Actions 自动构建并更新 `gh-pages`。

## 数据说明

- 所有内容存放在浏览器 localStorage（键名 `webside:v1`），换设备不会同步
- 侧栏「导出备份 JSON」生成快照，「导入备份 JSON」恢复
- 「导入浏览器书签」支持 Chrome / Edge / Firefox 导出的 `bookmarks.html`
- 清理浏览器数据会清空站点内容，请定期导出备份
