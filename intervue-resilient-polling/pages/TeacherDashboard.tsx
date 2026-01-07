import React, { useState } from 'react';
import { usePoll } from '../context/PollContext';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { PollStatus } from '../types';

export const TeacherDashboard: React.FC = () => {
  const { currentPoll, createPoll, timeLeft, history, kickStudent, connectedStudents } = usePoll();
  const [question, setQuestion] = useState('Rahul Bajaj');
  const [options, setOptions] = useState(['Rahul Bajaj', 'Rahul Bajaj']);
  const [duration, setDuration] = useState(60);
  const [correctOptionIndex, setCorrectOptionIndex] = useState<number | null>(null);
  const [viewHistory, setViewHistory] = useState(false);
  const [showKickMenu, setShowKickMenu] = useState(false);

  // --- RENDER ---

  if (viewHistory && history.length > 0) {
      // Need to reset state to show create form again
      return (
        <div className="p-8 max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold mb-6">Poll History</h2>
             {history.map(poll => (
                 <div key={poll.id} className="mb-4 border p-4 rounded bg-white">
                     <div className="font-bold text-lg">{poll.question}</div>
                     <div className="text-sm text-gray-500">Total Votes: {poll.totalVotes}</div>
                 </div>
             ))}
             <Button onClick={() => {
                 setViewHistory(false);
             }}>Create New Poll</Button>
        </div>
      )
  }

  const showCreateForm = (!currentPoll || (currentPoll.status === PollStatus.ENDED && !viewHistory)) && createPoll;

  return (
    <div className="min-h-screen bg-white p-6 md:p-12">
      {/* CREATE POLL FORM */}
      {showCreateForm && (
        <div className="w-full max-w-3xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Let's <span className="font-extrabold">Get Started</span></h1>
            <Badge text="Intervue Poll" />
          </div>
          <p className="text-gray-500 mb-8">
            You'll have the ability to create and manage polls, ask questions, and monitor your students' responses in real-time.
          </p>

          <div className="flex justify-between items-end mb-2">
            <label className="text-sm font-bold text-gray-800">Enter your question</label>
            <select 
              className="bg-gray-100 text-sm font-medium px-3 py-1 rounded"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            >
              <option value={30}>30 seconds</option>
              <option value={60}>60 seconds</option>
              <option value={120}>120 seconds</option>
            </select>
          </div>

          <div className="relative mb-8">
            <textarea 
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full bg-[#F2F2F2] text-gray-900 rounded-lg p-4 h-32 resize-none focus:outline-none focus:ring-2 focus:ring-[#7765DA]"
            />
            <span className="absolute bottom-4 right-4 text-xs text-gray-500">{question.length}/100</span>
          </div>

          <div className="grid grid-cols-12 gap-4 mb-2">
            <div className="col-span-8 text-sm font-bold">Edit Options</div>
            <div className="col-span-4 text-sm font-bold">Is it Correct?</div>
          </div>

          <div className="space-y-4 mb-6">
            {options.map((opt, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-4 items-center">
                <div className="col-span-8 flex items-center space-x-3">
                  <div className="bg-[#7765DA] text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0">
                    {idx + 1}
                  </div>
                  <input 
                    value={opt}
                    onChange={(e) => {
                        const newOpts = [...options];
                        newOpts[idx] = e.target.value;
                        setOptions(newOpts);
                    }}
                    className="w-full bg-[#F2F2F2] text-gray-900 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7765DA]"
                  />
                </div>
                <div className="col-span-4 flex items-center space-x-4">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input 
                        type="radio" 
                        name="correctOption" 
                        checked={correctOptionIndex === idx}
                        onChange={() => setCorrectOptionIndex(idx)}
                        className="accent-[#7765DA] w-4 h-4"
                    />
                    <span className="text-sm font-medium">Yes</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer opacity-50">
                    <input 
                        type="radio" 
                        name="correctOption" 
                        checked={correctOptionIndex !== idx}
                        readOnly
                        className="accent-gray-400 w-4 h-4"
                    />
                    <span className="text-sm font-medium">No</span>
                  </label>
                </div>
              </div>
            ))}
          </div>

          <button 
            onClick={() => setOptions([...options, `Option ${options.length + 1}`])}
            className="text-[#7765DA] border border-[#7765DA] px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-50 transition mb-10"
          >
            + Add More option
          </button>

          <div className="flex justify-end border-t pt-6">
            <Button 
              onClick={() => createPoll(question, options, duration, correctOptionIndex)}
              disabled={!question || options.some(o => !o)}
              className="min-w-[150px]"
            >
              Ask Question
            </Button>
          </div>
        </div>
      )}

      {/* LIVE RESULTS */}
      {currentPoll && (
        <div className="w-full max-w-4xl mx-auto pt-10">
          <div className="flex justify-between items-center mb-8 relative">
            <div className="flex items-center space-x-4">
              <h2 className="text-xl font-bold">Question 1</h2>
              {currentPoll.status === PollStatus.ACTIVE ? (
                <div className="flex items-center text-red-500 font-bold bg-red-50 px-3 py-1 rounded-full">
                    <span className="mr-1">⏱</span>
                    {Math.floor(timeLeft / 60).toString().padStart(2, '0')}:{(timeLeft % 60).toString().padStart(2, '0')}
                </div>
              ) : (
                  <span className="bg-gray-200 px-3 py-1 rounded text-sm font-bold">Ended</span>
              )}
            </div>
            
            {/* Kick Menu Toggle */}
            <div className="relative">
              <button onClick={() => setShowKickMenu(!showKickMenu)} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200">
                👥
              </button>
              {showKickMenu && (
                  <div className="absolute right-0 top-12 bg-white shadow-xl border rounded-lg w-64 z-50 p-2">
                      <div className="flex justify-between border-b pb-2 mb-2 px-2">
                          <span className="font-bold text-xs text-gray-500">PARTICIPANTS</span>
                          <span className="font-bold text-xs text-gray-500">ACTION</span>
                      </div>
                      <div className="max-h-60 overflow-y-auto">
                          {connectedStudents.filter(s => !s.isKicked).map(student => (
                              <div key={student.id} className="flex justify-between items-center p-2 hover:bg-gray-50 rounded">
                                  <span className="text-sm font-medium">{student.name}</span>
                                  <button 
                                      onClick={() => kickStudent(student.id)}
                                      className="text-xs text-blue-600 underline hover:text-blue-800"
                                  >
                                      Kick out
                                  </button>
                              </div>
                          ))}
                          {connectedStudents.length === 0 && <p className="text-xs text-center text-gray-400 p-2">No students joined yet.</p>}
                      </div>
                  </div>
              )}
            </div>
          </div>

          <div className="bg-[#666666] text-white p-4 rounded-t-lg font-medium">
              {currentPoll.question}
          </div>
          
          <div className="bg-white border border-t-0 rounded-b-lg p-6 space-y-4 shadow-sm">
              {currentPoll.options.map((opt, idx) => {
                  const votes = currentPoll.votes[opt.id] || 0;
                  const total = currentPoll.totalVotes || 1; // avoid divide by zero
                  const percentage = Math.round((votes / total) * 100);
                  const isWinner = percentage === Math.max(...currentPoll.options.map(o => Math.round(((currentPoll.votes[o.id]||0)/total)*100))) && currentPoll.totalVotes > 0;

                  return (
                      <div key={opt.id} className="relative w-full h-12 bg-gray-50 rounded-lg overflow-hidden border border-gray-100 flex items-center">
                          <div 
                              className="absolute top-0 left-0 h-full bg-[#7765DA] transition-all duration-500 ease-out"
                              style={{ width: `${percentage}%` }}
                          />
                          <div className="relative z-10 flex w-full justify-between px-4 items-center">
                              <div className="flex items-center space-x-3">
                                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${isWinner ? 'bg-white text-[#7765DA]' : 'bg-gray-300 text-gray-600'}`}>
                                      {idx + 1}
                                  </div>
                                  <span className={`font-medium ${percentage > 50 ? 'text-white' : 'text-gray-800'}`}>{opt.text}</span>
                              </div>
                              <span className={`font-bold ${percentage > 90 ? 'text-white' : 'text-gray-800'}`}>{percentage}%</span>
                          </div>
                      </div>
                  )
              })}
          </div>
          
          {currentPoll.status === PollStatus.ENDED && (
              <div className="mt-8 flex justify-center">
                  <Button onClick={() => setViewHistory(true)}>+ Ask a new question</Button>
              </div>
          )}
        </div>
      )}
    </div>
  );
};