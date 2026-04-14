# Helpdesk Response Library — Backend (Server)

Node.js REST API providing the core services for the MEVN-Adaptive-Helpdesk platform.
Built with **Express**, **MongoDB/CouchDB**, and **Socket.IO** for real-time capabilities.

## Tech Stack

| Technology       | Purpose                              |
| ---------------- | ------------------------------------ |
| Node.js          | Runtime environment                  |
| Express.js       | REST API routing and middleware      |
| Mongoose         | MongoDB object modeling              |
| nano             | CouchDB driver                       |
| Socket.IO        | Real-time WebSockets                 |
| natural          | Native AI NLP processing (TF-IDF)    |
| JWT + bcrypt     | Secure authentication                |

## Project Setup

```bash
# Move to server directory
cd ticket-platform/server

# Install dependencies
npm install

# Setup Environment variables
cp .env.example .env

# Run database instances
docker compose up -d

# Seed the database (Default Admin: admin@admin.com / admin123)
node seed.js

# Start development server on port 5000
npm run dev
```

## Abstract Architectural Patterns

This backend was built strictly adhering to the **Gang of Four (GoF) Design Patterns** to ensure a decoupled and highly scalable architecture:

1. **Strategy Pattern**: The database (Mongo or Couch), user authentication middleware, routing logic, and NLP logic are defined as abstract interfaces and injected at runtime based on the `.env` configuration.
2. **Factory Pattern**: (`ServerFactory.js`) reads the configuration and instantiates the correct concrete implementations (e.g., swapping `MongoRepository` for `CouchRepository`).

## Directory Structure

```text
server/
├── ai/                      # Natural language processing logic (TF-IDF similarity, classifier)
├── api/
│   ├── controllers/         # Express endpoint handlers
│   ├── middleware/          # Security (JWT verification, role checks)
│   └── models/              # Mongoose / Database schemas
│
├── config/                  # Multi-domain JSON presets (Clinic, Helpdesk)
├── dto/                     # Data Transfer Objects for sanitizing REST responses
├── middleware/              # Global middleware (Multer image upload processing)
├── sockets/                 # Socket.IO real-time event handlers
├── strategies/              # Scalable implementation interfaces
│   ├── assignment/          # Agent ticket routing (LeastBusy, RoundRobin)
│   ├── database/            # Repo pattern (MongoRepository vs CouchRepository)
│   ├── gatekeeper/          # Authentication strategy wrapper
│   ├── parsing/             # Body parsing (JSON fallback)
│   └── routing/             # Express routing wrapper
│
├── .env                     # App configuration and secret keys
├── docker-compose.yml       # Spin up Mongo and CouchDB containers natively
├── seed.js                  # Database seeder
└── server.js                # App entrypoint + bootstrap script
```
