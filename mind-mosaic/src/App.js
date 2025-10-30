import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signInAnonymously, 
    onAuthStateChanged, 
    signOut,
    sendPasswordResetEmail // Import for password reset
} from 'firebase/auth';
import { getFirestore, doc, setDoc, collection, onSnapshot, query, updateDoc } from 'firebase/firestore';

// A simple SVG icon for the play button
const PlayIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="5 3 19 12 5 21 5 3"></polygon>
    </svg>
);

// A simple SVG icon for the pause button
const PauseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="6" y="4" width="4" height="16"></rect>
        <rect x="14" y="4" width="4" height="16"></rect>
    </svg>
);

// A simple SVG icon for the finish flag
const FlagIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
        <line x1="4" y1="22" x2="4" y2="15"></line>
    </svg>
);

// A simple SVG icon for settings
const SettingsIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3"></circle>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
    </svg>
);

// Icons for editing controls
const EditIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>);
const SaveIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>);
const CancelIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>);

// Icons for focus level
const HighFocusIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 2.085c.347-.053.7-.085 1.06-.085 4.142 0 7.5 3.358 7.5 7.5 0 .36-.032.713-.085 1.06M14.5 21.915c-.347.053-.7.085-1.06.085-4.142 0-7.5-3.358-7.5-7.5 0-.36.032-.713.085-1.06m5.55-3.355a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/><path d="M2 12h5m10 0h5"/></svg>);
const LowFocusIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 10a4 4 0 0 0-4-4h-1.26A8 8 0 1 0 4 16.25"/><path d="M8 18h9a4 4 0 0 0 0-8h-1"/></svg>);


// Settings Modal Component
const SettingsModal = ({ settings, setSettings, onClose }) => {
    const [localSettings, setLocalSettings] = useState(settings);

    const handleSave = () => {
        setSettings(localSettings);
        onClose();
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setLocalSettings(prev => ({ ...prev, [name]: parseInt(value, 10) || 0 }));
    };

    return (
        <div className="fixed inset-0 bg-black/60 z-20 flex items-center justify-center p-4">
            <div className="bg-slate-800 w-full max-w-sm rounded-2xl shadow-lg p-6 border border-slate-700">
                <h2 className="text-xl font-bold text-indigo-400 mb-6 text-center">Pomodoro Settings</h2>
                <div className="space-y-4">
                    <div>
                        <label htmlFor="work" className="block text-sm font-medium text-slate-300 mb-1">Work Duration (minutes)</label>
                        <input type="number" id="work" name="work" value={localSettings.work} onChange={handleChange} className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"/>
                    </div>
                    <div>
                        <label htmlFor="shortBreak" className="block text-sm font-medium text-slate-300 mb-1">Short Break (minutes)</label>
                        <input type="number" id="shortBreak" name="shortBreak" value={localSettings.shortBreak} onChange={handleChange} className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"/>
                    </div>
                    <div>
                        <label htmlFor="longBreak" className="block text-sm font-medium text-slate-300 mb-1">Long Break (minutes)</label>
                        <input type="number" id="longBreak" name="longBreak" value={localSettings.longBreak} onChange={handleChange} className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"/>
                    </div>
                </div>
                <div className="mt-8 flex justify-end space-x-3">
                    <button onClick={onClose} className="px-4 py-2 rounded-lg text-slate-300 hover:bg-slate-700 transition-colors">Cancel</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-semibold">Save</button>
                </div>
            </div>
        </div>
    );
};

// --- NEW --- Focus Rating Modal Component
const FocusRatingModal = ({ onRate }) => {
    return (
        <div className="fixed inset-0 bg-black/60 z-30 flex items-center justify-center p-4">
            <div className="bg-slate-800 w-full max-w-sm rounded-2xl shadow-lg p-6 border border-slate-700 text-center">
                <h2 className="text-xl font-bold text-white mb-4">Rate Your Session</h2>
                <p className="text-slate-300 mb-6">How was the focus quality of the session you just completed?</p>
                <div className="flex justify-center gap-4">
                    <button
                        onClick={() => onRate('high')}
                        className="flex w-full items-center justify-center gap-2 px-4 py-3 rounded-lg transition-colors bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                        <HighFocusIcon /> High Focus
                    </button>
                    <button
                        onClick={() => onRate('low')}
                        className="flex w-full items-center justify-center gap-2 px-4 py-3 rounded-lg transition-colors bg-amber-600 text-white hover:bg-amber-700"
                    >
                        <LowFocusIcon /> Low Focus
                    </button>
                </div>
            </div>
        </div>
    );
};


// Authentication Screen Component
const AuthScreen = ({ onLogin }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoginMode, setIsLoginMode] = useState(true);
    const [message, setMessage] = useState(''); // Handles both errors and success messages
    const [loading, setLoading] = useState(false);
    const [resetLoading, setResetLoading] = useState(false); // Separate loading for reset

    const handleAuth = async () => {
        setLoading(true);
        setMessage('');
        try {
            const auth = getAuth();
            if (isLoginMode) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                await createUserWithEmailAndPassword(auth, email, password);
            }
        } catch (err) {
            setMessage(err.message);
        }
        setLoading(false);
    };

    const handleGuestLogin = async () => {
        setLoading(true);
        setMessage('');
        try {
            const auth = getAuth();
            await signInAnonymously(auth);
        } catch (err) {
            setMessage(err.message);
        }
        setLoading(false);
    };

    // Password Reset Handler
    const handlePasswordReset = async () => {
        if (!email) {
            setMessage('Please enter your email to reset your password.');
            return;
        }
        setResetLoading(true);
        setMessage('');
        try {
            const auth = getAuth();
            await sendPasswordResetEmail(auth, email);
            setMessage('Password reset email sent! Check your inbox.');
        } catch (err) {
            setMessage(err.message);
        }
        setResetLoading(false);
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 p-4">
            <div className="w-full max-w-sm bg-slate-800 rounded-2xl shadow-2xl p-6 md:p-8">
                <h1 className="text-3xl font-bold tracking-tight text-indigo-400 mb-2 text-center">Mind Mosaic</h1>
                <p className="text-sm text-slate-400 mb-8 text-center">Your focus and productivity partner.</p>
                <div className="space-y-4">
                    <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-900 text-white border border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    {isLoginMode && (
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-slate-900 text-white border border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                    )}
                    {!isLoginMode && (
                        <input
                            type="password"
                            placeholder="Create Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-slate-900 text-white border border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                    )}
                </div>
                {/* Updated message display to handle success (green) and error (red) */}
                {message && (
                    <p className={`text-sm text-center mt-4 ${message.startsWith('Password reset') ? 'text-green-400' : 'text-red-400'}`}>
                        {message}
                    </p>
                )}
                <button
                    onClick={handleAuth}
                    disabled={loading}
                    className="w-full mt-6 bg-indigo-600 text-white font-semibold rounded-lg p-3 hover:bg-indigo-700 transition-colors disabled:bg-slate-700"
                >
                    {loading ? 'Processing...' : isLoginMode ? 'Login' : 'Sign Up'}
                </button>
                
                {isLoginMode && (
                    <button
                        onClick={handlePasswordReset}
                        disabled={resetLoading}
                        className="w-full mt-3 bg-transparent text-indigo-400 text-sm font-medium hover:underline focus:outline-none disabled:opacity-50"
                    >
                        {resetLoading ? 'Sending...' : 'Forgot Password?'}
                    </button>
                )}

                <button
                    onClick={handleGuestLogin}
                    disabled={loading}
                    className="w-full mt-3 bg-slate-700 text-slate-300 font-semibold rounded-lg p-3 hover:bg-slate-600 transition-colors disabled:bg-slate-700"
                >
                    Continue as Guest
                </button>
                <p className="text-center text-sm text-slate-400 mt-4">
                    {isLoginMode ? "Don't have an account?" : "Already have an account?"}{' '}
                    <button onClick={() => setIsLoginMode(!isLoginMode)} className="text-indigo-400 font-medium hover:underline">
                        {isLoginMode ? 'Sign Up' : 'Login'}
                    </button>
                </p>
            </div>
        </div>
    );
};

// Main App Component
export default function App() {
    const [time, setTime] = useState(0); // Display time (in seconds)
    const [isActive, setIsActive] = useState(false);
    const [sessions, setSessions] = useState([]);
    const [mode, setMode] = useState('tracker'); // 'tracker' or 'pomodoro'
    const [pomodoroStatus, setPomodoroStatus] = useState('work'); // 'work', 'shortBreak', 'longBreak'
    const [pomodorosCompleted, setPomodorosCompleted] = useState(0);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [pomodoroSettings, setPomodoroSettings] = useState({ work: 25, shortBreak: 5, longBreak: 15 });
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    
    const [sessionName, setSessionName] = useState('');
    const [subjectTag, setSubjectTag] = useState('');

    // --- NEW --- State to hold session data before rating
    const [sessionToRate, setSessionToRate] = useState(null);

    // State for inline editing of sessions
    const [editingSessionId, setEditingSessionId] = useState(null);
    const [editingName, setEditingName] = useState('');
    const [editingSubject, setEditingSubject] = useState('');
    const [editingFocusLevel, setEditingFocusLevel] = useState('high');


    // Refs for accurate timer logic
    const intervalRef = useRef(null);
    const audioRef = useRef(null);
    const startTimeRef = useRef(0); 
    const pausedTimeRef = useRef(0); 
    const remainingTimeRef = useRef(0); 
    const currentPhaseDurationRef = useRef(0); 

    // Initialise Firebase and connect to Firestore with your specific config
    const firebaseConfig = {
      apiKey: "AIzaSyB9cGF0cjM2D23EbI0CLqHMvXeNvUyx0iI",
      authDomain: "mindmosaic-dv.firebaseapp.com",
      projectId: "mindmosaic-dv",
      storageBucket: "mindmosaic-dv.firebasestorage.app",
      messagingSenderId: "499267088506",
      appId: "1:499267088506:web:e8e8b2a99093beccd10bc3",
      measurementId: "G-HFKH1WFCBK"
    };

    const appId = "mindmosaic-dv"; // Use your projectId for the app ID

    // Initialize Firebase only once
    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);
    const auth = getAuth(app);


    const saveSessionToFirestore = async (newSession) => {
        if (!user || user.isAnonymous) return;
        try {
            const docRef = doc(db, `/artifacts/${appId}/users/${user.uid}/sessions`, newSession.id.toString());
            await setDoc(docRef, newSession);
        } catch (e) {
            console.error("Error adding document: ", e);
        }
    };

    const fetchSessionsFromFirestore = async () => {
        if (!user || user.isAnonymous) {
            setSessions([]);
            return;
        }

        try {
            const q = query(collection(db, `/artifacts/${appId}/users/${user.uid}/sessions`));
            const unsubscribe = onSnapshot(q, (querySnapshot) => {
                const fetchedSessions = [];
                querySnapshot.forEach((doc) => {
                    fetchedSessions.push(doc.data());
                });
                // Sort sessions by date descending
                setSessions(fetchedSessions.sort((a, b) => b.id - a.id));
            });
            return () => unsubscribe();
        } catch (e) {
            console.error("Error fetching documents: ", e);
            setSessions([]);
        }
    };

    // Firebase Auth State Listener
    useEffect(() => {
        if (!auth) {
            setLoading(false);
            return;
        }

        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                setUser(null);
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, [auth]);

    // Fetch sessions when user changes
    useEffect(() => {
        if (user && db) {
            fetchSessionsFromFirestore();
        }
    }, [user, db]);

    // Helper function to get the duration for the current pomodoro status
    const getDurationForStatus = (status) => {
        switch (status) {
            case 'shortBreak':
                return pomodoroSettings.shortBreak * 60;
            case 'longBreak':
                return pomodoroSettings.longBreak * 60;
            case 'work':
            default:
                return pomodoroSettings.work * 60;
        }
    };

    // --- ACCURATE TIMER LOGIC ---
    useEffect(() => {
        if (isActive) {
            intervalRef.current = setInterval(() => {
                const now = Date.now();
                const elapsedSeconds = Math.floor((now - startTimeRef.current) / 1000);

                if (mode === 'tracker') {
                    // Tracker mode: count up
                    setTime(pausedTimeRef.current + elapsedSeconds);
                } else {
                    // Pomodoro mode: count down
                    const remaining = currentPhaseDurationRef.current - elapsedSeconds;
                    setTime(remaining);

                    if (remaining <= 0) {
                        // Clear interval *before* handling cycle end to prevent multiple fires
                        clearInterval(intervalRef.current);
                        handleCycleEnd();
                    }
                }
            }, 1000);
        } else {
            clearInterval(intervalRef.current);
        }
        return () => clearInterval(intervalRef.current);
    }, [isActive, mode, pomodoroSettings]); // Dependencies remain the same

    // When settings change, update the current timer if it's not running
    useEffect(() => {
        if (!isActive && mode === 'pomodoro') {
            const newDuration = getDurationForStatus(pomodoroStatus);
            setTime(newDuration);
            remainingTimeRef.current = newDuration;
            currentPhaseDurationRef.current = newDuration;
        }
    }, [pomodoroSettings, pomodoroStatus, mode, isActive]); // Added dependencies for robustness
    
    // Helper function to get consistent color for subjects
    const subjectColors = [
        { bg: 'bg-red-900', text: 'text-red-300' },
        { bg: 'bg-green-900', text: 'text-green-300' },
        { bg: 'bg-blue-900', text: 'text-blue-300' },
        { bg: 'bg-yellow-900', text: 'text-yellow-300' },
        { bg: 'bg-purple-900', text: 'text-purple-300' },
        { bg: 'bg-pink-900', text: 'text-pink-300' },
        { bg: 'bg-teal-900', text: 'text-teal-300' },
    ];

    const getSubjectColor = (subject) => {
        if (!subject) return { bg: 'bg-slate-700', text: 'text-slate-300' };
        let hash = 0;
        for (let i = 0; i < subject.length; i++) {
            hash = subject.charCodeAt(i) + ((hash << 5) - hash);
        }
        const index = Math.abs(hash % subjectColors.length);
        return subjectColors[index];
    };
    
    // Helper function to get color for focus level
    const getFocusColor = (level) => {
        if (level === 'high') {
            return { bg: 'bg-emerald-900', text: 'text-emerald-300', icon: <HighFocusIcon /> };
        }
        return { bg: 'bg-amber-900', text: 'text-amber-300', icon: <LowFocusIcon /> };
    };


    // This function is now called by the interval when time runs out
    const handleCycleEnd = () => {
        if (audioRef.current) audioRef.current.play();
        setIsActive(false); // Stop the timer

        if (pomodoroStatus === 'work') {
            const session = { 
                id: new Date().getTime(), 
                duration: pomodoroSettings.work * 60, 
                date: new Date().toISOString(), 
                type: 'Pomodoro',
                name: sessionName || `Pomodoro Session`,
                subject: subjectTag || 'General'
                // Focus level will be added in handleSessionRated
            };
            // --- NEW --- Show rating modal instead of saving immediately
            setSessionToRate(session); 
        } else {
            // If finishing a break, just start the next 'work' cycle immediately
            startNextPomodoroPhase('work');
        }
    };

    // --- NEW --- Function to start the next pomodoro phase (called after rating or if it's a break)
    const startNextPomodoroPhase = (nextStatus) => {
        let nextDuration;
        
        if (nextStatus === 'work') {
            nextDuration = pomodoroSettings.work * 60;
        } else {
            const newCompleted = pomodorosCompleted + 1;
            setPomodorosCompleted(newCompleted);
            
            if (newCompleted % 4 === 0) {
                nextStatus = 'longBreak';
                nextDuration = pomodoroSettings.longBreak * 60;
            } else {
                nextStatus = 'shortBreak';
                nextDuration = pomodoroSettings.shortBreak * 60;
            }
        }
        
        setPomodoroStatus(nextStatus);
        setTime(nextDuration);
        currentPhaseDurationRef.current = nextDuration;
        remainingTimeRef.current = nextDuration;
        startTimeRef.current = Date.now(); // Auto-start the next cycle
        setIsActive(true); 
    };

    // --- NEW --- Function called by the FocusRatingModal
    const handleSessionRated = (focusLevel) => {
        if (!sessionToRate) return;

        const finalSession = { ...sessionToRate, focusLevel: focusLevel };
        
        // Save to state and DB
        setSessions(prev => [finalSession, ...prev]);
        saveSessionToFirestore(finalSession);
        
        // Clear inputs and hide modal
        setSessionName('');
        setSubjectTag('');
        setSessionToRate(null);

        if (finalSession.type === 'Pomodoro') {
            // Now that rating is done, start the break
            startNextPomodoroPhase('break'); // 'break' will be auto-converted to short/long
        } else {
            // This was a Tracker session, so just reset
            setIsActive(false);
            setTime(0);
            pausedTimeRef.current = 0;
        }
    };


    const handleStartStop = () => {
        if (isActive) {
            // PAUSING
            setIsActive(false);
            if (mode === 'tracker') {
                pausedTimeRef.current = time; // Store elapsed time
            } else {
                remainingTimeRef.current = time; // Store remaining time
            }
        } else {
            // (RE)STARTING
            setIsActive(true);
            startTimeRef.current = Date.now();
            if (mode === 'pomodoro') {
                // If resuming, use remaining time. If starting fresh, use full duration.
                const duration = getDurationForStatus(pomodoroStatus);
                currentPhaseDurationRef.current = (remainingTimeRef.current > 0 && remainingTimeRef.current < duration)
                    ? remainingTimeRef.current
                    : duration;
                
                setTime(currentPhaseDurationRef.current); // Set display time
            }
        }
    };

    const handleModeChange = (newMode) => {
        setIsActive(false);
        setMode(newMode);
        setSessionName('');
        setSubjectTag('');

        if (newMode === 'tracker') {
            setTime(0);
            pausedTimeRef.current = 0;
        } else {
            const workDuration = pomodoroSettings.work * 60;
            setPomodoroStatus('work');
            setTime(workDuration);
            setPomodorosCompleted(0);
            currentPhaseDurationRef.current = workDuration;
            remainingTimeRef.current = workDuration;
        }
    };

    const toggleSettings = () => {
        if (isActive) {
            handleStartStop(); // Pause the timer if it's running
        }
        setIsSettingsOpen(!isSettingsOpen);
    };

    const handleSaveSession = () => {
        if (time > 0) {
            const session = { 
                id: new Date().getTime(), 
                duration: time, 
                date: new Date().toISOString(), 
                type: 'Tracker',
                name: sessionName || 'Untitled Session',
                subject: subjectTag || 'General'
                // Focus level will be added in handleSessionRated
            };
            // --- NEW --- Show rating modal instead of saving immediately
            setSessionToRate(session);
        }
        setIsActive(false);
        // Don't reset time or inputs here, wait for rating
    };

    const handleLogout = async () => {
        if (auth) {
            await signOut(auth);
        }
    };

    const formatTime = (totalSeconds) => {
        const cleanSeconds = Math.max(0, Math.ceil(totalSeconds)); // Ensure it's never negative and round up
        const hours = Math.floor(cleanSeconds / 3600);
        const minutes = Math.floor((cleanSeconds % 3600) / 60);
        const seconds = cleanSeconds % 60;
        return [hours, minutes, seconds].map(val => val.toString().padStart(2, '0')).join(':');
    };

    const pomodoroPhaseText = {
        work: "Time to Focus",
        shortBreak: "Take a Short Break",
        longBreak: "Take a Long Break"
    }[pomodoroStatus];

    const isBreak = mode === 'pomodoro' && (pomodoroStatus === 'shortBreak' || pomodoroStatus === 'longBreak');
    const backgroundClass = isBreak ? 'bg-sky-900' : 'bg-slate-900';

    // Handlers for editing a session
    const handleEditClick = (session) => {
        setEditingSessionId(session.id);
        setEditingName(session.name);
        setEditingSubject(session.subject);
        setEditingFocusLevel(session.focusLevel || 'high'); // Set editing focus level
    };

    const handleCancelEdit = () => {
        setEditingSessionId(null);
        setEditingName('');
        setEditingSubject('');
        setEditingFocusLevel('high'); // Reset editing focus level
    };

    const handleUpdateSession = async () => {
        if (!editingSessionId) return;
        if (!user || user.isAnonymous) {
            console.log("Cannot update session for guest user.");
            return;
        }

        try {
            const docRef = doc(db, `/artifacts/${appId}/users/${user.uid}/sessions`, editingSessionId.toString());
            await updateDoc(docRef, {
                name: editingName,
                subject: editingSubject,
                focusLevel: editingFocusLevel // Update focus level
            });
            // Reset editing state after successful update
            handleCancelEdit();
        } catch (e) {
            console.error("Error updating document: ", e);
        }
    };


    if (loading) {
        return (
            <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
        );
    }

    if (!user) {
        return <AuthScreen />;
    }

    return (
        <div className={`min-h-screen ${backgroundClass} text-white flex flex-col items-center justify-center font-sans p-4 relative overflow-hidden transition-colors duration-1000 ease-in-out`}>
            {/* --- NEW --- Render Rating Modal */}
            {sessionToRate && <FocusRatingModal onRate={handleSessionRated} />}

            <div className="absolute inset-0 z-0 opacity-5" style={{
                backgroundImage: 'linear-gradient(45deg, #4f46e5 25%, transparent 25%), linear-gradient(-45deg, #4f46e5 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #4f46e5 75%), linear-gradient(-45deg, transparent 75%, #4f46e5 75%)',
                backgroundSize: '20px 20px', backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
            }}></div>
            <div className="w-full flex justify-end p-4 absolute top-0 right-0 z-10">
                <button onClick={handleLogout} className="px-4 py-2 rounded-lg text-slate-300 hover:bg-slate-700 transition-colors text-sm font-semibold">
                    Logout
                </button>
            </div>
            {isSettingsOpen && <SettingsModal settings={pomodoroSettings} setSettings={setPomodoroSettings} onClose={() => setIsSettingsOpen(false)} />}
            <div className="w-full max-w-md mx-auto bg-slate-800/50 backdrop-blur-sm rounded-2xl shadow-2xl p-6 md:p-8 z-10 text-center border border-slate-700">
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-indigo-400 mb-2">Mind Mosaic</h1>
                <div className="flex items-center justify-center mb-6 mt-4">
                    <div className="bg-slate-700/50 p-1 rounded-lg flex justify-center space-x-1 w-full max-w-xs">
                        <button onClick={() => handleModeChange('tracker')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors w-1/2 ${mode === 'tracker' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-600/50'}`}>Tracker</button>
                        <button onClick={() => handleModeChange('pomodoro')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors w-1/2 ${mode === 'pomodoro' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-600/50'}`}>Pomodoro</button>
                    </div>
                    {mode === 'pomodoro' && (
                        <button onClick={toggleSettings} className="ml-3 text-slate-400 hover:text-indigo-400 transition-colors" aria-label="Open settings">
                            <SettingsIcon />
                        </button>
                    )}
                </div>

                <div className="space-y-4 mb-6">
                    <input
                        type="text"
                        placeholder="Session Name (e.g., Chapter 5 Reading)"
                        value={sessionName}
                        onChange={(e) => setSessionName(e.target.value)}
                        className="w-full bg-slate-900/70 border border-slate-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    <input
                        type="text"
                        placeholder="Subject (e.g., Physics, History)"
                        value={subjectTag}
                        onChange={(e) => setSubjectTag(e.target.value)}
                        className="w-full bg-slate-900/70 border border-slate-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    {/* --- REMOVED --- Focus Level Toggle removed from here */}
                </div>

                {mode === 'pomodoro' && <p className="text-indigo-300 mb-4 font-semibold">{pomodoroPhaseText}</p>}

                <div className="bg-slate-900 rounded-lg p-6 mb-8 text-6xl md:text-7xl font-mono tracking-wider tabular-nums shadow-inner border border-slate-700">
                    {formatTime(time)}
                </div>

                <div className="flex items-center justify-center space-x-4">
                    <button onClick={handleStartStop} className={`w-20 h-20 rounded-full flex items-center justify-center text-white transition-all duration-300 ease-in-out shadow-lg focus:outline-none focus:ring-4 focus:ring-opacity-50 ${isActive ? 'bg-yellow-500 hover:bg-yellow-600 focus:ring-yellow-400' : 'bg-green-500 hover:bg-green-600 focus:ring-green-400'}`}>
                        {isActive ? <PauseIcon /> : <PlayIcon />}
                    </button>
                    {mode === 'tracker' && (
                        <button onClick={handleSaveSession} className="px-6 h-20 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed flex items-center gap-2 font-semibold" disabled={(time === 0 && !isActive) || (sessionName === '' || subjectTag === '')}>
                            <FlagIcon /> Finish & Save
                        </button>
                    )}
                </div>
                {mode === 'pomodoro' && <div className="mt-4 text-slate-400">Completed Pomodoros: <span className="font-bold text-indigo-300">{pomodorosCompleted}</span></div>}
            </div>

            {sessions.length > 0 && (
                <div className="w-full max-w-md mx-auto bg-slate-800/50 backdrop-blur-sm rounded-2xl shadow-2xl p-6 md:p-8 z-10 mt-8 border border-slate-700">
                    <h2 className="text-2xl font-bold text-indigo-400 mb-4 text-center">Session History</h2>
                    <ul className="space-y-3 text-left max-h-72 overflow-y-auto pr-2">
                        {sessions.map(session => {
                            const isEditing = editingSessionId === session.id;
                            const subjectColor = getSubjectColor(isEditing ? editingSubject : session.subject);
                            // Get focus color based on editing or saved state
                            const focusColor = getFocusColor(isEditing ? editingFocusLevel : session.focusLevel);
                            
                            return (
                                <li key={session.id} className={`bg-slate-900 p-3 rounded-lg border transition-colors ${isEditing ? 'border-indigo-500' : 'border-slate-700'}`}>
                                    {isEditing ? (
                                        // EDIT MODE
                                        <div className="space-y-3">
                                            <input
                                                type="text"
                                                value={editingName}
                                                onChange={(e) => setEditingName(e.target.value)}
                                                placeholder="Untitled Session"
                                                className="w-full bg-slate-800 border border-slate-600 rounded-md p-2 text-white font-bold focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                                            />
                                            <input
                                                type="text"
                                                value={editingSubject}
                                                onChange={(e) => setEditingSubject(e.target.value)}
                                                placeholder="General"
                                                className="w-full bg-slate-800 border border-slate-600 rounded-md p-2 text-white text-sm focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                                            />
                                            {/* Focus Level Toggle for Editing */}
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => setEditingFocusLevel('high')}
                                                    className={`flex items-center gap-2 px-3 py-1 rounded-md text-xs transition-colors ${editingFocusLevel === 'high' ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                                                >
                                                    <HighFocusIcon /> High
                                                </button>
                                                <button
                                                    onClick={() => setEditingFocusLevel('low')}
                                                    className={`flex items-center gap-2 px-3 py-1 rounded-md text-xs transition-colors ${editingFocusLevel === 'low' ? 'bg-amber-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                                                >
                                                    <LowFocusIcon /> Low
                                                </button>
                                            </div>
                                            <div className="flex justify-end items-center gap-2 mt-2">
                                                <span className="font-mono text-lg text-indigo-300 mr-auto">{formatTime(session.duration)}</span>
                                                <button onClick={handleCancelEdit} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-md transition-colors"><CancelIcon /></button>
                                                <button onClick={handleUpdateSession} className="p-2 text-green-400 hover:text-white hover:bg-green-600 rounded-md transition-colors"><SaveIcon /></button>
                                            </div>
                                        </div>
                                    ) : (
                                        // DISPLAY MODE
                                        <div className="flex justify-between items-center">
                                            <div className="flex-grow pr-4 overflow-hidden">
                                                <p className="font-bold text-white truncate">{session.name}</p>
                                                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${session.type === 'Pomodoro' ? 'bg-green-900 text-green-300' : 'bg-sky-900 text-sky-300'}`}>{session.type}</span>
                                                    {session.subject && (
                                                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${subjectColor.bg} ${subjectColor.text}`}>
                                                            {session.subject}
                                                        </span>
                                                    )}
                                                    {/* Display Focus Level Tag */}
                                                    <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${focusColor.bg} ${focusColor.text}`}>
                                                        {focusColor.icon}
                                                        {session.focusLevel === 'low' ? 'Low Focus' : 'High Focus'}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 flex-shrink-0">
                                                <div className="flex-shrink-0 text-right">
                                                    <span className="font-mono text-lg text-indigo-300 bg-slate-700 px-3 py-1 rounded">
                                                        {formatTime(session.duration)}
                                                    </span>
                                                    <div className="text-slate-400 text-xs mt-1">{new Date(session.date).toLocaleDateString()}</div>
                                                </div>
                                                <button onClick={() => handleEditClick(session)} className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-slate-700 rounded-md transition-colors">
                                                    <EditIcon />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
            
            <audio ref={audioRef} src="https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg" preload="auto"></audio>
        </div>
    );
}

