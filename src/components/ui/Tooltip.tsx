import React from 'react';

interface TooltipProps {
  content: string;
  children: React.ReactNode;
}

export const Tooltip = ({ content, children }: TooltipProps) => {
  return (
    <div className="group relative flex items-center justify-center">
      {children}
      {/* Tooltip Body */}
      <div className="absolute bottom-full left-1/2 mb-2 w-64 -translate-x-1/2 scale-95 opacity-0 transition-all duration-200 group-hover:scale-100 group-hover:opacity-100 pointer-events-none z-50">
        <div className="bg-slate-800 text-white text-[11px] leading-relaxed rounded-lg py-2 px-3 shadow-xl text-center whitespace-pre-wrap">
          {content}
        </div>
        {/* Arrow */}
        <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-800" />
      </div>
    </div>
  );
};