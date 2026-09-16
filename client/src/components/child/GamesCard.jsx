import { useState, useEffect } from 'react';
import { Puzzle, Star } from 'lucide-react';

import confetti from 'canvas-confetti';
import celebrationBg from '../../assets/celebration.png';
import gameBg from '../../assets/kids_game_background.png';
import sparkleIcon from '../../assets/sparkle.png';
import dailyRewardImg from '../../assets/daily_reward.png';
import { playSound } from '../../utils/sound';

// --- SUB-COMPONENTS ---

const CelebrationOverlay = ({ onDismiss }) => {
    return (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center animate-fade-in bg-black/40 backdrop-blur-sm">
            <div className="relative w-full max-w-2xl p-8 text-center">
                <img src={celebrationBg} alt="Celebration" className="absolute inset-0 w-full h-full object-contain animate-pulse opacity-90 scale-125" />
                <div className="relative z-10 bg-white/90 p-8 rounded-3xl shadow-2xl border-4 border-yellow-300 transform animate-bounce-slow">
                    <h2 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 mb-4 drop-shadow-sm">
                        AMAZING!
                    </h2>
                    <div className="text-8xl mb-4 animate-wiggle">🏆</div>
                    <button
                        onClick={onDismiss}
                        className="bg-green-500 hover:bg-green-600 text-white text-2xl font-bold py-4 px-12 rounded-full shadow-xl transition-transform transform hover:scale-105 active:scale-95"
                    >
                        Play More!
                    </button>
                </div>
                {/* Floating Sparkles */}
                <img src={sparkleIcon} className="absolute top-0 left-10 w-20 h-20 animate-spin opacity-80" />
                <img src={sparkleIcon} className="absolute bottom-10 right-10 w-24 h-24 animate-bounce opacity-80" />
            </div>
        </div>
    );
};

const WinPopup = CelebrationOverlay; // Reuse logic for now

// --- GAMES ---

const MemoryGame = ({ onWin }) => {
    const emojis = ['🐶', '🐱', '🐭', '🐹', '🐶', '🐱', '🐭', '🐹'];
    const [cards, setCards] = useState(emojis.sort(() => Math.random() - 0.5).map((e, i) => ({ id: i, content: e, flipped: false, solved: false })));
    const [selected, setSelected] = useState(null);

    const handleCardClick = (card) => {
        if (card.flipped || card.solved) return;
        const newCards = cards.map(c => c.id === card.id ? { ...c, flipped: true } : c);
        setCards(newCards);

        if (!selected) {
            setSelected(card);
        } else {
            if (selected.content === card.content) {
                setCards(prev => prev.map(c => (c.id === card.id || c.id === selected.id) ? { ...c, solved: true, flipped: true } : c));
                setSelected(null);
            } else {
                setTimeout(() => {
                    setCards(prev => prev.map(c => (c.id === card.id || c.id === selected.id) ? { ...c, flipped: false } : c));
                    setSelected(null);
                }, 1000);
            }
        }
    };

    useEffect(() => {
        if (cards.every(c => c.solved)) {
            setTimeout(onWin, 500);
        }
    }, [cards, onWin]);

    return (
        <div className="flex flex-col items-center">
            <h2 className="text-4xl font-black mb-8 text-indigo-800 drop-shadow-md bg-white/80 px-8 py-2 rounded-full">Find the Pairs!</h2>
            <div className="grid grid-cols-4 gap-4 p-4 bg-white/30 backdrop-blur-sm rounded-3xl border-4 border-white/50">
                {cards.map(card => (
                    <button
                        key={card.id}
                        onClick={() => handleCardClick(card)}
                        className={`w-20 h-24 sm:w-24 sm:h-32 rounded-2xl text-5xl flex items-center justify-center transition-all duration-500 transform ${card.flipped || card.solved
                            ? 'bg-white shadow-xl rotate-y-180 scale-105 ring-4 ring-green-400'
                            : 'bg-gradient-to-br from-indigo-400 to-purple-500 shadow-md hover:scale-105 border-2 border-indigo-200'
                            }`}
                        disabled={card.flipped || card.solved}
                    >
                        {(card.flipped || card.solved) ? card.content : <span className="text-white text-3xl">?</span>}
                    </button>
                ))}
            </div>
        </div>
    );
};

const ABCGame = ({ onExit }) => {
    const [score, setScore] = useState(0);
    const GOAL = 5;
    const [isWin, setIsWin] = useState(false);

    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const objects = {
        'A': '🍎', 'B': '⚽', 'C': '🐱', 'D': '🐶', 'E': '🐘',
        'F': '🦊', 'G': '🍇', 'H': '🐴', 'I': '🍦', 'J': '🧃',
        'K': '🪁', 'L': '🦁', 'M': '🐵', 'N': '🥜', 'O': '🦉',
        'P': '🐧', 'Q': '👑', 'R': '🐰', 'S': '☀️', 'T': '🐅',
        'U': '🦄', 'V': '🌋', 'W': '🍉', 'X': '🎹', 'Y': '🧶',
        'Z': '🦓'
    };

    const pickRandom = () => letters[Math.floor(Math.random() * letters.length)];
    const [current, setCurrent] = useState(() => pickRandom());

    const resetGame = () => {
        setScore(0);
        setIsWin(false);
        setCurrent(pickRandom());
    };

    const check = (obj) => {
        if (isWin) return;
        playSound('pop');
        if (objects[current] === obj) {
            const newScore = score + 1;
            setScore(newScore);
            if (newScore >= GOAL) {
                setIsWin(true);
            } else {
                playSound('correct');
                let next = pickRandom();
                while (next === current) next = pickRandom();
                setCurrent(next);
            }
        } else {
            playSound('wrong');
        }
    };

    const allObjs = Object.values(objects).filter(o => o !== objects[current]);
    const displayOptions = [objects[current], ...allObjs.sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);

    return (
        <div className="flex flex-col items-center justify-center h-full w-full relative">
            <h2 className="text-3xl font-bold mb-4 text-blue-600 font-comic">Match Letter!</h2>
            <div className="flex gap-1 mb-4">
                {[...Array(GOAL)].map((_, i) => (
                    <Star key={i} size={28} className={i < score ? "text-yellow-400 fill-yellow-400 animate-pulse" : "text-gray-300"} />
                ))}
            </div>
            <div className="text-8xl font-black text-blue-500 mb-8 animate-bounce-slow bg-white p-6 rounded-2xl shadow-md border-4 border-blue-100 min-w-[140px] text-center">
                {current}
            </div>
            <div className="grid grid-cols-2 gap-6">
                {displayOptions.map(obj => (
                    <button
                        key={obj}
                        onClick={() => check(obj)}
                        className="text-6xl p-6 bg-white rounded-2xl shadow-lg hover:scale-110 transition-transform border-4 border-blue-50 hover:border-blue-300 active:bg-blue-100"
                    >
                        {obj}
                    </button>
                ))}
            </div>
            {isWin && <WinPopup onPlayAgain={resetGame} onExit={onExit} />}
        </div>
    );
};

const MathGame = ({ onWin }) => {
    const [score, setScore] = useState(0);
    const [question, setQuestion] = useState({});
    const [opts, setOpts] = useState([]);

    const generateQuestion = () => {
        const a = Math.floor(Math.random() * 5) + 1;
        const b = Math.floor(Math.random() * 5) + 1;
        const ans = a + b;
        setQuestion({ a, b, ans });

        // Options
        const wrong1 = ans + 1;
        const wrong2 = ans - 1 > 0 ? ans - 1 : ans + 2;
        setOpts([ans, wrong1, wrong2].sort(() => Math.random() - 0.5));
    };

    useEffect(() => { generateQuestion(); }, []);

    const handleAnswer = (val) => {
        if (val === question.ans) {
            playSound('correct');
            const newScore = score + 1;
            setScore(newScore);
            if (newScore >= 5) {
                playSound('win');
                onWin(100);
            } else {
                generateQuestion();
            }
        } else {
            playSound('wrong');
        }
    };

    return (
        <div className="flex flex-col items-center">
            <h2 className="text-4xl font-black mb-6 text-green-700 bg-white/80 px-8 py-2 rounded-full">Math Fun!</h2>
            <div className="text-8xl font-black text-green-600 mb-8 animate-bounce-slow drop-shadow-md">
                {question.a} + {question.b} = ?
            </div>
            <div className="grid grid-cols-3 gap-6">
                {opts.map((opt, i) => (
                    <button
                        key={i}
                        onClick={() => handleAnswer(opt)}
                        className="w-24 h-24 text-4xl bg-white rounded-3xl shadow-xl hover:scale-110 active:scale-95 transition-transform border-b-8 border-green-200 font-bold text-gray-700"
                    >
                        {opt}
                    </button>
                ))}
            </div>
            <div className="mt-8 text-2xl font-bold text-green-800">Score: {score}/5</div>
        </div>
    );
};
const shapes = [
    { name: 'Circle', icon: '🔴' },
    { name: 'Square', icon: '🟥' },
    { name: 'Triangle', icon: '🔺' },
    { name: 'Star', icon: '⭐' },
    { name: 'Diamond', icon: '🔹' },
];

const ShapeGame = ({ onWin }) => {
    // Pick 3 random shapes for the board
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const getBoardShapes = () => shapes.sort(() => Math.random() - 0.5).slice(0, 3);

    const [board, setBoard] = useState(getBoardShapes());
    const [target, setTarget] = useState(board[0]);
    const [score, setScore] = useState(0);

    // Refresh board/target when score changes
    useEffect(() => {
        const newBoard = getBoardShapes();
        setBoard(newBoard);
        setTarget(newBoard[Math.floor(Math.random() * newBoard.length)]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [score]);

    return (
        <div className="flex flex-col items-center">
            <h2 className="text-4xl font-black mb-6 text-orange-600 bg-white/80 px-8 py-2 rounded-full">Find the {target.name}!</h2>
            <div className="flex gap-6 mt-4">
                {board.map(s => (
                    <button
                        key={s.name}
                        onClick={() => {
                            if (s.name === target.name) {
                                playSound('correct');
                                const newScore = score + 1;
                                setScore(newScore);
                                if (newScore >= 3) {
                                    playSound('win');
                                    onWin(100);
                                    setScore(0);
                                }
                            } else {
                                playSound('wrong');
                            }
                        }}
                        className="w-32 h-32 bg-white rounded-3xl shadow-xl flex items-center justify-center text-6xl hover:scale-110 active:scale-95 transition-transform cursor-pointer border-b-8 border-orange-200"
                    >
                        {s.icon}
                    </button>
                ))}
            </div>
            <div className="mt-8 text-2xl font-bold text-orange-800">Score: {score}/3</div>
        </div>
    );
};

// --- DAILY REWARD COMPONENT ---

const DailyRewardOverlay = ({ onClaim }) => {
    return (
        <div className="absolute inset-0 z-[60] flex flex-col items-center justify-center animate-fade-in bg-black/60 backdrop-blur-md">
            <div className="relative w-full max-w-lg p-8 text-center animate-bounce-slow">
                <img src={dailyRewardImg} alt="Daily Gift" className="w-64 h-64 mx-auto mb-4 drop-shadow-2xl animate-wiggle" />
                <h2 className="text-4xl font-black text-white drop-shadow-md mb-2">Daily Gift!</h2>
                <div className="bg-white/90 p-6 rounded-3xl shadow-xl transform rotate-1">
                    <p className="text-2xl font-bold text-pink-600 mb-4">You found a surprise!</p>
                    <button
                        onClick={onClaim}
                        className="bg-gradient-to-r from-pink-500 to-purple-500 text-white text-2xl font-bold py-3 px-10 rounded-full shadow-lg hover:scale-110 transition-transform"
                    >
                        Open It! 🎁
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- MAIN CARD ---

const GamesCard = ({ childProfile }) => {
    const [activeGame, setActiveGame] = useState(null);
    const [showCelebration, setShowCelebration] = useState(false);
    const [showDailyReward, setShowDailyReward] = useState(false);

    useEffect(() => {
        // Mock Daily Reward Logic
        const lastClaim = localStorage.getItem('last_daily_reward');
        const today = new Date().toDateString();

        if (lastClaim !== today) {
            // Delay slightly for effect
            const timer = setTimeout(() => setShowDailyReward(true), 1000);
            return () => clearTimeout(timer);
        }
    }, []);

    const handleClaimReward = () => {
        localStorage.setItem('last_daily_reward', new Date().toDateString());
        setShowDailyReward(false);
        // Maybe trigger a small confetti burst here too?
        setShowCelebration(true);
        setTimeout(() => setShowCelebration(false), 2000);
    };

    const menu = [
        { id: 'puzzle', label: 'Pairs', icon: <Puzzle size={40} />, color: 'bg-purple-200' },
        { id: 'math', label: 'Math', icon: <span>1+2</span>, color: 'bg-green-200' },
        { id: 'abc', label: 'ABC', icon: <span>Abc</span>, color: 'bg-blue-200' },
        { id: 'shape', label: 'Shapes', icon: <span>🔵</span>, color: 'bg-orange-200' },
    ];

    const handleWin = async (gameName, score) => {
        // Trigger Sound
        playSound('win');

        // Trigger Confetti
        confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#FFC0CB', '#FFD700', '#00FF00', '#00BFFF', '#FFA500']
        });

        setShowCelebration(true);
        try {
            // Assume Child ID is passed or stored in session/context. 
            // For now, using the ID from the profile if available, else skipping.
            // Since GamesCard is rendered inside Child Dashboard, we might need childProfile prop.
            // Let's assume onBack prop is the only one we have, but we need childId.
            // Wait, GamesCard only receives onBack in current code. 
            // I need to update ChildDashboard to pass childProfile to GamesCard.
            // For now, let's just make the call if childId is available in localStorage or similar.
            // Actually, best practice: Update props. But let's check ChildDashboard usage first.

            // Re-reading GamesCard: it doesn't take childProfile.
            // I will update the signature in next step. For now, let's add the logic assuming `childProfile` prop exists.

            if (childProfile && childProfile._id) {
                const gameNames = {
                    puzzle: 'Memory Game',
                    math: 'Math Whiz',
                    abc: 'ABC Match',
                    shape: 'Shape Hunter'
                };
                const readableName = gameNames[gameName || activeGame] || 'Game';

                await fetch('http://localhost:5000/api/child/log-activity', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        childId: childProfile._id,
                        activityType: 'game',
                        activityName: readableName,
                        score: score || 100,
                        details: `Won ${readableName}!`
                    })
                });
            }
        } catch (err) {
            console.error("Log failed", err);
        }
    };

    const renderGame = () => {
        switch (activeGame) {
            case 'puzzle': return <MemoryGame onWin={handleWin} />;
            case 'math': return <MathGame onWin={handleWin} />;
            case 'abc': return <ABCGame onWin={handleWin} />;
            case 'shape': return <ShapeGame onWin={handleWin} />;
            default: return <div className="text-2xl text-gray-500 font-bold">Coming Soon!</div>;
        }
    };

    return (
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border-8 border-indigo-300 flex flex-col h-[80vh] relative transition-all">
            {/* Background Image Layer */}
            {activeGame && (
                <div
                    className="absolute inset-0 z-0 opacity-40 pointer-events-none"
                    style={{
                        backgroundImage: `url(${gameBg})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                    }}
                />
            )}

            {/* Header */}
            <div className="bg-indigo-400 p-4 flex items-center gap-3 shadow-md z-10 relative">
                <div className="text-4xl animate-bounce-slow">🎮</div>
                <div className="flex-1">
                    <h3 className="font-comic font-bold text-3xl text-white drop-shadow-md">
                        {activeGame ? 'Game Time!' : 'Choose a Game'}
                    </h3>
                </div>
                {activeGame && (
                    <button onClick={() => setActiveGame(null)} className="absolute right-4 p-2 px-6 bg-white rounded-full text-indigo-700 font-bold hover:scale-105 shadow-lg border-b-4 border-indigo-200 active:border-b-0 active:translate-y-1 transition-all">
                        Menu
                    </button>
                )}
            </div>

            {/* Content */}
            <div className={`flex-1 p-6 overflow-y-auto relative z-10 ${!activeGame ? 'bg-indigo-50' : ''}`}>
                {!activeGame ? (
                    <div className="grid grid-cols-2 gap-6 h-full content-center max-w-2xl mx-auto">
                        {menu.map(m => (
                            <button
                                key={m.id}
                                onClick={() => setActiveGame(m.id)}
                                className={`${m.color} h-48 rounded-3xl shadow-xl hover:shadow-2xl transform hover:-translate-y-2 transition-all flex flex-col items-center justify-center gap-4 border-4 border-white group relative overflow-hidden`}
                            >
                                <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                                <div className="text-6xl font-bold text-gray-700 group-hover:scale-125 transition-transform duration-300">{m.icon}</div>
                                <span className="text-2xl font-black text-gray-800 tracking-wide">{m.label}</span>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="h-full flex items-center justify-center animate-slide-up">
                        {renderGame()}
                    </div>
                )}
            </div>

            {/* CELEBRATION OVERLAY */}
            {showCelebration && (
                <CelebrationOverlay onDismiss={() => { setShowCelebration(false); setActiveGame(null); }} />
            )}

            {/* DAILY REWARD OVERLAY */}
            {showDailyReward && (
                <DailyRewardOverlay onClaim={handleClaimReward} />
            )}
        </div>
    );
};

export default GamesCard;
