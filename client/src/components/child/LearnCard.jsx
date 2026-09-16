import { useState, useEffect, useRef } from 'react';
import { learnData } from '../../data/learnData';

const LearnCard = ({ onBack }) => {
    // Audio
    const audioRef = useRef(null);
    useEffect(() => {
        audioRef.current = new Audio('/audio/parentpal_music.mpeg');
        audioRef.current.loop = true;
        audioRef.current.volume = 0.3;
        audioRef.current.play().catch(e => console.log("Audio play failed", e));
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
            }
        };
    }, []);

    const [selectedItem, setSelectedItem] = useState(null);

    const speak = (title, items) => {
        if (audioRef.current) {
            audioRef.current.volume = 0.1; // Lower bg music
        }
        window.speechSynthesis.cancel();

        const phrase = `${title}. ${items.map(i => i.word).join('. ')}.`;
        const utterance = new SpeechSynthesisUtterance(phrase);
        utterance.rate = 0.8;

        utterance.onend = () => {
            if (audioRef.current) audioRef.current.volume = 0.3; // Restore bg music
        };

        window.speechSynthesis.speak(utterance);
    };

    const handleItemClick = (item) => {
        setSelectedItem(item);
        speak(item.main, item.items);
    };

    const letters = learnData.filter(d => d.type === 'letter');
    const numbers = learnData.filter(d => d.type === 'number');

    return (
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border-4 border-blue-300 flex flex-col h-[85vh]">
            <div className="bg-blue-300 p-4 flex items-center gap-3 shrink-0">
                <button
                    onClick={onBack}
                    className="bg-white/30 p-2 rounded-xl text-blue-900 hover:bg-white/50 transition mr-2"
                >
                    <div className="text-2xl">🔙</div>
                </button>
                <div className="text-4xl">📘</div>
                <h3 className="font-comic font-bold text-2xl text-blue-900">Learn ABCs & 123s</h3>
            </div>

            <div className="flex-1 p-4 bg-blue-50 overflow-y-auto no-scrollbar">
                {selectedItem ? (
                    <div className="h-full flex flex-col items-center animate-zoom-in p-4">
                        {/* Header: Main Character */}
                        <div className="flex flex-col items-center mb-6">
                            <h1 className="text-8xl font-black text-blue-600 drop-shadow-md">{selectedItem.main}</h1>
                            <p className="text-2xl text-blue-400 font-bold mt-2">for...</p>
                        </div>

                        {/* Grid of 4 Items */}
                        <div className="grid grid-cols-2 gap-4 w-full max-w-2xl mb-8">
                            {selectedItem.items.map((item, idx) => (
                                <div key={idx} className="bg-white rounded-2xl p-4 shadow-lg border-2 border-blue-100 flex flex-col items-center justify-center aspect-square transform hover:scale-105 transition-transform">
                                    <div className="text-6xl mb-2">{item.emoji}</div>
                                    <div className="text-xl sm:text-2xl font-bold text-blue-800 text-center">{item.word}</div>
                                </div>
                            ))}
                        </div>

                        <button
                            onClick={() => {
                                window.speechSynthesis.cancel();
                                setSelectedItem(null);
                            }}
                            className="bg-blue-500 text-white px-8 py-4 rounded-full text-xl font-bold shadow-lg hover:bg-blue-600 transition mb-4"
                        >
                            Back to Grid
                        </button>
                    </div>
                ) : (
                    <div className="space-y-8 pb-8">
                        {/* Letters Section */}
                        <div className="bg-white/50 rounded-3xl p-4">
                            <h3 className="text-2xl font-bold text-blue-800 mb-4 ml-2">Letters</h3>
                            <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-3">
                                {letters.map(item => (
                                    <button
                                        key={item.id}
                                        onClick={() => handleItemClick(item)}
                                        className="aspect-square bg-white rounded-2xl shadow-md border-2 border-blue-100 flex items-center justify-center text-3xl font-bold text-blue-500 hover:bg-yellow-300 hover:text-white hover:scale-110 transition-all"
                                    >
                                        {item.main}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Numbers Section */}
                        <div className="bg-white/50 rounded-3xl p-4">
                            <h3 className="text-2xl font-bold text-blue-800 mb-4 ml-2">Numbers</h3>
                            <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-3">
                                {numbers.map(item => (
                                    <button
                                        key={item.id}
                                        onClick={() => handleItemClick(item)}
                                        className="aspect-square bg-white rounded-2xl shadow-md border-2 border-blue-100 flex items-center justify-center text-3xl font-bold text-green-500 hover:bg-green-400 hover:text-white hover:scale-110 transition-all"
                                    >
                                        {item.main}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LearnCard;
