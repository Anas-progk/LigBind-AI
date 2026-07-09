# Project Setup Instructions

## 1. Backend Setup (Python/Conda)

Since you want to use a Conda environment named `ligbind`:

1.  **Open your terminal** (Anaconda Prompt or PowerShell with Conda).
2.  **Create the environment**:
    ```bash
    conda create -n ligbind python=3.10 -y
    ```
3.  **Activate the environment**:
    ```bash
    conda activate ligbind
    ```
4.  **Navigate to the backend directory**:
    ```bash
    cd skilldc/backend
    ```
5.  **Install dependencies**:
    ```bash
    pip install -r requirements.txt
    ```
6.  **Run the Backend Server**:
    ```bash
    python -m uvicorn main:app --reload --port 3001
    ```

## 2. Frontend Setup (Node.js)

1.  **Navigate to the frontend directory**:
    ```bash
    cd skilldc/frontend/client
    ```
2.  **Install dependencies** (if you haven't already):
    ```bash
    npm install
    ```
3.  **Run the Frontend Server**:
    ```bash
    npm run dev
    ```

## 3. Access the App

Open your browser and go to `http://localhost:5173`.
