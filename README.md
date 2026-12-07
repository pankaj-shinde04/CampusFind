# CampusFind

## 1. Project Title
**CampusFind** — AI-Powered Campus Lost and Found Platform

---

## 2. Chosen Vertical
**Campus** (Higher Education / College & University Campuses)

---

## 3. Problem Identified
Across college campuses, students frequently misplace personal belongings such as student ID cards, wallets, watches, textbooks, calculators, earphones, and mobile phones. Recovery today is fragmented and inefficient:
- **No visibility for owners**: Students who lose an item have no centralized, intelligent way to check if someone nearby has already found it.
- **No identification path for finders**: Students who find an unlabeled or generic item often cannot determine who owns it.
- **Dependency on manual desks or chat spam**: Traditional campus lost-and-found relies on centralized security offices, notice boards, or noisy group chats, causing delays, unreturned items, and privacy concerns.

---

## 4. Target Audience
**College and University Students** operating on a single unified student account across two primary scenarios:
1. **Students who lost an item (Claimants / Owners)**: Create lost-item reports (with or without a photograph) and review potential matches.
2. **Students who found an item (Finders)**: Create found-item reports (with a mandatory photograph) and coordinate verified returns with rightful owners.

---

## 5. Proposed Solution
**CampusFind** is a decentralized, peer-to-peer lost-and-found web application purpose-built for college campuses. It eliminates the need for a centralized admin or security desk in the recovery workflow by combining:
- **Multimodal AI matching** (Image-to-Image and Image-to-Text) so owners can discover matches even when they do not have a photo of their lost item.
- **Mutual consent notifications** so both parties must accept a candidate match before opening communication.
- **Ephemeral 2-hour private chat** to protect student privacy while coordinating ownership verification and campus meetups.
- **Single-use QR code handover confirmation** backed by server-side validation and dual confirmation to mark items as recovered.

---

## 6. Approach and Logic

### End-to-End Workflow
1. **Authentication**: Student registers or logs in with JWT-protected session access.
2. **Item Reporting**:
   - **Lost Item**: Student submits item details, category, description, optional color/brand, campus location, date/approximate time, and an *optional* photograph.
   - **Found Item**: Student submits item details, category, description, color/visible characteristics, campus location, date/approximate time, and a *mandatory* photograph.
3. **AI Matching Pipeline**:
   - **Image-to-Image Matching**: Compares visual embeddings and attributes (appearance, color, shape, design, visible characteristics) when both reports include photographs.
   - **Image-to-Text Matching**: Analyzes the found item's photograph via an AI vision model to extract visual characteristics and compares them against text embeddings/descriptions of lost reports that have no photograph.
   - **Composite Scoring & Ranking**: Combines visual/textual AI similarity with structured metadata (item category, color/brand, campus location, and date/time proximity) to compute a similarity score and rank candidate matches.
4. **Match Notification & Mutual Acceptance**:
   - Both the lost-item reporter and found-item reporter receive real-time/dashboard notifications for promising matches.
   - Neither party can chat until **both** students accept the match.
5. **Temporary Two-Hour Chat**:
   - Upon mutual acceptance, a private Socket.IO chat room opens with a visible **2-hour countdown timer**.
   - Students verify item ownership details and agree on a campus meetup spot.
   - When the 2-hour window expires, chat messages are automatically deleted; match and recovery statuses remain tracked independently.
6. **QR-Based Handover Confirmation**:
   - At the meetup, the finder generates a unique, short-lived, single-use QR code tied to that match.
   - The claimant scans the QR code; the backend validates the token, expiration, and match association.
   - **Both** students must confirm the successful handover before the item status transitions to **Recovered / Returned**.

### Decision-Making & Underlying Rules
- **Decentralized peer-to-peer model**: No admin or security dashboard is required in the normal recovery workflow; students manage their own reports and handovers.
- **Asymmetric photo rules**: Lost reports must work with text-only descriptions (photo optional); found reports require a photo to power visual matching.
- **AI assists, never adjudicates**: The AI engine surfaces and ranks *possible* matches—it never automatically declares ownership, since similar-looking items can belong to different people.
- **Privacy by design**: Personal contact details are never publicly exposed; communication occurs exclusively inside time-boxed, post-acceptance temporary chats.
- **Defense against premature closure**: Scanning a handover QR code validates identity/presence, but final status change requires explicit dual confirmation from both students.

### Item Lifecycle Statuses
- **Lost Item Statuses**: `Lost` -> `Possible Match Found` -> `Match Accepted` -> `Recovered` -> `Closed`
- **Found Item Statuses**: `Found` -> `Possible Owner Found` -> `Match Accepted` -> `Returned` -> `Closed`

---

## 7. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, React Router, Tailwind CSS |
| **Backend** | Node.js, Express.js, REST APIs, JWT Authentication, Socket.IO |
| **Database** | MongoDB Atlas, Mongoose |
| **Image Storage** | Cloudinary |
| **AI Integration** | AI Vision Model (image analysis & feature extraction), Image Embeddings, Text Embeddings, Hybrid Ranking Algorithm |
| **Handover Verification** | QR Code generation & single-use backend token validation |

---

## 8. How It Works (Main Features & Usage)
- **Student Authentication**: Registration, login, JWT-authenticated API requests, protected routes, and profile management.
- **Report Lost / Found Items**: Structured forms tailored for text-only or photo-backed lost reports and photo-required found reports.
- **AI-Powered Matching Engine**: Automated Image-to-Image and Image-to-Text matching with weighted metadata scoring.
- **Match Alerts & Consent Gate**: Dashboard alerts and real-time notifications with Accept/Reject controls.
- **Temporary Two-Hour Chat**: Private real-time chat room with a live expiry countdown and automatic message purge after 2 hours.
- **QR Handover Confirmation**: One-time QR generation by the finder, scan validation by the claimant, and dual confirmation to complete recovery.
- **Student Dashboard**: Unified view for *My Lost Items*, *My Found Items*, *Possible Matches*, *Pending Match Requests*, *Active Chats*, *Recovered Items*, *Notifications*, and *Recovery History*.

---

## 9. Deployment Instructions (Running Locally)

### Prerequisites
- Node.js (v20+ recommended; current workspace uses Node v24+)
- npm
- MongoDB Atlas connection string
- Cloudinary account credentials
- AI Vision / Embedding provider API key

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
# Fill in MongoDB URI, JWT secret, Cloudinary credentials, AI API keys, and CLIENT_URL
npm run dev
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env
# Fill in VITE_API_URL and VITE_SOCKET_URL
npm run dev
```

### 4. Access the Application
- Frontend dev server: `http://localhost:5173`
- Backend API server: `http://localhost:5000`

---

## 10. Assumptions and Limitations
- **Campus Scope**: Assumes users belong to the same campus community and can physically meet on campus for handover.
- **Found Photo Dependency**: Because Image-to-Image and Image-to-Text pipelines rely on visual evidence from the finder, found-item reports require at least one clear photograph.
- **Probabilistic Matching**: AI similarity scores indicate *likely* candidates; visually identical mass-produced items (e.g., plain black calculators or earphones) still require human verification via chat questions and in-person inspection.
- **No Built-In Moderation Desk**: By design, there is no centralized admin/security workflow; misuse or unclaimed high-value items would rely on campus policies outside the normal recovery flow.
- **Chat Ephemerality**: Messages are permanently deleted once the 2-hour timer expires, so students must re-coordinate or reopen a new session if a meetup is missed.

---

## 11. Live Application Link
- **Status**: In Development (Local Setup Phase)
- **Live URL**: *To be added upon deployment*
