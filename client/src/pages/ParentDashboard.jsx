import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ProfileForm from '../components/parent/ProfileForm';
import ActivityGenerator from '../components/parent/ActivityGenerator';
import { Users, BookOpen, LineChart, RefreshCw, LogOut, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { LineChart as RechartLine, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const ProgressChart = ({ logs }) => {
    // Process logs into data for chart
    const data = (logs || []).map((log) => ({
        name: new Date(log.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        score: log.score || 0,
        activity: log.activityName
    })).slice(-10); // Last 10

    if (!data.length) return <div className="text-gray-400 italic text-sm p-4 text-center">Play some games to see progress!</div>;

    return (
        <div className="h-48 w-full mt-4 bg-white rounded-xl p-2 border border-indigo-50">
            <h4 className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider ml-2">Performance Trend</h4>
            <ResponsiveContainer width="100%" height="100%">
                <RechartLine data={data}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E0E7FF" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 'auto']} />
                    <Tooltip
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                        itemStyle={{ color: '#4F46E5', fontWeight: 'bold' }}
                    />
                    <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={3} dot={{ r: 4, fill: '#6366f1' }} activeDot={{ r: 6 }} />
                </RechartLine>
            </ResponsiveContainer>
        </div>
    );
};

const ProgressReport = ({ childId }) => {
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(false);

    const fetchReport = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:5000/api/parent/report/${childId}`);
            const data = await res.json();
            setReport(data.report);
        } catch (err) {
            console.error("Failed to fetch report", err);
        } finally {
            setLoading(false);
        }
    }, [childId]);

    // Auto-fetch on mount/change
    useEffect(() => {
        if (childId) fetchReport();
    }, [childId, fetchReport]);

    return (
        <div className="mt-6 pt-6 border-t border-gray-100">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <LineChart size={20} className="text-indigo-500" /> Developmental Insights
                </h3>
                <button
                    onClick={fetchReport}
                    disabled={loading}
                    className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                >
                    <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
                </button>
            </div>

            <div className="bg-indigo-50/50 rounded-xl p-4 text-sm text-gray-700 leading-relaxed border border-indigo-100">
                {loading ? (
                    <div className="flex items-center gap-2 text-indigo-400">
                        <RefreshCw className="animate-spin" /> Analyzing recent activity...
                    </div>
                ) : report ? (
                    <div className="prose prose-indigo prose-sm max-w-none">
                        <ReactMarkdown>{report}</ReactMarkdown>
                    </div>
                ) : (
                    <p className="text-gray-400 italic">No activity data yet. Check back later!</p>
                )}
            </div>
        </div>
    );
};

const ParentDashboard = () => {
    const navigate = useNavigate();
    const [selectedChild, setSelectedChild] = useState(null);
    const [profiles, setProfiles] = useState([]);
    const [isSyncing, setIsSyncing] = useState(false);

    // Fetch profiles on mount
    useEffect(() => {
        const fetchProfiles = async () => {
            try {
                const res = await fetch('http://localhost:5000/api/children');
                if (res.ok) {
                    const data = await res.json();
                    setProfiles(data);
                }
            } catch (err) {
                console.error("Failed to fetch profiles", err);
            }
        };
        fetchProfiles();
    }, []);

    const handleProfileCreated = (newProfile) => {
        setProfiles(prev => [newProfile, ...prev]);
        setSelectedChild(newProfile);
    };

    const handleDeleteProfile = async (id) => {
        try {
            const res = await fetch(`http://localhost:5000/api/child/${id}`, { method: 'DELETE' });
            if (res.ok) {
                setProfiles(prev => prev.filter(p => p._id !== id));
                if (selectedChild?._id === id) setSelectedChild(null);
            } else {
                alert("Failed to delete profile");
            }
        } catch (err) {
            console.error("Delete failed", err);
            alert("Error deleting profile");
        }
    };

    const handleSyncPinecone = async () => {
        setIsSyncing(true);
        try {
            const res = await fetch('http://localhost:5000/api/sync-pinecone', { method: 'POST' });
            const data = await res.json();
            alert(data.message || "Sync complete!");
        } catch (err) {
            console.error("Sync failed", err);
            alert("Failed to sync with AI memory");
        } finally {
            setIsSyncing(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6 font-sans">
            <header className="mb-8 flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">Parent Dashboard</h1>
                    <p className="text-gray-500">Manage development and generate insights</p>
                </div>
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 text-gray-600 hover:text-red-600 font-medium transition-colors"
                    >
                        <LogOut size={20} />
                        Exit
                    </button>
                    <div className="bg-white p-2 rounded-full shadow-sm">
                        {/* Mock User Avatar */}
                        <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-700 font-bold">P</div>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Left Col: Profiles */}
                <div className="space-y-6">
                    <ProfileForm onProfileCreated={handleProfileCreated} />

                    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                                <Users className="text-indigo-500" /> Your Children
                            </h3>
                            <button
                                onClick={handleSyncPinecone}
                                disabled={isSyncing}
                                className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full hover:bg-indigo-100 border border-indigo-200 transition-colors flex items-center gap-1"
                                title="Sync AI Memory with Database"
                            >
                                <RefreshCw size={12} className={isSyncing ? 'animate-spin' : ''} />
                                {isSyncing ? 'Syncing...' : 'Sync AI'}
                            </button>
                        </div>

                        {profiles.length === 0 ? (
                            <p className="text-gray-400 italic text-sm">No profiles yet. Add one above.</p>
                        ) : (
                            <div className="space-y-3">
                                {profiles.map(child => (
                                    <div
                                        key={child._id}
                                        className={`p-3 rounded-xl border transition-all flex justify-between items-center group ${selectedChild?._id === child._id ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300'}`}
                                        onClick={() => setSelectedChild(child)}
                                    >
                                        <div className="flex-1 cursor-pointer">
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-gray-700">{child.name}</span>
                                                <span className="text-xs bg-gray-200 px-2 py-1 rounded-full text-gray-600">{child.age} yrs</span>
                                            </div>
                                            <div className="text-xs text-gray-500 mt-1 truncate">
                                                {child.interests.join(', ')}
                                            </div>
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (window.confirm(`Are you sure you want to delete ${child.name}? This cannot be undone.`)) {
                                                    handleDeleteProfile(child._id);
                                                }
                                            }}
                                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                                            title="Delete Profile"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Col: Tools */}
                <div className="lg:col-span-2">
                    {selectedChild ? (
                        <>
                            <div className="bg-white rounded-2xl p-6 shadow-sm border border-indigo-100 mb-6">
                                <h2 className="text-2xl font-bold text-indigo-900 mb-2">
                                    Focusing on <span className="text-indigo-600">{selectedChild.name}</span>
                                </h2>
                                <div className="flex flex-wrap gap-2 mb-4">
                                    {selectedChild.challenges.map((c, i) => (
                                        <span key={i} className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-sm">🎯 {c}</span>
                                    ))}
                                </div>



                                <ProgressChart logs={selectedChild.activityLog} />

                                {/* --- RECENT ACTIVITY LIST --- */}
                                <div className="mt-6 bg-white rounded-xl p-4 border border-indigo-50">
                                    <h4 className="text-xs font-bold text-gray-500 mb-3 uppercase tracking-wider ml-1">Recent Activity</h4>
                                    <div className="space-y-3">
                                        {(selectedChild.activityLog || []).slice(-5).reverse().map((log, idx) => (
                                            <div key={idx} className="flex items-start gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors border-b border-gray-50 last:border-0">
                                                <div className={`p-2 rounded-full ${log.activityType === 'art' ? 'bg-pink-100 text-pink-600' : 'bg-indigo-100 text-indigo-600'}`}>
                                                    {log.activityType === 'art' ? '🎨' : '📚'}
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex justify-between">
                                                        <span className="font-bold text-gray-700 text-sm">{log.activityName}</span>
                                                        <span className="text-xs text-gray-400">{new Date(log.timestamp).toLocaleDateString()}</span>
                                                    </div>
                                                    <p className="text-xs text-gray-500 mt-1">{log.details}</p>
                                                    {log.score && <span className="inline-block mt-1 text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Score: {log.score}</span>}
                                                </div>
                                            </div>
                                        ))}
                                        {(!selectedChild.activityLog || selectedChild.activityLog.length === 0) && (
                                            <p className="text-sm text-gray-400 italic text-center py-2">No activities yet.</p>
                                        )}
                                    </div>
                                </div>
                                {/* --------------------------- */}

                                <ProgressReport childId={selectedChild._id} />
                            </div>

                            <ActivityGenerator childId={selectedChild._id} />
                        </>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-300 rounded-3xl p-12">
                            <BookOpen className="w-16 h-16 mb-4 opacity-50" />
                            <p className="text-lg">Select or create a child profile to generate activities.</p>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

export default ParentDashboard;
