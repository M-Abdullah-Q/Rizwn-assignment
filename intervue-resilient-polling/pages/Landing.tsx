import React from 'react';
import { usePoll } from '../context/PollContext';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';

export const Landing: React.FC = () => {
  const { setRole } = usePoll();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-gray-50">
      <div className="mb-8">
        <Badge text="Intervue Poll" />
      </div>

      <h1 className="text-3xl md:text-4xl font-bold text-center text-gray-900 mb-2">
        Welcome to the <span className="font-extrabold">Live Polling System</span>
      </h1>
      <p className="text-gray-500 text-center max-w-lg mb-10">
        Please select the role that best describes you to begin using the live polling system
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl">
        {/* Student Option */}
        <button 
          onClick={() => setRole('STUDENT')}
          className="group text-left focus:outline-none"
        >
          <Card className="h-full border-2 border-transparent group-hover:border-[#7765DA] group-hover:shadow-lg transition-all">
            <h2 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#5767D0]">I'm a Student</h2>
            <p className="text-gray-500 text-sm leading-relaxed">
              Lorem Ipsum is simply dummy text of the printing and typesetting industry.
            </p>
          </Card>
        </button>

        {/* Teacher Option */}
        <button 
           onClick={() => setRole('TEACHER')}
           className="group text-left focus:outline-none"
        >
          <Card className="h-full border-2 border-transparent group-hover:border-[#7765DA] group-hover:shadow-lg transition-all">
            <h2 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#5767D0]">I'm a Teacher</h2>
            <p className="text-gray-500 text-sm leading-relaxed">
              Submit answers and view live poll results in real-time.
            </p>
          </Card>
        </button>
      </div>
      
      <div className="mt-10">
         <button className="bg-[#5767D0] text-white px-10 py-3 rounded-full font-medium hover:bg-[#4F0DCE] transition shadow-lg opacity-50 cursor-default">
            Continue
         </button>
         <p className="text-xs text-center text-gray-400 mt-2">Select a role above to continue</p>
      </div>
    </div>
  );
};
