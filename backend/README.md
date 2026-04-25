# 📒 Samparka Diary — Backend API

> A production-ready REST API for the **Samparka Diary** Digital Relationship Contact Management System.
> Built with **Node.js + Express.js + Firebase Admin SDK** (Firestore, Auth, Storage).

---

## 🗂 Project Structure

```
backend/
├── config/
│   └── firebase.js               # Firebase Admin SDK initialization
├── controllers/
│   ├── authController.js         # Register, Login, Profile, Logout
│   ├── contactController.js      # Full CRUD + Search + Emergency + Upload
│   ├── relationshipController.js # Predefined & custom relationships
│   ├── notesController.js        # Notes per contact
│   ├── reminderController.js     # Reminders management
│   └── adminController.js        # Admin: users, delete, dashboard
├── middleware/
│   ├── authMiddleware.js         # Firebase token verification + admin check
│   ├── validateRequest.js        # Generic field validator
│   └── errorHandler.js           # Centralized error handling
├── routes/
│   ├── authRoutes.js
│   ├── contactRoutes.js
│   ├── relationshipRoutes.js
│   ├── notesRoutes.js
│   ├── reminderRoutes.js
│   ├── emergencyRoutes.js
│   ├── searchRoutes.js
│   ├── uploadRoutes.js
│   └── adminRoutes.js
├── .env                          # Environment variables (DO NOT commit)
├── .gitignore
├── server.js                     # Entry point
└── package.json
```

---

## ⚙️ Setup & Installation

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Firebase

- Go to [Firebase Console](https://console.firebase.google.com)
- Navigate to **Project Settings → Service Accounts**
- Click **"Generate new private key"** and download it
- Save the file as `backend/serviceAccountKey.json`

### 3. Set Environment Variables

Edit the `.env` file in the `backend/` folder:

```env
PORT=5000
FIREBASE_SERVICE_ACCOUNT_KEY_PATH=./serviceAccountKey.json
FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
```

> Replace `your-project-id` with your actual Firebase project ID.

### 4. Run the Server

```bash
# Development mode (with hot-reload)
npm run dev

# Production mode
npm start
```

The server will start at **http://localhost:5000**

---

## 📡 API Endpoints Reference

All protected routes require a **Firebase ID Token** in the `Authorization` header:
```
Authorization: Bearer <firebase-id-token>
```

### 🔐 Authentication — `/api/auth`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register new user | ❌ |
| POST | `/api/auth/login` | Login info (Firebase client-side) | ❌ |
| GET | `/api/auth/profile` | Get user profile | ✅ |
| POST | `/api/auth/logout` | Revoke tokens | ✅ |

### 📇 Contacts — `/api/contacts`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/contacts` | Add contact | ✅ |
| GET | `/api/contacts` | Get all contacts | ✅ |
| GET | `/api/contacts/:id` | Get single contact | ✅ |
| PUT | `/api/contacts/:id` | Update contact | ✅ |
| DELETE | `/api/contacts/:id` | Delete contact | ✅ |

### 🏷️ Relationships — `/api/relationships`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/relationships` | Add custom relationship | ✅ |
| GET | `/api/relationships` | Get all (predefined + custom) | ✅ |
| DELETE | `/api/relationships/:id` | Delete custom relationship | ✅ |

### 📝 Notes — `/api/notes`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/notes` | Add a note | ✅ |
| GET | `/api/notes/:contactId` | Get notes for a contact | ✅ |
| PUT | `/api/notes/:id` | Edit a note | ✅ |
| DELETE | `/api/notes/:id` | Delete a note | ✅ |

### ⏰ Reminders — `/api/reminders`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/reminders` | Create reminder | ✅ |
| GET | `/api/reminders` | Get all reminders | ✅ |
| PUT | `/api/reminders/:id` | Update reminder | ✅ |
| DELETE | `/api/reminders/:id` | Delete reminder | ✅ |

### 🚨 Emergency Contacts — `/api/emergency`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/emergency` | Get emergency contacts | ✅ |
| PUT | `/api/emergency/:id` | Toggle emergency status | ✅ |

### 🔍 Search — `/api/search`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/search?q=keyword` | Search contacts by name/phone/tag | ✅ |
| GET | `/api/search?relationship=Dai` | Filter by relationship | ✅ |
| GET | `/api/search?emergency=true` | Filter emergency contacts | ✅ |

### 📸 Photo Upload — `/api/upload`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/upload` | Upload contact photo (multipart/form-data, field: `photo`) | ✅ |

### 👨‍💼 Admin — `/api/admin`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/admin/users` | List all users | ✅ Admin |
| DELETE | `/api/admin/user/:id` | Delete a user | ✅ Admin |
| GET | `/api/admin/dashboard` | System statistics | ✅ Admin |

---

## 🔐 Authentication Flow

This backend uses **Firebase Authentication** tokens.

```
Frontend (Firebase Client SDK)
  → User logs in → gets ID Token
  → Sends ID Token as "Bearer <token>" header to backend API
  → Backend verifies token using firebase-admin
  → Allows / rejects request
```

---

## 🏷️ Predefined Nepali Relationships

The system provides these built-in relationship tags:
`Dai`, `Didi`, `Mama`, `Kaka`, `Phupu`, `Bhai`, `Bahini`, `Hajurba`, `Hajurama`

Users can also add custom relationships via `POST /api/relationships`.

---

## 🗃️ Firestore Collections

| Collection | Description |
|------------|-------------|
| `users` | User profile data |
| `contacts` | All contacts (scoped by userId) |
| `relationships` | Custom user-defined relationships |
| `notes` | Notes per contact |
| `reminders` | Time-based reminders |

---

## 🧪 Testing with Postman / Thunder Client

1. **Register** a user via `POST /api/auth/register`
2. Use **Firebase Client SDK** to login and get an **ID Token**
3. Add the token to `Authorization: Bearer <token>` header
4. Test all contact/notes/reminder endpoints

> 💡 For admin routes, set `role: "Admin"` on the user document in Firestore manually.

---

## 🛡️ Security Features

- Firebase ID Token verification on every protected route
- Role-based admin access (`adminOnly` middleware)
- `helmet` for HTTP security headers
- CORS enabled
- Input validation via `validateRequest` middleware
- Centralized error handling (no stack traces in production)

---

*Samparka Diary — Final Year Project | Built with ❤️ using Node.js & Firebase*
