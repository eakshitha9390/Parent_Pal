import { useRef, useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Eraser, Sparkles, RefreshCw, Square, Circle, Triangle, Brush, Star, Heart, Diamond, Image as PayImageIcon, Trash2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import gameBg from '../../assets/game_bg.png';

const prompts = [
    "A Happy Sun ☀️", "A Big Tree 🌳", "A Fast Car 🚗",
    "A Cute Cat 🐱", "A Yummy Apple 🍎", "Your House 🏠",
    "A Scary Monster 👾", "A Pretty Flower 🌸"
];

const templates = [
    { id: 'blank', label: 'Canvas', icon: '📄' },
    { id: 'popsicle', label: 'Popsicle', icon: '🍦' },
    { id: 'sun', label: 'Sun', icon: '☀️' },
    { id: 'flower', label: 'Flower', icon: '🌸' },
    { id: 'house', label: 'House', icon: '🏠' },
    { id: 'car', label: 'Car', icon: '🚗' },
    { id: 'fish', label: 'Fish', icon: '🐟' }
];

const ArtCard = ({ onBack, childProfile }) => {
    // Refs for both canvases
    const canvasRef = useRef(null); // Drawing Canvas
    const refCanvasRef = useRef(null); // Reference Canvas (Look & Draw)

    const startPos = useRef({ x: 0, y: 0 });
    const snapshotRef = useRef(null);

    const [isDrawing, setIsDrawing] = useState(false);
    const [tool, setTool] = useState('brush');
    const [color, setColor] = useState('#000000');
    const [brushSize, setBrushSize] = useState(8);
    const [feedback, setFeedback] = useState(null);
    const [loading, setLoading] = useState(false);
    const [targetPrompt, setTargetPrompt] = useState(null);
    const [activeTemplate, setActiveTemplate] = useState('blank');
    const [showTemplates, setShowTemplates] = useState(false);

    const generateNewPrompt = useCallback(() => {
        const random = prompts[Math.floor(Math.random() * prompts.length)];
        setTargetPrompt(random);
    }, []);

    // Helper to draw templates (Outline OR Colored)
    const drawTemplate = (type, ctx, width, height, isReference = false) => {
        // Clear
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const drawFn = {
            popsicle: (c) => {
                const cx = width / 2;
                const cy = height / 2;
                // Stick
                c.fillStyle = '#D2691E'; // Chocolate
                c.strokeStyle = '#000000';
                c.lineWidth = 4;
                c.fillRect(cx - 15, cy + 100, 30, 80);
                c.strokeRect(cx - 15, cy + 100, 30, 80);

                // Body Layers
                const layers = [
                    { y: cy - 120, color: '#FF4500' }, // Red
                    { y: cy - 65, color: '#FF69B4' }, // Pink
                    { y: cy - 10, color: '#00CED1' }, // Blue
                    { y: cy + 45, color: '#32CD32' }, // Green
                    { y: cy + 100, color: '#FFD700' }  // Yellow
                ];

                // Shape path (Rounded Rect Top)
                c.beginPath();
                c.moveTo(cx - 60, cy + 100); // Bottom Left of body
                c.lineTo(cx - 60, cy - 80);  // Top Left start curve
                c.arc(cx, cy - 80, 60, Math.PI, 0); // Top Curve
                c.lineTo(cx + 60, cy + 100); // Bottom Right
                c.lineTo(cx - 60, cy + 100); // Close

                if (isReference) {
                    // Draw filled stripes clipping to path
                    c.save();
                    c.clip();
                    const h = 220 / 5;
                    let currY = cy - 140; // Approx top

                    // Manual Stripes
                    c.fillStyle = '#FF4500'; c.fillRect(cx - 60, cy - 140, 120, 50); // Top
                    c.fillStyle = '#FF69B4'; c.fillRect(cx - 60, cy - 90, 120, 45);
                    c.fillStyle = '#00CED1'; c.fillRect(cx - 60, cy - 45, 120, 45);
                    c.fillStyle = '#32CD32'; c.fillRect(cx - 60, cy, 120, 45);
                    c.fillStyle = '#FFD700'; c.fillRect(cx - 60, cy + 45, 120, 55); // Bottom
                    c.restore();
                }

                // Outline
                c.strokeStyle = '#000000';
                c.lineWidth = 5;
                c.stroke();

                // Stripe Lines
                c.beginPath();
                c.moveTo(cx - 60, cy - 90); c.lineTo(cx + 60, cy - 90);
                c.moveTo(cx - 60, cy - 45); c.lineTo(cx + 60, cy - 45);
                c.moveTo(cx - 60, cy); c.lineTo(cx + 60, cy);
                c.moveTo(cx - 60, cy + 45); c.lineTo(cx + 60, cy + 45);
                c.stroke();
            },
            sun: (c) => {
                const cx = width / 2, cy = height / 2, r = 70;

                // Rays
                for (let i = 0; i < 12; i++) {
                    c.beginPath();
                    const angle = (i * Math.PI) / 6;
                    c.moveTo(cx, cy);
                    c.lineTo(cx + Math.cos(angle) * (r + 40), cy + Math.sin(angle) * (r + 40));
                    c.strokeStyle = isReference ? '#FFA500' : '#000000';
                    c.lineWidth = 6;
                    c.stroke();
                }

                // Initial Circle
                c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
                c.fillStyle = isReference ? '#FFD700' : '#FFFFFF';
                c.fill();
                c.strokeStyle = '#000000'; c.lineWidth = 4; c.stroke();

                // Face
                if (isReference) {
                    c.fillStyle = '#000000';
                    c.beginPath(); c.arc(cx - 25, cy - 15, 6, 0, Math.PI * 2); c.fill();
                    c.beginPath(); c.arc(cx + 25, cy - 15, 6, 0, Math.PI * 2); c.fill();
                    c.beginPath(); c.arc(cx, cy + 15, 25, 0, Math.PI, false); c.stroke();
                }
            },
            flower: (c) => {
                const cx = width / 2, cy = height / 2 - 20;
                // Stem
                c.beginPath(); c.moveTo(cx, cy + 50); c.lineTo(cx, height - 20);
                c.strokeStyle = isReference ? '#228B22' : '#000000'; c.lineWidth = 8; c.stroke();

                // Petals
                for (let i = 0; i < 6; i++) {
                    c.beginPath();
                    const angle = (i * Math.PI * 2) / 6;
                    const px = cx + Math.cos(angle) * 50;
                    const py = cy + Math.sin(angle) * 50;
                    c.arc(px, py, 35, 0, Math.PI * 2);
                    c.fillStyle = isReference ? '#FF69B4' : '#FFFFFF';
                    c.fill();
                    c.strokeStyle = '#000000'; c.lineWidth = 3; c.stroke();
                }
                // Center
                c.beginPath(); c.arc(cx, cy, 30, 0, Math.PI * 2);
                c.fillStyle = isReference ? '#FFFF00' : '#FFFFFF'; c.fill();
                c.strokeStyle = '#000000'; c.lineWidth = 3; c.stroke();
            },
            house: (c) => {
                const bX = width / 2 - 100, bY = height / 2;
                // Base
                c.beginPath(); c.rect(bX, bY, 200, 150);
                c.fillStyle = isReference ? '#ADD8E6' : '#FFFFFF'; c.fill();
                c.strokeStyle = '#000000'; c.stroke();
                // Roof
                c.beginPath(); c.moveTo(bX - 20, bY); c.lineTo(width / 2, bY - 100); c.lineTo(bX + 220, bY); c.closePath();
                c.fillStyle = isReference ? '#CD5C5C' : '#FFFFFF'; c.fill();
                c.stroke();
                // Door
                c.beginPath(); c.rect(width / 2 - 25, bY + 70, 50, 80);
                c.fillStyle = isReference ? '#8B4513' : '#FFFFFF'; c.fill();
                c.stroke();
            },
            car: (c) => {
                // Simple Car
                c.beginPath();
                c.moveTo(100, 300); c.lineTo(100, 250); c.lineTo(150, 250); c.lineTo(200, 200);
                c.lineTo(400, 200); c.lineTo(450, 250); c.lineTo(500, 250); c.lineTo(500, 300);
                c.closePath();
                c.fillStyle = isReference ? '#FF0000' : '#FFFFFF'; c.fill();
                c.strokeStyle = '#000000'; c.lineWidth = 4; c.stroke();
                // Wheels
                c.beginPath(); c.arc(150, 300, 25, 0, Math.PI * 2);
                c.fillStyle = '#000000'; c.fill();
                c.beginPath(); c.arc(450, 300, 25, 0, Math.PI * 2);
                c.fillStyle = '#000000'; c.fill();
            },
            fish: (c) => {
                const cx = width / 2, cy = height / 2;
                c.beginPath(); c.ellipse(cx, cy, 100, 60, 0, 0, Math.PI * 2);
                c.fillStyle = isReference ? '#FFA500' : '#FFFFFF'; c.fill();
                c.strokeStyle = '#000000'; c.lineWidth = 4; c.stroke();
                // Tail
                c.beginPath(); c.moveTo(cx - 100, cy); c.lineTo(cx - 150, cy - 50); c.lineTo(cx - 150, cy + 50); c.closePath();
                c.fillStyle = isReference ? '#FFA500' : '#FFFFFF'; c.fill();
                c.stroke();
            }
        };

        if (drawFn[type]) {
            drawFn[type](ctx);
        }
    };

    const loadTemplate = (tmplId) => {
        setActiveTemplate(tmplId);
        setShowTemplates(false);
        setTargetPrompt(null);

        // 1. Draw Reference (Visible if not blank)
        const refCanvas = refCanvasRef.current;
        if (refCanvas) {
            const ctx = refCanvas.getContext('2d');
            if (tmplId === 'blank') {
                ctx.clearRect(0, 0, refCanvas.width, refCanvas.height);
            } else {
                drawTemplate(tmplId, ctx, refCanvas.width, refCanvas.height, true); // True = Colored
            }
        }

        // 2. Draw Outline on Main Canvas
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (tmplId === 'blank') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height); // Clear to white
            } else {
                drawTemplate(tmplId, ctx, canvas.width, canvas.height, false); // False = Outline only
            }
        }
    };

    // Initial Setup
    useEffect(() => {
        if (activeTemplate === 'blank') generateNewPrompt();

        const canvas = canvasRef.current;
        const refCanvas = refCanvasRef.current;

        if (canvas && refCanvas) {
            // Set Resolutions
            canvas.width = canvas.offsetWidth;
            canvas.height = canvas.offsetHeight;
            refCanvas.width = refCanvas.offsetWidth;
            refCanvas.height = refCanvas.offsetHeight;

            // Initial Draw
            const ctx = canvas.getContext('2d');
            const refCtx = refCanvas.getContext('2d');

            if (activeTemplate !== 'blank') {
                drawTemplate(activeTemplate, refCtx, refCanvas.width, refCanvas.height, true); // Reference
                drawTemplate(activeTemplate, ctx, canvas.width, canvas.height, false); // Drawing
            } else {
                // Clear
                ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
                refCtx.clearRect(0, 0, refCanvas.width, refCanvas.height);
            }
        }
    }, [activeTemplate, generateNewPrompt]);


    // --- Drawing Logic (Standard) ---
    const startDrawing = (e) => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const { offsetX, offsetY } = getCoordinates(e);

        if (tool !== 'brush' && tool !== 'eraser') {
            snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
            startPos.current = { x: offsetX, y: offsetY };
        }
        ctx.beginPath();
        ctx.moveTo(offsetX, offsetY);
        setIsDrawing(true);
    };

    const draw = (e) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const { offsetX, offsetY } = getCoordinates(e);

        ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
        ctx.lineWidth = brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (tool === 'brush' || tool === 'eraser') {
            ctx.lineTo(offsetX, offsetY);
            ctx.stroke();
        } else {
            // Shapes Logic (omitted for brevity, assume standardized)
            ctx.putImageData(snapshotRef.current, 0, 0);
            ctx.beginPath();
            // ... simple rect for now to save space, user focused on brush
            const w = offsetX - startPos.current.x;
            const h = offsetY - startPos.current.y;
            if (tool === 'rect') ctx.strokeRect(startPos.current.x, startPos.current.y, w, h);
            ctx.stroke();
        }
    };

    const stopDrawing = () => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.closePath();
        setIsDrawing(false);
    };

    const getCoordinates = (e) => {
        const canvas = canvasRef.current;
        if (e.touches && e.touches[0]) {
            const rect = canvas.getBoundingClientRect();
            return {
                offsetX: e.touches[0].clientX - rect.left,
                offsetY: e.touches[0].clientY - rect.top
            };
        }
        return { offsetX: e.nativeEvent.offsetX, offsetY: e.nativeEvent.offsetY };
    };

    const clearCanvas = () => {
        loadTemplate(activeTemplate); // Reloads template (clean slate)
    };

    const evaluateArt = async () => {
        setLoading(true);
        try {
            const canvas = canvasRef.current;
            const image = canvas.toDataURL('image/png'); // Gets Base64 encoded png

            const response = await fetch('http://localhost:5000/api/art-eval', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    childAge: childProfile?.age || 5,
                    childId: childProfile?._id,
                    target: activeTemplate !== 'blank' ? activeTemplate : targetPrompt,
                    image: image
                })
            });
            const data = await response.json();
            setFeedback(data);
            if (data.score?.includes('5') || data.score?.includes('4')) {
                confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
            }
        } catch (error) {
            console.error("Evaluation failed", error);
        } finally {
            setLoading(false);
        }
    };

    const colors = ['#000000', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FFA500', '#800080', '#FFC0CB', '#8B4513', '#FFFFFF'];

    return (
        <div className="h-[90vh] bg-[#FDD835] rounded-3xl p-4 shadow-2xl overflow-hidden flex flex-col font-sans select-none border-[6px] border-[#FBC02D]">

            {/* Top Bar */}
            <div className="flex justify-between items-center mb-4 bg-white/40 p-2 rounded-2xl backdrop-blur-md">
                <button onClick={onBack} className="bg-white hover:bg-gray-50 text-yellow-600 p-2 rounded-xl shadow-sm border-2 border-yellow-400">
                    <ArrowLeft size={28} />
                </button>
                <div className="flex items-center gap-2 bg-white px-6 py-2 rounded-full border-2 border-yellow-400 shadow-sm">
                    <span className="text-2xl">🎨</span>
                    <h2 className="text-2xl font-bold text-yellow-800">Magic Painter</h2>
                </div>
                <button onClick={evaluateArt} disabled={loading} className="bg-gradient-to-r from-pink-500 to-purple-600 text-white px-6 py-2 rounded-full font-bold shadow-lg animate-pulse hover:scale-105 transition-transform flex items-center gap-2">
                    {loading ? 'Analyzing...' : 'Done'}
                </button>
            </div>

            {/* Main Workspace: Split Screen */}
            <div className="flex-1 flex gap-4 overflow-hidden">

                {/* Tools Sidebar */}
                <div className="w-20 bg-white rounded-2xl flex flex-col items-center py-4 gap-4 shadow-lg border-2 border-[#fff9c4]">

                    {/* Template Picker */}
                    <div className="relative group">
                        <button
                            onClick={() => setShowTemplates(!showTemplates)}
                            className="p-3 bg-yellow-100 text-yellow-700 rounded-2xl hover:bg-yellow-200 transition-colors border-2 border-yellow-300">
                            <PayImageIcon size={24} />
                            <span className="text-[10px] font-bold block mt-1">Look</span>
                        </button>

                        {/* Template Dropdown */}
                        {showTemplates && (
                            <div className="absolute left-full top-0 ml-2 bg-white p-3 rounded-2xl shadow-xl w-48 grid grid-cols-2 gap-2 z-50 border-4 border-yellow-300">
                                {templates.map(t => (
                                    <button key={t.id} onClick={() => loadTemplate(t.id)} className="flex flex-col items-center p-2 rounded-xl hover:bg-yellow-50 border border-transparent hover:border-yellow-200">
                                        <span className="text-2xl">{t.icon}</span>
                                        <span className="text-xs font-bold text-gray-600">{t.label}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="w-12 h-0.5 bg-gray-200 rounded-full"></div>

                    {/* Brushes */}
                    <button onClick={() => setTool('brush')} className={`p-3 rounded-2xl transition-all ${tool === 'brush' ? 'bg-indigo-500 text-white shadow-md scale-110' : 'text-gray-400 hover:bg-gray-100'}`}>
                        <Brush size={24} />
                    </button>
                    <button onClick={() => setTool('eraser')} className={`p-3 rounded-2xl transition-all ${tool === 'eraser' ? 'bg-pink-500 text-white shadow-md scale-110' : 'text-gray-400 hover:bg-gray-100'}`}>
                        <Eraser size={24} />
                    </button>
                    <button onClick={clearCanvas} className="mt-auto p-3 text-red-400 hover:bg-red-50 rounded-2xl">
                        <Trash2 size={24} />
                    </button>
                </div>

                {/* Left: Look & Draw Reference (Only if template active) */}
                {activeTemplate !== 'blank' && (
                    <div className="w-1/3 bg-white rounded-3xl border-4 border-yellow-400 shadow-inner flex flex-col overflow-hidden relative">
                        <div className="bg-yellow-300 py-1 text-center font-bold text-yellow-900 text-xs tracking-widest uppercase">
                            Look & Draw
                        </div>
                        <div className="flex-1 relative bg-[url('https://www.transparenttextures.com/patterns/graphy.png')]">
                            <canvas ref={refCanvasRef} className="w-full h-full object-contain" />
                        </div>
                    </div>
                )}

                {/* Right: Drawing Canvas */}
                <div className="flex-1 bg-white rounded-3xl border-4 border-white shadow-xl flex flex-col relative overflow-hidden">
                    <canvas
                        ref={canvasRef}
                        onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing}
                        className="w-full h-full cursor-crosshair touch-none"
                    />

                    {/* Color Palette (Floating) */}
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 p-2 rounded-full shadow-lg border border-gray-100 flex flex-col gap-2 backdrop-blur-sm">
                        {colors.map(c => (
                            <button
                                key={c}
                                onClick={() => setColor(c)}
                                className={`w-8 h-8 rounded-full border-2 border-gray-100 shadow-sm transition-transform hover:scale-110 ${color === c ? 'scale-125 ring-2 ring-indigo-400 z-10' : ''}`}
                                style={{ backgroundColor: c }}
                            />
                        ))}
                    </div>
                </div>

            </div>

            {/* Feedback Overlay */}
            {feedback && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
                    <div className="bg-white rounded-[3rem] p-8 max-w-lg w-full shadow-2xl relative border-8 border-yellow-300 animate-in zoom-in-95 duration-300">
                        <button onClick={() => setFeedback(null)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-800 bg-gray-100 rounded-full w-10 h-10 font-bold">✕</button>

                        <div className="text-center">
                            <div className="text-7xl mb-4 animate-bounce">🦉</div>
                            <h3 className="text-3xl font-bold text-indigo-900 mb-2 font-comic">Professor Owl Says:</h3>
                            <div className="bg-yellow-50 p-4 rounded-2xl border-2 border-yellow-100 mb-6 mx-4">
                                <p className="text-lg text-indigo-800 font-medium">&quot;{feedback.feedback}&quot;</p>
                            </div>
                            <div className="grid grid-cols-3 gap-3 mb-6">
                                <div className="bg-purple-50 p-3 rounded-2xl">
                                    <div className="text-[10px] font-black text-purple-400 uppercase">Score</div>
                                    <div className="text-2xl font-black text-purple-600">{feedback.score}</div>
                                </div>
                                <div className="bg-pink-50 p-3 rounded-2xl">
                                    <div className="text-[10px] font-black text-pink-400 uppercase">Creativity</div>
                                    <div className="text-sm font-bold text-pink-600 mt-1">{feedback.creativity}</div>
                                </div>
                                <div className="bg-green-50 p-3 rounded-2xl">
                                    <div className="text-[10px] font-black text-green-400 uppercase">Seen</div>
                                    <div className="text-sm font-bold text-green-600 mt-1">{feedback.recognition}</div>
                                </div>
                            </div>
                            <button onClick={() => setFeedback(null)} className="bg-indigo-600 hover:bg-indigo-700 text-white w-full py-4 rounded-2xl font-bold text-xl shadow-xl transition-transform active:scale-95">
                                Try Another! 🎨
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ArtCard;
