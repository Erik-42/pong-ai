import Pusher from 'pusher'
import {
  MATCH_STATE_EVENT,
  matchChannelName,
} from '@/lib/realtime/match-channel'

const globalPusher = globalThis as unknown as { pusherServer?: Pusher | null }

function createPusherServer() {
  const appId = process.env.PUSHER_APP_ID
  const key = process.env.PUSHER_KEY
  const secret = process.env.PUSHER_SECRET
  const cluster = process.env.PUSHER_CLUSTER

  if (!appId || !key || !secret || !cluster) {
    return null
  }

  return new Pusher({
    appId,
    key,
    secret,
    cluster,
    useTLS: true,
  })
}

export const pusherServer = globalPusher.pusherServer ?? createPusherServer()

if (globalPusher.pusherServer === undefined) {
  globalPusher.pusherServer = pusherServer
}

export async function broadcastMatchUpdate(
  matchId: string,
  payload: Record<string, unknown>
) {
  if (!pusherServer) {
    return
  }

  await pusherServer.trigger(
    matchChannelName(matchId),
    MATCH_STATE_EVENT,
    payload
  )
}
