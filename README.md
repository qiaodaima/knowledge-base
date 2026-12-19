# 拾页 · 个人知识库

用来记录学习笔记、读书摘记、实践经验和源码。网站使用 Rspress 和 Ocean 海盐蓝主题。首页只显示已有笔记和本机收藏。知识分类来自实际文件路径，可以先写一篇，再按需要分目录。

**[在线阅读拾页](https://qiaodaima.github.io/knowledge-base/)** · [查看发布状态](https://github.com/qiaodaima/knowledge-base/actions/workflows/pages.yml)

仓库与网站均公开。分支和 PR 在合并前也能被访问。不要推送聊天原文、个人信息或未授权的代码。只有合入 `main` 的内容才会由 GitHub Actions 自动构建并更新网站。

## 仓库目录

| 路径 | 用途 | 什么时候改 |
| --- | --- | --- |
| [docs/](docs/) | 网站读取的笔记和示例。首页入口是 `index.md` | 记录新知识时在这里创建 Markdown 文件，按需增加子目录 |
| [docs/public/](docs/public/) | 原样复制到站点的静态文件，包括网站标识 | 添加确有解释价值的配图或公共资源时 |
| [theme/](theme/) | Ocean 界面。Library 负责导航和首页，Reader 负责正文与源码，ocean.css 管理样式 | 调整阅读体验时 |
| [guidelines/](guidelines/) | 按任务拆分的协作细则，不进入网站搜索 | 调整写作、插图、审阅或展示规则时 |
| [scripts/](scripts/) | 分支、提交和发布文件检查脚本及测试 | 修改检查逻辑时，同时更新测试 |
| [.githooks/](.githooks/) | 本地提交和推送前执行的 Git 钩子 | 修改本机拦截规则时 |
| [.github/](.github/) | GitHub 协作配置和 PR 审阅模板 | 调整审阅清单时 |
| [.github/workflows/](.github/workflows/) | GitHub Actions 工作流 | 调整自动检查或发布流程时 |

根目录的 [AGENTS.md](AGENTS.md) 是 AI 协作入口。[rspress.config.ts](rspress.config.ts) 控制站点标题、地址和构建选项。[package.json](package.json) 定义命令和依赖，`pnpm-lock.yaml` 固定依赖版本。`.nvmrc` 指定 Node.js 版本，`tsconfig.json` 配置类型检查，`.gitignore` 排除本地文件。

本地生成的 `node_modules/` 存放依赖，`doc_build/` 存放构建结果，`.rspress/` 和 `.rspack-cache/` 用于缓存。它们都无需手工修改或提交。

## 本地阅读

使用 Node.js 22.12 以上版本和 pnpm 9.10.0。首次克隆后在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm hooks:install
pnpm dev
```

浏览器打开终端打印的本机地址。`pnpm check` 会运行分支规则测试、类型检查和静态构建。`pnpm preview` 可以预览构建结果。如需模拟线上子路径，执行 `PUBLISH_PAGES=true pnpm build` 后运行 `pnpm preview`。

## 记录新知识

把对话交给 AI 时，先让它阅读根目录的 [AGENTS.md](./AGENTS.md)。可以直接用首页的“复制整理指令”。正式学习正文由 Codex 核对技术细节，按 `codex-agy-collab` 流程交给 Antigravity 润色，再由 Codex 复核。

1. 从最新的 `origin/main` 切出独立的 `notes/<主题短名>` 分支。
2. 把每篇笔记写成 `docs/` 下的 Markdown 文件，`docs/index.md` 留给首页。一级标题用作笔记名。可在文件开头的 frontmatter 中用 `description` 写一句要回答的问题。
3. 短代码用普通围栏，方便在正文中阅读。需要对照的源码给围栏加文件名，如 `filename="counter.ts"`，多份源码自动生成切换标签。站点仅提供阅读、复制和放大。插图只在能解释具体问题时使用，并附替代文本。
4. 运行 `pnpm check`，按实际改动写清每条提交，例如 `docs(closure): 解释两个计数器如何各自保留状态`。推送当前分支并向 `main` 开 PR。
5. 对最新提交完成审阅，检查通过、意见已解决，获得明确同意后再通过 PR 合入。不得直接推送到 `main`。

本地钩子只对已安装它们的工作副本生效。GitHub Actions 在发往 `main` 的 PR 中检查分支、提交说明和站点构建。GitHub 服务端是否强制要求批准，取决于远端实际启用的分支保护。
