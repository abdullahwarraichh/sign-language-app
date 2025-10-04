import axios from 'axios';
import type { AxiosInstance, AxiosResponse } from 'axios';
import { useAppStore } from '../store/useAppStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class ApiService {
  private api: AxiosInstance;
  private isGuest() {
    return useAppStore.getState().token === 'guest-token';
  }

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = useAppStore.getState().token;
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          useAppStore.getState().logout();
        }
        return Promise.reject(error);
      }
    );
  }

  // Authentication endpoints
  async login(username: string, password: string) {
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);
    
    const response = await this.api.post('/api/v1/auth/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return response.data;
  }

  async register(userData: { email: string; username: string; password: string }) {
    const response = await this.api.post('/api/v1/auth/register', userData);
    return response.data;
  }

  async getCurrentUser() {
    const response = await this.api.get('/api/v1/auth/me');
    return response.data;
  }

  // Transcript endpoints
  async getTranscripts() {
    if (this.isGuest()) {
      return [];
    }
    const response = await this.api.get('/api/v1/transcripts/');
    return response.data;
  }

  async getTranscript(id: number) {
    if (this.isGuest()) {
      return null;
    }
    const response = await this.api.get(`/api/v1/transcripts/${id}`);
    return response.data;
  }

  async createTranscript(transcriptData: {
    title: string;
    content: string;
    confidence_scores?: any;
    duration_seconds?: number;
    word_count?: number;
  }) {
    if (this.isGuest()) {
      // Return a client-side stub so UI works in demo mode
      const now = new Date().toISOString();
      return {
        id: Math.floor(Math.random() * 1_000_000),
        title: transcriptData.title,
        content: transcriptData.content,
        word_count: transcriptData.content.split(' ').length,
        created_at: now,
        duration_seconds: transcriptData.duration_seconds ?? 0,
        tokens: [],
      };
    }
    const response = await this.api.post('/api/v1/transcripts/', transcriptData);
    return response.data;
  }

  async updateTranscript(id: number, updates: any) {
    if (this.isGuest()) {
      return { id, ...updates };
    }
    const response = await this.api.put(`/api/v1/transcripts/${id}`, updates);
    return response.data;
  }

  async deleteTranscript(id: number) {
    if (this.isGuest()) {
      return { ok: true };
    }
    const response = await this.api.delete(`/api/v1/transcripts/${id}`);
    return response.data;
  }

  async exportTranscript(id: number, format: 'txt' | 'srt' | 'json') {
    if (this.isGuest()) {
      return {
        filename: `transcript.${format}`,
        content: format === 'json' ? JSON.stringify({ id, content: '', created_at: new Date().toISOString() }, null, 2) : '',
      };
    }
    const response = await this.api.get(`/api/v1/transcripts/${id}/export/${format}`);
    return response.data;
  }

  // Glossary endpoints
  async getGlossaryEntries() {
    if (this.isGuest()) {
      return [];
    }
    const response = await this.api.get('/api/v1/glossary/');
    return response.data;
  }

  async createGlossaryEntry(entryData: {
    sign_name: string;
    mapped_text: string;
    description?: string;
  }) {
    if (this.isGuest()) {
      return { id: Math.floor(Math.random() * 1_000_000), ...entryData, is_active: true, created_at: new Date().toISOString() };
    }
    const response = await this.api.post('/api/v1/glossary/', entryData);
    return response.data;
  }

  async updateGlossaryEntry(id: number, updates: any) {
    if (this.isGuest()) {
      return { id, ...updates };
    }
    const response = await this.api.put(`/api/v1/glossary/${id}`, updates);
    return response.data;
  }

  async deleteGlossaryEntry(id: number) {
    if (this.isGuest()) {
      return { ok: true };
    }
    const response = await this.api.delete(`/api/v1/glossary/${id}`);
    return response.data;
  }

  // Upload endpoints
  async uploadVideo(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await this.api.post('/api/v1/upload/video', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  async getUploadStatus(jobId: string) {
    const response = await this.api.get(`/api/v1/upload/status/${jobId}`);
    return response.data;
  }

  // WebSocket connection
  createWebSocketConnection(): WebSocket | null {
    const token = useAppStore.getState().token;

    // In guest mode, do not attempt to connect to backend
    if (token === 'guest-token') {
      console.info('[ws] Guest mode: skipping backend WebSocket connection');
      useAppStore.getState().setConnectionStatus('disconnected');
      return null;
    }

    const wsUrl = API_BASE_URL.replace('http', 'ws') + '/ws/live';

    try {
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('WebSocket connected');
        useAppStore.getState().setConnectionStatus('connected');
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        useAppStore.getState().setConnectionStatus('disconnected');
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        useAppStore.getState().setConnectionStatus('error');
      };

      return ws;
    } catch (e) {
      console.warn('[ws] Unable to create WebSocket connection:', e);
      useAppStore.getState().setConnectionStatus('disconnected');
      return null;
    }
  }
}

export const apiService = new ApiService();
export default apiService;
