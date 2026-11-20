# WatchTogether – REST API Specification

**Base URL**: `/api/v1`  
All JSON requests and responses use `application/json`. Authenticated routes require the `wt_session` HTTP cookie.

---

## 1. Authentication Endpoints

### `POST /auth/register`
Creates a new user account and sets the session cookie.
- **Request Body**:
  ```json
  {
    "username": "alice",
    "email": "alice@example.com",
    "password": "Password123!",
    "confirmPassword": "Password123!"
  }
  ```
- **Response `201 Created`**:
  ```json
  {
    "success": true,
    "data": {
      "id": "uuid",
      "username": "alice",
      "email": "alice@example.com",
      "avatarUrl": null,
      "createdAt": "2026-11-20T18:00:00.000Z"
    }
  }
  ```

### `POST /auth/login`
Authenticates existing credentials and sets the session cookie.
- **Request Body**:
  ```json
  {
    "email": "alice@example.com",
    "password": "Password123!"
  }
  ```
- **Response `200 OK`**: User profile object.

### `POST /auth/logout`
Invalidates the current session in database and clears the cookie.
- **Response `200 OK`**: `{ "success": true }`

### `GET /auth/me`
Retrieves currently authenticated user profile.
- **Response `200 OK`**: User profile object.

---

## 2. Room Endpoints

### `POST /rooms`
Creates a new watch room.
- **Request Body**:
  ```json
  {
    "name": "Friday Movie Night",
    "isPrivate": false,
    "maxParticipants": 15
  }
  ```
- **Response `201 Created`**: Room object with `inviteCode` and `slug`.

### `GET /rooms`
Lists active public rooms or user's joined rooms.

### `GET /rooms/:roomId`
Returns room metadata, active video, and member list.

### `POST /rooms/join`
Joins a room by invite code.
- **Request Body**: `{ "inviteCode": "A1B2C3D4" }`

### `DELETE /rooms/:roomId/members/me`
Leaves the specified room.

### `PATCH /rooms/:roomId`
Updates room settings (Owner / Admin only).

### `DELETE /rooms/:roomId`
Deletes the room (Owner only).

### `POST /rooms/:roomId/transfer-owner`
Transfers room ownership to another participant.

---

## 3. Video Endpoints

### `POST /rooms/:roomId/videos`
Adds a video URL (YouTube, MP4, HLS) to room library.

### `GET /rooms/:roomId/videos`
Lists queued videos for room.

### `POST /rooms/:roomId/videos/:videoId/select`
Sets the active playing video for the room.

---

## 4. Chat Endpoints

### `GET /rooms/:roomId/messages?page=1&perPage=50`
Paginated chat history for room members.
