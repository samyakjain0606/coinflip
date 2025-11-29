import React from 'react';

interface ComicPanelProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
}

export const ComicPanel: React.FC<ComicPanelProps> = ({ children, className = '', title }) => {
  return (
    <div className={`relative bg-white border-4 border-black shadow-comic rounded-lg p-6 ${className}`}>
      {title && (
        <div className="absolute -top-5 left-4 bg-comic-blue border-4 border-black px-4 py-1 transform -rotate-2">
          <span className="font-bangers text-white text-xl tracking-wider uppercase">{title}</span>
        </div>
      )}
      {children}
    </div>
  );
};
