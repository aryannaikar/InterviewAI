# InterviewAI (IntervAI)

Adaptive AI-Powered Multimodal Interview Assessment System.

This repository contains the source code for the InterviewAI application, split into two main components:
- **Backend:** A FastAPI-based Python application that handles the AI orchestration, vector database (ChromaDB), Langchain logic with NVIDIA AI Endpoints, and interview session management.
- **Frontend:** A React + Vite single-page application that provides a modern, interactive user interface.

## 🚀 Getting Started

To run the full application locally, you will need to start both the backend and frontend servers in separate terminal sessions.

### 1. Running the Backend

The backend is built with FastAPI. Make sure you have Python installed.

```bash
# Navigate to the backend directory
cd backend

# Create a virtual environment (if you haven't already)
python -m venv venv

# Activate the virtual environment
# On Windows:
.\venv\Scripts\activate
# On Mac/Linux:
# source venv/bin/activate

# Install the required dependencies
pip install -r requirements.txt

# Start the backend server (--reload-dir app avoids venv watch loop)
uvicorn app.main:app --reload --reload-dir app --host 0.0.0.0 --port 8000
```

The backend server will run at: `http://127.0.0.1:8000`
You can also view the interactive API documentation at: `http://127.0.0.1:8000/docs`

### 2. Running the Frontend

The frontend is built using React and Vite. Make sure you have Node.js and npm installed.

```bash
# Navigate to the frontend directory
cd intervai

# Install dependencies (only required the first time or when package.json changes)
npm install

# Start the Vite development server
npm run dev
```

The frontend will run at: `http://localhost:5173` (or the port specified in your terminal).

## 🛠️ Environment Variables

For the application to function correctly, make sure to configure your environment variables. 
Copy the `.env.example` in the `backend` folder to `.env` and fill in your API keys (e.g., NVIDIA AI Endpoints key).

```bash
cd backend
copy .env.example .env
```

## 📚 Tech Stack

- **Backend:** Python, FastAPI, Langchain, ChromaDB, NVIDIA AI Endpoints
- **Frontend:** React, Vite, Lucide-React
