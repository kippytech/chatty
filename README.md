# Chatty

<div align="center">

# 💬 Chatty

**A modern full-stack real-time chat application built with React, TypeScript, Express, MongoDB, Redis, and Socket.IO.**

Real-time messaging • Online Presence • Typing Indicators • Infinite Scrolling • Transactions • Docker

---

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-black?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-8-DC382D?logo=redis&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-black?logo=socket.io)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-v5-FF4154?logo=reactquery&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-State_Management-brown)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-38BDF8?logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

</div>

---

## Overview

Chatty is a modern real-time messaging application designed to explore the architectural challenges involved in building production-style communication systems.

Rather than focusing only on sending and receiving messages, the project emphasizes the engineering decisions behind features such as presence detection, typing indicators, unread message tracking, cursor-based pagination, optimistic UI updates, and real-time synchronization across multiple browser sessions.

Although intentionally compact in scope, Chatty adopts many of the architectural patterns used by larger messaging platforms, including:

- Socket-first real-time communication
- MongoDB transactions for consistency
- Redis-backed multi-session presence tracking
- Cursor pagination for scalable message history
- Separation of client and server state
- Responsive desktop and mobile experience

The goal of the project is to demonstrate not only feature implementation, but also thoughtful system design, maintainable architecture, and modern full-stack engineering practices.

---

# Screenshots

> Place the screenshots inside:

```text
screenshots/
```

Example structure:

```text
screenshots/
├── login.jpeg
├── register.jpeg
├── sidebar.jpeg
├── chat.jpeg
├── typing.jpeg
├── mobile.jpeg
└── add-friend.jpeg
```

### Authentication

![Login](./screenshots/login.jpeg)

![Register](./screenshots/register.jpeg)

---

### Sidebar

![Sidebar](./screenshots/sidebar.jpeg)

---

### Chat Window

![Chat](./screenshots/chat.jpeg)

---

### Typing Indicator

![Typing](./screenshots/typing.jpeg)

---

### Mobile Layout

![Mobile](./screenshots/mobile.jpeg)

---

### Add Friend

![Friend Request](./screenshots/add-friend.jpeg)

---

# Features

## Authentication

- JWT authentication using HttpOnly cookies
- Persistent login sessions
- Protected routes
- Socket authentication middleware

---

## Real-Time Messaging

- Instant message delivery using Socket.IO
- Infinite scrolling conversation history
- Cursor-based pagination
- Automatic unread message tracking
- Read receipts (conversation level)
- Message ordering
- Automatic scrolling for new messages

---

## Presence

- Live online/offline status
- Redis-backed multi-session tracking
- Multiple browser tabs supported
- Presence updates broadcast in real time

---

## User Experience

- Typing indicators
- Conversation search
- Responsive mobile layout
- Desktop-friendly interface
- Toast notifications
- Message notification sound
- Optimistic UI updates where appropriate

---

## Database

- MongoDB transactions
- Replica Set support
- Unique conversation constraints
- Indexed conversations
- Atomic unread count updates

---

## Developer Experience

- TypeScript frontend
- Modular backend architecture
- Docker Compose
- Environment-based configuration
- Modern React patterns
- ESLint configuration

---

# Technology Stack

## Frontend

| Technology | Purpose |
|------------|---------|
| **React 19** | Component-based UI |
| **TypeScript** | Static type safety and improved developer experience |
| **Vite** | Fast development server and optimized production builds |
| **Tailwind CSS** | Utility-first styling |
| **TanStack Query** | Server state management, caching, and infinite queries |
| **Zustand** | Lightweight global client state |
| **React Context** | Feature-level shared state for conversations and sockets |
| **React Hook Form** | Performant form management |
| **Zod** | Runtime validation and type-safe schemas |
| **Socket.IO Client** | Real-time bidirectional communication |
| **Sonner** | Toast notifications |

---

## Backend

| Technology | Purpose |
|------------|---------|
| **Node.js** | JavaScript runtime |
| **Express** | REST API and middleware |
| **Socket.IO** | Real-time messaging layer |
| **MongoDB** | Primary database |
| **Mongoose** | ODM for MongoDB |
| **Redis** | Presence tracking across multiple sessions |
| **JWT** | Authentication |
| **bcrypt** | Password hashing |

---

## Infrastructure

| Technology | Purpose |
|------------|---------|
| **Docker Compose** | Local development services |
| **MongoDB Replica Set** | Required for transactions |
| **Redis** | Fast in-memory presence store |

---

# Engineering Highlights

Unlike many small chat applications that rely primarily on REST APIs, Chatty adopts a **socket-first architecture** for all interactive features.

Authentication is handled through traditional HTTP requests, while features that require real-time interaction—including messaging, typing indicators, friend requests, unread count synchronization, and presence updates—are handled entirely through Socket.IO.

This separation keeps authentication stateless while allowing user interactions to propagate immediately without polling.

---

## Socket-First Design

Once authenticated, the application communicates almost exclusively through persistent WebSocket connections.

Examples include:

- Sending messages
- Friend requests
- Typing indicators
- Conversation updates
- Presence updates
- Read status synchronization

Only authentication uses HTTP endpoints.

This significantly reduces unnecessary request-response cycles and enables immediate synchronization between connected users.

---

## Redis Multi-Session Presence

Online presence is backed by Redis rather than in-memory variables.

Instead of storing a single socket ID for each user, Chatty stores every active socket inside a Redis Set:

```text
user:<userId>:sessions
```

Each browser tab or device contributes its own socket ID.

When a connection closes:

1. The socket ID is removed.
2. Redis checks whether any sessions remain.
3. The user is considered offline only when the final session disconnects.

This approach correctly supports:

- Multiple browser tabs
- Multiple browsers
- Multiple devices
- Accurate online/offline notifications

without maintaining custom session tracking logic inside the application server.

---

## MongoDB Transactions

Creating a friendship involves multiple database writes that must either all succeed or all fail together.

MongoDB transactions guarantee consistency when creating:

- Friendships
- Conversations
- Initial conversation state

If any operation fails, the transaction is rolled back automatically, preventing partially created relationships.

Because MongoDB transactions require replica sets, the project runs MongoDB as a single-node replica set during local development.

---

## Cursor-Based Pagination

Messages are loaded using cursor pagination rather than offset pagination.

Benefits include:

- Stable pagination
- Better scalability
- No skipped or duplicated records
- Efficient infinite scrolling

Older messages are fetched only when needed, reducing initial loading time while allowing conversations to scale efficiently.

---

## Server State vs Client State

The project intentionally separates server-owned state from client-owned state.

### Server State

Managed primarily through **TanStack Query**.

Examples include:

- Authentication bootstrap
- Messages
- Conversations fetched from the backend

---

### Client State

Managed using **React Context** and **Zustand**.

Examples include:

- Selected conversation
- Search term
- Authenticated user
- UI state

This separation keeps asynchronous server synchronization independent from local interface state.

---

# High-Level Architecture

```mermaid
flowchart LR

subgraph Frontend
UI[React UI]
RQ[TanStack Query]
CTX[React Context]
ZS[Zustand]
SOCKET[Socket.IO Client]
end

subgraph Backend
EXP[Express]
SIO[Socket.IO]
AUTH[JWT Middleware]
end

subgraph Data
MDB[(MongoDB)]
REDIS[(Redis)]
end

UI --> RQ
UI --> CTX
UI --> ZS
SOCKET <--> SIO
RQ <--> EXP

EXP --> AUTH
AUTH --> MDB

SIO --> MDB
SIO --> REDIS
```

---

# Request Flow

```mermaid
sequenceDiagram

participant User
participant Frontend
participant Backend
participant MongoDB

User->>Frontend: Login
Frontend->>Backend: POST /auth/login
Backend->>MongoDB: Verify credentials
MongoDB-->>Backend: User
Backend-->>Frontend: HttpOnly JWT Cookie

User->>Frontend: Open Chat

Frontend->>Backend: Socket.IO Connection

Backend-->>Frontend: Authenticated Socket
```

---

# Message Flow

```mermaid
sequenceDiagram

participant Sender
participant Socket Server
participant MongoDB
participant Receiver

Sender->>Socket Server: conversation:send-message

Socket Server->>MongoDB: Transaction

MongoDB-->>Socket Server: Commit

Socket Server-->>Sender: Update Conversation

Socket Server-->>Receiver: conversation:new-message

Socket Server-->>Receiver: Update unread counts
```

---

# Presence Flow

```mermaid
sequenceDiagram

participant User
participant Socket.IO
participant Redis
participant Friends

User->>Socket.IO: Connect

Socket.IO->>Redis: Add Session

Redis-->>Socket.IO: Session Count

Socket.IO-->>Friends: Online

User->>Socket.IO: Disconnect

Socket.IO->>Redis: Remove Session

Socket.IO->>Redis: Remaining Sessions?

alt Remaining Sessions > 0

Socket.IO-->>Socket.IO: User still online

else No Sessions Remaining

Socket.IO-->>Friends: Offline

end
```

---

# Project Structure

The project is organized into two independent applications:

- **frontend/** — React + TypeScript client
- **backend/** — Express, Socket.IO, MongoDB and Redis

```text
chatty/
├── README.md
│
├── backend/
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── conversationController.js
│   │   └── messageController.js
│   │
│   ├── middlewares/
│   │   └── authMiddleware.js
│   │
│   ├── models/
│   │   ├── Conversation.js
│   │   ├── Friendship.js
│   │   ├── Message.js
│   │   └── User.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── conversationRoutes.js
│   │   └── messageRoutes.js
│   │
│   ├── services/
│   │   └── RedisService.js
│   │
│   ├── socket/
│   │   ├── helpers.js
│   │   ├── socketAuthMiddleware.js
│   │   └── socketConversation.js
│   │
│   ├── utils/
│   │   ├── db.js
│   │   ├── generateUniqueConnectCode.js
│   │   └── seedData.js
│   │
│   ├── server.js
│   ├── socket.js
│   ├── docker-compose.yml
│   ├── package.json
│   └── .env
│
└── frontend/
    ├── public/
    │   └── pop.mp3
    │
    ├── src/
    │   ├── components/
    │   ├── contexts/
    │   ├── hooks/
    │   ├── pages/
    │   ├── services/
    │   ├── stores/
    │   ├── utils/
    │   ├── App.tsx
    │   └── main.tsx
    │
    ├── package.json
    └── .env
```

---

# Getting Started

## Prerequisites

- Node.js 24+
- Docker
- Docker Compose
- Git

---

## Clone the Repository

```bash
git clone https://github.com/kippytech/chatty.git

cd chatty
```

---

# Backend Setup

Navigate to the backend directory.

```bash
cd backend
```

Install dependencies.

```bash
npm install
```

Start MongoDB and Redis.

```bash
docker compose up -d
```

This starts:

- MongoDB
- Redis

---

## Initialize the MongoDB Replica Set

MongoDB transactions require a replica set, even during local development.

Connect to the MongoDB container and initialize it once:

```javascript
rs.initiate({
    _id: "rs0",
    members: [
        {
            _id: 0,
            host: "<your-mongodb-host>:27017"
        }
    ]
})
```

Verify the replica set:

```javascript
rs.status()
```

---

## Backend Environment Variables

Create a `.env` file inside `backend/`.

```env
PORT=4000

CLIENT_URL=http://localhost:5173

JWT_SECRET=your_secret

MONGO_URI=mongodb://localhost:27017/chatty?replicaSet=rs0

REDIS_URI=redis://localhost:6379
```

---

Start the backend.

```bash
npm run dev
```

---

# Frontend Setup

Open a second terminal.

```bash
cd frontend
```

Install dependencies.

```bash
npm install
```

Create a `.env` file.

```env
VITE_API_URL=http://localhost:4000
```

Start Vite.

```bash
npm run dev
```

The application will be available at:

```text
http://localhost:5173
```

---

# Current Feature Status

| Feature | Status |
|---------|:------:|
| Authentication | ✅ |
| JWT HttpOnly Cookies | ✅ |
| Socket Authentication | ✅ |
| Friend Requests | ✅ |
| Real-Time Messaging | ✅ |
| Infinite Scroll | ✅ |
| Cursor Pagination | ✅ |
| Typing Indicators | ✅ |
| Presence Detection | ✅ |
| Unread Counts | ✅ |
| Conversation Search | ✅ |
| Redis Presence Tracking | ✅ |
| MongoDB Transactions | ✅ |
| Responsive UI | ✅ |
| File Uploads | 🚧 |
| Message Editing | 🚧 |
| Message Deletion | 🚧 |
| User Blocking | 🚧 |
| Group Chats | 🚧 |

---

# Design Decisions

Several architectural decisions were made deliberately throughout the project.

### Socket-First Communication

Interactive features communicate through Socket.IO rather than HTTP to minimize latency and eliminate unnecessary polling.

Authentication remains HTTP-based because it naturally fits the request-response model and simplifies cookie management.

---

### Redis for Presence Tracking

Presence information is stored outside the application process.

Using Redis enables accurate online status across multiple browser tabs and multiple devices without relying on in-memory state.

---

### MongoDB Transactions

Creating friendships and conversations involves multiple writes that should succeed or fail together.

Transactions guarantee database consistency while keeping controller logic straightforward.

---

### Cursor Pagination

Cursor pagination scales significantly better than offset pagination for chat history because records can be inserted without affecting previously loaded pages.

---

### Layered Backend Architecture

Business logic is separated into:

- Routes
- Controllers
- Socket handlers
- Services
- Models

This separation keeps HTTP endpoints, socket events, persistence, and business rules isolated from one another.

---

# Areas for Future Improvement

The project intentionally keeps the implementation approachable while leaving room for architectural refinement.

Potential improvements include:

- Make React Query the single source of truth for conversation server state instead of partially mirroring it in React Context.
- Make the authentication middleware fully stateless by trusting verified JWT claims where appropriate, avoiding an additional database lookup on every authenticated request when application requirements allow.
- Introduce optimistic mutations for more user interactions.
- Add automated testing (unit, integration, and end-to-end).
- Implement file and image uploads.
- Support group conversations.
- Add message editing and deletion.
- Introduce user blocking and privacy settings.
- Add deployment configuration for production environments.

---

# License

This project is licensed under the MIT License.

