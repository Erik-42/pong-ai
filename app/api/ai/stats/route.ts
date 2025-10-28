import { NextResponse } from 'next/server'

interface AIStats {
  random: { wins: number; losses: number }
  chaser: { wins: number; losses: number }
  predictive: { wins: number; losses: number }
  perfect: { wins: number; losses: number }
}

// Stockage temporaire
let stats: AIStats = {
  random: { wins: 0, losses: 0 },
  chaser: { wins: 0, losses: 0 },
  predictive: { wins: 0, losses: 0 },
  perfect: { wins: 0, losses: 0 },
}

export async function GET() {
  return NextResponse.json({ stats })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { winner, loser } = body

    if (stats[winner as keyof AIStats]) {
      stats[winner as keyof AIStats].wins++
    }
    if (stats[loser as keyof AIStats]) {
      stats[loser as keyof AIStats].losses++
    }

    return NextResponse.json({ stats })
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}

