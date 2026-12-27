# Personal Finance Dashboard with Spending Clusters

A modern, full-stack personal finance application that helps users track their income/expenses and uses machine learning to identify spending patterns.

## Demo

![Finance dashboard, transactions, categories and spending clusters](docs/demo/demo.gif)

Recorded with the sample data created by `seed.py`.

## Features

- **User Authentication**: Secure JWT-based login and registration.
- **Dashboard Overview**: Visual summary of total balance, income, expenses, and current cash flow.
- **Transaction Management**: Add, view, edit, and categorized transactions.
- **Custom Categories**: Group transactions effectively.
- **Smart Insights (ML)**: Uses K-Means clustering (Scikit-learn) to group your expenses into behavioral clusters (e.g., frequent small purchases vs. rare large ones).
- **Responsive & Dark Mode**: Professional UI that works smoothly on desktop and mobile browsers.

## Tech Stack

- **Frontend**: Next.js (App Router), React, Tailwind CSS, Recharts, Lucide React
- **Backend**: FastAPI, SQLAlchemy, Pydantic, Python-JOSE, Passlib
- **Machine Learning**: Scikit-Learn, Pandas
- **Database**: SQLite (default for development, easily adaptable to PostgreSQL)

## Getting Started

### 1. Setup Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Seed the database with demo data (recommended)
python seed.py

# Run the FastAPI server
uvicorn app.main:app --reload --port 8000
```

### 2. Setup Frontend

```bash
cd frontend
npm install
npm run dev
```

### 3. Usage

- Open `http://localhost:3000` in your browser.
- Create an account or use the demo account (`demo@example.com` / `password123` if you ran `seed.py`).
- Head to the Analytics page to see your machine learning-powered spending clusters!
