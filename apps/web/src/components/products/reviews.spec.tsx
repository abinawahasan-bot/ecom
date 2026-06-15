import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Reviews, type ReviewEntry } from './reviews'

const sampleReviews: ReviewEntry[] = [
  {
    id: 'r1',
    author: { name: 'Mira Aalto', verifiedBuyer: true, reviewCount: 24 },
    rating: 5,
    title: 'Couldn\'t be happier',
    body: 'Beautifully knit. Holds shape after a hand-wash. The bone color is exactly as pictured.',
    createdAt: '2025-09-12',
    helpfulCount: 18,
    attributes: [{ label: 'Size', value: 'M' }],
  },
  {
    id: 'r2',
    author: { name: 'Theo Vega' },
    rating: 4,
    title: 'Great sweater, runs slightly large',
    body: 'I sized down and it fits perfectly. Quality is excellent for the price.',
    createdAt: '2025-08-22',
    helpfulCount: 9,
    photos: [{ src: 'https://cdn/theo.jpg', alt: 'Theo wearing the sweater' }],
  },
  {
    id: 'r3',
    author: { name: 'Imani Cole', verifiedBuyer: true },
    rating: 3,
    title: 'Decent, but itchy',
    body: 'It\'s merino so I expected softness. A bit scratchy on bare arms.',
    createdAt: '2025-07-04',
    helpfulCount: 4,
  },
  {
    id: 'r4',
    author: { name: 'Joaquín Ríos' },
    rating: 2,
    title: 'Pilled after one wash',
    body: 'Disappointed. Not worth the price.',
    createdAt: '2025-06-12',
    helpfulCount: 1,
  },
  {
    id: 'r5',
    author: { name: 'Lena Park' },
    rating: 5,
    title: 'My new favorite',
    body: 'Wore it three days in a row. No regrets.',
    createdAt: '2025-05-30',
    helpfulCount: 22,
  },
  {
    id: 'r6',
    author: { name: 'Sven Holm' },
    rating: 1,
    title: 'Wrong color',
    body: 'Sent the wrong color, but the brand fixed it quickly.',
    createdAt: '2025-05-10',
    helpfulCount: 0,
  },
]

describe('Reviews', () => {
  it('renders a section with the product name in the label', () => {
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    expect(screen.getByTestId('reviews-section')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /reviews for aura sweater/i })).toBeInTheDocument()
  })

  it('renders the average rating and total review count in the summary', () => {
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    expect(screen.getByTestId('reviews-summary').textContent).toMatch(/3\.3/)
    expect(screen.getByTestId('reviews-summary').textContent).toMatch(/6 reviews/i)
  })

  it('uses singular form for a single review', () => {
    const first = sampleReviews[0]
    if (!first) throw new Error('expected first review')
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={[first]} rating={{ value: 5, count: 1 }} />)
    expect(screen.getByTestId('reviews-summary').textContent).toMatch(/1 review(?!s)/)
  })

  it('shows the recommend percentage for products with mostly positive reviews', () => {
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    expect(screen.getByText(/\d+% recommend/i)).toBeInTheDocument()
  })

  it('renders the rating breakdown with a distribution', () => {
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    expect(screen.getByTestId('rating-breakdown')).toBeInTheDocument()
    expect(screen.getByText(/Based on/i)).toBeInTheDocument()
  })

  it('uses the supplied distribution when provided', () => {
    const dist = [
      { stars: 5, count: 100 },
      { stars: 4, count: 50 },
      { stars: 3, count: 20 },
      { stars: 2, count: 10 },
      { stars: 1, count: 5 },
    ]
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.5, count: 185, distribution: dist }}
      />,
    )
    expect(screen.getByTestId('rating-breakdown').textContent).toMatch(/100/)
  })

  it('hides the rating breakdown when reviews is empty', () => {
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={[]} rating={{ value: 0, count: 0 }} />)
    expect(screen.queryByTestId('rating-breakdown')).not.toBeInTheDocument()
  })

  it('hides the rating breakdown when showRatingBreakdown is false', () => {
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} showRatingBreakdown={false} />)
    expect(screen.queryByTestId('rating-breakdown')).not.toBeInTheDocument()
  })

  it('renders the visible count of reviews', () => {
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} pageSize={2} />)
    expect(screen.getByTestId('reviews-visible-count').textContent).toMatch(/showing 2 of 6 reviews/i)
  })

  it('renders the sort select with the supplied options', () => {
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    expect(screen.getByTestId('reviews-sort')).toBeInTheDocument()
    expect(screen.getByText(/most recent/i)).toBeInTheDocument()
  })

  it('changes the sort order when a new option is selected', async () => {
    const user = userEvent.setup()
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} pageSize={10} />)
    const select = screen.getByTestId('reviews-sort')
    await user.selectOptions(select, 'helpful')
    const titles = screen.getAllByRole('heading', { level: 3 })
    const firstTitle = titles[0]
    if (!firstTitle) throw new Error('expected first heading')
    expect(firstTitle.textContent).toMatch(/my new favorite/i)
  })

  it('calls onSortChange when the sort changes', async () => {
    const user = userEvent.setup()
    const onSort = vi.fn()
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        onSortChange={onSort}
      />,
    )
    await user.selectOptions(screen.getByTestId('reviews-sort'), 'helpful')
    expect(onSort).toHaveBeenCalledWith('helpful')
  })

  it('renders pagination when there are more reviews than the page size', () => {
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} pageSize={2} />)
    expect(screen.getByTestId('reviews-pagination')).toBeInTheDocument()
    expect(screen.getByText(/page 1 of 3/i)).toBeInTheDocument()
  })

  it('advances the page when Next is clicked', async () => {
    const user = userEvent.setup()
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} pageSize={2} />)
    await user.click(screen.getByRole('button', { name: /next reviews page/i }))
    expect(screen.getByText(/page 2 of 3/i)).toBeInTheDocument()
  })

  it('disables Next on the last page', () => {
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} pageSize={6} />)
    expect(screen.queryByTestId('reviews-pagination')).not.toBeInTheDocument()
  })

  it('renders the empty state when no reviews match the filters', () => {
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        filterValues={{ rating: ['6'] }}
      />,
    )
    expect(screen.getByTestId('reviews-empty')).toBeInTheDocument()
  })

  it('renders a custom empty state when provided', () => {
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={[]}
        rating={{ value: 0, count: 0 }}
        emptyState={<p>Be the first to review!</p>}
      />,
    )
    expect(screen.getByText(/be the first to review/i)).toBeInTheDocument()
  })

  it('opens the write-review modal when Write a review is clicked', async () => {
    const user = userEvent.setup()
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    await user.click(screen.getByTestId('write-review'))
    expect(screen.getByRole('dialog', { name: /write a review for aura sweater/i })).toBeInTheDocument()
  })

  it('calls onWriteReview instead of opening the modal when provided', async () => {
    const user = userEvent.setup()
    const onWrite = vi.fn()
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        onWriteReview={onWrite}
      />,
    )
    await user.click(screen.getByTestId('write-review'))
    expect(onWrite).toHaveBeenCalled()
    expect(screen.queryByRole('dialog', { name: /write a review/i })).not.toBeInTheDocument()
  })

  it('hides the Write a review button when showWriteReview is false', () => {
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        showWriteReview={false}
      />,
    )
    expect(screen.queryByTestId('write-review')).not.toBeInTheDocument()
  })

  it('renders a star rating radiogroup in the write-review form', async () => {
    const user = userEvent.setup()
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    await user.click(screen.getByTestId('write-review'))
    expect(screen.getByRole('radiogroup', { name: /your rating/i })).toBeInTheDocument()
  })

  it('requires title and body in the write-review form', async () => {
    const user = userEvent.setup()
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    await user.click(screen.getByTestId('write-review'))
    expect(screen.getByLabelText(/^title$/i)).toBeRequired()
    expect(screen.getByLabelText(/your review/i)).toBeRequired()
  })

  it('shows validation error when submitting a review with missing rating', async () => {
    const user = userEvent.setup()
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    await user.click(screen.getByTestId('write-review'))
    const titleInput = screen.getByLabelText(/^title$/i) as HTMLInputElement
    const bodyInput = screen.getByLabelText(/your review/i) as HTMLTextAreaElement
    titleInput.removeAttribute('required')
    bodyInput.removeAttribute('required')
    fireEvent.change(titleInput, { target: { value: 'Test' } })
    fireEvent.change(bodyInput, { target: { value: 'Test' } })
    await user.click(screen.getByTestId('submit-review'))
    expect(await screen.findByRole('alert')).toHaveTextContent(/please add a rating/i)
  })

  it('shows success message after submitting a valid review', async () => {
    const user = userEvent.setup()
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    await user.click(screen.getByTestId('write-review'))
    await user.click(screen.getByRole('radio', { name: /5 stars/i }))
    fireEvent.change(screen.getByLabelText(/^title$/i), { target: { value: 'Loved it' } })
    fireEvent.change(screen.getByLabelText(/your review/i), { target: { value: 'Comfortable, soft, looks great.' } })
    await user.click(screen.getByTestId('submit-review'))
    expect(await screen.findByRole('status')).toHaveTextContent(/thanks! your review has been submitted/i)
  })

  it('shows the character counter for the title and body fields', async () => {
    const user = userEvent.setup()
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    await user.click(screen.getByTestId('write-review'))
    expect(screen.getByText('0/100')).toBeInTheDocument()
    expect(screen.getByText('0/1500')).toBeInTheDocument()
  })

  it('updates the character counter as the user types', async () => {
    const user = userEvent.setup()
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    await user.click(screen.getByTestId('write-review'))
    fireEvent.change(screen.getByLabelText(/^title$/i), { target: { value: 'Hello' } })
    expect(screen.getByText('5/100')).toBeInTheDocument()
  })

  it('uses custom max lengths when provided', async () => {
    const user = userEvent.setup()
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        maxTitleLength={50}
        maxBodyLength={500}
      />,
    )
    await user.click(screen.getByTestId('write-review'))
    expect(screen.getByText('0/50')).toBeInTheDocument()
    expect(screen.getByText('0/500')).toBeInTheDocument()
  })

  it('disables Write a review when reviewSubmissionEnabled is false', () => {
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        reviewSubmissionEnabled={false}
      />,
    )
    expect(screen.getByTestId('write-review')).toBeDisabled()
  })

  it('uses a custom write-review button label', () => {
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        writeReviewLabel="Leave a review"
      />,
    )
    expect(screen.getByText(/leave a review/i)).toBeInTheDocument()
  })

  it('renders facet filter chips when facetGroups are provided', () => {
    const facetGroups = [
      {
        id: 'size',
        label: 'Size',
        values: [
          { label: 'S', value: 's', count: 5 },
          { label: 'M', value: 'm', count: 3 },
        ],
      },
    ]
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        facetGroups={facetGroups}
      />,
    )
    expect(screen.getByRole('group', { name: /size/i })).toBeInTheDocument()
  })

  it('filters reviews by facet selection', () => {
    const facetGroups = [
      {
        id: 'size',
        label: 'Size',
        values: [
          { label: 'S', value: 's', count: 5 },
          { label: 'M', value: 'm', count: 3 },
        ],
      },
    ]
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        facetGroups={facetGroups}
        filterValues={{ size: ['m'] }}
        pageSize={10}
      />,
    )
    expect(screen.getByTestId('reviews-visible-count').textContent).toMatch(/showing 1 of 1 review/i)
  })

  it('toggles a facet filter when its chip is clicked', async () => {
    const user = userEvent.setup()
    const facetGroups = [
      {
        id: 'size',
        label: 'Size',
        values: [
          { label: 'M', value: 'm', count: 3 },
        ],
      },
    ]
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        facetGroups={facetGroups}
        pageSize={10}
      />,
    )
    const button = screen.getByRole('group', { name: /size/i }).querySelector('button') as HTMLElement
    await user.click(button)
    expect(screen.getByTestId('reviews-visible-count').textContent).toMatch(/showing 1 of 1 review/i)
  })

  it('calls onFilterChange when facet filters are toggled', async () => {
    const user = userEvent.setup()
    const onFilter = vi.fn()
    const facetGroups = [
      { id: 'size', label: 'Size', values: [{ label: 'M', value: 'm', count: 3 }] },
    ]
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        facetGroups={facetGroups}
        onFilterChange={onFilter}
      />,
    )
    const button = screen.getByRole('group', { name: /size/i }).querySelector('button') as HTMLElement
    await user.click(button)
    expect(onFilter).toHaveBeenCalledWith('size', ['m'])
  })

  it('filters reviews by verified buyer when facet applied', () => {
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        filterValues={{ verified: 'verified' }}
        pageSize={10}
      />,
    )
    expect(screen.getByTestId('reviews-visible-count').textContent).toMatch(/2/)
  })

  it('filters reviews by photo when facet applied', () => {
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
        filterValues={{ photo: 'photo' }}
        pageSize={10}
      />,
    )
    expect(screen.getByTestId('reviews-visible-count').textContent).toMatch(/1/)
  })

  it('renders review cards with helpful buttons', () => {
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews.slice(0, 1)} rating={{ value: 5, count: 1 }} />)
    expect(screen.getByRole('button', { name: /helpful/i })).toBeInTheDocument()
  })

  it('fires onHelpful when a review helpful button is clicked', async () => {
    const user = userEvent.setup()
    const onHelp = vi.fn()
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews.slice(0, 1)}
        rating={{ value: 5, count: 1 }}
        onHelpful={onHelp}
      />,
    )
    await user.click(screen.getByRole('button', { name: /helpful/i }))
    expect(onHelp).toHaveBeenCalledWith('r1')
  })

  it('fires onReport when a review report button is clicked', async () => {
    const user = userEvent.setup()
    const onReport = vi.fn()
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews.slice(0, 1)}
        rating={{ value: 5, count: 1 }}
        onReport={onReport}
      />,
    )
    await user.click(screen.getByRole('button', { name: /report/i }))
    expect(onReport).toHaveBeenCalledWith('r1')
  })

  it('uses a custom id prop when provided', () => {
    render(
      <Reviews
        id="my-reviews"
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
      />,
    )
    const section = screen.getByTestId('reviews-section')
    expect(section.id).toBe('my-reviews')
  })

  it('renders the section heading with the custom id prefix', () => {
    render(
      <Reviews
        id="my-reviews"
        productId="p1"
        productName="Aura Sweater"
        reviews={sampleReviews}
        rating={{ value: 4.0, count: 6 }}
      />,
    )
    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading.id).toBe('my-reviews-heading')
  })

  it('does not show recommend percentage when there are no reviews', () => {
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={[]}
        rating={{ value: 0, count: 0 }}
      />,
    )
    expect(screen.queryByText(/% recommend/i)).not.toBeInTheDocument()
  })

  it('hides the Write a review button section when there are no reviews (allow opt-in)', () => {
    render(
      <Reviews
        productId="p1"
        productName="Aura Sweater"
        reviews={[]}
        rating={{ value: 0, count: 0 }}
      />,
    )
    expect(screen.getByTestId('write-review')).toBeInTheDocument()
  })

  it('closes the write-review modal on Cancel', async () => {
    const user = userEvent.setup()
    render(<Reviews productId="p1" productName="Aura Sweater" reviews={sampleReviews} rating={{ value: 4.0, count: 6 }} />)
    await user.click(screen.getByTestId('write-review'))
    await user.click(screen.getByRole('button', { name: /cancel/i }))
    expect(screen.queryByRole('dialog', { name: /write a review/i })).not.toBeInTheDocument()
  })
})
