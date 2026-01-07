import { Poll, PollStatus, Student, SocketEventPayload } from '../types';

/**
 * MOCK BACKEND SERVICE
 * 
 * In a real app, this would be a Socket.io client connecting to the Node.js server.
 * Here, we use localStorage to simulate a "Shared Server Database" so you can 
 * open two tabs (Teacher and Student) and see them interact in real-time.
 */

const STORAGE_KEY = 'INTERVUE_POLL_DB';
const USER_KEY = 'INTERVUE_USER_SESSION';

interface ServerDB {
  activePoll: Poll | null;
  history: Poll[];
  students: Student[];
  votes: Record<string, string[]>; // pollId -> [studentIds] (to prevent double voting)
}

const getDB = (): ServerDB => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return { activePoll: null, history: [], students: [], votes: {} };
  }
  return JSON.parse(stored);
};

const saveDB = (db: ServerDB) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  // Dispatch event to notify other tabs
  window.dispatchEvent(new Event('storage'));
};

// --- CLIENT SIDE HELPERS ---

export const getSessionId = () => {
  let id = sessionStorage.getItem(USER_KEY);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(USER_KEY, id);
  }
  return id;
};

// --- SIMULATED SOCKET EMITTERS ---

export const socketEmit = (event: SocketEventPayload) => {
  const db = getDB();

  switch (event.type) {
    case 'CREATE_POLL': {
      // Archive current if exists
      if (db.activePoll) {
        db.activePoll.status = PollStatus.ENDED;
        db.history.unshift(db.activePoll);
      }
      const newPoll = {
        ...event.payload,
        startedAt: Date.now(),
        status: PollStatus.ACTIVE,
        votes: event.payload.options.reduce((acc, opt) => ({ ...acc, [opt.id]: 0 }), {}),
        totalVotes: 0
      };
      db.activePoll = newPoll;
      saveDB(db);
      break;
    }

    case 'VOTE': {
      const { pollId, optionId, studentId } = event.payload;
      
      // Validation: Poll must be active
      if (!db.activePoll || db.activePoll.id !== pollId || db.activePoll.status !== PollStatus.ACTIVE) {
        console.error("Poll not active");
        return;
      }

      // Validation: Check time
      const elapsed = (Date.now() - (db.activePoll.startedAt || 0)) / 1000;
      if (elapsed > db.activePoll.duration) {
        console.error("Poll expired");
        return;
      }

      // Validation: Already voted?
      const pollVotes = db.votes[pollId] || [];
      if (pollVotes.includes(studentId)) {
        console.error("Already voted");
        return;
      }

      // Execute Vote
      db.votes[pollId] = [...pollVotes, studentId];
      db.activePoll.votes[optionId] = (db.activePoll.votes[optionId] || 0) + 1;
      db.activePoll.totalVotes += 1;
      saveDB(db);
      break;
    }

    case 'JOIN': {
      const exists = db.students.find(s => s.id === event.payload.id);
      if (!exists) {
        db.students.push(event.payload);
        saveDB(db);
      } else if (exists.name !== event.payload.name) {
        exists.name = event.payload.name; // Update name
        saveDB(db);
      }
      break;
    }

    case 'KICK': {
        const student = db.students.find(s => s.id === event.payload.studentId);
        if(student) {
            student.isKicked = true;
            saveDB(db);
        }
        break;
    }
  }
};

// --- SIMULATED SOCKET LISTENER (HOOK) ---
// This mimics socket.on() by listening to storage events
export const subscribeToUpdates = (callback: (db: ServerDB) => void) => {
  const handler = () => {
    const db = getDB();
    
    // Auto-close poll if time expired (Server logic simulation)
    if (db.activePoll && db.activePoll.status === PollStatus.ACTIVE) {
      const elapsed = (Date.now() - (db.activePoll.startedAt || 0)) / 1000;
      if (elapsed >= db.activePoll.duration) {
        db.activePoll.status = PollStatus.ENDED;
        db.history.unshift(db.activePoll);
        db.activePoll = null; // Or keep it as ended state
        saveDB(db); // This will trigger another update
        return;
      }
    }
    
    callback(db);
  };

  window.addEventListener('storage', handler);
  // Initial call
  handler();
  
  return () => window.removeEventListener('storage', handler);
};
