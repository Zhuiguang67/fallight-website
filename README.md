# Fallight

[fallight.top](https://fallight.top) 的个人主页。前端使用 React、TypeScript 与 Vite，Cloudflare Workers Static Assets 提供静态文件。访客留言板使用 Worker 和 SQLite Durable Object 保存留言、昵称、头像与点赞。

## 访客留言板

主页入口为 `/#guestbook`。访客首次发表时绑定昵称并随机分配头像颜色，之后通过浏览器的 HttpOnly Cookie 识别。清除 Cookie 或更换浏览器会产生新身份。支持按最新和最多赞筛选，时间显示到分钟。留言内容以文本显示。

本地 `npm run dev` 使用 `.local/guestbook.json` 保存预览数据，该文件被 Git 忽略，发布时不会上传。生产数据保存在独立的 SQLite Durable Object。使用 `npx wrangler dev` 可在本地验证 Worker，运行前先执行 `npm run build`。

Cloudflare 免费计划支持 SQLite Durable Objects，使用量受免费额度限制。公开留言仍可能被滥用，建议持续检查用量并按需增加审核机制。部署配置仅添加留言存储和 API，不声明域名路由。

## 本地开发

使用 Node.js 24 和 npm。在仓库根目录执行以下命令。

```sh
npm ci
npm run dev
```

打开 Vite 输出的地址。首页首次跟随系统配色，手动选择后偏好保存在当前浏览器。山景绘制逻辑在 src/Landscape.tsx，响应式布局和主题颜色在 src/style.css。

[创作空间](https://fallight.top/#notes) 沿用原知识库链接，支持按知识笔记、视觉作品和其他创作筛选。壁纸在 `src/Studio.tsx` 中登记，原图放在 `src/art/`，可选用同名 WebP 做缩略图。只展示构建时存在原图的作品。点击作品可全屏预览，按 Esc 或点击关闭按钮返回，下载保留 PNG 原文件。

[实验室](https://fallight.top/#lab) 收录[串联 RLC 模拟器](https://fallight.top/#lab/rlc)。输入为 1 V 阶跃，电容初始电压和电感初始电流均为零。拖动滑块或切换阻尼预设，观察电容电压、极点和储能随参数的变化。调节时间按进入并保持在终值 ±2% 内计算。界面在 `src/Lab.tsx`，模型与画布绘制在 `src/rlc.ts`，全部计算在浏览器内完成。

## 工具箱

[工具箱](https://fallight.top/#tools) 提供 ChatMarks 和 DSH 回答配图。卡片与使用说明在 src/Tools.tsx。下载包位于 public/downloads，下载响应头在 public/_headers。

更新 ChatMarks 时只打包分享说明、脚本和模拟测试，重新核对 SETUP.md 中的脚本哈希。运行后的 JSONL 文件包含私人会话记录，不可发布。DSH 只打包 illustrate-answer 技能、脚本、模板和安装说明，避免包含个人 DSH 配置。更新下载包后同步维护 tests/tools.spec.ts 的 SHA-256 并重新测试。

## 吃了吗 · 安卓和网页版

[在线使用](https://fallight.top/chilema/) 的入口为 public/chilema/index.html。此文件来自 5.0 的独立网页发布包，保留原字节和换行。更新时只使用已检查、不含内置密钥的 HTML，避免将旧演示版、源码归档或签名文件放进 public。

自动模式由独立的 chilema-meals-v5 Worker 提供。其允许列表包含 https://fallight.top。若网站域名变化，需同步检查该服务的来源配置。本站推送只更新静态资源。网页历史保存在浏览器中，免费额度用尽时应用会回退到本地菜谱。

[软件发布中心](https://fallight.top/#releases) 提供[吃了吗](https://fallight.top/#releases/chilema)安卓 APK 和网页版。更新时将检查过的签名 APK 放在 public/downloads，使用新版本号命名。同步更新 public/_headers 的下载响应头、src/Catalog.tsx 的项目简介以及 src/Releases.tsx 的版本、文件大小和 SHA-256。运行下方测试核对下载内容。请勿提交包含密钥的演示网页、环境文件或签名私钥。

## 发布前检查

```sh
npm run build
npm test
npm run check:worker
```

构建先检查类型，再生成 dist。Playwright 自动启动生产预览服务，需要本机有 Edge 且 4175 端口空闲。其他系统可执行 `npx playwright install chromium` 并设置环境变量 `BROWSER_CHANNEL=chromium`。测试覆盖 360、768、1440 像素宽度、主题记忆及四个模块导航。最后一步用 Wrangler 模拟部署，不上传文件。手动预览用 `npm run preview`。

首页轮播在 `src/Carousel.tsx`，每 5 秒切换，支持左右滑动、方向键和底部居中的指示点。电脑上将鼠标移至轮播图，滚轮向下切到下一张，向上切到上一张。实验室和软件发布中心共用 `src/Catalog.tsx`。新增项目时在 projects 中登记所属分区、图标、简介、唯一链接和对应详情组件。

## Cloudflare 部署

1. 在 Workers & Pages 打开已连接的 Worker，确认源仓库为 Zhuiguang67/fallight-website，生产分支为 main，根目录为仓库根目录。若只授权了 GitHub，先在免费计划下从该仓库创建 Worker。避免重复创建。
2. 核对 Worker 名称与 wrangler.jsonc 的 fallight-website 一致。已有名称不同时先让配置匹配现有 Worker。使用 Node.js 24，启用自动安装依赖，构建命令填 `npm run build`，部署命令填 `npx wrangler deploy`。静态目录已配置为 ./dist。
3. 若已启用自动构建，推送 main 后在 Builds 查看提交号与日志。检查部署预览地址的首页、主题及模块链接。失败时查看构建日志，必要时在 Deployments 回滚到上一个正常版本，并在 Git 中修复后再推送。
4. 若根域名尚未绑定，在 Worker 的 Settings → Domains & Routes 添加自定义域名 fallight.top。先确认根域名没有冲突的现有业务，遇到覆盖提示先停止核对。仅绑定根域名，保留 dsh.fallight.top 及其他子域名记录，不添加通配符，不更改阿里云 NS。待证书生效后访问 https://fallight.top 验证。仓库配置不声明域名或路由。

仅使用免费计划，遇到升级提示停止操作。不要提交令牌、私钥或本地环境文件。VITE_ 前缀变量会进入公开的前端资源，不能存放秘密。将来需要保密的逻辑应放在服务端。

参考 [Static Assets](https://developers.cloudflare.com/workers/static-assets/get-started/) 和 [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)。
