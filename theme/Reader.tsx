import { usePage } from '@rspress/core/runtime'
import {
  copyToClipboard,
  DocContent,
  getCopyableText,
  getCustomMDXComponent,
  type ShikiPreProps,
} from '@rspress/core/theme-original'
import { Check, Copy, LockKeyhole, Maximize, Minimize } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface Source {
  id: string
  filename: string
  language?: string
}

interface Panel {
  register: (source: Source) => () => void
  target: HTMLDivElement | null
  activeId?: string
}

const SourceContext = createContext<Panel | null>(null)

function CodeSample(props: ShikiPreProps) {
  const panel = useContext(SourceContext)
  const register = panel?.register
  const { filename, lang } = props
  const id = useId()
  const Pre = getCustomMDXComponent().pre

  useEffect(() => {
    if (filename && register) {
      return register({ id, filename, language: lang })
    }
  }, [id, filename, lang, register])

  // 静态 HTML 保留完整源码。浏览器加载后才把命名的代码块移到对照区。
  if (!filename || !panel?.target) {
    return <Pre {...props} />
  }

  if (panel.activeId !== id) {
    return null
  }

  return createPortal(<Pre {...props} lineNumbers />, panel.target)
}

const components = { pre: CodeSample, h1: () => null }

interface CodePanelProps {
  sources: Source[]
  active?: Source
  select: (id: string) => void
  mount: (node: HTMLDivElement | null) => void
}

function CodePanel({ sources, active, select, mount }: CodePanelProps) {
  const [expanded, setExpanded] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    if (feedback) {
      const timeout = setTimeout(() => setFeedback(''), 1800)
      return () => clearTimeout(timeout)
    }
  }, [feedback])

  async function copySource() {
    const text = getCopyableText(body.current?.querySelector('pre') ?? null)
    const copied = text && (await copyToClipboard(text))
    setFeedback(copied ? '已复制' : '请手动复制')
  }

  function toggleSize() {
    if (expanded) {
      dialog.current?.close()
    } else {
      dialog.current?.showModal()
      setExpanded(true)
    }
  }

  const sizeLabel = expanded ? '还原源码' : '放大源码'
  const panel = (
    <div className="source-card dark" ref={body}>
      <div className="source-tools">
        <div className="file-list">
          {sources.map((source) => (
            <button
              key={source.id}
              aria-pressed={source.id === active?.id}
              onClick={() => {
                select(source.id)
                setFeedback('')
              }}
            >
              <small>{source.language?.toUpperCase()}</small>
              {source.filename}
            </button>
          ))}
        </div>
        <button aria-label="复制源码" title="复制源码" onClick={copySource}>
          {feedback === '已复制' ? <Check /> : <Copy />}
        </button>
        <button aria-label={sizeLabel} title={sizeLabel} onClick={toggleSize}>
          {expanded ? <Minimize /> : <Maximize />}
        </button>
      </div>
      <div className="code-body" ref={mount} />
      <div className="source-foot">
        <LockKeyhole size={13} />
        只读<span role="status">{feedback}</span>
        {active?.language}
      </div>
    </div>
  )

  return (
    <aside className="sources" hidden={!active}>
      <h2>源码实现</h2>
      {!expanded && panel}
      <dialog aria-label="放大查看源码" ref={dialog} onClose={() => setExpanded(false)}>
        {expanded && panel}
      </dialog>
    </aside>
  )
}

function Article() {
  const { page } = usePage()
  const [sources, setSources] = useState<Source[]>([])
  const [selection, select] = useState<string>()
  const [target, mount] = useState<HTMLDivElement | null>(null)
  const active = sources.find((source) => source.id === selection) ?? sources[0]

  const register = useCallback((source: Source) => {
    setSources((files) => [...files, source])
    return () => setSources((files) => files.filter((file) => file.id !== source.id))
  }, [])

  return (
    <main className={active ? 'ocean reader split' : 'ocean reader'}>
      <header className="hero">
        <div>
          <h1>{page.title}</h1>
          {page.frontmatter.description && <p>{page.frontmatter.description}</p>}
        </div>
      </header>
      <div className="reading-grid">
        <article className="rp-doc rspress-doc">
          <SourceContext.Provider value={{ register, target, activeId: active?.id }}>
            <DocContent components={components} />
          </SourceContext.Provider>
        </article>
        <CodePanel sources={sources} active={active} select={select} mount={mount} />
      </div>
    </main>
  )
}

export function DocLayout() {
  const { page } = usePage()
  return <Article key={page.routePath} />
}
