# 晓明的博客

墨蓝方格纸 + 印章式侧栏风格的静态个人博客。基于 **Next.js 16（App Router）静态导出**，直接部署到 GitHub Pages；无服务器、无数据库。

## 特性

- **文章与写作**：首页每页显示 5 篇文章并带翻页；排字台可在页面内撰写、预览、发布、编校与撤下博文；正文支持标题、引用、列表、缩进与围栏代码块、图片与行内格式。
- **作者登录**：GitHub OAuth 登录（与 Gitalk 共用登录态），只有管理员账号能看到编辑入口并调用 GitHub API 写入内容。
- **图片**：编辑器与头像在选择后由浏览器压缩（最长边 1600px / 头像 512px，WebP），上传到仓库 `public/uploads/...`；博文图片按宽高比占位、懒加载。
- **评论**：Gitalk，每条博文对应一个 GitHub Issue。
- **关于页**：内容由 `content/about.json` 驱动；作者可在页内编辑文字、上传头像、修改侧栏标语（可自由换行）、维护「博客迁移记录」与运行计时器启动时间。
- **主题**：自动 / 白天 / 夜间三态切换（跟随系统或手动指定，记忆在本地）。
- **字体**：全站统一使用「霞鹜新晰黑 屏幕阅读版 补全」，按 `unicode-range` 切成 76 个 WOFF2 分片按需加载。
- **动效**：页面进入、路由进度线、排字台展开、发布 FLIP 重排、标签筛选、编辑抽屉、Toast、弹窗；支持 `prefers-reduced-motion`。

## 本地运行

```powershell
npm install
npm run dev        # 开发：http://localhost:3000
npm run build      # 静态导出到 out/
npm run preview    # 预览 out/：http://localhost:3000
npm run typecheck
npm run fonts      # 重新生成字体分片（需 Python + fonttools + brotli）
```

## 环境变量

构建时内联，修改后需重新构建 / 部署。配置项见 [.env.example](.env.example)。

| 变量 | 说明 |
| --- | --- |
| `NEXT_PUBLIC_GITHUB_OWNER` / `NEXT_PUBLIC_GITHUB_REPO` | 存放内容、图片与评论 Issue 的仓库（公开） |
| `NEXT_PUBLIC_GITHUB_BRANCH` | 内容所在分支，默认 `main` |
| `NEXT_PUBLIC_GITHUB_ADMINS` | 允许编辑的 GitHub 用户名，逗号分隔；默认等于仓库所有者 |
| `NEXT_PUBLIC_GITHUB_CLIENT_ID` / `NEXT_PUBLIC_GITHUB_CLIENT_SECRET` | GitHub OAuth App 凭据（本地与线上可各建一个） |
| `NEXT_PUBLIC_GITALK_PROXY` | 可选，OAuth 换取 token 的 CORS 代理 |
| `NEXT_PUBLIC_BASE_PATH` | 用户站点 / 自定义域名留空；普通项目仓库为 `/<repo>` |

## 目录结构

```
content/
  posts.json           # 全部博文
  about.json           # 关于页内容（含 migration.startDate 与迁移记录）
public/
  fonts/lxgw/          # WOFF2 字体分片
  uploads/             # 上传的文章图片与头像
.github/workflows/
  deploy.yml           # 推送到 main 自动构建并发布 GitHub Pages
src/
  app/                 # 首页 / 文章 / 标签 / 关于 / 登录回调
  components/          # 排字台、关于页编辑器、Gitalk、主题切换等
  lib/                 # GitHub 读写、Markdown 渲染、主题与内容工具
scripts/
  prepare.mjs          # 生成带 basePath 的字体样式与 .nojekyll
  serve-out.mjs        # 零依赖本地静态预览
  build-font-slices.py # 字体分片生成
```

## 内容与数据流

- **首屏**：`next build` 读取 `content/posts.json` 与 `content/about.json` 生成静态页面（列表只嵌入元数据，正文运行时获取），首屏无需等待 JS 即可呈现文章列表。
- **运行时**：作者登录后优先用带 token 的 GitHub Contents API 读取最新内容，访客优先走 raw CDN（失败回退 API）。
- **写入**：发布 / 编校 / 撤下 / 编辑关于页均通过 GitHub Contents API 提交到仓库，无需重新构建。
- **图片路径**：博文 `public/uploads/YYYY/MM/<hash>.<ext>`，头像 `public/uploads/avatars/<hash>.<ext>`；通过 `raw.githubusercontent.com` 访问。
- **关于页字段**：`profile`（含 `avatar`、`tagline`）、`sections`、`facts`、`migration`（`startDate` 计时器启动日期 + `records` 迁移记录）、`contact`。

## 部署到 GitHub Pages

1. 推送仓库到 `main` 分支。
2. 仓库 **Settings → Pages → Build and deployment**：Source 选择 **GitHub Actions**。
3. **Settings → Secrets and variables → Actions** 配置：
   - Variable `OAUTH_CLIENT_ID`：线上 OAuth App 的 Client ID
   - Secret `OAUTH_CLIENT_SECRET`：线上 OAuth App 的 Client secret
   - 可选 Variables：`BLOG_ADMINS`、`GITALK_PROXY`
4. 线上 OAuth App 的 Homepage URL 与 Authorization callback URL 填站点根地址，并开启 **wildcard matching**（本站登录回调 `/auth/callback/` 与 Gitalk 文章页回跳都依赖通配匹配）。
5. 推送后自动触发 **Deploy to GitHub Pages**。工作流会根据仓库名自动判断 basePath：`<owner>.github.io` 用户站点或配置了 `SITE_CUSTOM_DOMAIN` 时为空，否则为 `/<repo>`。

## 注意事项

- 静态站点没有后端，OAuth Client secret 会随静态 JS 下发到浏览器（Gitalk 同样如此），请为本博客单独创建 OAuth App。
- `.env.local` 已在 `.gitignore` 中，请勿提交任何密钥。
- 仓库需为公开仓库并开启 Issues（Gitalk 评论与内容文件均存放在该仓库）。
