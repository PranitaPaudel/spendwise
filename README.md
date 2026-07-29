# SpendWise – Smart Finance Tracker

A full-stack personal finance web application built as a final year project for BCA at Tribhuvan University.

## Tech Stack

- **Frontend:** React.js, Tailwind CSS, Recharts
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **Algorithms:** Linear Regression (OLS), Z-score Anomaly Detection, Budget Optimization Engine

## Features

- JWT Authentication with bcrypt password hashing
- Transaction management with categories
- CSV bank statement import with auto-categorization
- Multi-currency support (NPR, USD, INR) with live exchange rates
- Linear Regression for expense prediction
- Z-score based Anomaly Detection with email alerts
- Budget Optimization Engine with recommendations
- Financial Goal Tracker with ML projections
- Recurring transactions with node-cron scheduling
- PDF report generation
- Family finance management with shared budgets and allowances
- Spending heatmap calendar

## Setup Instructions

### Prerequisites

- Node.js v18+
- PostgreSQL v15+

### Backend Setup

```bash
cd server
npm install
cp .env.example .env
# Fill in your .env values
psql -U postgres -d spendwise -f src/db/schema.sql
npm run dev
```

### Frontend Setup

```bash
cd client
npm install
npm run dev
```

## Project Structure

cat > /Volumes/College/spendwise/.gitignore << 'EOF'

# Dependencies

node_modules/

# Environment variables — NEVER commit these

.env
.env.local
.env.production

# Build output

dist/
build/

# Uploaded files

uploads/

# Mac system files

.DS_Store
.AppleDouble

# Logs

_.log
npm-debug.log_

# VS Code

.vscode/

## Algorithms Implemented

**Linear Regression** — Predicts next month spending per category using Ordinary Least Squares method implemented from scratch in JavaScript.

**Anomaly Detection** — Z-score statistical method flags transactions more than 2.5 standard deviations above the category mean.

**Budget Optimization Engine** — Rule-based engine comparing actual spending against budgets and 3-month averages to generate recommendations.
