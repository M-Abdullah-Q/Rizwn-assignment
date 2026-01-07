export enum PollStatus {
  IDLE = 'IDLE',
  ACTIVE = 'ACTIVE',
  ENDED = 'ENDED',
}

export interface Option {
  id: string;
  text: string;
  isCorrect?: boolean;
}

export interface Poll {
  id: string;
  question: string;
  options: Option[];
  duration: number; // in seconds
  startedAt: number | null; // Timestamp
  status: PollStatus;
  votes: Record<string, number>; // optionId -> count
  totalVotes: number;
}

export interface Student {
  id: string;
  name: string;
  isKicked: boolean;
}

export interface PollState {
  currentPoll: Poll | null;
  history: Poll[];
  connectedStudents: Student[];
  currentUser: {
    role: 'TEACHER' | 'STUDENT' | null;
    id: string;
    name: string;
  };
  hasVoted: boolean;
}

// Mimicking Socket Events for our Local Simulation
export type SocketEventPayload = 
  | { type: 'CREATE_POLL'; payload: Poll }
  | { type: 'VOTE'; payload: { pollId: string; optionId: string; studentId: string } }
  | { type: 'JOIN'; payload: Student }
  | { type: 'KICK'; payload: { studentId: string } }
  | { type: 'SYNC_REQ'; payload: null };
