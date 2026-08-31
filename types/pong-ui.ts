export type PongApiMode =
  | 'player-vs-player'
  | 'player-vs-ai'
  | 'ai-vs-ai'
  | 'ai-auto'

export type MatchWinnerSide = 'left' | 'right' | null

export type MatchFinishedPayload = {
  gameId: string | null
  mode: PongApiMode
  scoreLeft: number
  scoreRight: number
  winner: MatchWinnerSide
  durationMs: number
  leftLabel: string
  rightLabel: string
}
