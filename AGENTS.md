# 拾页 · 个人知识库

这里记录个人学习、阅读、实践和思考。按实际内容组织笔记，不预建分类。只有作者明确要求收录时才写入。

## 动手前按任务阅读

| 任务 | 必读规则 |
| --- | --- |
| 修改仓库、提交、创建或合并 PR | [分支与审阅](guidelines/review.md) |
| 整理对话、新增或改写知识正文 | [笔记与 AI 协作](guidelines/notes.md) 和 [内容格式](guidelines/site.md) |
| 添加、替换或检查配图 | [插图的用途与核验](guidelines/illustrations.md) |
| 修改主题、布局或源码展示 | [网站与源码展示](guidelines/site.md) |

## 始终遵守

- 每个知识任务从最新 `origin/main` 新建 `notes/<主题短名>`。写清每条 commit，运行 `pnpm check` 并开 PR。最新版本经用户明确审阅同意后才能合并，禁止直推 main。
- 学习正文必须使用 `$codex-agy-collab`，由 Antigravity 润色、Codex 复核。未完成润色只能保留草稿。代码任务同时使用 `$coding-standards`。
- 本仓库和网站均公开，推送分支前先脱敏，检查笔记、图片、示例和提交历史。
- 配图必须解释具体问题。禁止提交凭据、未脱敏对话、私有业务代码或未经授权的个人信息。
- 新增、移动或删除目录时，同步更新 [README 的目录说明](README.md#仓库目录)。
