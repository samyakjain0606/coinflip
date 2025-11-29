import React, { useState } from 'react';
import { ComicButton } from './ComicButton';

interface NameEntryModalProps {
    streak: number;
    onSubmit: (name: string) => void;
}

export const NameEntryModal: React.FC<NameEntryModalProps> = ({ streak, onSubmit }) => {
    const [name, setName] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name.trim()) {
            onSubmit(name.trim());
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md transform rotate-1 bg-white border-4 border-black p-6 shadow-comic animate-bounce-in">
                <h2 className="font-bangers text-4xl text-center text-comic-yellow text-stroke-black mb-4 drop-shadow-md">
                    NEW RECORD!
                </h2>

                <div className="text-center mb-6">
                    <p className="font-comic text-xl font-bold mb-2">
                        YOU BROKE THE GLOBAL STREAK!
                    </p>
                    <p className="font-bangers text-6xl text-comic-orange drop-shadow-sm">
                        {streak}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="winner-name" className="block font-bangers text-xl mb-1">
                            ENTER YOUR NAME, LEGEND:
                        </label>
                        <input
                            id="winner-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full border-4 border-black p-3 font-comic text-xl focus:outline-none focus:ring-4 focus:ring-yellow-300 uppercase"
                            placeholder="YOUR NAME HERE"
                            maxLength={15}
                            autoFocus
                            required
                        />
                    </div>

                    <div className="flex justify-center pt-2">
                        <ComicButton
                            label="CLAIM GLORY!"
                            type="submit"
                            className="w-full text-xl py-3"
                        />
                    </div>
                </form>
            </div>
        </div>
    );
};
