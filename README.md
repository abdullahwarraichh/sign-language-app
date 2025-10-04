# Sign Language → Text Web Application

A full-stack web application that converts sign language to text using real-time webcam inference and machine learning.

## 🚀 Features

- **Real-time Sign Language Recognition**: Live webcam feed with MediaPipe hand tracking
- **Modern UI**: Clean, responsive design with TailwindCSS
- **Multiple Input Modes**: Live webcam or video upload
- **Custom Glossary**: Map custom signs to phrases
- **Export Options**: Export transcripts in .txt, .srt, or .json formats
- **Authentication**: JWT-based user authentication
- **WebSocket Communication**: Real-time inference streaming

## 🏗️ Architecture

```
sign-language-app/
├── frontend/          # React + Vite + TypeScript + TailwindCSS
├── backend/           # FastAPI + PostgreSQL + Redis
├── models/            # ML models and inference code
├── docker-compose.yml # Container orchestration
└── README.md
```

## 🛠️ Tech Stack

### Frontend
- React 18 with TypeScript
- Vite for build tooling
- TailwindCSS for styling
- Zustand for state management
- MediaPipe for hand tracking

### Backend
- FastAPI for REST API and WebSocket
- PostgreSQL for data persistence
- Redis for job queues
- JWT for authentication
- Pydantic for data validation

### Machine Learning
- MediaPipe for hand landmark extraction
- Lightweight CNN/TCN for sign classification
- ONNX/TensorFlow.js for model inference

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for local development)
- Python 3.9+ (for local development)

### Using Docker (Recommended)

1. Clone the repository:
```bash
git clone <repository-url>
cd sign-language-app
```

2. Run the setup script:
```bash
./setup.sh
```

Or manually start all services:
```bash
docker-compose up -d
```

3. Access the application:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs

### Local Development

1. **Backend Setup**:
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

2. **Frontend Setup**:
```bash
cd frontend
npm install
npm run dev
```

3. **Database Setup**:
```bash
# Start PostgreSQL and Redis
docker-compose up -d postgres redis

# Run migrations
cd backend
alembic upgrade head
```

## 📱 Usage

### Getting Started
1. **Create Account**: Register a new account or login with existing credentials
2. **Camera Setup**: Allow camera access when prompted
3. **Start Recognition**: Click "Start Camera" to begin live sign language recognition

### Features
1. **Live Mode**: Real-time sign language recognition with MediaPipe hand tracking
   - Recognizes basic signs: HELLO, THANK YOU, YES, NO, PLEASE, SORRY, etc.
   - Adjustable confidence threshold for recognition accuracy
   - Live transcript updates with confidence highlighting

2. **Upload Mode**: Process pre-recorded videos
   - Upload video files for batch processing
   - Automatic transcript generation
   - Background processing with job status tracking

3. **Glossary Management**: Custom sign mappings
   - Add custom signs and their text equivalents
   - Personalize recognition for specific vocabulary
   - Manage and edit existing entries

4. **Export Options**: Multiple format support
   - **TXT**: Plain text format
   - **SRT**: SubRip subtitle format with timestamps
   - **JSON**: Structured data with metadata

5. **Transcript Management**: 
   - View and manage all your transcripts
   - Edit transcript content
   - Search and filter transcripts
   - Delete unwanted transcripts

## 🧪 Testing

```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd frontend
npm test
```

## 🤖 Machine Learning Model

### Current Implementation
The application currently uses a **demo rule-based classifier** for sign language recognition. This includes:

- **MediaPipe Integration**: Real-time hand landmark detection and tracking
- **Demo Classifier**: Simple rule-based recognition for basic signs:
  - HELLO (waving gesture detection)
  - THANK YOU (finger extension check)
  - YES (thumb up gesture)
  - NO (index finger pointing)
  - And more...

### Production Model Integration
For production use, the system is designed to easily integrate with:
- **Trained CNN/TCN Models**: Replace the demo classifier with a trained neural network
- **ONNX Runtime**: For efficient model inference
- **TensorFlow.js**: For client-side inference
- **Custom Models**: Support for user-trained models

### Model Architecture
```
Input: Hand Landmarks (21 points × 3 coordinates)
↓
Feature Extraction: MediaPipe hand tracking
↓
Classification: Rule-based → ML Model (future)
↓
Output: Sign tokens with confidence scores
```

## 📄 API Documentation

Visit http://localhost:8000/docs for interactive API documentation.

### Key Endpoints
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User authentication
- `GET /api/v1/transcripts/` - List user transcripts
- `POST /api/v1/transcripts/` - Create new transcript
- `GET /api/v1/glossary/` - List glossary entries
- `POST /api/v1/glossary/` - Add glossary entry
- `POST /api/v1/upload/video` - Upload video for processing
- `WS /ws/live` - WebSocket for real-time inference

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📝 License

MIT License - see LICENSE file for details.
