import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trimEnd()
}

function reject(reason) {
  console.error(reason)
  process.exit(1)
}

function checkBranch(branch, changedPaths) {
  if (!branch || branch === 'main') {
    reject('请先从 origin/main 新建独立任务分支。')
  }

  if (changedPaths && !/^notes\/[\p{L}\p{N}][\p{L}\p{N}._-]*$/u.test(branch)) {
    reject('修改 docs/ 必须在新建的 notes/<主题短名> 分支进行。')
  }
}

function checkSubject(subject) {
  const conventional =
    /^(?:docs|feat|fix|refactor|test|style|ci|chore|build|perf|revert)(?:\([^\s()]+\))?!?: (\S.*)$/u
  const summary = subject.match(conventional)?.[1].trim()

  if (
    !summary ||
    summary.length < 4 ||
    /^(update|wip|fix|修改|更新|补充|新增)(?:[ .]*(?:docs?|notes?|笔记|文件|内容|文档))?$/i.test(
      summary,
    )
  ) {
    reject(`提交说明「${subject}」不够明确。示例：docs(closure): 解释两个计数器为何各自保留状态`)
  }
}

const [, , mode, ...args] = process.argv

switch (mode) {
  case 'staged':
    checkBranch(
      git('branch', '--show-current'),
      git('diff', '--cached', '--name-only', '--no-renames', '--', 'docs/'),
    )
    break
  case 'message':
    checkSubject(readFileSync(args[0], 'utf8').split('\n')[0])
    break
  case 'pr': {
    const [branch, base, head] = args
    checkBranch(
      branch,
      git('diff', '--name-only', '--no-renames', `${base}...${head}`, '--', 'docs/'),
    )
    const subjects = git('log', '--no-merges', '--format=%s', `${base}..${head}`)

    for (const subject of subjects.split('\n')) {
      checkSubject(subject)
    }

    git('diff', '--check', `${base}...${head}`)
    break
  }
  default:
    reject('请选择 staged、message 或 pr 检查。')
}
