# WatchTogether – Low-Level Design (LLD)

## 1. Class & Interface Design

### 1.1 Video Player Abstraction
To support YouTube, direct MP4, and HLS seamlessly, a common interface `IVideoPlayerProvider` decouples the player UI from third-party vendor APIs.

```mermaid
classDiagram
    class IVideoPlayerProvider {
        <<interface>>
        +initialize(container: HTMLElement, config: PlayerConfig) Promise~void~
        +load(url: string, startTime: number) Promise~void~
        +play() Promise~void~
        +pause() Promise~void~
        +seek(seconds: number) Promise~void~
        +getCurrentTime() number
        +getDuration() number
        +setPlaybackRate(rate: number) Promise~void~
        +getPlayerState() PlayerState
        +destroy() void
    }

    class YouTubeProvider {
        -player: YT.Player
        -readyPromise: Promise~void~
        +initialize()
        +load()
        +play()
        +pause()
        +seek()
    }

    class MP4Provider {
        -videoElement: HTMLVideoElement
        +initialize()
        +load()
        +play()
        +pause()
        +seek()
    }

    class HLSProvider {
        -hls: Hls
        -videoElement: HTMLVideoElement
        +initialize()
        +load()
        +play()
        +pause()
        +seek()
    }

    IVideoPlayerProvider <|.. YouTubeProvider
    IVideoPlayerProvider <|.. MP4Provider
    IVideoPlayerProvider <|.. HLSProvider
```

## 2. Playback State Synchronization Engine

### 2.1 Authoritative Math
When video status is `'playing'`:
$$\text{elapsed} = \frac{\text{Date.now()} - \text{anchorTime}}{1000}$$
$$\text{calculatedPosition} = \min(\text{position} + (\text{elapsed} \times \text{playbackRate}), \text{duration})$$

When video status is `'paused'`:
$$\text{calculatedPosition} = \text{position}$$

### 2.2 Drift Correction Algorithm
At periodic check intervals (every 2000ms) or upon receiving `playback:update`:
$$\Delta = \text{serverExpectedPosition} - \text{localPlayerPosition}$$

| Absolute Drift $|\Delta|$ | Action Taken | Rationale |
|---|---|---|
| $|\Delta| \le 300\text{ ms}$ | **No action** | Normal network jitter; imperceptible to humans |
| $300\text{ ms} < |\Delta| \le 1500\text{ ms}$ | **Rate Adjustment** (e.g. $1.05\times$ or $0.95\times$) | Smooth micro-adjustment without audio glitching |
| $|\Delta| > 1500\text{ ms}$ | **Hard Seek** (`provider.seek(serverPosition)`) | Rapid convergence for significant divergence |

## 3. Presence Tracking Mechanics
- Redis Hash / Set: `room:{roomId}:presence` mapping `userId -> activeSocketCount`.
- On `connection`: `HINCRBY room:{roomId}:presence {userId} 1`. If previous value was 0, broadcast `presence:online`.
- On `disconnect`: `HDECRBY room:{roomId}:presence {userId} 1`. Schedule a 30-second grace timer before broadcasting `presence:offline` to handle page refreshes seamlessly.
