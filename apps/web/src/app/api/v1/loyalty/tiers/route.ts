import { NextResponse } from 'next/server'
import { getAllTierDefinitions, getLoyaltyConfig } from '@/lib/loyalty'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(): Promise<NextResponse> {
  const tiers = getAllTierDefinitions()
  const config = getLoyaltyConfig()
  return NextResponse.json({ tiers, config })
}
