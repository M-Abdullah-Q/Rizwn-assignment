import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({ label, error, className = '', ...props }) => {
  return (
    <div className="w-full">
      {label && <label className="block text-sm font-semibold text-gray-800 mb-2">{label}</label>}
      <input 
        className={`w-full px-4 py-3 bg-[#F2F2F2] rounded-lg border-2 border-transparent focus:border-[#7765DA] focus:bg-white focus:outline-none transition-colors text-gray-800 placeholder-gray-400 ${className}`}
        {...props}
      />
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
};
