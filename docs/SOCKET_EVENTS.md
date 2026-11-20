# WatchTogether – Socket.IO Event Specification

Transport: WebSocket with Polling fallback.  
Authentication: Verified during handshake from `wt_session` cookie.

---

## 1. Client to Server Events

| Event Name | Payload | Ack Response | Purpose |
|---|---|---|---|
| `room:join` | `{ roomId: string }` | `{ success: boolean, data?: RoomJoinedPayload, error?: string }` | Join socket channel for room |
| `room:leave` | `{ roomId: string }` | None | Leave socket room channel |
| `playback:command` | `PlaybackCommand` | `{ success: boolean, state?: PlaybackState, error?: string }` | Authoritative playback mutation (play, pause, seek, rate) |
| `playback:sync-request` | `{ roomId: string }` | None | Explicit drift check request |
| `chat:send` | `{ roomId: string, content: string }` | `{ success: boolean, message?: ChatMessagePublic, error?: string }` | Transmit chat message |
| `chat:typing` | `{ roomId: string }` | None | Broadcast typing indicator |
| `presence:heartbeat` | None | None | Keep-alive for presence TTL |

---

## 2. Server to Client Events

| Event Name | Payload | Purpose |
|---|---|---|
| `room:joined` | `RoomJoinedPayload` | Sent to joining client containing initial room snapshot |
| `room:member-joined` | `RoomMemberJoinedPayload` | Broadcast to peers when a user enters the room |
| `room:member-left` | `RoomMemberLeftPayload` | Broadcast to peers when a user departs |
| `room:error` | `RoomErrorPayload` | Target notification for invalid room action |
| `playback:update` | `PlaybackUpdatePayload` | Authoritative playback state change broadcast |
| `playback:sync-response` | `PlaybackSyncResponsePayload` | Response to client drift check |
| `playback:error` | `PlaybackErrorPayload` | Stale version rejection or invalid command notice |
| `chat:message` | `ChatMessagePublic` | Broadcast of incoming chat message |
| `chat:typing-update` | `ChatTypingUpdatePayload` | Participant typing status indicator |
| `presence:online` | `PresenceOnlinePayload` | User became active in room |
| `presence:offline` | `PresenceOfflinePayload` | User went offline in room |
| `presence:list` | `PresenceListPayload` | Snapshot of all active participants |
