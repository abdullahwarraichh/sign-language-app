import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface User {
  id: number;
  email: string;
  username: string;
  is_active: boolean;
  preferred_confidence_threshold: number;
  auto_punctuation: boolean;
  theme: string;
}

export interface Transcript {
  id: number;
  title: string;
  content: string;
  word_count: number;
  duration_seconds?: number;
  created_at: string;
  tokens: TranscriptToken[];
}

export interface TranscriptToken {
  id: number;
  token_text: string;
  confidence: number;
  start_time?: number;
  end_time?: number;
  position?: number;
}

export interface GlossaryEntry {
  id: number;
  sign_name: string;
  mapped_text: string;
  description?: string;
  is_active: boolean;
  created_at: string;
}

export interface AppState {
  // Authentication
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  
  // UI State
  isLoading: boolean;
  error: string | null;
  theme: 'light' | 'dark';
  
  // Camera and Inference
  isCameraActive: boolean;
  selectedCamera: string | null;
  confidenceThreshold: number;
  autoPunctuation: boolean;
  isLiveMode: boolean;
  
  // Transcripts
  transcripts: Transcript[];
  currentTranscript: Transcript | null;
  liveTranscript: string;
  
  // Glossary
  glossaryEntries: GlossaryEntry[];
  
  // WebSocket
  isConnected: boolean;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
}

export interface AppActions {
  // Authentication
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  login: (user: User, token: string) => void;
  logout: () => void;
  
  // UI State
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  
  // Camera and Inference
  setCameraActive: (active: boolean) => void;
  setSelectedCamera: (camera: string | null) => void;
  setConfidenceThreshold: (threshold: number) => void;
  setAutoPunctuation: (enabled: boolean) => void;
  setLiveMode: (mode: boolean) => void;
  
  // Transcripts
  setTranscripts: (transcripts: Transcript[]) => void;
  addTranscript: (transcript: Transcript) => void;
  updateTranscript: (id: number, updates: Partial<Transcript>) => void;
  setCurrentTranscript: (transcript: Transcript | null) => void;
  setLiveTranscript: (transcript: string) => void;
  appendToLiveTranscript: (text: string) => void;
  
  // Glossary
  setGlossaryEntries: (entries: GlossaryEntry[]) => void;
  addGlossaryEntry: (entry: GlossaryEntry) => void;
  updateGlossaryEntry: (id: number, updates: Partial<GlossaryEntry>) => void;
  removeGlossaryEntry: (id: number) => void;
  
  // WebSocket
  setConnectionStatus: (status: AppState['connectionStatus']) => void;
  
  // Utility
  clearError: () => void;
  reset: () => void;
}

const initialState: AppState = {
  // Authentication
  user: null,
  token: null,
  isAuthenticated: false,
  
  // UI State
  isLoading: false,
  error: null,
  theme: 'light',
  
  // Camera and Inference
  isCameraActive: false,
  selectedCamera: null,
  confidenceThreshold: 0.7,
  autoPunctuation: true,
  isLiveMode: true,
  
  // Transcripts
  transcripts: [],
  currentTranscript: null,
  liveTranscript: '',
  
  // Glossary
  glossaryEntries: [],
  
  // WebSocket
  isConnected: false,
  connectionStatus: 'disconnected',
};

export const useAppStore = create<AppState & AppActions>()(
  devtools(
    (set, get) => ({
      ...initialState,
      
      // Authentication
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setToken: (token) => set({ token }),
      login: (user, token) => set({ 
        user, 
        token, 
        isAuthenticated: true,
        error: null 
      }),
      logout: () => set({ 
        user: null, 
        token: null, 
        isAuthenticated: false,
        transcripts: [],
        currentTranscript: null,
        liveTranscript: '',
        glossaryEntries: [],
        isConnected: false,
        connectionStatus: 'disconnected'
      }),
      
      // UI State
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),
      setTheme: (theme) => set({ theme }),
      
      // Camera and Inference
      setCameraActive: (isCameraActive) => set({ isCameraActive }),
      setSelectedCamera: (selectedCamera) => set({ selectedCamera }),
      setConfidenceThreshold: (confidenceThreshold) => set({ confidenceThreshold }),
      setAutoPunctuation: (autoPunctuation) => set({ autoPunctuation }),
      setLiveMode: (isLiveMode) => set({ isLiveMode }),
      
      // Transcripts
      setTranscripts: (transcripts) => set({ transcripts }),
      addTranscript: (transcript) => set((state) => ({ 
        transcripts: [transcript, ...state.transcripts] 
      })),
      updateTranscript: (id, updates) => set((state) => ({
        transcripts: state.transcripts.map(t => 
          t.id === id ? { ...t, ...updates } : t
        ),
        currentTranscript: state.currentTranscript?.id === id 
          ? { ...state.currentTranscript, ...updates }
          : state.currentTranscript
      })),
      setCurrentTranscript: (currentTranscript) => set({ currentTranscript }),
      setLiveTranscript: (liveTranscript) => set({ liveTranscript }),
      appendToLiveTranscript: (text) => set((state) => ({
        liveTranscript: state.liveTranscript + (state.liveTranscript ? ' ' : '') + text
      })),
      
      // Glossary
      setGlossaryEntries: (glossaryEntries) => set({ glossaryEntries }),
      addGlossaryEntry: (entry) => set((state) => ({ 
        glossaryEntries: [...state.glossaryEntries, entry] 
      })),
      updateGlossaryEntry: (id, updates) => set((state) => ({
        glossaryEntries: state.glossaryEntries.map(e => 
          e.id === id ? { ...e, ...updates } : e
        )
      })),
      removeGlossaryEntry: (id) => set((state) => ({
        glossaryEntries: state.glossaryEntries.filter(e => e.id !== id)
      })),
      
      // WebSocket
      setConnectionStatus: (connectionStatus) => set({ 
        connectionStatus,
        isConnected: connectionStatus === 'connected'
      }),
      
      // Utility
      clearError: () => set({ error: null }),
      reset: () => set(initialState),
    }),
    {
      name: 'sign-language-app-store',
    }
  )
);
