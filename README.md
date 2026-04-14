# MEVN-Adaptive-Helpdesk

🚀 A fully-featured, domain-agnostic ticketing platform and helpdesk system. 

Built using the **MEVN Stack** (MongoDB, Express.js, Vue.js, Node.js) with strict adherence to architectural design patterns.

## Concept

This platform serves as a centralized Knowledge Base and Ticketing system to resolve IT support queries efficiently. It goes far beyond a standard CRUD application by offering robust features such as:
1. **Dynamic White-labeling**: Using a central JSON configuration to hot-swap the app from an IT Helpdesk to a Medical Clinic. No code changes required!
2. **AI Modules**: Built-in NLP analysis providing duplicate ticket detection and automatic category classification without external APIs.
3. **Real-time Engine**: Integrated WebSockets power instant chat messaging, notifications, and live dashboard statistics.

## Monorepo Layout

This repository contains both the frontend (Vue) and backend (Node Server).

```text
ticket-platform/
├── front-end/           # Vue 3 SPA Application (localhost:8080)
└── server/              # Node.js + Express API + Socket.IO (localhost:5000)
```

## Quick Start

### 1. Backend Spin-up
1. Ensure Docker Desktop is running.
2. Open terminal inside `/server`
3. Run `docker compose up -d`
4. Run `npm install`
5. Run `node seed.js` (Creates default `admin@admin.com` / `admin123` account)
6. Run `npm run dev`

### 2. Frontend Spin-up
1. Open a second terminal inside `/front-end`
2. Run `npm install`
3. Run `npm run serve`
4. Visit `http://localhost:8080` in your web browser!

**Note:** Please see the specific READMEs inside the `ticket-platform/server` and `ticket-platform/front-end` directories for deeper module-level documentation.
