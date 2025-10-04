import React from 'react';
import { 
  VideoCameraIcon, 
  VideoCameraSlashIcon,
  PlayIcon,
  StopIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';
import { useAppStore } from '../../store/useAppStore';

interface CameraControlsProps {
  availableCameras: MediaDeviceInfo[];
  selectedCamera: string;
  isCameraActive: boolean;
  isLiveMode: boolean;
  onCameraToggle: () => void;
  onCameraChange: (cameraId: string) => void;
  onModeToggle: () => void;
}

const CameraControls: React.FC<CameraControlsProps> = ({
  availableCameras,
  selectedCamera,
  isCameraActive,
  isLiveMode,
  onCameraToggle,
  onCameraChange,
  onModeToggle
}) => {
  const {
    confidenceThreshold,
    setConfidenceThreshold,
    autoPunctuation,
    setAutoPunctuation
  } = useAppStore();

  return (
    <div className="card space-y-6">
      <h3 className="text-lg font-semibold text-gray-900">
        Camera Controls
      </h3>

      {/* Camera Selection */}
      <div>
        <label className="label">Camera</label>
        <select
          value={selectedCamera}
          onChange={(e) => onCameraChange(e.target.value)}
          className="input-field"
          disabled={isCameraActive}
        >
          {availableCameras.map((camera) => (
            <option key={camera.deviceId} value={camera.deviceId}>
              {camera.label || `Camera ${camera.deviceId.slice(0, 8)}`}
            </option>
          ))}
        </select>
      </div>

      {/* Camera Toggle */}
      <div>
        <button
          onClick={onCameraToggle}
          className={`w-full flex items-center justify-center px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
            isCameraActive
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-primary-600 hover:bg-primary-700 text-white'
          }`}
        >
          {isCameraActive ? (
            <>
              <StopIcon className="w-5 h-5 mr-2" />
              Stop Camera
            </>
          ) : (
            <>
              <PlayIcon className="w-5 h-5 mr-2" />
              Start Camera
            </>
          )}
        </button>
      </div>

      {/* Mode Toggle */}
      <div>
        <label className="label">Mode</label>
        <div className="flex rounded-lg border border-gray-300 overflow-hidden">
          <button
            onClick={() => onModeToggle()}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors duration-200 ${
              isLiveMode
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Live Recognition
          </button>
          <button
            onClick={() => onModeToggle()}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors duration-200 ${
              !isLiveMode
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            Upload Video
          </button>
        </div>
      </div>

      {/* Confidence Threshold */}
      <div>
        <label className="label">
          Confidence Threshold: {Math.round(confidenceThreshold * 100)}%
        </label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={confidenceThreshold}
          onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>Low</span>
          <span>High</span>
        </div>
      </div>

      {/* Auto Punctuation */}
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">
          Auto Punctuation
        </label>
        <button
          onClick={() => setAutoPunctuation(!autoPunctuation)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
            autoPunctuation ? 'bg-primary-600' : 'bg-gray-200'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
              autoPunctuation ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Settings Button */}
      <div>
        <button className="w-full flex items-center justify-center px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors duration-200">
          <Cog6ToothIcon className="w-5 h-5 mr-2" />
          Advanced Settings
        </button>
      </div>
    </div>
  );
};

export default CameraControls;
