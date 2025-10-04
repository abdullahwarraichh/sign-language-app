import React, { useRef, useEffect, useState } from 'react';
import { Hands, HAND_CONNECTIONS } from '@mediapipe/hands';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';

interface CameraFeedProps {
  selectedCamera: string;
  isActive: boolean;
  onLandmarksDetected: (landmarks: number[][]) => void;
}

const CameraFeed: React.FC<CameraFeedProps> = ({
  selectedCamera,
  isActive,
  onLandmarksDetected
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const animationRef = useRef<number | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const handsRef = useRef<Hands | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const runningRef = useRef(false);

  useEffect(() => {
    if (!isActive) return;

    const setup = async () => {
      try {
        // Wait until elements are mounted
        await new Promise<void>((resolve) => {
          const check = () => {
            if (videoRef.current && canvasRef.current) resolve();
            else requestAnimationFrame(check);
          };
          check();
        });

        // Acquire camera with selected deviceId
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            deviceId: selectedCamera ? { exact: selectedCamera } : undefined,
            width: { ideal: 640 },
            height: { ideal: 480 }
          },
          audio: false
        });
        mediaStreamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;

        // Wait for metadata to ensure dimensions are available
        await new Promise<void>((resolve) => {
          const v = videoRef.current!;
          if (v.readyState >= 1) {
            resolve();
          } else {
            v.onloadedmetadata = () => resolve();
          }
        });
        await videoRef.current.play().catch(() => {/* autoplay often allowed because muted */});

        // Ensure canvas matches video dimensions
        const ensureCanvasSize = () => {
          const v = videoRef.current!;
          const c = canvasRef.current!;
          if (v.videoWidth && v.videoHeight && (c.width !== v.videoWidth || c.height !== v.videoHeight)) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
          }
        };

        // Init MediaPipe Hands
        // Pin CDN version to match installed package to avoid asset mismatches
        const mpVersion = import.meta.env.VITE_MEDIAPIPE_HANDS_VERSION || '0.4.1675469240';
        const hands = new Hands({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@${mpVersion}/${file}`
        });
        handsRef.current = hands;
        hands.setOptions({
          maxNumHands: 2,
          modelComplexity: 1,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        });

        hands.onResults((results) => {
          const canvasCtx = canvasRef.current?.getContext('2d');
          if (!canvasCtx || !videoRef.current || !canvasRef.current) return;

          ensureCanvasSize();

          canvasCtx.save();
          canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          canvasCtx.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);

          if (results.multiHandLandmarks) {
            let firstHand: number[][] | null = null;
            for (const landmarks of results.multiHandLandmarks) {
              drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, { color: '#22c55e', lineWidth: 2 });
              drawLandmarks(canvasCtx, landmarks, { color: '#ef4444', lineWidth: 1, radius: 3 });
              if (!firstHand) {
                firstHand = landmarks.map((l) => [l.x, l.y, l.z]);
              }
            }
            if (firstHand) {
              onLandmarksDetected(firstHand);
            }
          }
          canvasCtx.restore();
        });

        // Animation loop
        runningRef.current = true;
        const onFrame = async () => {
          if (!runningRef.current) return;
          if (videoRef.current && handsRef.current) {
            try {
              await handsRef.current.send({ image: videoRef.current });
            } catch (e) {
              // Ignore errors that can occur during teardown
            }
          }
          if (runningRef.current) {
            animationRef.current = requestAnimationFrame(onFrame);
          }
        };

        setIsInitialized(true);
        setError(null);
        animationRef.current = requestAnimationFrame(onFrame);
      } catch (err) {
        console.error('Error initializing MediaPipe:', err);
        setError('Failed to initialize camera');
      }
    };

    setup();

    return () => {
      runningRef.current = false;
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (handsRef.current) {
        try { handsRef.current.close(); } catch {}
        handsRef.current = null;
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
      if (videoRef.current) {
        try {
          videoRef.current.pause();
          // @ts-expect-error: srcObject is writable
          videoRef.current.srcObject = null;
        } catch {}
      }
      setIsInitialized(false);
    };
  }, [isActive, selectedCamera, onLandmarksDetected, retryKey]);

  if (!isActive) {
    return (
      <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          </div>
          <p className="text-gray-500">Camera is off</p>
          <p className="text-sm text-gray-400">Click "Start Camera" to begin</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="aspect-video bg-red-50 rounded-lg flex items-center justify-center">
        <div className="text-center px-6">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </div>
          <p className="text-red-600 font-medium">Camera Error</p>
          <p className="text-sm text-red-500 mt-1">{error}</p>
          <div className="text-xs text-gray-600 mt-3 space-y-1">
            <p>• Ensure Chrome has camera access: System Settings → Privacy & Security → Camera → Chrome.</p>
            <p>• Check site permission: click the lock icon → Site settings → Camera → Allow.</p>
            <p>• If another app is using the camera, close it and retry.</p>
          </div>
          <button
            onClick={() => setRetryKey((k) => k + 1)}
            className="mt-4 btn-primary"
          >
            Retry Camera
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover"
        style={{ transform: 'scaleX(-1)' }}
        playsInline
        muted
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ transform: 'scaleX(-1)' }}
      />
      
      {!isInitialized && (
        <div className="absolute inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center">
          <div className="text-center text-white">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
            <p>Initializing camera...</p>
          </div>
        </div>
      )}
      
      {/* Status indicator */}
      <div className="absolute top-4 left-4">
        <div className="flex items-center space-x-2 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full text-sm">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          <span>Live</span>
        </div>
      </div>
    </div>
  );
};

export default CameraFeed;
