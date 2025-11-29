import React from 'react';
import { soundService } from '../services/soundService';

interface ComicButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  label: string;
}

export const ComicButton: React.FC<ComicButtonProps> = ({ 
  variant = 'primary', 
  label, 
  className = '', 
  disabled,
  onClick,
  ...props 
}) => {
  const baseStyle = "font-bangers text-2xl tracking-wide border-4 border-black px-6 py-3 transition-all transform hover:-translate-y-1 active:translate-y-1 active:shadow-none disabled:opacity-50 disabled:pointer-events-none";
  
  let colorStyle = "";
  
  switch (variant) {
    case 'primary':
      colorStyle = "bg-comic-yellow hover:bg-yellow-300 text-black shadow-comic";
      break;
    case 'secondary':
      colorStyle = "bg-comic-white hover:bg-gray-100 text-black shadow-comic";
      break;
    case 'danger':
      colorStyle = "bg-comic-orange hover:bg-orange-400 text-white shadow-comic";
      break;
  }

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled) {
      soundService.playClick();
    }
    if (onClick) {
      onClick(e);
    }
  };

  return (
    <button 
      className={`${baseStyle} ${colorStyle} ${className}`} 
      disabled={disabled}
      onClick={handleClick}
      {...props}
    >
      {label}
    </button>
  );
};