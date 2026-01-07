# Backend Specification: Resilient Live Polling System

This document outlines the architecture, API endpoints, and socket events required to build the backend for the Intervue Polling System.

## 1. Core Architecture Principles

*   **Source of Truth:** The Backend is the absolute source of truth for poll state, timer calculation, and vote counts.
*   **Stateless logic:** Socket listeners and Routes should delegate logic to a `PollService`.
*   **Resilience:** The system must handle client disconnects and refreshes without losing state.
*   **Identity:** Students are identified by a generated UUID stored in `sessionStorage` (sent as `x-student-id` header or handshake auth).

## 2. Data Models (Schema)

### Poll
```typescript
interface Poll {
  id: string;
  question: string;
  options: {
    id: string;
    text: string;
    voteCount: number; // Computed field or separate relation
  }[];
  correctOptionId?: string; // Optional
  status: 'WAITING' | 'ACTIVE' | 'ENDED';
  startedAt: number | null; // Unix timestamp
  duration: number; // in seconds
  createdAt: number;
}
```

### Student
```typescript
interface Student {
  id: string; // UUID
  name: string;
  isKicked: boolean;
  socketId: string; // For direct messaging (kicking)
}
```

### Vote
```typescript
interface Vote {
  pollId: string;
  studentId: string;
  optionId: string;
  timestamp: number;
}
```

## 3. REST API Endpoints

### State Recovery
**GET** `/api/poll/current`
*   **Purpose:** Called on page load/refresh.
*   **Headers:** `x-student-id` (optional)
*   **Response:**
    ```json
    {
      "poll": { ... }, // The full poll object
      "serverTime": 1715000000000, // Current server time for sync
      "hasVoted": boolean, // If studentId provided
      "student": { ... } // If known
    }
    ```

### Teacher Actions
**GET** `/api/poll/history`
*   **Purpose:** List previous polls.

**POST** `/api/poll/kick`
*   **Body:** `{ studentId: string }`
*   **Action:** Marks student as kicked, emits `STUDENT_KICKED` to specific socket.

## 4. Socket.io Events

### Namespace: `/`

#### Client -> Server
| Event | Payload | Description |
| :--- | :--- | :--- |
| `JOIN_SESSION` | `{ name: string, studentId: string }` | Student entering name. |
| `CREATE_POLL` | `{ question: string, options: [], duration: number }` | Teacher creates poll. |
| `SUBMIT_VOTE` | `{ pollId: string, optionId: string }` | Student voting. |
| `END_POLL` | `{ pollId: string }` | Teacher manually ends poll (optional). |

#### Server -> Client
| Event | Payload | Description |
| :--- | :--- | :--- |
| `POLL_CREATED` | `Poll` object | Triggers "Get Ready" or immediate start. |
| `POLL_UPDATE` | `{ results: { [optId]: number }, totalVotes: number }` | Real-time vote updates. |
| `TIMER_SYNC` | `{ remainingSeconds: number }` | Periodic sync (every 5s) to correct drift. |
| `POLL_ENDED` | `{ finalResults: ... }` | Timer expired or teacher ended. |
| `STUDENT_KICKED` | `{ reason: string }` | Sent to specific socket to trigger "Kicked" screen. |
| `ERROR` | `{ message: string }` | Generic error handling. |

## 5. Critical Logic: Timer & Voting

### Timer Calculation
The server **must not** rely on `setInterval` alone for logic.
```typescript
const remaining = poll.duration - ((Date.now() - poll.startedAt) / 1000);
if (remaining <= 0) {
  // Poll Ended
}
```

### Race Condition Prevention (Voting)
1.  Check `poll.status === 'ACTIVE'`.
2.  Check `now < poll.startedAt + poll.duration`.
3.  Check if `Vote` exists where `pollId` + `studentId` matches.
4.  **Transaction:** Insert Vote -> Increment Option Count.
