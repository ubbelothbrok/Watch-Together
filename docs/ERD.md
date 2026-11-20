# WatchTogether – Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o{ Session : "has many"
    User ||--o{ Room : "owns"
    User ||--o{ RoomMember : "participates in"
    User ||--o{ ChatMessage : "authors"
    User ||--o{ Video : "adds"
    User ||--o{ WatchHistory : "has"

    Room ||--o{ RoomMember : "contains"
    Room ||--o{ Video : "queues"
    Room ||--o{ ChatMessage : "holds"
    Room ||--o{ WatchHistory : "recorded in"

    User {
        uuid id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar avatar_url
        timestamptz created_at
        timestamptz updated_at
    }

    Session {
        uuid id PK
        uuid user_id FK
        varchar token UK
        timestamptz expires_at
        timestamptz created_at
        varchar user_agent
        varchar ip_address
    }

    Room {
        uuid id PK
        varchar name
        varchar slug UK
        uuid owner_id FK
        varchar invite_code UK
        boolean is_private
        boolean is_locked
        int max_participants
        timestamptz created_at
        timestamptz updated_at
    }

    RoomMember {
        uuid id PK
        uuid room_id FK
        uuid user_id FK
        enum role "OWNER, ADMIN, MEMBER"
        timestamptz joined_at
    }

    Video {
        uuid id PK
        uuid room_id FK
        uuid added_by_id FK
        varchar url
        varchar title
        enum provider "YOUTUBE, MP4, HLS"
        float duration
        varchar thumbnail
        boolean is_active
        timestamptz created_at
    }

    ChatMessage {
        uuid id PK
        uuid room_id FK
        uuid user_id FK
        varchar content
        timestamptz created_at
    }

    WatchHistory {
        uuid id PK
        uuid user_id FK
        uuid room_id FK
        varchar video_url
        varchar video_title
        enum provider "YOUTUBE, MP4, HLS"
        timestamptz watched_at
    }
```
