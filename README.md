<<<<<<< HEAD
# RetailSense AI Full-Stack Project

This is a full-stack application containing both a frontend UI and a backend API.

## Project Structure

- `/frontend` - Contains the React/Vite web application.
- `/backend` - Contains the Python FastAPI backend.

## How to Run the Frontend

1. Open a terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies (only needed the first time):
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## How to Run the Backend (Python)

1. Open a **new** terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```
2. (Optional but recommended) Create a virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On Mac/Linux:
   source venv/bin/activate
   ```
3. Install the required Python packages:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the FastAPI server:
   ```bash
   uvicorn main:app --reload
   ```

The backend API will be running at `http://localhost:8000`.
You can view the interactive API documentation at `http://localhost:8000/docs`.
=======
# RetailSense-AI
>>>>>>> 387b3a0db23af16da68628088f4488089ce5b8cc
