# TrustScore Platform Setup & Configuration Guide

Welcome to the TrustScore Store Rating Platform setup guide. This document provides step-by-step instructions to configure, initialize, and run both the backend API and frontend React application.

---

## 1. Technology Stack
* **Frontend**: React 18 (Vite SPA)
* **Backend**: Node.js & Express
* **Database ORM**: Sequelize with PostgreSQL client (`pg`)
* **Styling**: Vanilla CSS with structured design variables
* **Security & Tokens**: JWT (JSON Web Tokens) & `bcryptjs` password hashing

---

## 2. Prerequisites
Before setting up the project, make sure you have the following installed on your system:
* **Node.js** (v16.x or newer recommended)
* **npm** (v8.x or newer)
* **PostgreSQL Server** (v12.x or newer) running locally or remotely

---

## 3. Database Preparation
TrustScore features **automatic database initialization**. When the backend starts, it will:
1. Attempt to connect to the PostgreSQL host.
2. Check if the database specified in `DATABASE_URL` exists.
3. If the database is missing, it will automatically run a raw sanitized SQL statement to create the database.
4. Synchronize all models (tables, indexes, foreign key constraints, unique indexes).
5. Seed a default administrator user if none exists.

**No manual database creation command is required** as long as your database credentials have the permission to create databases.

---

## 4. Backend Configuration & Setup

### A. Environment Variables (`.env`)
Create a file named `.env` inside the `backend` folder and populate it with the following configuration keys:

```ini
# Server Configuration
PORT=5000

# Database Connection URL (Format: postgresql://[user]:[password]@[host]:[port]/[database_name])
DATABASE_URL=postgresql://postgres:root@localhost:5432/store_ratings

# JSON Web Token Secret Key
JWT_SECRET=supersecretjwtkeyforstoreratingsplatform123!

# Allowed CORS Origins (Comma-separated list for strict cross-origin checks)
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000
```

### B. Installing Dependencies
Open a terminal, navigate to the `backend` directory, and run:
```bash
npm install
```

### C. Seeding & DB Initialization
If you want to manually configure or initialize the database table schemas outside of launching the server, you can trigger:
```bash
npm run db:setup
```

### D. Starting the Server
To run the backend with hot-reloading (`nodemon` dev environment):
```bash
npm run dev
```
To run the server in production mode:
```bash
npm start
```
The API server will run on the port specified in `.env` (default is `http://localhost:5000`).

---

## 5. Frontend Configuration & Setup

### A. API Proxy Setup
The frontend uses Vite's built-in proxy configuration. This routes all client requests starting with `/api` directly to `http://localhost:5000/api` during development.
* Check or modify the target port inside `frontend/vite.config.js` if the backend PORT is changed from `5000`.

### B. Installing Dependencies
Open another terminal window, navigate to the `frontend` directory, and run:
```bash
npm install
```

### C. Running the Dev Server
To start the React development server:
```bash
npm run dev
```
Open your browser and navigate to the address shown in the terminal (default: `http://localhost:5173`).

---

## 6. Access Control & User Roles

Once the database has initialized, the system automatically configures three user groups:

### 1. System Administrator
* **Default Seeding Credentials**:
  * **Email**: `admin@storeratings.com`
  * **Password**: `AdminPass123!`
* **Privileges**:
  * Add new registered stores.
  * Add new users (Admins or Normal Customers).
  * View total metrics (counts of users, stores, and ratings).
  * Inspect the global database registry tables.
  * View detailed user cards (shows ratings for store owners).

### 2. Normal User (Customer)
* **Creation**: Can self-register on the public **Sign Up** registration page.
* **Privileges**:
  * View the list of all registered stores.
  * Search stores by name or address.
  * View overall store rating details and read written reviews.
  * Submit or modify their rating (scale of 1-5) and write text review comments.

### 3. Store Owner
* **Creation**: Created automatically by the System Administrator when registering a new Store profile (the admin defines the store owner's login credentials).
* **Privileges**:
  * View their specific store rating dashboard.
  * Access store rating analytics (average score, total review counts, and star distribution charts).
  * View and sort the history of submitted ratings and feedback comments from customers.

---

## 7. Security Configurations Implemented
The application contains several security mechanisms implemented in the current codebase to prevent vulnerabilities:
1. **Sanitized DB Creation**: Prevents SQL injection during default database initialization by checking for matching databases using parameterized statements and filtering connection names via regex (`/[^a-zA-Z0-9_]/g`).
2. **Typecast Query Parameters**: Casts incoming request parameters to integers (e.g. `parsedUserId`) to avoid SQL structure crashes.
3. **HTTP Security Headers**: Employs headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection: 1; mode=block`, and strict CORS matching) to secure data transfers.
4. **Bcrypt Password Hashing**: Hashes credentials with `bcryptjs` and 10 salt rounds.
5. **No Password Form Sprawl**: Centralized password updates under the secure Profile sidebar to prevent password form repetition across separate dashboards.
