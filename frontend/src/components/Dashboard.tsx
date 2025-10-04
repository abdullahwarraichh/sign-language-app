import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import CameraControls from './camera/CameraControls';
import CameraFeed from './camera/CameraFeed';
import TranscriptPanel from './transcript/TranscriptPanel';
import TokenSuggestions from './transcript/TokenSuggestions';
import { apiService } from '../services/api';

const Dashboard: React.FC = () => {
  const {
    isLiveMode,
    liveTranscript,
    setLiveTranscript,
    appendToLiveTranscript,
    connectionStatus,
    setConnectionStatus,
    token,
    setLiveMode,
    confidenceThreshold
  } = useAppStore();

  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCamera, setSelectedCamera] = useState<string>('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [wsConnection, setWsConnection] = useState<WebSocket | null>(null);

  // Initialize cameras
  useEffect(() => {
    const initializeCameras = async () => {
      try {
        // Prompt for permission to get full device list and labels
        try {
          const temp = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          temp.getTracks().forEach(t => t.stop());
        } catch (e) {
          console.warn('Camera permission not granted yet:', e);
        }

        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');
        setAvailableCameras(videoDevices);
        if (videoDevices.length > 0 && !selectedCamera) setSelectedCamera(videoDevices[0].deviceId);
      } catch (error) {
        console.error('Error accessing cameras:', error);
      }
    };

    initializeCameras();
  }, []);

  // WebSocket connection
  const lastTokenRef = useRef<string | null>(null);
  const stableCountRef = useRef<number>(0);
  const lastAppendTsRef = useRef<number>(0);
  const lastCommittedRef = useRef<string | null>(null);
  const absentFramesRef = useRef<number>(999);

  useEffect(() => {
    if (isCameraActive && isLiveMode) {
      const ws = apiService.createWebSocketConnection();
      if (!ws) {
        // Guest mode or failed to connect; set status and skip
        setConnectionStatus('disconnected');
        setWsConnection(null);
        return;
      }

      setWsConnection(ws);

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'inference_result' && Array.isArray(data.tokens) && data.tokens.length > 0) {
            // Pick the top token by confidence
            const top = data.tokens
              .slice()
              .sort((a: any, b: any) => (b.confidence || 0) - (a.confidence || 0))[0];

            const text: string = (top?.text || '').trim();
            const conf: number = Number(top?.confidence || 0);
            if (!text) return;

            // Respect user confidence slider
            if (conf < (confidenceThreshold || 0)) {
              // treat as no valid token this frame
              stableCountRef.current = 0;
              lastTokenRef.current = null;
              absentFramesRef.current += 1;
              return;
            }

            // Require token stability across consecutive frames
            if (lastTokenRef.current === text) {
              stableCountRef.current += 1;
            } else {
              lastTokenRef.current = text;
              stableCountRef.current = 1;
              absentFramesRef.current = 0; // token changed, reset gap counter
            }

            const now = Date.now();
            const minSpacingMs = 800; // throttle appends
            const neededStable = 4;   // frames required before appending
            const requiredGapFrames = 8; // need this many non-token frames before repeating same token

            if (
              stableCountRef.current >= neededStable &&
              now - lastAppendTsRef.current >= minSpacingMs &&
              (
                lastCommittedRef.current !== text ||
                absentFramesRef.current >= requiredGapFrames
              )
            ) {
              appendToLiveTranscript(text);
              lastAppendTsRef.current = now;
              lastCommittedRef.current = text;
              stableCountRef.current = 0; // reset after commit
            }
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      return () => {
        try { ws.close(); } catch {}
        setWsConnection(null);
        lastTokenRef.current = null;
        lastCommittedRef.current = null;
        stableCountRef.current = 0;
        absentFramesRef.current = 999;
      };
    }
  }, [isCameraActive, isLiveMode, appendToLiveTranscript, setConnectionStatus, token, confidenceThreshold]);

  const handleCameraToggle = () => {
    setIsCameraActive(!isCameraActive);
  };

  const handleCameraChange = (cameraId: string) => {
    setSelectedCamera(cameraId);
  };

  const handleModeToggle = () => {
    setLiveMode(!isLiveMode);
  };

  // Stable callback so CameraFeed doesn't re-initialize on every render
  const handleLandmarks = useCallback((landmarks: number[][]) => {
    if (wsConnection && wsConnection.readyState === WebSocket.OPEN) {
      wsConnection.send(JSON.stringify({
        type: 'frame_data',
        landmarks,
        timestamp: Date.now(),
      }));
    }
  }, [wsConnection]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Sign Language Recognition
            </h1>
            <p className="text-gray-600 mt-1">
              Real-time sign language to text conversion
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${
                connectionStatus === 'connected' ? 'bg-green-400' : 'bg-gray-400'
              }`} />
              <span className="text-sm text-gray-600">
                {connectionStatus === 'connected' ? 'Live' : 'Offline'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel - Controls */}
        <div className="lg:col-span-1">
          <CameraControls
            availableCameras={availableCameras}
            selectedCamera={selectedCamera}
            isCameraActive={isCameraActive}
            isLiveMode={isLiveMode}
            onCameraToggle={handleCameraToggle}
            onCameraChange={handleCameraChange}
            onModeToggle={handleModeToggle}
          />
        </div>

        {/* Center Panel - Camera Feed */}
        <div className="lg:col-span-1">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Camera Feed
            </h3>
            <CameraFeed
              selectedCamera={selectedCamera}
              isActive={isCameraActive}
              onLandmarksDetected={handleLandmarks}
            />
          </div>
        </div>

        {/* Right Panel - Transcript */}
        <div className="lg:col-span-1">
          <TranscriptPanel
            transcript={liveTranscript}
            isLive={isLiveMode}
            onClear={() => setLiveTranscript('')}
          />
        </div>
      </div>

      {/* Bottom Panel - Token Suggestions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Token Suggestions
        </h3>
        <TokenSuggestions
          onTokenSelect={(token) => {
            appendToLiveTranscript(token);
          }}
        />
      </div>
    </div>
  );
};

export default Dashboard;
