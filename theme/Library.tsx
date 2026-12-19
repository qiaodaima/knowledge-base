import { ThemeContext, usePage, usePages, withBase } from '@rspress/core/runtime'
import { copyToClipboard, Link, Search, type SearchButtonProps } from '@rspress/core/theme-original'
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  FileText,
  Folder,
  GitBranch,
  GitMerge,
  GitPullRequest,
  Moon,
  PanelLeft,
  ScanText,
  Search as SearchIcon,
  Sun,
  X,
} from 'lucide-react'
import { useContext, useEffect, useRef, useState } from 'react'

type Note = ReturnType<typeof usePages>['pages'][number]

interface FolderNode {
  folders: Map<string, FolderNode>
  notes: Note[]
}

function useNotes() {
  const { pages } = usePages()
  return pages
    .filter(
      (note) =>
        note.frontmatter.pageType !== 'home' &&
        !/^\/(?:index|404)?(?:\.html)?$/.test(note.routePath),
    )
    .sort((a, b) => a.routePath.localeCompare(b.routePath, 'zh-CN', { numeric: true }))
}

function foldersOf(route: string) {
  return route.split('/').slice(1, -1).map(decodeURIComponent)
}

// 按实际路由生成目录，空文件夹不会出现在侧栏。
function organize(notes: Note[]) {
  const root: FolderNode = { folders: new Map(), notes: [] }

  for (const note of notes) {
    let parent = root

    for (const name of foldersOf(note.routePath)) {
      const folder = parent.folders.get(name) ?? { folders: new Map(), notes: [] }
      parent.folders.set(name, folder)
      parent = folder
    }

    parent.notes.push(note)
  }

  return root
}

function Directory({ node, close }: { node: FolderNode; close: () => void }) {
  const { page } = usePage()

  return (
    <div className="directory">
      {Array.from(node.folders, ([name, folder]) => (
        <details key={name} open>
          <summary>
            <ChevronRight size={15} />
            <Folder size={16} />
            {name}
          </summary>
          <Directory node={folder} close={close} />
        </details>
      ))}
      {node.notes.map((note) => (
        <Link
          key={note.routePath}
          href={note.routePath}
          onClick={close}
          aria-current={note.routePath === page.routePath ? 'page' : undefined}
        >
          <FileText size={16} />
          {note.title}
        </Link>
      ))}
    </div>
  )
}

function Drawer() {
  const drawer = useRef<HTMLDialogElement>(null)
  const notes = useNotes()

  function close() {
    drawer.current?.close()
  }

  return (
    <>
      <button className="tool menu" onClick={() => drawer.current?.showModal()} aria-label="目录">
        <PanelLeft size={18} />
        <span>目录</span>
      </button>
      <dialog
        className="drawer"
        ref={drawer}
        aria-label="笔记目录"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            close()
          }
        }}
      >
        <div>
          <header>
            笔记目录
            <button className="tool" aria-label="关闭目录" onClick={close}>
              <X size={19} />
            </button>
          </header>
          <Link href="/" className="all-notes" onClick={close}>
            <BookOpen size={17} />
            全部笔记
          </Link>
          {notes.length ? (
            <Directory node={organize(notes)} close={close} />
          ) : (
            <p>新增笔记后，目录会自动出现在这里。</p>
          )}
        </div>
      </dialog>
    </>
  )
}

const bookmarkKey = 'shiyue:bookmarks'

function useBookmarks() {
  const [paths, setPaths] = useState<string[]>([])
  const [error, setError] = useState(false)

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(bookmarkKey) ?? '[]')

      if (Array.isArray(stored) && stored.every((item) => typeof item === 'string')) {
        setPaths(stored)
      }
    } catch {
      setError(true)
    }
  }, [])

  function toggle(path: string) {
    const next = paths.includes(path) ? paths.filter((item) => item !== path) : [...paths, path]

    try {
      localStorage.setItem(bookmarkKey, JSON.stringify(next))
      setPaths(next)
      setError(false)
    } catch {
      setError(true)
    }
  }

  return { paths, toggle, error }
}

export function SearchButton({ setFocused }: SearchButtonProps) {
  return (
    <button className="search-trigger" aria-label="搜索笔记" onClick={() => setFocused(true)}>
      <SearchIcon size={17} />
      <span>搜索笔记</span>
      <kbd>⌘ K</kbd>
    </button>
  )
}

function ReaderTools({ path }: { path: string }) {
  const { paths, toggle, error } = useBookmarks()
  const saved = paths.includes(path)
  const [focus, setFocus] = useState(false)
  const label = saved ? '取消收藏' : '收藏笔记'

  return (
    <>
      <button
        className="tool"
        aria-label={label}
        title={label}
        onClick={() => toggle(path)}
        aria-pressed={saved}
      >
        <Bookmark size={19} fill={saved ? 'currentColor' : 'none'} />
      </button>
      {error && (
        <span role="status" className="storage-error">
          本机无法存取收藏
        </span>
      )}
      <button
        className="tool focus"
        aria-pressed={focus}
        aria-label="专注阅读"
        title="专注阅读"
        onClick={() => setFocus(!focus)}
      >
        <ScanText size={19} />
      </button>
    </>
  )
}

export function Nav() {
  const { page } = usePage()
  const { theme, setTheme } = useContext(ThemeContext)
  const dark = theme === 'dark'
  const mode = dark ? '切换浅色模式' : '切换深色模式'
  const reading = page.pageType === 'doc' || page.pageType === 'doc-wide'

  return (
    <header className="ocean-header">
      <nav aria-label="主导航">
        <Link className="brand" href="/">
          <img src={withBase('/ocean.svg')} alt="" width="31" height="33" />
          拾页
        </Link>
        <Drawer />
        {reading && (
          <div className="crumbs">
            {foldersOf(page.routePath).map((name, index) => (
              <span key={index}>
                {name}
                <ChevronRight size={14} />
              </span>
            ))}
            <strong>{page.title}</strong>
          </div>
        )}
        <div className="tools">
          <Search />
          {reading && <ReaderTools path={page.routePath} key={page.routePath} />}
          <button
            className="tool mode"
            aria-label={mode}
            title={mode}
            onClick={() => setTheme?.(dark ? 'light' : 'dark')}
          >
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </div>
      </nav>
    </header>
  )
}

function ReviewFlow() {
  return (
    <div className="flow" aria-label="笔记收录流程">
      <span>
        <GitBranch />
        独立分支
      </span>
      <ArrowRight />
      <span>
        <GitPullRequest />
        提交审阅
      </span>
      <ArrowRight />
      <span>
        <GitMerge />
        合入 main
      </span>
    </div>
  )
}

const prompt =
  '按根目录 AGENTS.md 把这段对话整理成学习笔记。先新建独立分支，查重、核实示例，调用 Antigravity 润色正文，复核后提交 PR，等我审阅。'

function FirstNote() {
  const [copied, setCopied] = useState<boolean>()

  async function copyPrompt() {
    setCopied(await copyToClipboard(prompt))
  }

  return (
    <section className="first-note">
      <div className="book">
        <BookOpen size={29} />
      </div>
      <h2>从第一段对话开始</h2>
      <p>
        把下方指令发给能访问仓库的 AI，附上想要整理的对话。
        <br />
        新笔记合入后，目录会自动更新。
      </p>
      <button onClick={copyPrompt} className="primary">
        {copied ? <Check size={16} /> : <Copy size={16} />}
        {copied ? '指令已复制' : '复制整理指令'}
      </button>
      {copied === false && (
        <p role="status">
          请手动复制以下指令
          <br />
          {prompt}
        </p>
      )}
    </section>
  )
}

export function HomeLayout() {
  const notes = useNotes()
  const { paths, error } = useBookmarks()
  const [savedOnly, setSavedOnly] = useState(false)
  const visible = savedOnly ? notes.filter((note) => paths.includes(note.routePath)) : notes

  return (
    <main className="ocean home">
      <div className="hero">
        <div>
          <h1>个人知识库</h1>
          <p>记下读过的书、写过的代码，还有那些终于想明白的问题。</p>
        </div>
        <ReviewFlow />
      </div>
      <div className="filters">
        <button aria-pressed={!savedOnly} onClick={() => setSavedOnly(false)}>
          全部笔记<span>{notes.length}</span>
        </button>
        <button aria-pressed={savedOnly} onClick={() => setSavedOnly(true)}>
          <Bookmark size={16} />
          我的收藏
        </button>
      </div>
      {visible.map((note) => (
        <Link key={note.routePath} href={note.routePath} className="note-row">
          <FileText size={21} />
          <div>
            <h2>{note.title}</h2>
            {note.description && <p>{note.description}</p>}
          </div>
          <small>{foldersOf(note.routePath).join(' / ')}</small>
          <ChevronRight size={18} />
        </Link>
      ))}
      {!visible.length && !savedOnly && <FirstNote />}
      {!visible.length && savedOnly && (
        <section className="first-note">
          <div className="book">
            <Bookmark size={27} />
          </div>
          <h2>{error ? '本机无法读取收藏' : '还没有收藏'}</h2>
          <p>阅读时点击右上角的书签，方便在这台设备上回看。</p>
        </section>
      )}
    </main>
  )
}
