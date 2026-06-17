# TrustScore - Premium Store Ratings Platform

A full-stack store review and rating application built for the coding challenge. It features single login system, role-based access control, PostgreSQL database integration, and a premium, responsive dark-mode UI/UX using Vanilla CSS glassmorphic designs.

## Tech Stack
* **Backend:** Express.js, PostgreSQL (pg driver), JSON Web Tokens (JWT), bcrypt.js
* **Frontend:** React.js, Vite, Vanilla CSS with custom property styling, SVG iconography

---

## Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) and [PostgreSQL](https://www.postgresql.org/) installed and running on your system.

---

### Step 1: Database & Backend Configuration

1. Open the backend directory environment config file: `backend/.env`.
2. Configure your database URL credentials if they differ from the default:
   ```env
   DATABASE_URL=postgresql://<username>:<password>@localhost:5432/store_ratings
   ```
   *Replace `<username>` and `<password>` with your local PostgreSQL credentials.*

---

### Step 2: Install Dependencies & Setup DB

1. Open a terminal inside the **backend** folder and install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Initialize the database schema and seed the default administrator account:
   ```bash
   npm run db:setup
   ```
   *This will automatically create the `store_ratings` database, tables, constraints, and seed the default admin account.*

---

### Step 3: Run the Backend Server

Start the backend API server in development mode (runs on port `5000`):
```bash
npm run dev
```

---

### Step 4: Setup & Run the Frontend Application

1. Open a new terminal window inside the **frontend** folder and install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Launch the Vite development server (runs on port `3000` with proxy configured):
   ```bash
   npm run dev
   ```
3. Open your browser and navigate to `http://localhost:3000`.

---

## Role Accounts & Validations

### Default Admin Credentials (Seeded automatically)
* **Email:** `admin@storeratings.com`
* **Password:** `AdminPass123!`

### Form Validation Rules (Enforced Frontend & Backend)
* **Name:** Minimum 20 characters, Maximum 60 characters.
* **Address:** Maximum 400 characters.
* **Password:** 8-16 characters, must include at least one uppercase letter and one special character (e.g. `!`, `@`, `#`, etc.).
* **Email:** Standard email format matching regex `^[^\s@]+@[^\s@]+\.[^\s@]+$`.

---

## Features Implemented

### 1. System Administrator
* Dashboard with metrics: total users, stores, and submitted ratings.
* "Add User" (for Admin & Normal users) & "Add Store" forms.
  * *Adding a Store automatically generates a Store Owner login account using the provided Store Email and Password.*
* Filterable registries for Users and Stores (search by Name, Email, Address, or filter by Role).
* Table column sorting (ascending/descending) for all fields.
* Detailed card modal views showing full user details and their associated average rating if the user is a Store Owner.

### 2. Normal User
* Signup & Login page.
* Store directories search (by Name and Address).
* View overall store rating, rating count, and user's submitted rating.
* Interactive 5-star rating selector to submit new ratings or modify existing ones instantly with live animations.
* Profile viewing and password updates.

### 3. Store Owner
* Dashboard displaying their average rating and total customer reviews count.
* Sortable table list showing detailed customer ratings (name, email, address, score, date).
* Password update form.
