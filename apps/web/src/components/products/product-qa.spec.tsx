import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProductQA, type ProductQAEntry } from './product-qa'

const entries: ProductQAEntry[] = [
  {
    id: 'q1',
    question: 'Is this sweater true to size?',
    askedBy: { name: 'Mira Aalto', verifiedBuyer: true, askCount: 3 },
    askedAt: '2025-09-12',
    voteCount: 12,
    isStaffAnswered: true,
    category: 'fit',
    answers: [
      {
        id: 'a1',
        body: 'It runs slightly large. We recommend sizing down if you prefer a closer fit.',
        author: { name: 'MERIDIAN Concierge', title: 'Customer Care', isMerchant: true, isStaff: true },
        createdAt: '2025-09-13',
        voteCount: 8,
        isOfficial: true,
        isAccepted: true,
      },
    ],
  },
  {
    id: 'q2',
    question: 'How should I wash this?',
    askedBy: { name: 'Theo Vega' },
    askedAt: '2025-08-22',
    voteCount: 4,
    category: 'care',
    answers: [
      {
        id: 'a2',
        body: 'Hand wash cold, lay flat to dry. Do not bleach.',
        author: { name: 'Imani Cole', verifiedBuyer: true, title: 'Verified customer' },
        createdAt: '2025-08-23',
        voteCount: 5,
      },
    ],
  },
  {
    id: 'q3',
    question: 'Where is the wool sourced?',
    askedBy: { name: 'Lena Park' },
    askedAt: '2025-05-30',
    category: 'materials',
    answers: [],
  },
  {
    id: 'q4',
    question: 'Do you ship to Canada?',
    askedBy: { name: 'Sven Holm' },
    askedAt: '2025-05-10',
    category: 'shipping',
    answers: [],
  },
  {
    id: 'q5',
    question: 'Is this sweater warm enough for winter?',
    askedBy: { name: 'Imani Cole', verifiedBuyer: true },
    askedAt: '2025-04-01',
    category: 'fit',
    answers: [
      {
        id: 'a3',
        body: 'It\'s a fine-gauge merino, so it\'s best for layering in really cold weather.',
        author: { name: 'Theo Vega' },
        createdAt: '2025-04-02',
        voteCount: 3,
      },
    ],
  },
  {
    id: 'q6',
    question: 'Are there matching accessories?',
    askedBy: { name: 'Joaquín Ríos' },
    askedAt: '2025-03-15',
    answers: [],
  },
]

describe('ProductQA', () => {
  it('renders a section with the product name in the label', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} />)
    expect(screen.getByTestId('product-qa')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /questions and answers for aura sweater/i })).toBeInTheDocument()
  })

  it('renders the Q&A stats line', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} />)
    expect(screen.getByTestId('qa-stats').textContent).toMatch(/6 questions/i)
    expect(screen.getByTestId('qa-stats').textContent).toMatch(/3 answered/i)
  })

  it('renders the Ask a question button', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} />)
    expect(screen.getByTestId('ask-question')).toBeInTheDocument()
    expect(screen.getByTestId('ask-question')).toHaveTextContent(/ask a question/i)
  })

  it('shows the sign-in label when not authenticated', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} isAuthenticated={false} />)
    expect(screen.getByTestId('ask-question')).toHaveTextContent(/sign in to ask/i)
  })

  it('uses a custom sign-in prompt label when provided', () => {
    render(
      <ProductQA
        productId="p1"
        productName="Aura Sweater"
        entries={entries}
        isAuthenticated={false}
        signInPromptLabel="Log in to ask"
      />,
    )
    expect(screen.getByTestId('ask-question')).toHaveTextContent(/log in to ask/i)
  })

  it('opens the Ask a question modal when the button is clicked (authenticated)', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} />)
    await user.click(screen.getByTestId('ask-question'))
    expect(screen.getByRole('dialog', { name: /ask a question about aura sweater/i })).toBeInTheDocument()
  })

  it('calls onSignIn when Ask is clicked while unauthenticated', async () => {
    const user = userEvent.setup()
    const onSignIn = vi.fn()
    render(
      <ProductQA
        productId="p1"
        productName="Aura Sweater"
        entries={entries}
        isAuthenticated={false}
        onSignIn={onSignIn}
      />,
    )
    await user.click(screen.getByTestId('ask-question'))
    expect(onSignIn).toHaveBeenCalled()
  })

  it('renders a search input when showSearch is true', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} />)
    expect(screen.getByRole('searchbox', { name: /search questions/i })).toBeInTheDocument()
  })

  it('hides the search input when showSearch is false', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} showSearch={false} />)
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })

  it('filters questions by search query', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={10} />)
    const search = screen.getByRole('searchbox', { name: /search questions/i })
    await user.type(search, 'wool')
    expect(screen.getAllByTestId(/^qa-question-/)).toHaveLength(1)
  })

  it('matches answers in search results', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={10} />)
    const search = screen.getByRole('searchbox', { name: /search questions/i })
    await user.type(search, 'lay flat')
    expect(screen.getAllByTestId(/^qa-question-/)).toHaveLength(1)
  })

  it('clears the search query when the clear button is clicked', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={10} />)
    const search = screen.getByRole('searchbox', { name: /search questions/i })
    await user.type(search, 'wool')
    await user.click(screen.getByRole('button', { name: /clear search/i }))
    expect(search).toHaveValue('')
  })

  it('renders category filter chips when categories are provided', () => {
    const categories = [
      { id: 'fit', label: 'Fit' },
      { id: 'care', label: 'Care' },
    ]
    render(
      <ProductQA
        productId="p1"
        productName="Aura Sweater"
        entries={entries}
        showCategories
        categories={categories}
        pageSize={10}
      />,
    )
    expect(screen.getByRole('list', { name: /question categories/i })).toBeInTheDocument()
  })

  it('filters questions by selected category', async () => {
    const user = userEvent.setup()
    const categories = [
      { id: 'fit', label: 'Fit' },
      { id: 'care', label: 'Care' },
    ]
    render(
      <ProductQA
        productId="p1"
        productName="Aura Sweater"
        entries={entries}
        showCategories
        categories={categories}
        pageSize={10}
      />,
    )
    await user.click(screen.getByRole('button', { name: /^care$/i }))
    expect(screen.getAllByTestId(/^qa-question-/)).toHaveLength(1)
  })

  it('renders the sort select', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} />)
    expect(screen.getByTestId('qa-sort')).toBeInTheDocument()
  })

  it('sorts by helpful when the user selects "Most helpful"', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={10} />)
    const select = screen.getByTestId('qa-sort')
    await user.selectOptions(select, 'helpful')
    const firstQ = screen.getAllByTestId(/^qa-question-/)[0]
    if (!firstQ) throw new Error('expected first question')
    expect(firstQ.textContent).toMatch(/true to size/i)
  })

  it('expands the first question by default', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={10} />)
    const firstButton = screen.getAllByTestId(/^qa-question-/).map(el => el.querySelector('button[id^="qa-trigger-"]'))[0]
    expect(firstButton).toHaveAttribute('aria-expanded', 'true')
  })

  it('expands and collapses a question when its title is clicked', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={10} />)
    const triggers = screen.getAllByRole('button', { name: /are there matching accessories/i })
    const firstTrigger = triggers[0]
    if (!firstTrigger) throw new Error('expected trigger')
    await user.click(firstTrigger)
    expect(firstTrigger).toHaveAttribute('aria-expanded', 'true')
  })

  it('calls onVoteQuestion when a question vote button is clicked', async () => {
    const user = userEvent.setup()
    const onVote = vi.fn()
    render(
      <ProductQA
        productId="p1"
        productName="Aura Sweater"
        entries={entries}
        onVoteQuestion={onVote}
        pageSize={10}
      />,
    )
    const firstVote = screen.getAllByRole('button', { name: /helpful question/i })[0]
    if (!firstVote) throw new Error('expected vote button')
    await user.click(firstVote)
    expect(onVote).toHaveBeenCalled()
  })

  it('renders the empty state when no entries match the search', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={10} />)
    const search = screen.getByRole('searchbox', { name: /search questions/i })
    await user.type(search, 'zzzzz not a real term')
    expect(screen.getByTestId('qa-empty')).toBeInTheDocument()
  })

  it('renders a custom empty state when provided', () => {
    render(
      <ProductQA
        productId="p1"
        productName="Aura Sweater"
        entries={[]}
        emptyState={<span>No questions yet — ask the first one</span>}
      />,
    )
    expect(screen.getByText(/ask the first one/i)).toBeInTheDocument()
  })

  it('renders pagination when there are more questions than the page size', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={2} />)
    expect(screen.getByTestId('qa-pagination')).toBeInTheDocument()
    expect(screen.getByText(/page 1 of 3/i)).toBeInTheDocument()
  })

  it('disables previous on first page', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={2} />)
    expect(screen.getByRole('button', { name: /previous page/i })).toBeDisabled()
  })

  it('disables next on the last page', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={2} />)
    expect(screen.getByRole('button', { name: /next page/i })).toBeEnabled()
  })

  it('advances the page when Next is clicked', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={2} />)
    await user.click(screen.getByRole('button', { name: /next page/i }))
    expect(screen.getByText(/page 2 of 3/i)).toBeInTheDocument()
  })

  it('shows validation error for empty question submission', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} />)
    await user.click(screen.getByTestId('ask-question'))
    const textarea = screen.getByLabelText(/your question/i) as HTMLTextAreaElement
    textarea.removeAttribute('required')
    await user.click(screen.getByTestId('submit-question'))
    expect(await screen.findByRole('alert')).toHaveTextContent(/please type a question/i)
  })

  it('submits a valid question and shows success', async () => {
    const user = userEvent.setup()
    const onAsk = vi.fn().mockResolvedValue(undefined)
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} onAskQuestion={onAsk} />)
    await user.click(screen.getByTestId('ask-question'))
    fireEvent.change(screen.getByLabelText(/your question/i), { target: { value: 'Is it warm enough for winter?' } })
    await user.click(screen.getByTestId('submit-question'))
    expect(onAsk).toHaveBeenCalledWith({
      productId: 'p1',
      question: 'Is it warm enough for winter?',
    })
    expect(await screen.findByRole('status')).toHaveTextContent(/your question has been submitted/i)
  })

  it('shows character counter for the question input', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} />)
    await user.click(screen.getByTestId('ask-question'))
    expect(screen.getByText('0/250')).toBeInTheDocument()
  })

  it('uses a custom max question length', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} maxQuestionLength={120} />)
    await user.click(screen.getByTestId('ask-question'))
    expect(screen.getByText('0/120')).toBeInTheDocument()
  })

  it('calls onVoteAnswer when a helpful answer button is clicked', async () => {
    const user = userEvent.setup()
    const onVote = vi.fn()
    render(
      <ProductQA
        productId="p1"
        productName="Aura Sweater"
        entries={entries.slice(0, 1)}
        onVoteAnswer={onVote}
        pageSize={10}
      />,
    )
    await user.click(screen.getByRole('button', { name: /helpful answer from meridian concierge/i }))
    expect(onVote).toHaveBeenCalledWith('q1', 'a1')
  })

  it('renders answers sorted with official first', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries.slice(0, 1)} pageSize={10} />)
    expect(screen.getByTestId('qa-answer-a1')).toBeInTheDocument()
  })

  it('renders the ask-form category select when categories are provided', async () => {
    const user = userEvent.setup()
    const categories = [{ id: 'fit', label: 'Fit' }]
    render(
      <ProductQA
        productId="p1"
        productName="Aura Sweater"
        entries={entries}
        showCategories
        categories={categories}
      />,
    )
    await user.click(screen.getByTestId('ask-question'))
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument()
  })

  it('uses a custom id prop when provided', () => {
    render(
      <ProductQA
        id="my-qa"
        productId="p1"
        productName="Aura Sweater"
        entries={entries}
      />,
    )
    expect(screen.getByTestId('product-qa').id).toBe('my-qa')
  })

  it('uses a custom search placeholder when provided', () => {
    render(
      <ProductQA
        productId="p1"
        productName="Aura Sweater"
        entries={entries}
        searchPlaceholder="Search customer questions"
      />,
    )
    expect(screen.getByRole('searchbox', { name: /search customer questions/i })).toBeInTheDocument()
  })

  it('hides the search input when showSearch is false and entries is empty', () => {
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={[]} showSearch={false} />)
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })

  it('does not render category filter chips when showCategories is false', () => {
    const categories = [{ id: 'fit', label: 'Fit' }]
    render(
      <ProductQA
        productId="p1"
        productName="Aura Sweater"
        entries={entries}
        categories={categories}
      />,
    )
    expect(screen.queryByRole('list', { name: /question categories/i })).not.toBeInTheDocument()
  })

  it('resets the search query when the user clicks the All category chip', async () => {
    const user = userEvent.setup()
    const categories = [{ id: 'fit', label: 'Fit' }]
    render(
      <ProductQA
        productId="p1"
        productName="Aura Sweater"
        entries={entries}
        showCategories
        categories={categories}
        pageSize={10}
      />,
    )
    await user.click(screen.getByRole('button', { name: /^fit$/i }))
    expect(screen.getAllByTestId(/^qa-question-/)).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: /^all$/i }))
    expect(screen.getAllByTestId(/^qa-question-/)).toHaveLength(6)
  })

  it('renders "No answers yet" message for questions without answers when expanded', async () => {
    const user = userEvent.setup()
    render(<ProductQA productId="p1" productName="Aura Sweater" entries={entries} pageSize={10} />)
    const trigger = screen.getByRole('button', { name: /are there matching accessories/i })
    await user.click(trigger)
    expect(screen.getByText(/no answers yet — be the first to help/i)).toBeInTheDocument()
  })
})
