import { parseTest } from '../lib/parseTest'
import type { PracticeTest } from '../lib/types'

// Every markdown file in /tests is a practice test. To add one, drop a new
// .md file there in the same format; it appears in the test dropdown.
const files = import.meta.glob<string>('/tests/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

export const tests: PracticeTest[] = Object.entries(files)
  .map(([path, source]) => parseTest(path.replace(/^.*\/|\.md$/g, ''), source))
  .filter((t) => t.questions.length > 0)
  .sort((a, b) => a.title.localeCompare(b.title))
