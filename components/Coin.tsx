import React from 'react';
import { CoinSide } from '../types';

interface CoinProps {
  result: CoinSide | null;
  isFlipping: boolean;
}

export const Coin: React.FC<CoinProps> = ({ result, isFlipping }) => {
  return (
    <div className={`relative w-48 h-48 sm:w-64 sm:h-64 perspective-1000 mx-auto my-8 transition-all duration-300 ${isFlipping ? 'z-50' : 'z-0'}`}>
      <style>{`
        .perspective-1000 {
          perspective: 1000px;
        }
        .preserve-3d {
          transform-style: preserve-3d;
        }
        .backface-hidden {
          backface-visibility: hidden;
        }
        .rotate-y-180 {
          transform: rotateY(180deg);
        }
        
        @keyframes flipHeads {
          0% { transform: rotateY(0) scale(1); filter: drop-shadow(4px 4px 0px rgba(0,0,0,1)); }
          50% { transform: rotateY(900deg) scale(2.2); filter: drop-shadow(20px 20px 10px rgba(0,0,0,0.5)); }
          100% { transform: rotateY(1800deg) scale(1); filter: drop-shadow(4px 4px 0px rgba(0,0,0,1)); }
        }
        @keyframes flipTails {
          0% { transform: rotateY(0) scale(1); filter: drop-shadow(4px 4px 0px rgba(0,0,0,1)); }
          50% { transform: rotateY(990deg) scale(2.2); filter: drop-shadow(20px 20px 10px rgba(0,0,0,0.5)); }
          100% { transform: rotateY(1980deg) scale(1); filter: drop-shadow(4px 4px 0px rgba(0,0,0,1)); }
        }

        .animate-flip-heads {
          animation: flipHeads 2s ease-in-out forwards;
        }
        .animate-flip-tails {
          animation: flipTails 2s ease-in-out forwards;
        }
      `}</style>
      
      <div 
        className={`w-full h-full relative preserve-3d transition-transform duration-100 will-change-transform
          ${isFlipping && result === CoinSide.HEADS ? 'animate-flip-heads' : ''}
          ${isFlipping && result === CoinSide.TAILS ? 'animate-flip-tails' : ''}
          ${!isFlipping && result === CoinSide.TAILS ? 'rotate-y-180' : ''}
        `}
      >
        {/* Heads Side */}
        <div className="absolute w-full h-full backface-hidden rounded-full border-4 border-black bg-comic-yellow flex items-center justify-center shadow-comic-sm">
           <div className="w-[90%] h-[90%] rounded-full border-2 border-black border-dashed flex items-center justify-center bg-yellow-300">
              <span className="font-bangers text-6xl sm:text-8xl text-black drop-shadow-md">HEADS</span>
           </div>
        </div>

        {/* Tails Side */}
        <div className="absolute w-full h-full backface-hidden rotate-y-180 rounded-full border-4 border-black bg-comic-orange flex items-center justify-center shadow-comic-sm">
          <div className="w-[90%] h-[90%] rounded-full border-2 border-black border-dashed flex items-center justify-center bg-orange-400">
              <span className="font-bangers text-6xl sm:text-8xl text-white drop-shadow-md">TAILS</span>
           </div>
        </div>
      </div>
    </div>
  );
};