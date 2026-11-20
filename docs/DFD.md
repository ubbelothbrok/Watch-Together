# WatchTogether – Data Flow Diagram (DFD)

## Level 0 (Context Diagram)

```mermaid
graph TD
    User["Users / Clients"] --> |Authentication & Room Requests| System["WatchTogether Platform"]
    VideoSources["Video Hosts (YouTube, CDN)"] --> |Streams & Video Data| System
    System --> |Synchronized Playback, Chat & Presence| User
```

## Level 1 (System Data Flow)

```mermaid
flowchart TD
    User([User / Browser])
    
    subgraph AuthProcess [Authentication Flow]
        P1[1.0 Register / Login]
        D1[(User Store - Postgres)]
        D2[(Session Store - Postgres)]
    end

    subgraph RoomProcess [Room Management Flow]
        P2[2.0 Create / Join Room]
        D3[(Room & Member Store - Postgres)]
    end

    subgraph SyncProcess [Real-Time Sync Engine]
        P3[3.0 Playback Commands]
        D4[(Active Playback - Redis)]
        P4[3.1 Drift Evaluator]
    end

    subgraph ChatProcess [Communication Flow]
        P5[4.0 Send Message]
        D5[(Chat Store - Postgres)]
        P6[4.1 Broadcast Chat / Typing]
    end

    User -->|Credentials| P1
    P1 -->|Hash & Verify| D1
    P1 -->|Issue Session Cookie| D2
    P1 -->|Session Cookie| User

    User -->|Create / Join / Invite| P2
    P2 -->|Validate Role & Room State| D3
    P2 -->|Room Metadata| User

    User -->|Play / Pause / Seek Command| P3
    P3 -->|Versioned State Mutation| D4
    D4 -->|Broadcast Playback Update| User
    User -->|Periodic Sync Request| P4
    P4 -->|Fetch Expected Timestamp| D4

    User -->|Chat Text| P5
    P5 -->|Persist Message| D5
    P5 -->|Emit Event| P6
    P6 -->|Deliver to Room Participants| User
```
