import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

test('从本地提交到 PR 都要检查分支和说明，禁止推送到 main', (context) => {
  const root = mkdtempSync(join(tmpdir(), 'knowledge-review-'))
  context.after(() => rmSync(root, { recursive: true, force: true }))

  function run(command, ...args) {
    return execFileSync(command, args, {
      cwd: root,
      encoding: 'utf8',
      stdio: 'pipe',
      env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' },
    }).trim()
  }

  function git(...args) {
    return run('git', ...args)
  }

  function checkPr(branch) {
    return run(process.execPath, 'scripts/policy.mjs', 'pr', branch, 'main', 'HEAD')
  }

  cpSync('.githooks', join(root, '.githooks'), { recursive: true })
  mkdirSync(join(root, 'scripts'))
  cpSync('scripts/policy.mjs', join(root, 'scripts/policy.mjs'))
  git('init', '-b', 'main')
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'user.name', 'Policy test')
  git('commit', '--allow-empty', '-m', 'chore: 初始化临时测试仓库')
  git('init', '--bare', 'remote.git')
  git('config', 'core.hooksPath', '.githooks')

  mkdirSync(join(root, 'docs'))
  writeFileSync(join(root, 'docs/check.md'), '# 检查分支规则\n')
  git('add', 'docs/check.md')
  const commit = (message) => git('commit', '-m', message)
  const subject = 'docs(policy): 验证笔记分支的审阅要求'
  assert.throws(() => commit(subject), /独立任务分支/)
  git('switch', '-c', 'feature/test')
  assert.throws(() => commit(subject), /notes\//)
  git('switch', '-c', 'notes/check-policy')
  assert.throws(() => commit('update'), /不够明确/)
  assert.throws(() => commit('docs: 更新笔记'), /不够明确/)
  commit(subject)

  checkPr('notes/check-policy')
  assert.throws(() => checkPr('feature/test'), /notes\//)
  assert.throws(() => git('push', './remote.git', 'HEAD:main'), /禁止直接推送/)
  git('push', './remote.git', 'HEAD:notes/check-policy')
})
