# OAuth 交换 Worker（可选，推荐）

静态站点在浏览器里用 OAuth `code` 换 `access_token`，GitHub 的 `POST https://github.com/login/oauth/access_token` 不支持 CORS，必须经过一个中间服务。默认的公共代理 `cors-anywhere.azm.workers.dev` 可能被网络拦截或限流；本目录提供一个可自建的 Cloudflare Worker，把 `client_secret` 留在服务端，并且稳定可控。

## 部署（Cloudflare Dashboard，免费额度足够）

1. 登录 Cloudflare → **Workers & Pages** → **Create** → **Create Worker**，起任意名字（例如 `blog-oauth-exchange`）。
2. 打开 **Edit code**，把 `oauth-exchange.js` 全文粘贴进去，**Deploy**。
3. **Settings → Variables and Secrets** 添加：
   - `CLIENT_ID`：OAuth App 的 Client ID（明文变量）
   - `CLIENT_SECRET`：OAuth App 的 Client secret（选 **Secret**）
   - `ALLOWED_ORIGINS`：允许调用该 Worker 的站点来源，逗号分隔，例如 `https://<owner>.github.io`（本地调试可加 `http://localhost:3000`）；不要带结尾斜杠
4. 记录 Worker 地址，形如 `https://blog-oauth-exchange.<子域>.workers.dev/`。
5. 在博客仓库 **Settings → Secrets and variables → Actions → Variables** 新增 `OAUTH_EXCHANGE_URL`，值为上面的 Worker 地址；重新运行 Deploy 工作流。

配置 `NEXT_PUBLIC_OAUTH_EXCHANGE_URL`（或 Actions Variable `OAUTH_EXCHANGE_URL`）后，登录回调会优先调用该 Worker，不再经过公共代理，也不再需要把 `NEXT_PUBLIC_GITHUB_CLIENT_SECRET` 打进前端包（Gitalk 评论组件仍需要它，可保留原配置）。

## 命令行部署（可选）

```powershell
cd worker
npx wrangler deploy
npx wrangler secret put CLIENT_SECRET
```

`CLIENT_ID` 与 `ALLOWED_ORIGINS` 可在 `wrangler.toml` 的 `[vars]` 中填写，或同样用 `wrangler secret put`。

## 接口

`POST /`，`Content-Type: application/json`，请求体：

```json
{ "code": "<GitHub OAuth code>", "redirect_uri": "https://<owner>.github.io/auth/callback/" }
```

成功返回 `{ "access_token": "..." }`；失败返回 `{ "error": "...", "error_description": "..." }`。

## 兜底

即使不部署 Worker，登录失败页面也会显示「改用 GitHub 令牌登录」表单：粘贴一个带 `public_repo` 权限的 GitHub 令牌即可进入作者模式。
