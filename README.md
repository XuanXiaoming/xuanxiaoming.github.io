# 活版印字 · Typography

以「活版印字」视觉为基调的个人博客：墨蓝 + 方格纸 + 印章式侧栏。**纯静态 Next.js 导出（`output: "export"`），直接部署 GitHub Pages**，没有服务器、数据库或 API 路由。

- 站点代码、文章内容、关于页内容、图片全部存放在同一个 GitHub 仓库（`XuanXiaoming/xuanxiaoming.github.io`，即用户站点仓库）。
- 线上地址：`https://xuanxiaoming.github.io/`（根路径，basePath 为空）。
- 作者用 GitHub 账号登录后，浏览器直接调用 GitHub API 发布 / 编校 / 撤下博文、编辑关于页、上传图片；提交后内容立即生效，无需重新构建。
- 访客只看到纯静态页面，没有编辑按钮，也没有写权限。
- 评论使用 [gitalk/gitalk](https://github.com/gitalk/gitalk)，每条博文对应仓库里的一个 Issue。

## 运行与构建

```powershell
cd 'C:\Users\xuan\AppData\Roaming\Open Design\namespaces\release-stable-win\data\projects\d240c41e-0212-4165-a0b0-d458db51cb4b'
npm install
npm run dev        # 开发：http://localhost:3000
npm run build      # 静态导出到 out/
npm run preview    # 本地预览 out/：http://localhost:3000
npm run typecheck
```

仓库 `xuanxiaoming.github.io` 与所有者 `XuanXiaoming` 匹配，属于 GitHub Pages **用户站点**，线上直接部署在根路径 `https://xuanxiaoming.github.io/`，`NEXT_PUBLIC_BASE_PATH` 为空。若以后改名成普通项目仓库，工作流会自动改用 `/<仓库名>` 作为 basePath。

## 环境变量（构建时内联）

静态站点没有服务端，所有变量都是 `NEXT_PUBLIC_*`，在 `npm run dev` / `npm run build` 时写进产物。**改完变量必须重新构建 / 重新部署。**

| 变量 | 说明 | 本机 `.env.local` | GitHub Actions |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_GITHUB_OWNER` | 仓库所有者 | `XuanXiaoming` | 自动取 `github.repository_owner` |
| `NEXT_PUBLIC_GITHUB_REPO` | 内容/图片/评论仓库 | `xuanxiaoming.github.io` | 自动取仓库名 |
| `NEXT_PUBLIC_GITHUB_BRANCH` | 内容分支 | `main` | `main` |
| `NEXT_PUBLIC_GITHUB_ADMINS` | 可编辑的 GitHub 用户名（逗号分隔） | `XuanXiaoming` | Variable `BLOG_ADMINS`，未设用仓库所有者 |
| `NEXT_PUBLIC_GITHUB_CLIENT_ID` | GitHub OAuth App Client ID | 本地 OAuth App | Variable `GITHUB_OAUTH_CLIENT_ID` |
| `NEXT_PUBLIC_GITHUB_CLIENT_SECRET` | GitHub OAuth App Client Secret | 本地 OAuth App | Secret `GITHUB_OAUTH_CLIENT_SECRET` |
| `NEXT_PUBLIC_GITALK_PROXY` | OAuth code 换 token 的 CORS 代理，留空用 Gitalk 默认代理 | 通常留空 | Variable `GITALK_PROXY`（可选） |
| `NEXT_PUBLIC_BASE_PATH` | GitHub Pages 子路径 | 留空 | 用户站点自动为空；普通项目仓库自动为 `/<仓库名>` |

`.env.local` 已创建（仓库所有者等已填好，只差 OAuth App 的 Client ID / Secret）。

## 访问地址（当前配置）

| 项目 | 值 |
| --- | --- |
| 仓库 | `XuanXiaoming/xuanxiaoming.github.io`（用户站点仓库） |
| 线上地址 | `https://xuanxiaoming.github.io/` |
| basePath | 空（根路径） |
| OAuth Homepage URL / Authorization callback URL | `https://xuanxiaoming.github.io`（开启 wildcard matching） |

说明：GitHub Pages 的用户站点仓库必须是 `<用户名>.github.io`，地址即 `https://<用户名>.github.io/`。当前仓库 `xuanxiaoming.github.io` 与用户名 `XuanXiaoming` 匹配，所以站点位于根路径，没有子路径前缀。工作流会自动识别用户站点仓库并把 basePath 置空；若以后改用普通项目仓库，则自动变为 `/<仓库名>`；若绑定自己购买的域名，在 Actions Variables 加 `SITE_CUSTOM_DOMAIN=你的域名` 即可让工作流保持 basePath 为空。

## GitHub OAuth App

1. 打开 <https://github.com/settings/applications/new> 新建 OAuth App。
2. **Homepage URL / Authorization callback URL 填站点根地址（不带 `/auth/callback` 路径）**：
   - 本地测试：`http://localhost:3000`
   - 线上：`https://xuanxiaoming.github.io`
3. **必须开启 callback URL 的 wildcard matching（通配匹配）**：2026-08-03 之后新建的 OAuth App 默认要求 redirect_uri 与 callback URL 完全一致；而本站登录回调是 `<根地址>/auth/callback/`，Gitalk 的 redirect_uri 是文章页 URL `<根地址>/posts/?slug=…`，都依赖通配匹配（同 host + 子路径）。在 OAuth App 设置里为该 callback URL 打开 wildcard matching。若关掉通配，必须把 callback URL 精确设为 `https://…/auth/callback/`，但那样 Gitalk 评论登录会失败。
4. 本地与线上域名不同，需要两个 OAuth App（或只建一个并切换回调地址）。Client ID / Secret 分别填 `.env.local` 与 GitHub Actions Variables / Secrets。
5. `code` 换 token 需经 CORS 代理（GitHub 不允许浏览器直连，Gitalk 同样如此）。默认使用 Gitalk 内置代理 `https://cors-anywhere.azm.workers.dev/https://github.com/login/oauth/access_token`；不可用时把 `NEXT_PUBLIC_GITALK_PROXY` 设为你自己的 cors-anywhere 兼容代理。

> 安全说明：静态站点没有后端，OAuth Client secret 会随静态 JS 下发到浏览器，这是 Gitalk 的既有设计取舍。请为本博客单独创建 OAuth App，不要复用其他应用的凭据。

## 作者登录与权限

- 未登录、或登录账号不在 `NEXT_PUBLIC_GITHUB_ADMINS` 中时：不渲染「排字台」「写文章」「编校」「撤下」「编辑本页」「插入图片」「上传头像」；直接打开 `/?compose=1`、`/?edit=slug` 也会被忽略。
- 登录方式一：导航栏「作者登录」→ GitHub 授权 → `/auth/callback/` 换 token → 调 GitHub `/user` 核对账号 → 存入 `localStorage`（`GT_ACCESS_TOKEN`，与 Gitalk 共用）。成功后导航显示「写文章」与「用户名 · 退出」。
- 登录方式二：在文章页 Gitalk 评论框登录 GitHub；token 存在同一个键，站点会自动识别并核对是否作者本人。
- 非作者 / 未登录没有 token，任何写操作都无法执行；真正的权限边界在 GitHub 仓库权限。
- 点「退出」清除本地 token 并刷新页面，Gitalk 同步退出。

## 内容与数据流

```
content/
  posts.json            # 全部博文（数组）
  about.json            # 关于页内容
public/
  fonts/lxgw/           # 76 个按 unicode-range 切分的 WOFF2 字体分片
  .nojekyll             # 让 GitHub Pages 保留 _next 目录
.github/workflows/
  deploy.yml            # 推送到 main 自动构建并发布到 GitHub Pages
```

- **首屏**：`next build` 读取本地 `content/posts.json` 与 `content/about.json` 生成静态快照，直接内联进页面。
- **运行时**：`ContentProvider` 加载后从 `https://raw.githubusercontent.com/<owner>/<repo>/<branch>/content/*.json?t=...` 拉取最新内容（失败回退 GitHub Contents API，再失败保留构建快照）。部署后在线发布的新博文、修改的关于页无需重新构建即可被访客看到。
- **写入**：作者操作时直接 `PUT https://api.github.com/repos/<owner>/<repo>/contents/...`（带 token 与文件 sha）；成功后本地状态同步并带 FLIP 动画。
- **博文 URL**：`/posts/?slug=<slug>`，共用同一个静态页面，新文章无需预生成路由。
- **正文格式**：轻量 Markdown（先 HTML 转义再渲染）：空行分段、`###` 小标题、`>` 引用、`-` / `1.` 列表、三个反引号代码块、`**加粗**`、`*斜体*`、`` `行内代码` ``、`[链接](https://…)`、`![说明](图片地址)`。

### 发布 / 编校 / 撤下

1. 作者登录后首页顶部出现「排字台」。点「＋ 新排一篇」（或导航「写文章」）展开编辑器：标题、作者、标签、正文、摘要、日期；支持撰写 / 预览与 `Ctrl / ⌘ + Enter` 发布。
2. 「刊印发布」把完整列表 `PUT` 到 `content/posts.json`；新文章高亮排到首页最前，Toast 提供「阅读全文」。
3. 文章页「编校」回首页打开预填编辑器，「重新刊印」写回；「撤下」确认后从 `posts.json` 移除并返回首页。
4. 失败（token 过期、无写权限、分支不存在、网络异常）时保留内容并显示明确错误。

### 关于页与头像

- 内容来自 `content/about.json`：`profile`（monogram / monogramSub / greeting / role / intro / avatar）、`sections`（title / paragraphs / bullets）、`facts`、`timeline`、`contact`。
- 可直接改 JSON 提交，或在关于页点「编辑本页」（仅作者可见）在抽屉中结构化修改、保存写回 GitHub。
- 「本人头像」支持上传 / 更换 / 移除；浏览器居中裁成 512px 方图后上传。显示时套墨蓝印章式边框（墨蓝外框 + 纸白内描边 + 错位投影）；未上传则显示竖排印章字。

### 图片上传与懒加载

- 浏览器先压缩（插图最长边 1600px、WebP 质量 0.85，不支持 WebP 退回 JPEG；头像 512px；GIF 保留原图），再直接 `PUT` 到仓库：
  - 博文插图：`public/uploads/YYYY/MM/<内容哈希>.<ext>`
  - 头像：`public/uploads/avatars/<内容哈希>.<ext>`
  - 访问地址：`https://raw.githubusercontent.com/<owner>/<repo>/<branch>/<路径>`
- 压缩后立即释放位图与 Canvas 内存；上传走 XHR 并显示进度。
- 插入的 Markdown 形如 `![说明](https://…/xxx.webp#w=1600&h=900)`，渲染为按宽高比占位的 `<figure>`：`aspect-ratio` 预留空间 + 纸感网格底纹，`<img loading="lazy" decoding="async" width height>` 进入视口才加载，不阻塞正文、不抖动布局。

## 评论区（Gitalk）

- `PostView` 用构建变量组装 Gitalk 配置：`owner/repo`、`clientID/clientSecret`、`admin`、`proxy`；每条博文用 slug 作为 Issue 标签。
- 仓库需公开并开启 Issues；首次用作者账号打开文章时自动创建对应 Issue。
- 未配置 Client ID / Secret 时文章页显示「评论区等待接线」卡片。

## 字体与性能

- 全站（含表单、按钮、代码、Gitalk）统一用霞鹜新晰黑屏幕阅读版补全（`LXGWNeoXiHeiScreenFull.ttf`，Regular 字重，粗体浏览器合成）。
- 原始 TTF 11.5 MB / 46,672 字形，已切成 76 个 WOFF2 分片（约 5.0 MB，全字形覆盖），按 `unicode-range` 按需加载。实测首页只加载 5 片约 197 KB，`lxgw-000` 与 `lxgw-001` 预加载。
- `scripts/prepare.mjs` 在每次 `dev/build` 前把 basePath 写进自动生成的 `fonts.generated.css` 并确保 `.nojekyll` 存在。
- 动效仅用 `transform` / `opacity`（页面进入、路由进度线、排字台展开、Tab 滑块、发布 FLIP、标签筛选、抽屉、Toast、弹窗），支持 `prefers-reduced-motion`。
- Gitalk 仅在文章页按需加载；产物为纯静态文件，可全部上 CDN。

## 部署到 GitHub Pages

1. 把本项目推送到 `https://github.com/XuanXiaoming/xuanxiaoming.github.io` 的 `main` 分支。
2. 仓库 **Settings → Pages → Build and deployment**：Source 选 **GitHub Actions**。
3. **Settings → Secrets and variables → Actions** 配置：
   - Variables：`GITHUB_OAUTH_CLIENT_ID`（线上 OAuth App Client ID）、可选 `BLOG_ADMINS`、可选 `GITALK_PROXY`。
   - Secrets：`GITHUB_OAUTH_CLIENT_SECRET`（线上 OAuth App Client secret）。
4. 线上 OAuth App：Homepage URL 与 Authorization callback URL 设为 `https://xuanxiaoming.github.io`，并开启 wildcard matching。
5. 推送代码或手动运行 Actions 中的 **Deploy to GitHub Pages**。站点地址：`https://xuanxiaoming.github.io/`。
6. 首次用「作者登录」以 `XuanXiaoming` 授权，发布一篇带图博文：仓库 `content/posts.json` 与 `public/uploads/...` 应出现新提交；无痕窗口打开站点也能看到新文章与图片。

> 工作流会自动判断 basePath：仓库为 `<owner>.github.io` 或 Actions Variable `SITE_CUSTOM_DOMAIN` 非空时 basePath 为空，否则为 `/<仓库名>`。当前仓库 `xuanxiaoming.github.io` 命中用户站点规则，因此直接部署在根路径。
