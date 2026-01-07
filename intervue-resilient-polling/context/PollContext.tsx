import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Poll, PollState, Student, PollStatus } from '../types';
import { getSessionId, subscribeToUpdates, socketEmit } from '../services/mockSocket';

interface PollContextType extends PollState {
  setRole: (role: 'TEACHER' | 'STUDENT') => void;
  setStudentName: (name: string) => void;
  createPoll: (question: string, options: string[], duration: number, correctIndex: number | null) => void;
  submitVote: (optionId: string) => void;
  kickStudent: (studentId: string) => void;
  timeLeft: number;
}

const PollContext = createContext<PollContextType | undefined>(undefined);

export const PollProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PollState>({
    currentPoll: null,
    history: [],
    connectedStudents: [],
    currentUser: { role: null, id: getSessionId(), name: '' },
    hasVoted: false,
  });

  const [timeLeft, setTimeLeft] = useState(0);

  // 1. Subscribe to "Server" updates
  useEffect(() => {
    const unsubscribe = subscribeToUpdates((db) => {
      setState((prev) => {
        // Check if I was kicked
        const myStudentProfile = db.students.find(s => s.id === prev.currentUser.id);
        if (myStudentProfile?.isKicked) {
           // We could redirect here, but we handle it in UI
        }

        // Check if I have voted in the current poll
        let voted = false;
        if (db.activePoll && db.votes[db.activePoll.id]) {
            voted = db.votes[db.activePoll.id].includes(prev.currentUser.id);
        }

        return {
          ...prev,
          currentPoll: db.activePoll,
          history: db.history,
          connectedStudents: db.students,
          hasVoted: voted
        };
      });
    });

    return unsubscribe;
  }, []);

  // 2. Timer Logic (Syncs with server `startedAt`)
  useEffect(() => {
    if (!state.currentPoll || state.currentPoll.status !== PollStatus.ACTIVE || !state.currentPoll.startedAt) {
      setTimeLeft(0);
      return;
    }

    const interval = setInterval(() => {
      if(!state.currentPoll?.startedAt) return;
      
      const now = Date.now();
      const elapsedSec = (now - state.currentPoll.startedAt) / 1000;
      const remaining = Math.max(0, Math.ceil(state.currentPoll.duration - elapsedSec));
      
      setTimeLeft(remaining);

      // Optimistic local closure if timer hits 0 (Server will confirm eventually)
      if (remaining === 0) {
         // We don't change state here, we wait for server to say ENDED
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [state.currentPoll]);

  // Actions
  const setRole = (role: 'TEACHER' | 'STUDENT') => {
    setState(prev => ({ ...prev, currentUser: { ...prev.currentUser, role } }));
  };

  const setStudentName = (name: string) => {
    setState(prev => ({ ...prev, currentUser: { ...prev.currentUser, name } }));
    socketEmit({ 
      type: 'JOIN', 
      payload: { id: state.currentUser.id, name, isKicked: false } 
    });
  };

  const createPoll = (question: string, options: string[], duration: number, correctIndex: number | null) => {
    const newPoll: Poll = {
      id: crypto.randomUUID(),
      question,
      options: options.map((text, idx) => ({ 
        id: crypto.randomUUID(), 
        text, 
        isCorrect: idx === correctIndex 
      })),
      duration,
      startedAt: null, // Server sets this
      status: PollStatus.IDLE,
      votes: {},
      totalVotes: 0
    };
    
    socketEmit({ type: 'CREATE_POLL', payload: newPoll });
  };

  const submitVote = (optionId: string) => {
    if (!state.currentPoll) return;
    // Optimistic check
    if (state.hasVoted) return;

    socketEmit({
      type: 'VOTE',
      payload: { 
        pollId: state.currentPoll.id, 
        optionId, 
        studentId: state.currentUser.id 
      }
    });
  };

  const kickStudent = (studentId: string) => {
      socketEmit({ type: 'KICK', payload: { studentId }});
  }

  return (
    <PollContext.Provider value={{ ...state, timeLeft, setRole, setStudentName, createPoll, submitVote, kickStudent }}>
      {children}
    </PollContext.Provider>
  );
};

export const usePoll = () => {
  const context = useContext(PollContext);
  if (!context) throw new Error("usePoll must be used within PollProvider");
  return context;
};