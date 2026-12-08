# CampusFind

## 1. Project Title
**CampusFind** — Smart Campus Lost and Found Platform

---

## 2. Chosen Vertical
**Campus** (Higher Education / College & University Campuses)

---

## 3. Problem Identified
Across college campuses, students frequently misplace personal belongings such as student ID cards, wallets, watches, textbooks, calculators, earphones, and mobile phones. Recovery today is fragmented and inefficient:
- **No visibility for owners**: Students who lose an item have no centralized, smart way to check if someone nearby has already found it.
- **No identification path for finders**: Students who find an unlabeled or generic item often cannot determine who owns it.
- **Dependency on manual desks or chat spam**: Traditional campus lost-and-found relies on centralized security offices, notice boards, or noisy group chats, causing delays, unreturned items, and privacy concerns.

---

## 4. Target Audience
**College and University Students** operating on unified accounts across two primary scenarios:
1. **Students who lost an item (Claimants / Owners)**: Create lost-item reports (with or without a photograph) and review potential matches.
2. **Students who found an item (Finders)**: Create found-item reports (with a mandatory photograph) and coordinate verified returns with rightful owners.

---

## 5. Proposed Solution
**CampusFind** is a decentralized, peer-to-peer lost-and-found web application purpose-built for college campuses. It removes the need for a centralized admin or security desk in the recovery workflow by combining:
- **Smart Image-to-Image and Image-to-Text Matching** so owners can discover matches even when they do not have a photo of their lost item.
- **Lost-first acceptance & real-time notifications** (stored in MongoDB and pushed via Socket.IO to the Navbar notification bell) so both parties must accept before chatting.
- **Persistent match-gated private chat** stored in MongoDB for coordinating ownership verification and campus meetups without exposing personal emails or phone numbers.
- **2-minute ephemeral QR handover + in-app scanner** (`jsQR`) with DB-stored scan verification and dual confirmation from both students.

---

## 6. Approach and Logic

### End-to-End Workflow
1. **Authentication**: Users sign up or log in with Name, Email, and Password using JWT authentication (Bearer token + `httpOnly` cookie + server-side `tokenVersion` revocation on logout).
2. **Item Reporting (Full CRUD)**:
   - **Lost Item**: Captures item name, category, description, optional color/brand, campus location, date/approximate time, and an *optional* photograph.
   - **Found Item**: Captures item name, category, description, optional color/visible marks, campus location, date/approximate time, and a *mandatory* photograph uploaded to Cloudinary.
   - Users can view, edit, and delete their own reports from the Dashboard (edits automatically re-evaluate pending matches).
3. **Automatic Matching Pipeline**:
   - Runs automatically whenever a lost or found item is created or updated.
   - **Cloudinary Visual Extraction**: Extracts dominant photo colors and aspect ratios automatically on upload.
   - **Image-to-Image & Image-to-Text Scoring (0–100%)**: Combines category (`25`), name/description/synonym overlap (`35`), color & extracted photo palette (`15`), campus location (`15`), and date proximity (`10`).
4. **Notification & Two-Step Acceptance**:
   - Both students receive stored notifications (accessible from the Navbar bell icon) and live Socket.IO alerts.
   - The **lost-item owner** accepts or rejects the match first; accepting notifies the **finder**, who then confirms acceptance (`Both Accepted`).
5. **Match-Gated Persistent Chat**:
   - Only participants of a mutually `accepted` match can access the Socket.IO chat room (`/chat/:matchId`); pending, rejected, and non-participant requests are blocked (`403`).
   - Messages are stored persistently in MongoDB so meetup coordination is preserved.
6. **2-Minute QR Handover Confirmation**:
   - At the meetup, the **finder** generates an opaque CampusFind-only QR code (`CAMPUSFIND_QR:...`) valid for **2 minutes**. The QR image is never stored in MongoDB and hides automatically from the UI after 2 minutes.
   - The **lost-item owner** scans the QR using CampusFind's built-in cross-browser camera/image scanner (`jsQR`), storing the verified scan (`qrVerified`, `scannedBy`) in MongoDB.
   - **Both** students then confirm the handover, updating the Lost item status to `Recovered` and the Found item status to `Returned`.

### Decision-Making & Underlying Rules
- **No admin/security bottleneck**: Students manage reports, matches, chats, and handovers directly.
- **Asymmetric photo rules**: Lost reports allow text-only descriptions; found reports require a photograph.
- **Matching advises, never adjudicates**: Ranked *possible matches* always require human verification and mutual acceptance.
- **Privacy by design**: Personal emails are never exposed in match cards, notifications, or chat rooms.
- **Dual handover confirmation**: Scanning the QR code verifies presence, but both students must confirm before marking recovery complete.

### Item Lifecycle Statuses
- **Lost Item Statuses**: `Lost` -> `Possible Match Found` -> `Match Accepted` -> `Recovered`
- **Found Item Statuses**: `Found` -> `Possible Owner Found` -> `Match Accepted` -> `Returned`

---

## 7. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router 7, Tailwind CSS v4, Socket.IO Client, `jsQR` |
| **Backend** | Node.js, Express 5, REST APIs, JWT Authentication, `bcryptjs`, Socket.IO, `multer`, `qrcode` |
| **Database** | MongoDB Atlas, Mongoose 9 |
| **Image Storage & Color Analysis** | Cloudinary |

---

## 8. How It Works (Main Features & Usage)
- **Landing Page & Auth**: Responsive campus landing page (`/`), clean distraction-free Log In (`/login`) and Sign Up (`/register`) pages, and JWT-protected routes.
- **Student Dashboard (`/dashboard`)**: Action buttons (`Report Lost`, `Report Found`), live `Possible Matches` with side-by-side Lost & Found cards, and full CRUD over `My Lost Items` and `My Found Items`.
- **Navbar Notification Bell**: Real-time and persistent unread notification badge and dropdown across logged-in pages.
- **Private Match Chat (`/chat/:matchId`)**: Real-time persistent chat unlocked only after mutual match acceptance.
- **QR Handover (`/handover/:matchId`)**: 2-minute ephemeral QR generation, built-in `jsQR` camera/image scanner, and dual confirmation.

---

## 9. Deployment Instructions (Running Locally)

### Prerequisites
- Node.js (v20+ recommended; built on Node v24)
- npm
- MongoDB Atlas connection string
- Cloudinary account credentials

### 1. Clone the Repository
```bash
git clone <repository-url>
cd Lostfound
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Fill in MONGO_URI, JWT_SECRET, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, and CLIENT_URL
npm run dev
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000/api and VITE_SOCKET_URL=http://localhost:5000
npm run dev
```

### 4. Access the Application
- Frontend dev server: `http://localhost:5173`
- Backend API server: `http://localhost:5000`

---

## 10. Assumptions and Limitations
- **Campus Scope**: Assumes users belong to the same campus community and can meet physically on campus for handover.
- **Found Photo Dependency**: Found-item reports require a clear photograph for Cloudinary visual color/aspect extraction.
- **Probabilistic Matching**: Visually similar mass-produced items (e.g., plain black watches or calculators) still require human verification in chat and in person.
- **Camera Permissions**: Live QR scanning requires browser camera access (with an image-upload QR scan fallback built in).

---

## 11. Live Application Link
- **Status**: Complete locally (ready for deployment)
- **Live URL**: *To be added upon deployment*
