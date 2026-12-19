# 🔐 PassOP – Password Manager

PassOP is a **full-stack password manager** that allows users to securely register, sign in, and manage their credentials in one place.
Each user's saved passwords are encrypted with **AES-256-GCM** before being stored in MongoDB.

This project is built using **React, Vite, Tailwind CSS, Node.js, Express, and MongoDB**.

---

## ✨ Features

* 🔐 User authentication (Sign Up / Log In with `bcryptjs` + JWT)
* 🛡️ AES-256-GCM encryption for stored passwords
* 🔍 Real-time search by site or username
* ➕ Add, edit (`PUT`), and delete saved credentials
* 📋 One-click copy for site, username, and password
* 👁️ Show / hide password toggles in both the form and vault table
* 🔔 Toast notifications & error feedback
* 🗄️ Per-user credential storage in MongoDB Atlas

---

## 🛠️ Tech Stack

### Frontend
* React
* Vite
* Tailwind CSS

### Backend
* Node.js
* Express.js
* MongoDB (`mongodb` driver)
* `bcryptjs` & `jsonwebtoken`
* Node `crypto` (`aes-256-gcm`)

---

## ⚙️ Installation & Setup

### 1️⃣ Clone the repository

```bash
git clone https://github.com/aryan-r-a-j/passop-password-manager.git
cd passop-password-manager
```

### 2️⃣ Backend Setup

```bash
cd backend
npm install
npm start
```

Create a `.env` file inside the **backend** folder (see `backend/.env.example`):

```env
PORT=3000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_jwt_secret
ENCRYPTION_KEY=your_64_char_hex_key_or_long_passphrase
FRONTEND_URL=https://passop-password-manager-frontend.onrender.com
```

### 3️⃣ Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

---

## 👨‍💻 Author

**Aryan Raj**

GitHub: https://github.com/aryan-r-a-j
