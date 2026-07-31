# Real-Time Messaging Platform

An enterprise-grade, production-ready, highly secure, and visually stunning Real-Time Messaging Platform inspired by WhatsApp, Telegram, Discord, Slack, and Signal.

Featuring premium glassmorphism designs, multi-device sessions tracking, real-time message states, emoji reactions, WebRTC voice/video calls, and deep Gemini AI integrations.

---

## 🏗️ Architecture & ER Diagram

```mermaid
erDiagram
    User ||--o{ Session : has_active
    User ||--o{ Call : hosts
    User ||--o{ Message : sends
    Chat ||--o{ Message : contains
    Chat ||--o{ User : contains_participants
    Message ||--o{ Reaction : receives
    Message ||--o{ ReadReceipt : has_status

    User {
        string id PK
        string email
        string username
        string displayName
        string passwordHash
        string onlineStatus
        string customStatus
        date lastSeen
        boolean verifiedBadge
    }

    Chat {
        string id PK
        string type
        string name
        string avatar
        string inviteCode
        number slowMode
        boolean approvalSystem
    }

    Message {
        string id PK
        string chatId FK
        string senderId FK
        string content
        string type
        boolean isE2EE
        boolean deletedForEveryone
    }

    Session {
        string id PK
        string userId FK
        string deviceId
        string deviceName
        string ipAddress
        boolean isActive
    }

    Call {
        string id PK
        string chatId FK
        string hostId FK
        string type
        string status
        date startedAt
    }
```

---

## 🗂️ Folder Structure

*   `/backend` - Node Express TypeScript server.
    *   `/src/config` - Winston loggers, Env configs.
    *   `/src/models` - Mongoose database schemas.
    *   `/src/repositories` - DB interaction layer.
    *   `/src/controllers` - Request routers.
    *   `/src/routes` - Express router mappings.
    *   `/src/services` - AI assistant wrappers & utility helpers.
    *   `/src/sockets` - Connection authentication & events broker.
    *   `/src/tests` - Integration tests runner.
*   `/frontend` - React 19 Vite TypeScript client.
    *   `/src/components` - Glassmorphic panels (Sidebar, MessageInput, ChatWindow).
    *   `/src/hooks` - Socket hooks, WebRTC client signals.
    *   `/src/store` - Zustand global state controllers.
    *   `/src/services` - Axios client configurations.
    *   `/src/pages` - Pages (Login, Register, Dashboard).

---

## ⚙️ Quick Start

### Prerequisites
*   Node.js (v18+)
*   MongoDB Instance
*   Redis Server (optional, fallback in memory)

### Setup Environment Variables
Create `.env` file under the `/backend` folder:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/chatmessanger
JWT_SECRET=premium_jwt_secret_key_12345
JWT_REFRESH_SECRET=premium_jwt_refresh_secret_key_12345
GEMINI_API_KEY=your_gemini_api_key
```

### Installation

1.  **Backend Startup**:
    ```bash
    cd backend
    npm install
    npm run dev
    ```

2.  **Frontend Startup**:
    ```bash
    cd frontend
    npm install --legacy-peer-deps
    npm run dev
    ```

3.  **Run Integration Tests**:
    ```bash
    cd backend
    npm test
    ```

---

## 🐳 Docker Deployment

To build and orchestrate all components (MongoDB, Redis, Node Backend, Nginx Frontend) in one command:

```bash
docker-compose up --build
```
Access the client dashboard at `http://localhost`.

---

## 📡 Sockets & Signaling Event Summary

| Socket Event | Direction | Payload | Description |
| :--- | :--- | :--- | :--- |
| `chat:join` | Client -> Server | `chatId` | Joins a socket room. |
| `presence:change` | Client -> Server | `'online' \| 'idle' \| ...` | Syncs active presence status. |
| `typing:start` | Client -> Server | `chatId` | Emits typing state indicator. |
| `call:initiate` | Client -> Server | `targetUserId, callType` | Triggers a phone ring notification. |
| `call:signal` | Client -> Server | `targetUserId, signal` | Relays WebRTC ICEs and SDPs. |
| `message:send` | Client -> Server | `chatId, message` | Relays real-time message payload. |
