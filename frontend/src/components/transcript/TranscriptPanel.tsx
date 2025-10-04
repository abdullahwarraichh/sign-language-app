import React, { useState } from 'react';
import { 
  DocumentTextIcon, 
  TrashIcon, 
  ArrowDownTrayIcon,
  PencilIcon
} from '@heroicons/react/24/outline';
import { useAppStore } from '../../store/useAppStore';
import { apiService } from '../../services/api';

interface TranscriptPanelProps {
  transcript: string;
  isLive: boolean;
  onClear: () => void;
}

const TranscriptPanel: React.FC<TranscriptPanelProps> = ({
  transcript,
  isLive,
  onClear
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTranscript, setEditedTranscript] = useState(transcript);
  const { addTranscript, setLoading, setError } = useAppStore();

  const handleSaveTranscript = async () => {
    if (!transcript.trim()) return;

    setLoading(true);
    try {
      const newTranscript = await apiService.createTranscript({
        title: `Live Session ${new Date().toLocaleString()}`,
        content: transcript,
        word_count: transcript.split(' ').length,
        duration_seconds: 0 // Would be calculated from session duration
      });
      
      addTranscript(newTranscript);
      onClear();
    } catch (error: any) {
      setError('Failed to save transcript');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: 'txt' | 'srt' | 'json') => {
    if (!transcript.trim()) return;

    try {
      let content = '';
      let filename = `transcript.${format}`;

      switch (format) {
        case 'txt':
          content = transcript;
          break;
        case 'json':
          content = JSON.stringify({
            content: transcript,
            word_count: transcript.split(' ').length,
            created_at: new Date().toISOString()
          }, null, 2);
          break;
        case 'srt':
          // Simple SRT format
          content = `1\n00:00:00,000 --> 00:00:05,000\n${transcript}`;
          break;
      }

      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      setError('Failed to export transcript');
    }
  };

  return (
    <div className="card h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <DocumentTextIcon className="w-5 h-5 mr-2" />
          {isLive ? 'Live Transcript' : 'Transcript'}
        </h3>
        <div className="flex items-center space-x-2">
          {isLive && (
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-gray-500">REC</span>
            </div>
          )}
        </div>
      </div>

      {/* Transcript Content */}
      <div className="flex-1 mb-4">
        <div className="bg-gray-50 rounded-lg p-4 h-64 overflow-y-auto">
          {isEditing ? (
            <textarea
              value={editedTranscript}
              onChange={(e) => setEditedTranscript(e.target.value)}
              className="w-full h-full resize-none border-none bg-transparent text-gray-900 focus:outline-none"
              placeholder="Start signing to see the transcript appear here..."
            />
          ) : (
            <div className="text-gray-900 whitespace-pre-wrap">
              {transcript || (
                <span className="text-gray-400 italic">
                  Start signing to see the transcript appear here...
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              if (isEditing) {
                setEditedTranscript(transcript);
                setIsEditing(false);
              } else {
                setEditedTranscript(transcript);
                setIsEditing(true);
              }
            }}
            className="flex items-center px-3 py-1 text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200"
          >
            <PencilIcon className="w-4 h-4 mr-1" />
            {isEditing ? 'Cancel' : 'Edit'}
          </button>
          
          <button
            onClick={onClear}
            className="flex items-center px-3 py-1 text-sm text-red-600 hover:text-red-700 transition-colors duration-200"
          >
            <TrashIcon className="w-4 h-4 mr-1" />
            Clear
          </button>
        </div>

        <div className="flex items-center space-x-2">
          {/* Export Dropdown */}
          <div className="relative">
            <button className="flex items-center px-3 py-1 text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200">
              <ArrowDownTrayIcon className="w-4 h-4 mr-1" />
              Export
            </button>
            <div className="absolute right-0 mt-1 w-32 bg-white rounded-md shadow-lg border border-gray-200 py-1 z-10">
              <button
                onClick={() => handleExport('txt')}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                .txt
              </button>
              <button
                onClick={() => handleExport('srt')}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                .srt
              </button>
              <button
                onClick={() => handleExport('json')}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                .json
              </button>
            </div>
          </div>

          {transcript.trim() && (
            <button
              onClick={handleSaveTranscript}
              className="btn-primary text-sm px-4 py-1"
            >
              Save
            </button>
          )}
        </div>
      </div>

      {/* Word Count */}
      {transcript && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="flex justify-between text-sm text-gray-500">
            <span>Words: {transcript.split(' ').filter(word => word.trim()).length}</span>
            <span>Characters: {transcript.length}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TranscriptPanel;
