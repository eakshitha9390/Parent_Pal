import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Landing from './pages/Landing';
import ParentDashboard from './pages/ParentDashboard';
import ChildPlayArea from './pages/ChildPlayArea';
import { playSound } from './utils/sound';

function App() {
    // --- GLOBAL SOUNDS ---
    useEffect(() => {
        const handleKeyDown = () => {
            // Play robust keypress sound via shared utility
            playSound('keypress');
        };

        const handleClick = (e) => {
            // Play sound if clicking a button, link, or scalable element
            if (e.target.closest('button') || e.target.closest('a') || e.target.closest('[role="button"]')) {
                playSound('click');
            }
        };

        // Add listeners
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('click', handleClick);

        // Initial resume attempt on first interaction to unlock AudioContext
        const resumeAudio = () => {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            // Trigger a silent or robust sound to wake up the audio engine
            playSound('keypress');
            window.removeEventListener('click', resumeAudio);
            window.removeEventListener('keydown', resumeAudio);
        };
        window.addEventListener('click', resumeAudio);
        window.addEventListener('keydown', resumeAudio);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('click', handleClick);
            window.removeEventListener('click', resumeAudio);
            window.removeEventListener('keydown', resumeAudio);
        };
    }, []);
    // ---------------------

    return (
        <Router>
            <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/parent/*" element={<ParentDashboard />} />
                <Route path="/child-login" element={<Navigate to="/child-play" />} />
                <Route path="/child-play" element={<ChildPlayArea />} />
            </Routes>
        </Router>
    );
}

export default App;
