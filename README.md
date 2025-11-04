# Policy Compliance Checker – Project Overview

This project is a minimalist policy compliance checker, designed for ease of use and clear results. It consists of a **Next.js frontend** and a **Python FastAPI backend**, allowing users to upload policy and user data, calculate compliance, and view results in a sortable(front-end sorting) matrix table.

---

## How It Works

1. **Frontend (Next.js + React)**
    - Users upload two files:  
      - Policies (JSON only)
      - Users (JSON or CSV)
    - Files are parsed directly in the browser.
    - Clicking "Check Compliance" sends the parsed data to the backend.
    - The frontend displays a table:  
      - Policies as rows.
      - Users as columns (sortable by compliance).
      - Each cell shows a green tick (✓) if compliant, red cross (✗) if not.

2. **Backend (Python + FastAPI)**
    - Receives `POST` requests with policies and users data.
    - Loads data into a SQLite database.
    - Applies each policy condition to each user.
    - Returns a result matrix back to the frontend.

---

## Approach and Structure

- **Frontend**
    - All logic is contained in the main page file (`app/page.tsx` for Next.js)
    - Handles file upload, parsing, API communication, and result rendering
    - Sorts results by most or least compliant users

- **Backend**
    - Codebase is placed in the `backend/` folder, with the main app in `backend.py`
    - Handles database creation, data mapping, result evaluation, and serves the `/evaluate` API endpoint 
    - **Note:** The backend folder includes the sketch photo on the approach

---

## Summary

This project showcases a clean division between a minimal, user-friendly React frontend and a Python backend optimized for rule evaluation.  
- **Frontend:** Intuitive drag-and-drop, instant parsing, sortable results
- **Backend:** Robust data processing and compliance logic using FastAPI

---

**To run the project:**  
1. Start the backend with `uvicorn backend:app --reload` (in the `backend/` folder)  
2. Start the frontend with `pnpm run dev` (in the project root)  

