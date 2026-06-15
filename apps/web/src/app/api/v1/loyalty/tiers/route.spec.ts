import { describe, expect, it } from 'vitest'
import { GET } from './route'

describe('GET /api/v1/loyalty/tiers', () => {
  it('returns 4 tiers and config', async () => {
    const res = await GET()
    const body = await res.json()
    expect(body.tiers).toHaveLength(4)
    expect(body.tiers.map((t: { id: string }) => t.id)).toEqual(['bronze', 'silver', 'gold', 'platinum'])
    expect(body.config.signupBonusPoints).toBeGreaterThan(0)
  })
})
