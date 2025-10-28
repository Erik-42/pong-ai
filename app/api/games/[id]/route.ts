import { NextResponse } from 'next/server'

interface Game {
  id: string
  player1: string
  player2: string
  status: 'waiting' | 'playing' | 'finished'
  score: { player1: number; player2: number }
  createdAt: number
}

// Simulation de stockage (à remplacer par une vraie base de données)
const games = new Map<string, Game>()

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const game = games.get(params.id)
  
  if (!game) {
    return NextResponse.json({ error: 'Game not found' }, { status: 404 })
  }

  return NextResponse.json({ game })
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const game = games.get(params.id)

    if (!game) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    // Mise à jour du jeu
    game.score = body.score || game.score
    game.status = body.status || game.status

    games.set(params.id, game)

    return NextResponse.json({ game })
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const success = games.delete(params.id)
  
  if (!success) {
    return NextResponse.json({ error: 'Game not found' }, { status: 404 })
  }

  return NextResponse.json({ message: 'Game deleted' })
}

