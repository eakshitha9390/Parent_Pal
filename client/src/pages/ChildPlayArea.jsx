import { useState, useEffect } from 'react';
import { MessageCircle, BookOpen, Gamepad2, GraduationCap, Video, Music, ArrowLeft, LogOut, Palette } from 'lucide-react';
import ChatCard from '../components/child/ChatCard';
import StoriesCard from '../components/child/StoriesCard';
import GamesCard from '../components/child/GamesCard';
import LearnCard from '../components/child/LearnCard';
import VideosCard from '../components/child/VideosCard';
import RhymesCard from '../components/child/RhymesCard';
import ArtCard from '../components/child/ArtCard';
import { useLocation, useNavigate } from 'react-router-dom';
import { playSound } from '../utils/sound'; // Using our sound utility

const ChildPlayArea = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [childData, setChildData] = useState(() => {
        if (location.state && location.state.childProfile) return location.state.childProfile;
        const saved = sessionStorage.getItem('childModeData');
        return saved ? JSON.parse(saved) : null;
    });

    const [activeFeature, setActiveFeature] = useState(null);
    const [availableProfiles, setAvailableProfiles] = useState([]);
    const [loadingProfiles, setLoadingProfiles] = useState(true);

    // Fetch available profiles for selection
    useEffect(() => {
        if (!childData) {
            const fetchProfiles = async () => {
                try {
                    const res = await fetch('http://localhost:5000/api/children');
                    if (res.ok) {
                        const data = await res.json();
                        setAvailableProfiles(data);
                    }
                } catch (err) {
                    console.error("Failed to load profiles", err);
                } finally {
                    setLoadingProfiles(false);
                }
            };
            fetchProfiles();
        }
    }, [childData]);

    const handleProfileSelect = (profile) => {
        setChildData(profile);
        sessionStorage.setItem('childModeData', JSON.stringify(profile));
        // Simple success sound attempt if sound utility permits, else browser beep
        try {
            const audio = new Audio("data:audio/wav;base64,UklGRjIAAABXQVZFZm10IBIAAAABAAEAQB8AAEAfAAABAAgAAABmYWN0BAAAAAAAAABkYXRhAAAAAA==");
            audio.play().catch(() => { });
        } catch (e) { /* ignore */ }
    };

    const handleExit = () => {
        window.speechSynthesis.cancel();
        setChildData(null);
        setActiveFeature(null);
        sessionStorage.removeItem('childModeData');
        navigate('/parent');
    };

    const features = [
        { id: 'chat', label: 'Chat', icon: <MessageCircle size={48} />, color: 'bg-yellow-300', text: 'text-yellow-800' },
        { id: 'stories', label: 'Stories', icon: <BookOpen size={48} />, color: 'bg-pink-300', text: 'text-pink-800' },
        { id: 'games', label: 'Games', icon: <Gamepad2 size={48} />, color: 'bg-green-300', text: 'text-green-800' },
        { id: 'art', label: 'Art', icon: <Palette size={48} />, color: 'bg-red-300', text: 'text-red-800' },
        { id: 'learn', label: 'Learn', icon: <GraduationCap size={48} />, color: 'bg-blue-300', text: 'text-blue-800' },
        { id: 'videos', label: 'Videos', icon: <Video size={48} />, color: 'bg-purple-300', text: 'text-purple-800' },
        { id: 'rhymes', label: 'Rhymes', icon: <Music size={48} />, color: 'bg-orange-300', text: 'text-orange-800' },
    ];

    // RENDER: Profile Selection Screen
    if (!childData) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-sky-300 to-indigo-300 flex flex-col items-center justify-center p-4 font-comic">
                <div className="bg-white/90 backdrop-blur-md rounded-[3rem] p-8 shadow-2xl text-center max-w-4xl w-full border-8 border-indigo-200 animate-fade-in-up">
                    <div className="text-8xl mb-2 animate-bounce-slow">🦉</div>
                    <h1 className="text-5xl font-black text-indigo-800 mb-2 drop-shadow-sm">Welcome Back!</h1>
                    <p className="text-2xl text-indigo-600 font-bold mb-10">Who is playing today?</p>

                    {loadingProfiles ? (
                        <div className="text-2xl text-indigo-400 font-bold animate-pulse">Loading friends...</div>
                    ) : availableProfiles.length === 0 ? (
                        <div className="text-center">
                            <p className="text-xl text-gray-500 mb-6">No profiles found. Ask a parent to create one!</p>
                            <button onClick={() => navigate('/parent')} className="text-indigo-500 underline font-bold">Go to Parent Mode</button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 justify-center">
                            {availableProfiles.map((p) => (
                                <button
                                    key={p._id}
                                    onClick={() => handleProfileSelect(p)}
                                    className="group flex flex-col items-center gap-4 p-6 bg-white rounded-3xl shadow-lg border-4 border-indigo-100 hover:border-indigo-400 hover:scale-105 transition-all active:scale-95 hover:shadow-2xl"
                                >
                                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-indigo-200 to-purple-200 flex items-center justify-center text-4xl shadow-inner group-hover:animate-wiggle">
                                        {/* Simple avatar based on name length */}
                                        {['👦', '👧', '🧑', '🧒'][p.name.length % 4]}
                                    </div>
                                    <span className="text-2xl font-black text-gray-700 group-hover:text-indigo-600">{p.name}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // RENDER: Dashboard or Feature
    return (
        <div className="min-h-screen bg-sky-100 font-comic p-4 select-none">
            {/* Top Bar / Professor Owl */}
            <div className="flex items-center justify-between mb-8 bg-white/50 p-4 rounded-3xl backdrop-blur-sm shadow-sm sticky top-2 z-10">
                <div className="flex items-center gap-4 overflow-hidden">
                    <div className="w-16 h-16 bg-gradient-to-tr from-yellow-300 to-orange-300 rounded-full flex items-center justify-center text-4xl border-4 border-white shadow-lg animate-bounce-slow flex-shrink-0">
                        🦉
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-2xl font-bold text-indigo-900 truncate">Hi, {childData.name}! 👋</h1>
                        <p className="text-indigo-600 truncate text-sm sm:text-base">Let&apos;s learn and play together!</p>
                    </div>
                </div>

                <div className="flex gap-3">
                    {activeFeature && (
                        <button
                            onClick={() => {
                                window.speechSynthesis.cancel();
                                setActiveFeature(null);
                            }}
                            className="bg-blue-400 text-white p-3 px-4 rounded-2xl font-bold hover:bg-blue-500 transition-transform transform active:scale-95 shadow-lg flex items-center gap-2"
                        >
                            <ArrowLeft size={24} /> <span className="hidden sm:inline">Back</span>
                        </button>
                    )}

                    <button
                        onClick={handleExit}
                        className="bg-red-400 text-white p-3 px-4 rounded-2xl font-bold hover:bg-red-500 transition-transform transform active:scale-95 shadow-lg flex items-center gap-2"
                    >
                        <LogOut size={24} /> <span className="hidden sm:inline">Exit</span>
                    </button>
                </div>
            </div>

            {/* CONTENT AREA */}
            {!activeFeature ? (
                <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in-up">
                    {features.map((feat) => (
                        <button
                            key={feat.id}
                            onClick={() => setActiveFeature(feat.id)}
                            className={`${feat.color} h-64 rounded-3xl shadow-xl hover:shadow-2xl transform hover:-translate-y-2 transition-all duration-300 flex flex-col items-center justify-center gap-4 group border-4 border-white/30`}
                        >
                            <div className={`p-6 bg-white/40 rounded-full shadow-inner group-hover:scale-110 transition-transform ${feat.text}`}>
                                {feat.icon}
                            </div>
                            <span className={`text-3xl font-extrabold ${feat.text} tracking-wide`}>{feat.label}</span>
                        </button>
                    ))}
                </div>
            ) : (
                <div className="max-w-5xl mx-auto animate-fade-in">
                    {activeFeature === 'chat' && <ChatCard childProfile={childData} onBack={() => setActiveFeature(null)} />}
                    {activeFeature === 'stories' && <StoriesCard childProfile={childData} onBack={() => setActiveFeature(null)} />}
                    {activeFeature === 'games' && <GamesCard childProfile={childData} onBack={() => setActiveFeature(null)} />}
                    {activeFeature === 'art' && <ArtCard childProfile={childData} onBack={() => setActiveFeature(null)} />}
                    {activeFeature === 'learn' && <LearnCard onBack={() => setActiveFeature(null)} />}
                    {activeFeature === 'videos' && <VideosCard onBack={() => setActiveFeature(null)} />}
                    {activeFeature === 'rhymes' && <RhymesCard onBack={() => setActiveFeature(null)} />}
                </div>
            )}
        </div>
    );
};

export default ChildPlayArea;
