import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const plugins = [remarkGfm]

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={['md', className].filter(Boolean).join(' ')}>
      <ReactMarkdown remarkPlugins={plugins}>{children}</ReactMarkdown>
    </div>
  )
}
