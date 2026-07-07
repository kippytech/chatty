# System Architecture

## Introduction

Chatty is designed as a real-time messaging application where responsiveness, consistency, and maintainability take priority over minimizing the number of technologies used.

Instead of routing every interaction through traditional HTTP request-response cycles, Chatty adopts a **socket-first architecture** for user interactions. Once authenticated, the client maintains a persistent Socket.IO connection through which nearly all interactive features are communicated.

This architecture enables instant message delivery, real-time typing indicators, presence updates, unread count synchronization, and friend requests without relying on polling or repeated API requests.

Authentication remains HTTP-based because it naturally aligns with cookie-based session establishment and browser security mechanisms.

---

# High-Level System Overview

```mermaid
flowchart LR

subgraph Frontend

UI[React Components]

CTX[React Context]

ZS[Zustand]

RQ[TanStack Query]

SC[Socket.IO Client]

end

subgraph Backend

EXP[Express]

AUTH[Authentication Middleware]

SOCKET[Socket.IO]

SERVICES[Business Logic]

end

subgraph Data

MDB[(MongoDB)]

REDIS[(Redis)]

end

UI --> CTX
UI --> ZS
UI --> RQ

RQ <--> EXP

SC <--> SOCKET

EXP --> AUTH

AUTH --> SERVICES

SOCKET --> SERVICES

SERVICES --> MDB

SERVICES --> REDIS
```

---

# Why This Architecture?

The application separates responsibilities into distinct layers.

| Layer | Responsibility |
|--------|----------------|
| React Components | User interface |
| TanStack Query | Server state |
| Context | Shared feature state |
| Zustand | Lightweight global UI state |
| Express | Authentication and HTTP endpoints |
| Socket.IO | Real-time communication |
| MongoDB | Persistent application data |
| Redis | Presence tracking |

Each layer owns a single responsibility, making the system easier to understand, maintain, and extend.

---

# Architectural Principles

The project follows several guiding principles throughout its implementation.

## 1. Separate Server State from Client State

Information owned by the backend should not be treated the same way as temporary UI state.

Examples of **server state** include:

- conversations
- messages
- authentication bootstrap

Examples of **client state** include:

- selected conversation
- search input
- modal visibility

Keeping these responsibilities separate reduces unnecessary re-renders while making state ownership easier to reason about.

---

## 2. Prefer Real-Time Communication

Features that naturally benefit from immediate synchronization use Socket.IO instead of HTTP.

Examples include:

- sending messages
- friend requests
- typing indicators
- unread count updates
- online presence

Authentication remains REST-based because it establishes the initial authenticated session using HttpOnly cookies.

---

## 3. Explicit Business Logic

Business rules are intentionally implemented within services and socket handlers rather than hidden inside database model hooks.

This makes important operations—such as transactions, conversation creation, and friendship creation—visible where they occur, improving readability and making application behavior easier to follow.

---

## 4. Data Consistency Before Convenience

Operations that modify multiple collections execute inside MongoDB transactions whenever consistency is required.

This prevents partially completed operations from leaving the database in an inconsistent state.

---

# Backend Architecture

```mermaid
flowchart TD

Client

Routes

Controllers

SocketHandlers

Services

MongoDB

Redis

Client --> Routes

Client --> SocketHandlers

Routes --> Controllers

Controllers --> Services

SocketHandlers --> Services

Services --> MongoDB

Services --> Redis
```

---

Unlike traditional CRUD applications where nearly every request flows through HTTP controllers, Chatty has **two independent entry points** into the backend.

### HTTP

Responsible for:

- registration
- login
- authentication
- conversation retrieval
- message pagination

### Socket.IO

Responsible for:

- friend requests
- sending messages
- typing indicators
- unread updates
- presence updates

Although these entry points differ, both eventually execute the same business rules and persistence logic.

This separation keeps the communication mechanism independent from the application logic.

---

# Frontend Architecture

```mermaid
flowchart TD

App

SocketProvider

ConversationsProvider

Sidebar

ChatWindow

TanStackQuery

Zustand

App --> SocketProvider

SocketProvider --> ConversationsProvider

ConversationsProvider --> Sidebar

ConversationsProvider --> ChatWindow

Sidebar --> Zustand

ChatWindow --> Zustand

Sidebar --> TanStackQuery

ChatWindow --> TanStackQuery
```

The frontend intentionally separates long-lived application state from transient interface state.

React Query owns asynchronous server data.

Context coordinates feature-specific state.

Zustand stores lightweight application-wide UI state without introducing unnecessary prop drilling.

This division keeps each tool focused on its strengths rather than forcing a single state management solution to solve every problem.

---

# Authentication Lifecycle

Authentication is the only feature that relies on the traditional HTTP request-response model.

Once a user successfully authenticates, all subsequent real-time interactions occur over an authenticated Socket.IO connection.

The authentication flow consists of two distinct stages:

1. User authentication over HTTP
2. Socket authentication during connection establishment

```mermaid
sequenceDiagram

participant User
participant Frontend
participant Express
participant MongoDB
participant Browser
participant SocketIO

User->>Frontend: Login

Frontend->>Express: POST /auth/login

Express->>MongoDB: Verify credentials

MongoDB-->>Express: User

Express-->>Browser: HttpOnly JWT Cookie

Frontend->>SocketIO: Establish Socket Connection

SocketIO->>SocketIO: Verify JWT

SocketIO-->>Frontend: Authenticated Socket
```

Once the socket has been authenticated, the backend associates the socket with the authenticated user before allowing any real-time events.

This avoids requiring authentication information to be attached to every socket event individually.

---

# Message Lifecycle

Messages are delivered entirely through Socket.IO.

Unlike traditional chat applications that submit messages through HTTP before broadcasting them, Chatty sends messages directly through an authenticated socket connection.

```mermaid
sequenceDiagram

participant Sender

participant SocketServer

participant MongoDB

participant Receiver

Sender->>SocketServer: conversation:send-message

SocketServer->>MongoDB: Save Message

SocketServer->>MongoDB: Update Conversation Preview

SocketServer->>MongoDB: Increment Unread Count

MongoDB-->>SocketServer: Commit

SocketServer-->>Sender: Update Conversation

SocketServer-->>Receiver: conversation:new-message

SocketServer-->>Receiver: Update Conversation Preview

SocketServer-->>Receiver: Update Unread Count
```

The sender does not wait for an HTTP response.

Instead, both participants receive synchronized conversation updates immediately after the database transaction completes.

This guarantees that:

- conversation previews remain synchronized
- unread counts stay consistent
- both users observe the same conversation ordering

---

# Friend Request Lifecycle

Friend requests also execute entirely over Socket.IO.

This allows both users to receive immediate feedback without requiring polling or page refreshes.

```mermaid
sequenceDiagram

participant Sender

participant SocketServer

participant MongoDB

participant Receiver

Sender->>SocketServer: conversation:request

SocketServer->>MongoDB: Validate Connect Code

SocketServer->>MongoDB: Transaction

MongoDB-->>SocketServer: Friendship + Conversation

SocketServer-->>Sender: Success Callback

SocketServer-->>Receiver: conversation:accept
```

Using callback acknowledgements provides immediate success or failure information while preserving the real-time interaction model.

---

# Typing Indicator Flow

Typing indicators represent temporary application state.

They are intentionally **never persisted** inside MongoDB.

```mermaid
sequenceDiagram

participant UserA

participant SocketServer

participant UserB

UserA->>SocketServer: conversation:typing

SocketServer-->>UserB: conversation:typing
```

Because typing information becomes obsolete almost immediately, storing it would introduce unnecessary database writes while providing no long-term value.

Instead, typing events exist only in memory and disappear automatically after a short timeout.

---

# Presence Tracking

Presence tracking is implemented using Redis.

Each authenticated socket contributes one active session to a Redis Set.

```text
user:<userId>:sessions
```

For example:

```text
user:64af9...:sessions

├── socket_A

├── socket_B

└── socket_C
```

Each entry represents one connected browser tab or device.

When a socket disconnects:

1. Remove its socket ID from Redis.
2. Count remaining active sessions.
3. Broadcast **offline** only if no sessions remain.

```mermaid
flowchart TD

Connect

AddSession

Redis

Disconnect

RemoveSession

CheckSessions

StillOnline

BroadcastOffline

Connect --> AddSession

AddSession --> Redis

Disconnect --> RemoveSession

RemoveSession --> CheckSessions

CheckSessions -->|Sessions Remaining| StillOnline

CheckSessions -->|Zero Sessions| BroadcastOffline
```

This design avoids a common issue where closing one browser tab incorrectly marks the user as offline despite other active sessions remaining.

---

# Unread Count Synchronization

Unread counts are stored per conversation rather than computed dynamically.

When a message is sent:

1. The recipient's unread count increments.
2. Conversation previews update.
3. Socket events synchronize both participants.

When the recipient opens the conversation:

1. The unread count resets.
2. The updated value propagates immediately to every connected client.

This approach avoids repeatedly scanning large message collections to determine unread counts.

---

# Why Transactions?

Sending a message affects multiple pieces of data simultaneously.

The operation includes:

- creating a message
- updating the conversation preview
- updating unread counts

These operations should either all succeed or all fail.

Using MongoDB transactions guarantees that partial updates cannot occur.

Without transactions, failures could leave the application in inconsistent states such as:

- messages without conversation previews
- unread counts that never update
- conversation ordering becoming incorrect

Transactions eliminate these possibilities by treating the operation as a single atomic unit.

---

# Failure Handling

The application assumes that failures are inevitable and attempts to fail safely.

Examples include:

- Invalid JWTs reject socket connections before any events are processed.
- Duplicate friendships are prevented through transactions and database constraints.
- Presence information automatically recovers after reconnecting.
- Socket event listeners are properly cleaned up when components unmount.
- Infinite queries prevent duplicate messages during pagination.
- Redis failures degrade gracefully by treating presence information as unavailable rather than crashing the application.

These safeguards improve the resilience of the application while keeping failure handling localized to the components responsible for each feature.

---

# Scalability Considerations

Although Chatty is a learning project, several implementation choices were made with scalability in mind.

## Stateless HTTP

HTTP authentication uses JWTs stored in HttpOnly cookies. This removes the need for server-side session storage and allows multiple backend instances to authenticate requests consistently.

---

## Socket-Based Communication

Once authenticated, interactive features are handled through persistent Socket.IO connections.

Compared to repeatedly issuing HTTP requests, persistent connections:

- Reduce request overhead
- Lower latency
- Simplify real-time synchronization
- Eliminate polling for live updates

---

## Redis as Shared Presence Storage

Online presence is intentionally stored in Redis rather than in application memory.

This provides several benefits:

- Multiple browser tabs are supported naturally.
- Multiple devices can be connected simultaneously.
- Presence survives backend restarts when Redis remains available.
- Future horizontal scaling becomes possible because every backend instance can read and update the same Redis data.

Without Redis, each backend instance would only know about its own connected sockets, making accurate presence tracking difficult in a distributed environment.

---

## Cursor Pagination

Messages are loaded using cursor pagination instead of offsets.

For chat applications, cursor pagination provides more predictable performance because inserting new messages does not change the position of previously loaded records.

Benefits include:

- Better performance on large conversations
- Stable pagination during active chats
- No skipped or duplicated messages caused by inserts

---

# Architectural Trade-offs

Every design involves compromises. Chatty intentionally favors clarity and maintainability over implementing every possible optimization.

## React Query + Context

Conversation data is currently synchronized into React Context so that socket events can update a local mutable copy.

This keeps socket update logic straightforward, but it also means conversation state exists in two places:

- React Query cache
- ConversationsContext

A future improvement would be to let React Query become the single source of truth and update its cache directly in response to socket events.

---

## Authentication Middleware

The current authentication middleware verifies the JWT and then performs a database lookup to retrieve the authenticated user.

This keeps request handlers simple because they always receive a complete user object.

A more stateless approach could trust the verified JWT for identity and only query the database when additional user information is required.

The current implementation prioritizes simplicity and correctness over minimizing database reads.

---

## Socket Handlers

Socket event handlers currently contain orchestration logic for validating input, executing transactions, and broadcasting updates.

As the application grows, these responsibilities could be extracted into dedicated service classes to make individual handlers smaller and easier to test.

---

# Why Socket.IO?

Socket.IO was chosen over the native WebSocket API because it provides several features that are especially valuable for chat applications.

These include:

- Automatic reconnection
- Event-based communication
- Acknowledgement callbacks
- Rooms
- Broadcasting
- Transport fallback
- Middleware support

These abstractions significantly reduce the amount of networking code required while keeping the implementation expressive and maintainable.

---

# Why MongoDB?

MongoDB fits the data model used by Chatty.

The application primarily stores:

- users
- conversations
- friendships
- messages

These entities naturally map to document collections.

MongoDB also provides:

- flexible schemas
- transactions
- indexing
- efficient pagination using ObjectIds

Using a single database simplifies development while still supporting the consistency guarantees required by the application.

---

# Why Redis?

Redis serves a single responsibility within Chatty: **presence tracking**.

It is intentionally not used as a general-purpose cache.

Using Redis Sets allows the application to efficiently manage multiple active sessions per user while supporting constant-time operations for:

- adding sessions
- removing sessions
- counting active sessions

This design keeps presence management independent of the application server and avoids custom in-memory bookkeeping.

---

# Current Limitations

The current implementation intentionally focuses on core messaging functionality.

Some capabilities have not yet been implemented, including:

- File and image uploads
- Group conversations
- Message editing
- Message deletion
- User blocking
- Push notifications
- End-to-end encryption
- Automated test suites
- Production deployment configuration

These features were deferred to keep the project focused on demonstrating the fundamentals of real-time communication and state synchronization.

---

# Lessons Learned

Building Chatty provided practical experience with several concepts that extend beyond basic CRUD applications.

Key areas explored include:

- Designing socket-first application workflows
- Coordinating MongoDB transactions
- Managing multi-session presence with Redis
- Balancing server state and client state
- Implementing infinite scrolling with cursor pagination
- Synchronizing UI across multiple connected clients
- Structuring a maintainable real-time application

The project also highlighted that seemingly simple features—such as online presence or unread counts—often require careful coordination between the client, server, database, and real-time communication layer to remain consistent.

---

# Future Roadmap

Potential future improvements include:

- Refactor conversation state to rely entirely on TanStack Query.
- Introduce optimistic updates for additional socket interactions.
- Add comprehensive automated testing.
- Support file and media uploads.
- Implement group chats.
- Add message editing and deletion.
- Introduce user blocking and privacy controls.
- Deploy using a production-ready infrastructure with HTTPS, reverse proxy, and horizontal scaling support.

---

# Conclusion

Chatty demonstrates how modern frontend and backend technologies can be combined to build a responsive real-time messaging application while maintaining a clean architectural separation of concerns.

Rather than emphasizing feature count alone, the project focuses on the engineering decisions required to keep distributed state synchronized, maintain database consistency, and provide a responsive user experience across multiple connected clients.