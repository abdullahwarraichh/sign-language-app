import React, { useEffect, useState } from 'react';
import { 
  DocumentTextIcon, 
  CalendarIcon, 
  ClockIcon,
  ArrowDownTrayIcon,
  TrashIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import { useAppStore } from '../store/useAppStore';
import { apiService } from '../services/api';
import LoadingSpinner from './ui/LoadingSpinner';

const Transcripts: React.FC = () => {
  const { 
    transcripts, 
    setTranscripts, 
    setLoading, 
    setError,
    setCurrentTranscript 
  } = useAppStore();
  
  const [selectedTranscript, setSelectedTranscript] = useState<number | null>(null);
  const [isLoadingTranscripts, setIsLoadingTranscripts] = useState(true);

  useEffect(() => {
    loadTranscripts();
  }, []);

  const loadTranscripts = async () => {
    setIsLoadingTranscripts(true);
    try {
      setError(null);
      const data = await apiService.getTranscripts();
      setTranscripts(data);
    } catch (error: any) {
      setError('Failed to load transcripts');
    } finally {
      setIsLoadingTranscripts(false);
    }
  };

  const handleExport = async (transcriptId: number, format: 'txt' | 'srt' | 'json') => {
    setLoading(true);
    try {
      const response = await apiService.exportTranscript(transcriptId, format);
      
      // Create download
      const blob = new Blob([response.content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = response.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error: any) {
      setError('Failed to export transcript');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (transcriptId: number) => {
    if (!confirm('Are you sure you want to delete this transcript?')) return;
    
    setLoading(true);
    try {
      await apiService.deleteTranscript(transcriptId);
      setTranscripts(transcripts.filter(t => t.id !== transcriptId));
    } catch (error: any) {
      setError('Failed to delete transcript');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  if (isLoadingTranscripts) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transcripts</h1>
          <p className="text-gray-600 mt-1">
            View and manage your sign language transcripts
          </p>
        </div>
        <div className="text-sm text-gray-500">
          {transcripts.length} transcript{transcripts.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Transcripts List */}
      {transcripts.length === 0 ? (
        <div className="text-center py-12">
          <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No transcripts</h3>
          <p className="mt-1 text-sm text-gray-500">
            Start a live session to create your first transcript.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {transcripts.map((transcript) => (
            <div
              key={transcript.id}
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow duration-200"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {transcript.title}
                  </h3>
                  <p className="text-gray-600 mb-4 line-clamp-3">
                    {transcript.content}
                  </p>
                  
                  <div className="flex items-center space-x-6 text-sm text-gray-500">
                    <div className="flex items-center">
                      <CalendarIcon className="w-4 h-4 mr-1" />
                      {formatDate(transcript.created_at)}
                    </div>
                    <div className="flex items-center">
                      <ClockIcon className="w-4 h-4 mr-1" />
                      {formatDuration(transcript.duration_seconds)}
                    </div>
                    <div className="flex items-center">
                      <DocumentTextIcon className="w-4 h-4 mr-1" />
                      {transcript.word_count} words
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 ml-4">
                  <button
                    onClick={() => setCurrentTranscript(transcript)}
                    className="p-2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                    title="View transcript"
                  >
                    <EyeIcon className="w-5 h-5" />
                  </button>
                  
                  <div className="relative">
                    <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors duration-200">
                      <ArrowDownTrayIcon className="w-5 h-5" />
                    </button>
                    <div className="absolute right-0 mt-1 w-32 bg-white rounded-md shadow-lg border border-gray-200 py-1 z-10">
                      <button
                        onClick={() => handleExport(transcript.id, 'txt')}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Export .txt
                      </button>
                      <button
                        onClick={() => handleExport(transcript.id, 'srt')}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Export .srt
                      </button>
                      <button
                        onClick={() => handleExport(transcript.id, 'json')}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Export .json
                      </button>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleDelete(transcript.id)}
                    className="p-2 text-gray-400 hover:text-red-600 transition-colors duration-200"
                    title="Delete transcript"
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Transcripts;
