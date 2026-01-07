import React, { useState } from 'react';
import { usePoll } from '../context/PollContext';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { PollStatus } from '../types';

export const StudentApp: React.FC = () => {
  const { currentPoll, timeLeft, setStudentName, currentUser, submitVote, hasVoted, connectedStudents } = usePoll();
  const [nameInput, setNameInput] = useState('');

  // 1. KICKED STATE
  // Check if I am in the kicked list
  const amIKicked = connectedStudents.find(s => s.id === currentUser.id)?.isKicked;

  if (amIKicked) {
      return (
        <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
            <Badge text="Intervue Poll" />
            <h1 className="text-3xl font-normal mt-6 mb-2">You've been <span className="font-bold">Kicked out !</span></h1>
            <p className="text-gray-500 max-w-md">
                Looks like the teacher has removed you from the poll system. Please Try again sometime.
            </p>
        </div>
      );
  }

  // 2. ONBOARDING STATE
  if (!currentUser.name) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-lg text-center">
          <Badge text="Intervue Poll" />
          <h1 className="text-3xl font-bold mt-6 mb-2">Let's <span className="font-extrabold">Get Started</span></h1>
          <p className="text-gray-500 mb-10 text-sm">
            If you're a student, you'll be able to <span className="font-bold text-black">submit your answers</span>, participate in live polls, and see how your responses compare with your classmates
          </p>

          <div className="text-left bg-white p-2">
             <Input 
                label="Enter your Name" 
                placeholder="Rahul Bajaj" 
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="bg-gray-100"
             />
          </div>

          <div className="mt-8">
            <Button 
                fullWidth 
                onClick={() => setStudentName(nameInput)}
                disabled={!nameInput.trim()}
            >
                Continue
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 3. WAITING STATE (No active poll)
  if (!currentPoll || currentPoll.status === PollStatus.IDLE) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center relative">
         <Badge text="Intervue Poll" />
         
         <div className="mt-12 mb-8 relative">
            {/* Simple CSS Loader mimicking the purple circle */}
            <div className="w-16 h-16 border-4 border-[#7765DA] border-t-transparent rounded-full animate-spin mx-auto"></div>
         </div>

         <h2 className="text-xl font-bold text-gray-900">Wait for the teacher to ask questions..</h2>

         {/* Chat Icon (Static for visual fidelity) */}
         <div className="fixed bottom-8 right-8 bg-[#5767D0] p-3 rounded-full text-white shadow-lg">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
             </svg>
         </div>
      </div>
    );
  }

  // 4. VOTING / RESULTS STATE
  return (
    <div className="min-h-screen bg-white p-6 flex flex-col items-center justify-center relative">
        <div className="w-full max-w-3xl">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Question 1</h2>
                {currentPoll.status === PollStatus.ACTIVE && (
                    <div className="flex items-center text-red-500 font-bold bg-red-50 px-3 py-1 rounded-full">
                        <span className="mr-1">⏱</span>
                        {Math.floor(timeLeft / 60).toString().padStart(2, '0')}:{(timeLeft % 60).toString().padStart(2, '0')}
                    </div>
                )}
            </div>

            <div className="bg-[#666666] text-white p-4 rounded-t-lg font-medium text-lg">
                {currentPoll.question}
            </div>

            <div className="bg-white border border-t-0 rounded-b-lg p-6 space-y-4 shadow-sm">
                {currentPoll.options.map((opt, idx) => {
                    // Logic: Show inputs if active and not voted. Show bars if ended or voted.
                    const showResults = hasVoted || currentPoll.status === PollStatus.ENDED;
                    
                    if (showResults) {
                         const votes = currentPoll.votes[opt.id] || 0;
                         const total = currentPoll.totalVotes || 1; 
                         const percentage = Math.round((votes / total) * 100);
                         
                         return (
                            <div key={opt.id} className="relative w-full h-12 bg-gray-50 rounded-lg overflow-hidden border border-gray-100 flex items-center">
                                <div 
                                    className="absolute top-0 left-0 h-full bg-[#7765DA] transition-all duration-500 ease-out"
                                    style={{ width: `${percentage}%` }}
                                />
                                <div className="relative z-10 flex w-full justify-between px-4 items-center">
                                    <div className="flex items-center space-x-3">
                                        <div className="bg-white text-[#7765DA] w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shadow-sm">
                                            {idx + 1}
                                        </div>
                                        <span className={`font-medium ${percentage > 50 ? 'text-white' : 'text-gray-800'}`}>{opt.text}</span>
                                    </div>
                                    <span className={`font-bold ${percentage > 90 ? 'text-white' : 'text-gray-800'}`}>{percentage}%</span>
                                </div>
                            </div>
                         );
                    } else {
                        // Voting Mode
                        return (
                            <button 
                                key={opt.id}
                                onClick={() => submitVote(opt.id)}
                                className="w-full text-left p-4 rounded-lg border hover:border-[#7765DA] hover:bg-purple-50 transition flex items-center space-x-3 group"
                            >
                                <div className="bg-[#7765DA] text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold group-hover:scale-110 transition">
                                    {idx + 1}
                                </div>
                                <span className="text-gray-800 font-medium">{opt.text}</span>
                            </button>
                        );
                    }
                })}
            </div>
            
            {hasVoted && currentPoll.status === PollStatus.ACTIVE && (
                 <div className="mt-8 flex justify-center">
                    <button className="bg-[#5767D0] text-white px-8 py-2 rounded-lg font-medium opacity-50 cursor-not-allowed">
                        Submit
                    </button>
                 </div>
            )}
        </div>
        
         <div className="fixed bottom-8 right-8 bg-[#5767D0] p-3 rounded-full text-white shadow-lg">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
             </svg>
         </div>
    </div>
  );
};
