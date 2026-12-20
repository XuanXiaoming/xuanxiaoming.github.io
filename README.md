# 晓明的博客

墨蓝方格纸 + 印章式侧栏风格的静态个人博客。基于 **Next.js 16（App Router）静态导出**，直接部署到 GitHub Pages；无服务器、无数据库。

## 特性

- **文章与写作**：首页、搜索结果与标签结果都按每页 5 篇分页；排字台支持在页面内撰写、预览、发布、编校、撤下；正文支持标题、引用、列表、缩进与围栏代码块、图片与行内格式。
- **设置抽屉**（仅作者可见）：集中管理外观主题（自动 / 白天 / 夜间）、作者笔名（保存后统一更新全部文章作者）、站点标题与印章英文副标、侧栏标语（按行自由换行）；以及「导出全部 Markdown」。
- **全文搜索**：构建时用 Pagefind 为全部文章生成静态索引；首页搜索框输入关键词后，结果直接显示在文章列表中，匹配文字高亮，清空即回到分页列表。
- **代码高亮与文章阅读**：代码块按 VSCode 配色高亮（浅色 Light+ / 深色 Dark+），带语言标签、行号（复制时不包含行号）与复制按钮；文章页提供阅读时间与字数、树状层级目录（可折叠，折叠后仅保留「目录」与展开图标）、引用装饰。
- **图片**：上传时在浏览器压缩为 WebP 并生成 480 / 960 多尺寸变体，正文按 `srcset` 响应式加载；按宽高比占位懒加载；点击图片放大为灯箱，再次点击（或按 Esc）缩回；Markdown 支持图注。
- **评论**：Gitalk，每条博文对应 GitHub 仓库中的一个 Issue。
- **关于页**：内容由 `content/about.json` 驱动；作者可在页内编辑文字、上传头像、维护「博客迁移记录」与运行计时器启动时间。
- **导出**：作者可导出单篇 Markdown（文章页「导出」按钮）或一键导出全部 Markdown + about.json 的 ZIP（设置抽屉）。
- **主题与字体**：自动 / 白天 / 夜间三态主题，设置保存于本地；全站统一使用「新晰黑 Code（NeoXiHei Code Regular）」，字体随站点自托管（`public/fonts/neoxihei-code/`）并按 `unicode-range` 切成 104 个 WOFF2 分片（约 4.15 MB）按需加载，首屏分片优先打包首页可见字符并预加载。
- **动效与体验**：页面进入、路由进度线、排字台展开、发布 FLIP 重排、抽屉、Toast、弹窗、回到顶部；支持 `prefers-reduced-motion`。
- **载入性能**：语法高亮拆为独立异步 chunk，正文先渲染再上色；Gitalk 库与样式在评论区接近视口时才加载；首页/标签/关于页的远端内容刷新延后到 `requestIdleCallback`；Service Worker 缓存 `/_next/static/*` 哈希资源；`scripts/serve-out.mjs` 本地预览支持 Brotli/Gzip 与长期缓存。

## 本地运行

```powershell
npm install
npm run dev        # 开发：http://localhost:3000
npm run build      # 静态导出到 out/，并生成 Pagefind 搜索索引
npm run preview    # 预览 out/：http://localhost:3000
npm run typecheck
npm run search     # 仅重建搜索索引（依赖已存在的 out/）
npm run fonts      # 重新生成字体分片（需 Python + fonttools + brotli）
```

> `npm run build` 会依次执行 `scripts/prepare.mjs`（字体 basePath、`.nojekyll`）、`next build` 与 `scripts/build-search-index.mjs`（Pagefind 索引）。

## 环境变量

构建时内联，修改后需重新构建 / 部署。配置项见 [.env.example](.env.example)。

| 变量 | 说明 |
| --- | --- |
| `NEXT_PUBLIC_GITHUB_OWNER` / `NEXT_PUBLIC_GITHUB_REPO` | 存放内容、图片与评论 Issue 的仓库（公开） |
| `NEXT_PUBLIC_GITHUB_BRANCH` | 内容所在分支，默认 `main` |
| `NEXT_PUBLIC_GITHUB_ADMINS` | 允许编辑的 GitHub 用户名，逗号分隔；默认等于仓库所有者 |
| `NEXT_PUBLIC_GITHUB_CLIENT_ID` / `NEXT_PUBLIC_GITHUB_CLIENT_SECRET` | GitHub OAuth App 凭据（本地与线上可各建一个） |
| `NEXT_PUBLIC_OAUTH_EXCHANGE_URL` | 可选，自建 OAuth 交换端点（如 Cloudflare Worker，见 [worker/README.md](worker/README.md)）；配置后优先于公共代理 |
| `NEXT_PUBLIC_GITALK_PROXY` | 可选，OAuth 换取 token 的 CORS 代理；留空使用 Gitalk 默认公共代理，可能被网络拦截 |
| `NEXT_PUBLIC_BASE_PATH` | 用户站点 / 自定义域名留空；普通项目仓库为 `/<repo>` |

## 目录结构

```
content/
  posts.json            # 全部博文（含正文）
  about.json            # 关于页与站点设置（profile.penName / siteTitle / siteSubtitle / tagline / migration / contact）
public/
  fonts/neoxihei-code/  # WOFF2 字体分片（新晰黑 Code，随站点部署）
  uploads/              # 文章图片（含 -480 / -960 响应式变体）与头像
  manifest.webmanifest  # PWA 清单
.github/workflows/
  deploy.yml            # 推送到 main 自动构建并发布 GitHub Pages
worker/
  oauth-exchange.js     # 可选：Cloudflare Worker，服务端换取 GitHub OAuth token
  wrangler.toml / README.md
src/
  app/                  # 首页 / 文章 / 标签 / 关于 / 登录回调 / 错误页
  components/           # 排字台、设置抽屉、关于页编辑器、Gitalk、主题切换等
  lib/                  # GitHub 读写、Markdown 渲染、代码高亮、导出、工具函数
fonts-src/
  NeoXiHeiCode-Regular.ttf # 字体源文件（仅用于生成分片，不随站点部署）
scripts/
  prepare.mjs           # 生成带 basePath 的字体样式与 .nojekyll
  build-search-index.mjs# 生成 Pagefind 搜索索引
  serve-out.mjs         # 零依赖本地静态预览
  build-font-slices.py  # 字体分片生成
```

## 内容与数据流

- **首屏**：`next build` 读取 `content/posts.json` 与 `content/about.json` 生成静态页面（列表只嵌入元数据，正文运行时获取），首页与标签页的文章列表无需等待 JS 即可呈现。
- **运行时**：作者登录后优先用带 token 的 GitHub Contents API 读取最新内容；访客优先走 API，未认证额度用尽时回退 raw CDN。
- **写入**：发布 / 编校 / 撤下 / 编辑关于页 / 保存设置均通过 GitHub Contents API 提交到仓库，无需重新构建。
- **撤下时清理图片**：撤下博文会同步删除只被该文引用的图片主文件及 `-480` / `-960` 变体（`public/uploads/YYYY/MM/` 与 `legacy/`）；其他文章仍在使用的共享图片不会删除，`public/uploads/avatars/` 头像不受影响。
- **草稿**：排字台「存为草稿」把文稿以 `draft: true` 写入 `content/posts.json`；草稿不进入构建快照与 Pagefind 搜索索引，运行时仅对已登录作者可见（首页草稿区可预览、继续编辑、撤下），访客的首页 / 标签页 / 文章页 / 搜索都看不到；草稿预览页不渲染评论组件，不会创建 GitHub Issue。注意仓库为公开仓库，草稿文件本身可通过仓库原始地址读到，不适合存放敏感内容。
- **设置**：站点标题、英文副标、笔名、侧栏标语保存在 `about.json` 的 `profile` 中；修改笔名时会同时更新 `posts.json` 中全部文章的作者字段。
- **搜索**：`scripts/build-search-index.mjs` 在构建后把每篇文章写入 Pagefind 索引（输出 `out/pagefind/`），前端首次搜索时按需加载 `/pagefind/pagefind.js`。
- **图片路径**：博文 `public/uploads/YYYY/MM/<hash>.webp`（变体 `<hash>-480.webp`、`<hash>-960.webp`），头像 `public/uploads/avatars/<hash>.webp`；通过 `raw.githubusercontent.com` 访问。正文图片语法为 `![说明](地址 "可选图注")`。
- **代码高亮**：highlight.js（core + 按需注册的常用语言），代码块渲染为带语言标签、独立行号栏与复制按钮的卡片（复制内容取自代码栏，不含行号）；配色变量见 `src/app/enhancements.css`。
- **字体加载**：`scripts/build-font-slices.py` 读取仓库内 `fonts-src/NeoXiHeiCode-Regular.ttf`（新晰黑 Code Regular）生成分片；原始 TTF 只留在仓库源码目录、不进入静态站点，部署到 GitHub Pages 的是 `public/fonts/neoxihei-code/` 下的 WOFF2 分片，首屏分片随 HTML 预加载并由浏览器长期缓存。

## 部署到 GitHub Pages

1. 推送仓库到 `main` 分支。
2. 仓库 **Settings → Pages → Build and deployment**：Source 选择 **GitHub Actions**。
3. **Settings → Secrets and variables → Actions** 配置：
   - Variable `OAUTH_CLIENT_ID`：线上 OAuth App 的 Client ID
   - Secret `OAUTH_CLIENT_SECRET`：线上 OAuth App 的 Client secret
   - 可选 Variables：`BLOG_ADMINS`、`GITALK_PROXY`、`OAUTH_EXCHANGE_URL`（推荐，自建交换端点，见 [worker/README.md](worker/README.md)）
4. 线上 OAuth App 的 Homepage URL 与 Authorization callback URL 填站点根地址，并开启 **wildcard matching**（登录回调 `/auth/callback/` 与 Gitalk 文章页回跳都依赖通配匹配）。
5. 推送后自动触发 **Deploy to GitHub Pages**。工作流自动判断 basePath：`<owner>.github.io` 用户站点或配置了 `SITE_CUSTOM_DOMAIN` 时为空，否则为 `/<repo>`。

## 注意事项

- 静态站点没有后端，OAuth Client secret 会随静态 JS 下发到浏览器（Gitalk 同样如此），请为本博客单独创建 OAuth App。
- 登录回调依赖 CORS 代理换取 token：默认公共代理可能被网络拦截；可部署 `worker/` 中的 Cloudflare Worker 并配置 `OAUTH_EXCHANGE_URL`。若 OAuth 回调失败，登录页会提供「改用 GitHub 令牌登录」表单作为兜底。
- `.env.local` 已在 `.gitignore` 中，请勿提交任何密钥。
- 仓库需为公开仓库并开启 Issues（Gitalk 评论与内容文件均存放在该仓库）。
- 在线发布新文章后，搜索索引会在下一次 GitHub Actions 构建时更新；图片与内容本身即时生效。
