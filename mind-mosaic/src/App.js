import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signInAnonymously, 
    onAuthStateChanged, 
    signOut,
    sendPasswordResetEmail 
} from 'firebase/auth';
import { 
    getFirestore, 
    doc, 
    setDoc, 
    collection, 
    onSnapshot, 
    query, 
    updateDoc, 
    deleteDoc
} from 'firebase/firestore';

// --- SVG Icons ---
const PlayIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="5 3 19 12 5 21 5 3"></polygon>
    </svg>
);
const PauseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="6" y="4" width="4" height="16"></rect>
        <rect x="14" y="4" width="4" height="16"></rect>
    </svg>
);
const FlagIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
        <line x1="4" y1="22" x2="4" y2="15"></line>
    </svg>
);
const SettingsIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3"></circle>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
    </svg>
);
const CloseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);
const EditIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>);
const SaveIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>);
const CancelIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>);
const HighFocusIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 2.085c.347-.053.7-.085 1.06-.085 4.142 0 7.5 3.358 7.5 7.5 0 .36-.032.713-.085 1.06M14.5 21.915c-.347.053-.7.085-1.06.085-4.142 0-7.5-3.358-7.5-7.5 0-.36.032-.713.085-1.06m5.55-3.355a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/><path d="M2 12h5m10 0h5"/></svg>);
const LowFocusIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 10a4 4 0 0 0-4-4h-1.26A8 8 0 1 0 4 16.25"/><path d="M8 18h9a4 4 0 0 0 0-8h-1"/></svg>);
const ThemeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2.69l.1.08C16.14 6.2 18 9.17 18 12.3c0 3.3-2.69 6-6 6s-6-2.7-6-6c0-3.13 1.86-6.1 5.9-9.52l.1-.08Z"/>
        <path d="M22 12c0 5.52-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2s10 4.48 10 10Z"/>
    </svg>
);
const FullScreenIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
    </svg>
);
const ExitFullScreenIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
    </svg>
);
const SearchIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>
);
const DeleteIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        <line x1="10" y1="11" x2="10" y2="17"></line>
        <line x1="14" y1="11" x2="14" y2="17"></line>
    </svg>
);
// --- END SVG Icons ---

// --- NEW --- Alarm sound definitions
const alarmSounds = [
    { name: 'Alarm Clock', url: 'https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg' },
    { name: 'Digital Watch', url: 'https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg' },
    { name: 'Bell Timer', url: 'https://actions.google.com/sounds/v1/alarms/bell_timer.ogg' },
    { name: 'Get Up', url: 'https://actions.google.com/sounds/v1/alarms/get_up.ogg' },
    { name: 'Desk Bell', url: 'https://actions.google.com/sounds/v1/office/desk_bell.ogg' },
];
const DEFAULT_ALARM_URL = alarmSounds[0].url;

// --- Modals ---
const SettingsModal = ({ settings, setSettings, onClose }) => {
    const [localSettings, setLocalSettings] = useState(settings);

    const handleSave = () => {
        setSettings(localSettings);
        onClose();
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        // --- MODIFIED --- Handle both string and number values
        if (name === 'alarmSound') {
            setLocalSettings(prev => ({ ...prev, [name]: value }));
            // Play sound on change for preview
            const audio = new Audio(value);
            audio.play();
        } else {
            setLocalSettings(prev => ({ ...prev, [name]: parseInt(value, 10) || 0 }));
        }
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
                    {/* --- NEW --- Alarm Sound Selector */}
                    <div>
                        <label htmlFor="alarmSound" className="block text-sm font-medium text-slate-300 mb-1">Alarm Sound</label>
                        <select
                            id="alarmSound"
                            name="alarmSound"
                            value={localSettings.alarmSound}
                            onChange={handleChange}
                            className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        >
                            {alarmSounds.map(sound => (
                                <option key={sound.name} value={sound.url}>{sound.name}</option>
                            ))}
                        </select>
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

// Theme definitions
const themes = [
    { name: 'Slate', class: 'theme-slate', bg: 'bg-slate-900', breakBg: 'bg-sky-900', cardBg: 'bg-slate-800/50', inputBg: 'bg-slate-900/70', spotifyTheme: '0' },
    { name: 'Ocean', class: 'theme-ocean', bg: 'bg-blue-900', breakBg: 'bg-cyan-900', cardBg: 'bg-blue-800/50', inputBg: 'bg-blue-900/70', spotifyTheme: '0' },
    { name: 'Forest', class: 'theme-forest', bg: 'bg-green-900', breakBg: 'bg-emerald-900', cardBg: 'bg-green-800/50', inputBg: 'bg-green-900/70', spotifyTheme: '0' },
    { name: 'Light', class: 'theme-light', bg: 'bg-gray-100', breakBg: 'bg-sky-100', cardBg: 'bg-white/70', inputBg: 'bg-white/70', spotifyTheme: '1' },
];

// Theme Modal Component
const ThemeModal = ({ currentTheme, setTheme, onClose }) => {
    return (
        <div className="fixed inset-0 bg-black/60 z-20 flex items-center justify-center p-4">
            <div className="bg-slate-800 w-full max-w-md rounded-2xl shadow-lg p-6 border border-slate-700">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-indigo-400">Select Theme</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white">
                        <CloseIcon />
                    </button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    {themes.map(theme => (
                        <button
                            key={theme.name}
                            onClick={() => setTheme(theme.class)}
                            className={`p-4 rounded-lg border-2 transition-all ${
                                currentTheme === theme.class 
                                    ? 'border-indigo-500 scale-105' 
                                    : 'border-slate-700 hover:border-slate-500'
                            } ${theme.bg} ${theme.cardBg === 'bg-white/70' ? 'text-black' : 'text-white'}`}
                        >
                            <span className={`block w-16 h-10 rounded-md ${theme.cardBg} mb-2 mx-auto border border-gray-400/20`}></span>
                            {theme.name}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

// Confirmation Modal for Deleting
const ConfirmDeleteModal = ({ sessionName, onCancel, onConfirm }) => {
    return (
        <div className="fixed inset-0 bg-black/60 z-30 flex items-center justify-center p-4">
            <div className="bg-slate-800 w-full max-w-sm rounded-2xl shadow-lg p-6 border border-slate-700 text-center">
                <h2 className="text-xl font-bold text-white mb-4">Delete Session?</h2>
                <p className="text-slate-300 mb-6">
                    Are you sure you want to delete the session: <strong className="text-indigo-300">{sessionName}</strong>? This action cannot be undone.
                </p>
                <div className="flex justify-center gap-4">
                    <button
                        onClick={onCancel}
                        className="flex w-full items-center justify-center gap-2 px-4 py-3 rounded-lg transition-colors bg-slate-700 text-slate-300 hover:bg-slate-600"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        className="flex w-full items-center justify-center gap-2 px-4 py-3 rounded-lg transition-colors bg-red-600 text-white hover:bg-red-700"
                    >
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
};

// Spotify Music Widget
const MusicWidget = ({ themeClass }) => {
    const theme = themes.find(t => t.class === themeClass) || themes[0];
    const spotifyUrl = `https://open.spotify.com/embed/playlist/37i9dQZF1DX8wWHvPMMfNA?si=4PiOOduHRSCRxiDnCfNVTA&pi=oQPyrGIASJmkA`;

    return (
        <div className="fixed bottom-4 right-4 z-20 w-full max-w-sm">
            <iframe 
                style={{borderRadius: "12px"}}
                src={spotifyUrl}
                width="100%" 
                height="152" 
                frameBorder="0" 
                allowFullScreen="" 
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
                loading="lazy"
                title="Spotify Music Player"
            ></iframe>
        </div>
    );
};


// Authentication Screen Component
const AuthScreen = ({ onLogin }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoginMode, setIsLoginMode] = useState(true);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [resetLoading, setResetLoading] = useState(false);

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
    const [time, setTime] = useState(0); 
    const [isActive, setIsActive] = useState(false);
    const [sessions, setSessions] = useState([]);
    const [mode, setMode] = useState('tracker'); 
    const [pomodoroStatus, setPomodoroStatus] = useState('work'); 
    const [pomodorosCompleted, setPomodorosCompleted] = useState(0);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    // --- MODIFIED --- Added alarmSound to default settings
    const [pomodoroSettings, setPomodoroSettings] = useState({ 
        work: 25, 
        shortBreak: 5, 
        longBreak: 15, 
        alarmSound: DEFAULT_ALARM_URL 
    });
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sessionName, setSessionName] = useState('');
    const [subjectTag, setSubjectTag] = useState('');
    const [sessionToRate, setSessionToRate] = useState(null);
    const [editingSessionId, setEditingSessionId] = useState(null);
    const [editingName, setEditingName] = useState('');
    const [editingSubject, setEditingSubject] = useState('');
    const [editingFocusLevel, setEditingFocusLevel] = useState('high');
    const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
    const [currentTheme, setCurrentTheme] = useState('theme-slate'); 
    const [isFullScreen, setIsFullScreen] = useState(false);
    
    const [searchQuery, setSearchQuery] = useState('');
    const [sessionToDelete, setSessionToDelete] = useState(null);
    const [focusFilter, setFocusFilter] = useState('all'); 

    // Refs for accurate timer logic
    const intervalRef = useRef(null);
    const audioRef = useRef(null);
    const startTimeRef = useRef(0); 
    const pausedTimeRef = useRef(0); 
    const remainingTimeRef = useRef(0); 
    const currentPhaseDurationRef = useRef(0); 

    // Initialise Firebase
    const firebaseConfig = {
      apiKey: "AIzaSyB9cGF0cjM2D23EbI0CLqHMvXeNvUyx0iI",
      authDomain: "mindmosaic-dv.firebaseapp.com",
      projectId: "mindmosaic-dv",
      storageBucket: "mindmosaic-dv.firebasestorage.app",
      messagingSenderId: "499267088506",
      appId: "1:499267088506:web:e8e8b2a99093beccd10bc3",
      measurementId: "G-HFKH1WFCBK"
    };

    const appId = "mindmosaic-dv"; 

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

    const deleteSessionFromFirestore = async (sessionId) => {
        if (!user || user.isAnonymous) return;
        try {
            const docRef = doc(db, `/artifacts/${appId}/users/${user.uid}/sessions`, sessionId.toString());
            await deleteDoc(docRef);
        } catch (e) {
            console.error("Error deleting document: ", e);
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
                    setTime(pausedTimeRef.current + elapsedSeconds);
                } else {
                    const remaining = currentPhaseDurationRef.current - elapsedSeconds;
                    setTime(remaining);
                    if (remaining <= 0) {
                        clearInterval(intervalRef.current);
                        handleCycleEnd();
                    }
                }
            }, 1000);
        } else {
            clearInterval(intervalRef.current);
        }
        return () => clearInterval(intervalRef.current);
    }, [isActive, mode, pomodoroSettings]); 

    // When settings change, update the current timer if it's not running
    useEffect(() => {
        if (!isActive && mode === 'pomodoro') {
            const newDuration = getDurationForStatus(pomodoroStatus);
            setTime(newDuration);
            remainingTimeRef.current = newDuration;
            currentPhaseDurationRef.current = newDuration;
        }
    }, [pomodoroSettings, pomodoroStatus, mode, isActive]);
    
    // Fullscreen change listener
    useEffect(() => {
        const handleFullScreenChange = () => {
            setIsFullScreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullScreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullScreenChange);
    }, []);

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
        if (audioRef.current) {
            audioRef.current.src = pomodoroSettings.alarmSound; // Ensure correct sound
            audioRef.current.play();
        }
        setIsActive(false); 

        if (pomodoroStatus === 'work') {
            const session = { 
                id: new Date().getTime(), 
                duration: pomodoroSettings.work * 60, 
                date: new Date().toISOString(), 
                type: 'Pomodoro',
                name: sessionName || `Pomodoro Session`,
                subject: subjectTag || 'General'
            };
            setSessionToRate(session); 
        } else {
            startNextPomodoroPhase('work');
        }
    };

    // Function to start the next pomodoro phase (called after rating or if it's a break)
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
        startTimeRef.current = Date.now(); 
        setIsActive(true); 
    };

    // Function called by the FocusRatingModal
    const handleSessionRated = (focusLevel) => {
        if (!sessionToRate) return;
        const finalSession = { ...sessionToRate, focusLevel: focusLevel };
        
        setSessions(prev => [finalSession, ...prev]);
        saveSessionToFirestore(finalSession);
        
        setSessionName('');
        setSubjectTag('');
        setSessionToRate(null);

        if (finalSession.type === 'Pomodoro') {
            startNextPomodoroPhase('break');
        } else {
            setIsActive(false);
            setTime(0);
            pausedTimeRef.current = 0;
        }
    };


    const handleStartStop = () => {
        if (isActive) {
            setIsActive(false);
            if (mode === 'tracker') {
                pausedTimeRef.current = time; 
            } else {
                remainingTimeRef.current = time; 
            }
        } else {
            setIsActive(true);
            startTimeRef.current = Date.now();
            if (mode === 'pomodoro') {
                const duration = getDurationForStatus(pomodoroStatus);
                currentPhaseDurationRef.current = (remainingTimeRef.current > 0 && remainingTimeRef.current < duration)
                    ? remainingTimeRef.current
                    : duration;
                
                setTime(currentPhaseDurationRef.current); 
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
            handleStartStop();
        }
        setIsSettingsOpen(!isSettingsOpen);
    };

    const toggleThemeModal = () => {
        setIsThemeModalOpen(!isThemeModalOpen);
    };

    const toggleFullScreen = () => {
        if (!isFullScreen) {
            document.documentElement.requestFullscreen().catch((err) => {
                console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
            });
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            }
        }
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
            };
            setSessionToRate(session);
        }
        setIsActive(false);
    };

    // Delete Handler
    const handleConfirmDelete = async () => {
        if (!sessionToDelete) return;
        await deleteSessionFromFirestore(sessionToDelete);
        setSessionToDelete(null); // Close modal
    };

    const handleLogout = async () => {
        if (auth) {
            await signOut(auth);
            setSessionToDelete(null); 
        }
    };

    const formatTime = (totalSeconds) => {
        const cleanSeconds = Math.max(0, Math.ceil(totalSeconds));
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

    // Theme and style calculations
    const theme = themes.find(t => t.class === currentTheme) || themes[0];
    const isBreak = mode === 'pomodoro' && (pomodoroStatus === 'shortBreak' || pomodoroStatus === 'longBreak');
    const backgroundClass = isBreak ? theme.breakBg : theme.bg;
    const textClass = theme.class === 'theme-light' ? 'text-slate-900' : 'text-white';
    const cardBgClass = theme.cardBg;
    const inputBgClass = theme.inputBg;
    const textMutedClass = theme.class === 'theme-light' ? 'text-slate-500' : 'text-slate-400';
    const textHeaderClass = theme.class === 'theme-light' ? 'text-indigo-600' : 'text-indigo-400';
    const textPrimaryClass = theme.class === 'theme-light' ? 'text-slate-800' : 'text-white';
    const textSecondaryClass = theme.class === 'theme-light' ? 'text-slate-600' : 'text-slate-300';
    const borderColorClass = theme.class === 'theme-light' ? 'border-slate-300' : 'border-slate-700';

    // Filtered sessions for search
    const filteredSessions = useMemo(() => {
        const lowerCaseQuery = searchQuery.toLowerCase();

        return sessions.filter(session => {
            // Text Search Filter
            const nameMatch = (session.name || '').toLowerCase().includes(lowerCaseQuery);
            const subjectMatch = (session.subject || '').toLowerCase().includes(lowerCaseQuery);
            const textMatch = !searchQuery || nameMatch || subjectMatch;

            // Focus Level Filter
            const sessionFocus = session.focusLevel || 'high'; 
            const focusMatch = focusFilter === 'all' || sessionFocus === focusFilter;

            return textMatch && focusMatch;
        });
    }, [sessions, searchQuery, focusFilter]); 


    // Handlers for editing a session
    const handleEditClick = (session) => {
        setEditingSessionId(session.id);
        setEditingName(session.name);
        setEditingSubject(session.subject);
        setEditingFocusLevel(session.focusLevel || 'high');
    };
    const handleCancelEdit = () => {
        setEditingSessionId(null);
        setEditingName('');
        setEditingSubject('');
        setEditingFocusLevel('high');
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
                focusLevel: editingFocusLevel
            });
            handleCancelEdit();
        } catch (e) {
            console.error("Error updating document: ", e);
        }
    };


    if (loading) {
        return (
            <div className={`min-h-screen ${backgroundClass} ${textClass} flex items-center justify-center`}>
                <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
        );
    }

    if (!user) {
        return <AuthScreen />;
    }

    return (
        <div className={`min-h-screen ${backgroundClass} ${textClass} flex flex-col items-center justify-center font-sans p-4 relative overflow-hidden transition-colors duration-1000 ease-in-out`}>
            {sessionToRate && <FocusRatingModal onRate={handleSessionRated} />}
            {isThemeModalOpen && <ThemeModal currentTheme={currentTheme} setTheme={setCurrentTheme} onClose={toggleThemeModal} />}
            {sessionToDelete && (
                <ConfirmDeleteModal
                    sessionName={sessions.find(s => s.id === sessionToDelete)?.name || 'this session'}
                    onCancel={() => setSessionToDelete(null)}
                    onConfirm={handleConfirmDelete}
                />
            )}
            
            <div className="absolute inset-0 z-0 opacity-5" style={{
                backgroundImage: 'linear-gradient(45deg, #4f46e5 25%, transparent 25%), linear-gradient(-45deg, #4f46e5 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #4f46e5 75%), linear-gradient(-45deg, transparent 75%, #4f46e5 75%)',
                backgroundSize: '20px 20px', backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
            }}></div>
            <div className="w-full flex justify-end p-4 absolute top-0 right-0 z-10">
                <button onClick={handleLogout} className={`px-4 py-2 rounded-lg ${textSecondaryClass} hover:${cardBgClass} transition-colors text-sm font-semibold`}>
                    Logout
                </button>
            </div>
            {isSettingsOpen && <SettingsModal settings={pomodoroSettings} setSettings={setPomodoroSettings} onClose={() => setIsSettingsOpen(false)} />}
            <div className={`w-full max-w-md mx-auto ${cardBgClass} backdrop-blur-sm rounded-2xl shadow-2xl p-6 md:p-8 z-10 text-center ${borderColorClass} border`}>
                <h1 className={`text-3xl md:text-4xl font-bold tracking-tight ${textHeaderClass} mb-2`}>Mind Mosaic</h1>
                <div className="flex items-center justify-center mb-6 mt-4">
                    <div className="bg-slate-700/50 p-1 rounded-lg flex justify-center space-x-1 w-full max-w-xs">
                        <button onClick={() => handleModeChange('tracker')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors w-1/2 ${mode === 'tracker' ? 'bg-indigo-600 text-white' : `${textSecondaryClass} hover:bg-slate-600/50'}`}`}>Tracker</button>
                        <button onClick={() => handleModeChange('pomodoro')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors w-1/2 ${mode === 'pomodoro' ? 'bg-indigo-600 text-white' : `${textSecondaryClass} hover:bg-slate-600/50'}`}`}>Pomodoro</button>
                    </div>
                    
                    <button onClick={toggleThemeModal} className={`${textMutedClass} hover:${textHeaderClass} transition-colors ml-3`} aria-label="Change theme">
                        <ThemeIcon />
                    </button>
                    <button onClick={toggleFullScreen} className={`${textMutedClass} hover:${textHeaderClass} transition-colors ml-3`} aria-label="Toggle fullscreen">
                        {isFullScreen ? <ExitFullScreenIcon /> : <FullScreenIcon />}
                    </button>
                    
                    {mode === 'pomodoro' && (
                        <button onClick={toggleSettings} className={`${textMutedClass} hover:${textHeaderClass} transition-colors ml-3`} aria-label="Open settings">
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
                        className={`w-full ${inputBgClass} ${borderColorClass} border rounded-lg p-3 ${textPrimaryClass} placeholder-${textMutedClass} focus:ring-2 focus:ring-indigo-500 focus:outline-none`}
                        disabled={isBreak}
                    />
                    <input
                        type="text"
                        placeholder="Subject (e.g., Physics, History)"
                        value={subjectTag}
                        onChange={(e) => setSubjectTag(e.target.value)}
                        className={`w-full ${inputBgClass} ${borderColorClass} border rounded-lg p-3 ${textPrimaryClass} placeholder-${textMutedClass} focus:ring-2 focus:ring-indigo-500 focus:outline-none`}
                        disabled={isBreak}
                    />
                </div>

                {mode === 'pomodoro' && <p className={`text-indigo-300 mb-4 font-semibold ${theme.class === 'theme-light' ? 'text-indigo-600' : 'text-indigo-300'}`}>{pomodoroPhaseText}</p>}

                <div className={`rounded-lg p-6 mb-8 text-6xl md:text-7xl font-mono tracking-wider tabular-nums shadow-inner ${borderColorClass} border ${inputBgClass}`}>
                    {formatTime(time)}
                </div>

                <div className="flex items-center justify-center space-x-4">
                    <button 
                        onClick={handleStartStop} 
                        className={`w-20 h-20 rounded-full flex items-center justify-center text-white transition-all duration-300 ease-in-out shadow-lg focus:outline-none focus:ring-4 focus:ring-opacity-50 ${isActive ? 'bg-yellow-500 hover:bg-yellow-600 focus:ring-yellow-400' : 'bg-green-500 hover:bg-green-600 focus:ring-green-400'}`}
                        disabled={isBreak && mode === 'pomodoro'} 
                    >
                        {isActive ? <PauseIcon /> : <PlayIcon />}
                    </button>
                    {mode === 'tracker' && (
                        <button onClick={handleSaveSession} className="px-6 h-20 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed flex items-center gap-2 font-semibold" disabled={(time === 0 && !isActive) || (sessionName === '' || subjectTag === '')}>
                            <FlagIcon /> Finish & Save
                        </button>
                    )}
                </div>
                {mode === 'pomodoro' && <div className={`mt-4 ${textMutedClass}`}>Completed Pomodoros: <span className={`font-bold ${theme.class === 'theme-light' ? 'text-indigo-600' : 'text-indigo-300'}`}>{pomodorosCompleted}</span></div>}
            </div>

            {sessions.length > 0 && (
                <div className={`w-full max-w-md mx-auto ${cardBgClass} backdrop-blur-sm rounded-2xl shadow-2xl p-6 md:p-8 z-10 mt-8 ${borderColorClass} border`}>
                    <h2 className={`text-2xl font-bold ${textHeaderClass} mb-4 text-center`}>Session History</h2>
                    
                    {/* Search Bar */}
                    <div className="relative mb-4">
                        <input
                            type="text"
                            placeholder="Find a session by name or subject..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className={`w-full ${inputBgClass} ${borderColorClass} border rounded-lg p-3 pl-10 ${textPrimaryClass} placeholder-${textMutedClass} focus:ring-2 focus:ring-indigo-500 focus:outline-none`}
                        />
                        <div className={`absolute left-3 top-1/2 -translate-y-1/2 ${textMutedClass}`}>
                            <SearchIcon />
                        </div>
                    </div>

                    {/* Focus Filter Buttons */}
                    <div className="flex justify-center gap-2 mb-4">
                        <button
                            onClick={() => setFocusFilter('all')}
                            className={`px-3 py-1 rounded-full text-sm font-semibold transition-colors ${focusFilter === 'all' ? 'bg-indigo-600 text-white' : `bg-slate-700 ${textSecondaryClass} hover:bg-slate-600`}`}
                        >
                            All
                        </button>
                        <button
                            onClick={() => setFocusFilter('high')}
                            className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold transition-colors ${focusFilter === 'high' ? 'bg-emerald-600 text-white' : `bg-slate-700 ${textSecondaryClass} hover:bg-slate-600`}`}
                        >
                            <HighFocusIcon /> High Focus
                        </button>
                        <button
                            onClick={() => setFocusFilter('low')}
                            className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold transition-colors ${focusFilter === 'low' ? 'bg-amber-600 text-white' : `bg-slate-700 ${textSecondaryClass} hover:bg-slate-600`}`}
                        >
                            <LowFocusIcon /> Low Focus
                        </button>
                    </div>


                    <ul className="space-y-3 text-left max-h-72 overflow-y-auto pr-2">
                        {/* Map over filteredSessions */}
                        {filteredSessions.map(session => {
                            const isEditing = editingSessionId === session.id;
                            const subjectColor = getSubjectColor(isEditing ? editingSubject : session.subject);
                            const focusColor = getFocusColor(isEditing ? editingFocusLevel : session.focusLevel);
                            
                            return (
                                <li key={session.id} className={`${inputBgClass} p-3 rounded-lg border transition-colors ${isEditing ? 'border-indigo-500' : borderColorClass}`}>
                                    {isEditing ? (
                                        // EDIT MODE
                                        <div className="space-y-3">
                                            <input
                                                type="text"
                                                value={editingName}
                                                onChange={(e) => setEditingName(e.target.value)}
                                                placeholder="Untitled Session"
                                                className={`w-full bg-slate-800 ${borderColorClass} border rounded-md p-2 ${textPrimaryClass} font-bold focus:ring-1 focus:ring-indigo-500 focus:outline-none`}
                                            />
                                            <input
                                                type="text"
                                                value={editingSubject}
                                                onChange={(e) => setEditingSubject(e.target.value)}
                                                placeholder="General"
                                                className={`w-full bg-slate-800 ${borderColorClass} border rounded-md p-2 ${textPrimaryClass} text-sm focus:ring-1 focus:ring-indigo-500 focus:outline-none`}
                                            />
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => setEditingFocusLevel('high')}
                                                    className={`flex items-center gap-2 px-3 py-1 rounded-md text-xs transition-colors ${editingFocusLevel === 'high' ? 'bg-emerald-600 text-white' : `bg-slate-700 ${textSecondaryClass} hover:bg-slate-600`}`}
                                                >
                                                    <HighFocusIcon /> High
                                                </button>
                                                <button
                                                    onClick={() => setEditingFocusLevel('low')}
                                                    className={`flex items-center gap-2 px-3 py-1 rounded-md text-xs transition-colors ${editingFocusLevel === 'low' ? 'bg-amber-600 text-white' : `bg-slate-700 ${textSecondaryClass} hover:bg-slate-600`}`}
                                                >
                                                    <LowFocusIcon /> Low
                                                </button>
                                            </div>
                                            <div className="flex justify-end items-center gap-2 mt-2">
                                                <span className={`font-mono text-lg ${theme.class === 'theme-light' ? 'text-indigo-600' : 'text-indigo-300'} mr-auto`}>{formatTime(session.duration)}</span>
                                                <button onClick={handleCancelEdit} className={`p-2 ${textMutedClass} hover:${textPrimaryClass} hover:bg-slate-700 rounded-md transition-colors`}><CancelIcon /></button>
                                                <button onClick={handleUpdateSession} className="p-2 text-green-400 hover:text-white hover:bg-green-600 rounded-md transition-colors"><SaveIcon /></button>
                                            </div>
                                        </div>
                                    ) : (
                                        // DISPLAY MODE
                                        <div className="flex justify-between items-center">
                                            <div className="flex-grow pr-4 overflow-hidden">
                                                <p className={`font-bold ${textPrimaryClass} truncate`}>{session.name}</p>
                                                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${session.type === 'Pomodoro' ? 'bg-green-900 text-green-300' : 'bg-sky-900 text-sky-300'}`}>{session.type}</span>
                                                    {session.subject && (
                                                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${subjectColor.bg} ${subjectColor.text}`}>
                                                            {session.subject}
                                                        </span>
                                                    )}
                                                    <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${focusColor.bg} ${focusColor.text}`}>
                                                        {focusColor.icon}
                                                        {session.focusLevel === 'low' ? 'Low Focus' : 'High Focus'}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                <div className="flex-shrink-0 text-right">
                                                    <span className={`font-mono text-lg ${theme.class === 'theme-light' ? 'text-indigo-600' : 'text-indigo-300'} bg-slate-700 px-3 py-1 rounded`}>
                                                        {formatTime(session.duration)}
                                                    </span>
                                                    <div className={`${textMutedClass} text-xs mt-1`}>{new Date(session.date).toLocaleDateString()}</div>
                                                </div>
                                                {/* Delete Button */}
                                                <button onClick={() => setSessionToDelete(session.id)} className={`p-2 ${textMutedClass} hover:text-red-500 hover:bg-slate-700 rounded-md transition-colors`}>
                                                    <DeleteIcon />
                                                </button>
                                                <button onClick={() => handleEditClick(session)} className={`p-2 ${textMutedClass} hover:${textHeaderClass} hover:bg-slate-700 rounded-md transition-colors`}>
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
            
            {user && <MusicWidget themeClass={currentTheme} />}
            
            {/* --- MODIFIED --- src is now dynamic based on settings */}
            <audio ref={audioRef} src={pomodoroSettings.alarmSound} preload="auto"></audio>
        </div>
    );
}

