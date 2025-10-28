import { NextResponse } from 'next/server'

interface Game {
  id: string
  player1: string
  player2: string
  status: 'waiting' | 'playing' | 'finished'
  score: { player1: number; player2: number }
  createdAt: number
}

// Stockage temporaire en mémoire (remplacé par une base de données en production)
const games = new Map<string, Game>()

export async function GET() {
  const gamesArray = Array.from(games.values())
  return NextResponse.json({ games: gamesArray })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { player1, player2 } = body

    const game: Game = {
      id: Date.now().toString(),
      player1: player1 || 'Anonymous',
      player2: player2 || 'AI',
      status: 'waiting',
      score: { player1: 0, player2: 0 },
      createdAt: Date.now(),
    }

    games.set(game.id, game)

    return NextResponse.json({ game }, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}

