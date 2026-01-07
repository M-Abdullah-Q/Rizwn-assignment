import React from 'react';

export const Badge: React.FC<{ text: string }> = ({ text }) => {
  return (
    <div className="inline-flex items-center space-x-1 bg-[#4F0DCE] text-white px-3 py-1 rounded-full text-xs font-semibold tracking-wide">
      <span>✨</span>
      <span>{text}</span>
    </div>
  );
};
