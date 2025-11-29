import React, { useState, useEffect } from 'react';
import { Coin } from './components/Coin';
import { ComicButton } from './components/ComicButton';
import { ComicPanel } from './components/ComicPanel';
import { CoinSide, GameScore } from './types';
import { getComicCommentary } from './services/geminiService';
import { soundService } from './services/soundService';
import { supabase } from './services/supabaseClient';
import { NameEntryModal } from './components/NameEntryModal';

const App: React.FC = () => {
  const [isFlipping, setIsFlipping] = useState(false);
  const [result, setResult] = useState<CoinSide | null>(CoinSide.HEADS); // Start visible as heads
  const [score, setScore] = useState<GameScore>({ wins: 0, losses: 0, streak: 0 });
  const [guess, setGuess] = useState<CoinSide | null>(null);
  const [commentary, setCommentary] = useState<string>("READY TO FLIP? CHOOSE YOUR FATE!");
  const [showResult, setShowResult] = useState(false);
  const [isMuted, setIsMuted] = useState(soundService.getMuteStatus());
  const [totalFlips, setTotalFlips] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [maxStreakHolder, setMaxStreakHolder] = useState<string>('Anonymous');
  const [showNameModal, setShowNameModal] = useState(false);
  const [pendingRecord, setPendingRecord] = useState<number | null>(null);

  // Fetch initial total flips and subscribe to changes
  useEffect(() => {
    const fetchTotalFlips = async () => {
      if (!supabase) return;

      const { data, error } = await supabase
        .from('global_stats')
        .select('total_flips, max_streak, max_streak_holder')
        .single();

      if (data) {
        setTotalFlips(data.total_flips);
        setMaxStreak(data.max_streak || 0);
        setMaxStreakHolder(data.max_streak_holder || 'Anonymous');
      }
      if (error) {
        console.error('Error fetching total flips:', error);
      }
    };

    fetchTotalFlips();

    const subscription = supabase
      .channel('global_stats_changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'global_stats',
          filter: 'id=eq.1'
        },
        (payload) => {
          if (payload.new) {
            if (typeof payload.new.total_flips === 'number') {
              setTotalFlips(payload.new.total_flips);
            }
            if (typeof payload.new.max_streak === 'number') {
              // Only update max streak from server if we don't have a pending local record that's higher
              // This prevents the UI from flickering back to the old record while we are building a new one
              if (!pendingRecord || payload.new.max_streak > pendingRecord) {
                setMaxStreak(payload.new.max_streak);
                setMaxStreakHolder(payload.new.max_streak_holder || 'Anonymous');
              }
            }
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [pendingRecord]);

  // Initialize from localStorage, default to 0 if not found
  // ... (localStorage logic removed in previous steps, ensuring it's clean)

  const handleGuess = (selected: CoinSide) => {
    if (isFlipping) return;
    setGuess(selected);
    flipCoin(selected);
  };

  const flipCoin = async (playerGuess: CoinSide) => {
    setIsFlipping(true);
    setShowResult(false);
    setCommentary("FLIPPING IN PROGRESS...");
    soundService.playFlip();

    // Determine result beforehand
    const outcome = Math.random() > 0.5 ? CoinSide.HEADS : CoinSide.TAILS;
    setResult(outcome);

    // Wait for animation duration (2s)
    setTimeout(async () => {
      soundService.playLand();
      setIsFlipping(false);
      setShowResult(true);

      const hasWon = playerGuess === outcome;

      // Slight delay for win/loss sound to separate it from the "thud" of landing
      setTimeout(() => {
        if (hasWon) {
          soundService.playWin();
        } else {
          soundService.playLoss();
        }
      }, 200);

      if (hasWon) {
        // Update score
        const newStreak = score.streak + 1;
        setScore(prev => ({
          wins: prev.wins + 1,
          losses: prev.losses,
          streak: newStreak
        }));

        // Check for new record
        if (newStreak > maxStreak) {
          // Optimistically update max streak so user sees they are breaking it
          setMaxStreak(newStreak);
          // Mark that we have a pending record to submit when they eventually lose
          setPendingRecord(newStreak);
        }
      } else {
        // Loss
        setScore(prev => ({
          wins: prev.wins,
          losses: prev.losses + 1,
          streak: 0
        }));

        // If they lost but had a pending record, NOW we ask for their name
        if (pendingRecord !== null) {
          setShowNameModal(true);
        }
      }

      // Increment global flips
      // We don't await this to keep the UI responsive, the subscription will update the count
      supabase.rpc('increment_flips').then(({ error }) => {
        if (error) console.error('Error incrementing flips:', error);
      });

      // Optimistic update
      setTotalFlips(prev => prev + 1);

      // Get commentary from Gemini
      // We start fetching this slightly before the animation ends in a real app, 
      // but here we wait for the result to be final to keep logic simple.
      // Note: passing score.streak + 1 if won, else 0 is tricky because setScore is async.
      // We calculate newStreak locally for this call.
      const currentStreakForAI = hasWon ? score.streak + 1 : 0;
      const aiText = await getComicCommentary(hasWon, currentStreakForAI);
      setCommentary(aiText);

    }, 2000);
  };

  const resetGame = () => {
    // If resetting while holding a pending record, prompt for name
    if (pendingRecord !== null) {
      setShowNameModal(true);
      return; // Don't reset yet, let them submit name first? 
      // Actually, let's just show modal and reset the game state behind it.
    }

    // Sound is handled by ComicButton click for this action
    setScore({ wins: 0, losses: 0, streak: 0 });
    setResult(CoinSide.HEADS);
    setGuess(null);
    setCommentary("GAME RESET! LET'S GO AGAIN!");
    setShowResult(false);
  };

  const toggleMute = () => {
    const muted = soundService.toggleMute();
    setIsMuted(muted);
    // Visual click feedback only since sound might have just been muted
  };

  const handleNameSubmit = async (name: string) => {
    setShowNameModal(false);

    if (pendingRecord !== null) {
      setMaxStreakHolder(name); // Optimistic update

      const { error } = await supabase.rpc('update_max_streak', {
        new_streak: pendingRecord,
        holder_name: name
      });

      if (error) {
        console.error('Error updating max streak:', error);
      }

      setPendingRecord(null);
    }

    // If this was triggered by a reset (we can't easily tell here without more state), 
    // but usually it's triggered by a loss.
    // If it was a loss, score is already reset.
    // If it was a reset, we might want to ensure score is reset.
    // For simplicity, let's just ensure score.streak is 0 if it isn't already (it should be).
    if (score.streak > 0) {
      setScore({ wins: 0, losses: 0, streak: 0 });
      setResult(CoinSide.HEADS);
      setGuess(null);
      setCommentary("GAME RESET! LET'S GO AGAIN!");
      setShowResult(false);
    }
  };

  return (
    // Fixed container to prevent window scrollbars from flickering during animation scale
    <div className="fixed inset-0 h-screen w-screen overflow-hidden bg-comic-blue font-comic">
      {showNameModal && (
        <NameEntryModal
          streak={pendingRecord || score.streak}
          onSubmit={handleNameSubmit}
        />
      )}
      {/* Scrollable inner wrapper */}
      <div className="h-full w-full overflow-y-auto overflow-x-hidden p-4 sm:p-8 flex items-center justify-center">

        {/* Mute Button */}
        <button
          onClick={toggleMute}
          className="fixed top-4 right-4 z-[60] bg-white border-2 border-black p-2 rounded-full shadow-comic-sm hover:scale-110 transition-transform active:scale-90"
          aria-label={isMuted ? "Unmute sound" : "Mute sound"}
        >
          <span className="text-2xl leading-none filter drop-shadow-sm">
            {isMuted ? '🔇' : '🔊'}
          </span>
        </button>

        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-3 gap-8 relative my-auto">

          {/* Header / Title Section (Spans Full Width on Mobile, Top on Desktop) */}
          <div className="lg:col-span-3 text-center mb-4 z-10">
            <h1 className="font-bangers text-6xl md:text-8xl text-comic-yellow drop-shadow-[4px_4px_0px_#000] stroke-black text-stroke-2">
              COMIC FLIP
            </h1>
            <p className="text-white font-bold text-xl drop-shadow-md">
              HEADS OR TAILS? MAKE YOUR CHOICE!
            </p>
          </div>

          {/* Left Column: Stats */}
          <div className="lg:col-span-1 space-y-8 order-2 lg:order-1 z-10 relative">
            <ComicPanel title="SCOREBOARD" className="h-full flex flex-col justify-center bg-yellow-50">
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b-2 border-black pb-2 border-dashed">
                  <span className="font-bold text-xl">WINS</span>
                  <span className="font-bangers text-4xl text-green-600">{score.wins}</span>
                </div>
                <div className="flex justify-between items-center border-b-2 border-black pb-2 border-dashed">
                  <span className="font-bold text-xl">LOSSES</span>
                  <span className="font-bangers text-4xl text-red-600">{score.losses}</span>
                </div>
                <div className="flex justify-between items-center border-b-2 border-black pb-2 border-dashed">
                  <span className="font-bold text-xl">STREAK</span>
                  <span className="font-bangers text-4xl text-comic-orange">{score.streak} 🔥</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-bold text-xl">GLOBAL FLIPS</span>
                  <span className="font-bangers text-4xl text-blue-600">{totalFlips.toLocaleString()}</span>
                </div>
              </div>

              <div className="mt-8 text-center">
                <ComicButton
                  label="RESET STATS"
                  variant="secondary"
                  onClick={resetGame}
                  className="text-sm py-2 px-4"
                />
              </div>
            </ComicPanel>
          </div>

          {/* Center Column: The Game */}
          <div className="lg:col-span-1 order-1 lg:order-2 z-20">
            <div className="bg-white border-4 border-black p-4 rounded-lg shadow-comic min-h-[400px] flex flex-col justify-between relative">
              {/* Speed lines background decoration */}
              <div className="absolute inset-0 opacity-10 pointer-events-none rounded-lg"
                style={{ backgroundImage: 'repeating-linear-gradient(45deg, #000 0, #000 1px, transparent 0, transparent 50%)', backgroundSize: '20px 20px' }}>
              </div>

              {/* Commentary Bubble */}
              <div className="relative bg-blue-100 border-2 border-black p-3 rounded-xl mb-4 text-center shadow-comic-sm min-h-[80px] flex items-center justify-center z-10">
                <p className="font-bangers text-xl leading-tight uppercase tracking-wide">
                  {commentary}
                </p>
                {/* Speech Bubble Arrow */}
                <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-blue-100 border-r-2 border-b-2 border-black rotate-45"></div>
              </div>

              <Coin result={result} isFlipping={isFlipping} />

              {/* Controls */}
              <div className="grid grid-cols-2 gap-4 mt-4 z-10">
                <ComicButton
                  label="HEADS"
                  onClick={() => handleGuess(CoinSide.HEADS)}
                  disabled={isFlipping}
                  className={guess === CoinSide.HEADS && isFlipping ? 'ring-4 ring-offset-2 ring-black' : ''}
                />
                <ComicButton
                  label="TAILS"
                  variant="danger"
                  onClick={() => handleGuess(CoinSide.TAILS)}
                  disabled={isFlipping}
                  className={guess === CoinSide.TAILS && isFlipping ? 'ring-4 ring-offset-2 ring-black' : ''}
                />
              </div>
            </div>
          </div>

          {/* Right Column: History / Info */}
          <div className="lg:col-span-1 order-3 space-y-6 z-10 relative">
            <ComicPanel title="LAST RESULT" className="bg-orange-50 min-h-[150px] flex items-center justify-center">
              {!showResult && !isFlipping && result === CoinSide.HEADS && (
                <div className="text-center">
                  <p className="font-comic text-lg text-gray-500">Pick a side to start!</p>
                </div>
              )}

              {isFlipping && (
                <div className="text-center animate-pulse">
                  <span className="font-bangers text-5xl">FLIPPING...</span>
                </div>
              )}

              {showResult && !isFlipping && (
                <div className="text-center transform rotate-2">
                  <p className="font-bangers text-2xl mb-2">THE COIN SAYS:</p>
                  <p className={`font-bangers text-6xl drop-shadow-sm ${result === CoinSide.HEADS ? 'text-comic-yellow text-stroke-black' : 'text-comic-orange'}`}>
                    {result}
                  </p>
                  {guess && (
                    <div className={`mt-2 font-bold px-2 py-1 inline-block border-2 border-black ${result === guess ? 'bg-green-300 rotate-2' : 'bg-red-300 -rotate-2'}`}>
                      {result === guess ? 'YOU WON!' : 'YOU LOST!'}
                    </div>
                  )}
                </div>
              )}
            </ComicPanel>

            {/* Decorative Filler Panel */}
            {/* Decorative Filler Panel -> Now Legendary Streak */}
            <div className="hidden lg:block bg-comic-blue border-4 border-black shadow-comic rounded-lg p-6 text-white text-center relative overflow-hidden group">
              <div className="absolute inset-0 bg-yellow-400 opacity-0 group-hover:opacity-10 transition-opacity"></div>
              <span className="font-bangers text-3xl block mb-2 text-yellow-300 drop-shadow-md">LEGENDARY STREAK</span>

              <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm border-2 border-white/20">
                <div className="font-bangers text-6xl text-white drop-shadow-[4px_4px_0px_#000] mb-2">
                  {maxStreak}
                </div>
                <div className="font-comic font-bold text-xl uppercase tracking-wider text-yellow-200 truncate">
                  {maxStreakHolder}
                </div>
              </div>

              <div className="mt-4 text-sm font-comic opacity-80">
                CAN YOU BEAT IT?
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default App;