import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import {
  BlockRenderer,
  TextBlockRenderer,
  MathBlockRenderer,
  ImageBlockRenderer,
  TableBlockRenderer,
  FinalAnswerBlockRenderer,
} from './BlockRenderer'
import type { ContentBlock } from '@/types/content'

describe('BlockRenderer Component', () => {
  it('renders markdown text correctly', () => {
    render(<TextBlockRenderer markdown="By **Euclid division lemma**, for integers $a$ and $b$..." />)
    expect(screen.getByText(/Euclid division lemma/i)).toBeInTheDocument()
  })

  it('sanitizes script tags from markdown to prevent XSS', () => {
    const { container } = render(
      <TextBlockRenderer markdown="Safe text <script>window.pwned=true</script> is displayed" />
    )
    expect(screen.getByText(/Safe text/i)).toBeInTheDocument()
    expect(container.querySelector('script')).toBeNull()
  })

  it('renders display math block with KaTeX', () => {
    const block: ContentBlock = {
      type: 'math',
      latex: 'a = bq + r, \\quad 0 \\le r < b',
    }
    const { container } = render(<BlockRenderer block={block} />)
    expect(container.querySelector('.katex')).not.toBeNull()
  })

  it('renders image block with alt text and figure', () => {
    render(
      <ImageBlockRenderer
        src="/sample-diagrams/factor-tree-140.svg"
        alt="Factor Tree of 140 diagram"
        caption="Prime factor tree decomposition"
        width={400}
        height={240}
      />
    )
    const img = screen.getByRole('img', { name: /Factor Tree of 140 diagram/i })
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', '/sample-diagrams/factor-tree-140.svg')
    expect(screen.getByText(/Prime factor tree decomposition/i)).toBeInTheDocument()
  })

  it('renders table block with headers and data rows', () => {
    const block: ContentBlock = {
      type: 'table',
      headers: ['Step', 'Division', 'Remainder'],
      rows: [
        ['1', '140 ÷ 2 = 70', '0'],
        ['2', '70 ÷ 2 = 35', '0'],
      ],
    }
    render(<BlockRenderer block={block} />)
    expect(screen.getByText('Step')).toBeInTheDocument()
    expect(screen.getByText('Division')).toBeInTheDocument()
    expect(screen.getByText('140 ÷ 2 = 70')).toBeInTheDocument()
  })

  it('renders final answer block with prominent badge', () => {
    const block: ContentBlock = {
      type: 'finalAnswer',
      markdown: 'The prime factorisation of 140 is $2^2 \\times 5 \\times 7$.',
    }
    render(<BlockRenderer block={block} />)
    expect(screen.getByText(/Final Answer/i)).toBeInTheDocument()
    expect(screen.getByText(/The prime factorisation of 140/i)).toBeInTheDocument()
  })
})
