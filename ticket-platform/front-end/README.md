How # Helpdesk Response Library — Frontend

Vue 3 single-page application for the IT Helpdesk Response Library system.
Built with the **MEVN stack** (MongoDB, Express, Vue, Node.js) for the COMP1842 coursework.

## Tech Stack

| Technology       | Version | Purpose                              |
| ---------------- | ------- | ------------------------------------ |
| Vue.js           | 3.x     | Reactive UI framework                |
| Vue Router       | 4.x     | Client-side routing (SPA navigation) |
| Axios            | 1.x     | HTTP client for REST API calls       |
| Socket.IO Client | 4.x     | Real-time WebSocket communication    |
| Semantic UI      | 2.x     | Base CSS framework (via CDN)         |
| marked           | 15.x    | Markdown rendering (ticket answers)  |

## Project Setup

```bash
# Install dependencies
npm install

# Start development server (hot-reload on http://localhost:8080)
npm run serve

# Build for production
npm run build

# Lint and fix files
npm run lint
```

### Customize configuration
See [Configuration Reference](https://cli.vuejs.org/config/).

## Prerequisites

Before starting the frontend, ensure:
1. **Backend** is running on `http://localhost:5000` (see `server/` README)
2. **MongoDB** is running via Docker (`docker-compose up -d`)
3. **Database is seeded** (`cd server && node seed.js`)

## Directory Structure

```
front-end/
├── public/                  # Static assets (index.html, favicon)
├── src/
│   ├── App.vue              # Root component — navbar, theme, router-view shell
│   ├── main.js              # Entry point — creates Vue app, mounts to #app
│   ├── router.js            # Route definitions + auth guard
│   │
│   ├── components/          # Reusable child components
│   │   ├── AiSuggestion.vue     # AI classifier + TF-IDF response suggestions
│   │   ├── AnswerCard.vue       # Single answer with voting (StackOverflow-style)
│   │   ├── EntryForm.vue        # Core CRUD form (key, value, category, priority)
│   │   ├── ImageUpload.vue      # Drag-and-drop image upload with previews
│   │   ├── NotificationBell.vue # Navbar bell with real-time Socket.IO updates
│   │   ├── NotificationPanel.vue# Dropdown notification list
│   │   ├── SearchBar.vue        # Fuzzy search with debounced API calls
│   │   ├── SimilarTickets.vue   # Duplicate detection panel
│   │   ├── TagInput.vue         # Smart tag selector with AI auto-tagging
│   │   ├── TicketForm.vue       # Ticket form with AI + tags + images
│   │   ├── ToastContainer.vue   # Global floating toast notifications
│   │   ├── VoteButtons.vue      # Upvote/downvote arrows
│   │   ├── WordForm.vue         # Legacy lab form (reference only)
│   │   └── VocabTest.vue        # Empty placeholder
│   │
│   ├── views/               # Page-level components (one per route)
│   │   ├── Dashboard.vue        # Analytics landing page
│   │   ├── Entries.vue          # Entry listing with filters (CRUD Read)
│   │   ├── New.vue              # Create new entry (CRUD Create)
│   │   ├── Show.vue             # Entry detail page (CRUD Read)
│   │   ├── Edit.vue             # Edit entry (CRUD Update)
│   │   ├── Tickets.vue          # Ticket listing with filters
│   │   ├── TicketNew.vue        # Create new ticket
│   │   ├── TicketShow.vue       # Full ticket detail (Q&A style)
│   │   ├── Chat.vue             # Real-time Socket.IO messaging
│   │   ├── Login.vue            # JWT authentication login
│   │   ├── Register.vue         # New user registration
│   │   ├── Profile.vue          # User settings, avatar upload
│   │   ├── AdminPanel.vue       # User management (admin only)
│   │   ├── Test.vue             # Placeholder quiz page
│   │   └── Words.vue            # Legacy lab page (reference only)
│   │
│   └── services/            # Shared utility modules
│       ├── config.js            # Domain config (3-layer fallback: API → localStorage → defaults)
│       ├── theme.js             # Dark/light mode toggler with localStorage
│       ├── toast.js             # Global toast notification reactive state
│       └── socket.js            # Socket.IO client connection manager
│
├── api/                     # API communication layer
│   ├── helpers.js               # All REST API methods (Axios wrapper)
│   └── auth.js                  # JWT token management (login, logout, getUser)
│
├── vue.config.js            # Vue CLI config (auto-loaded by vue-cli-service)
├── babel.config.js          # Babel transpiler config
└── package.json             # Dependencies and scripts
```

## Routes

All routes except `/login` and `/register` require authentication (`meta: { requiresAuth: true }`).
The route guard in `router.js` checks `auth.isAuthenticated()` and redirects unauthenticated users to `/login`.

| Path                | Name        | View           | Auth | Description             |
| ------------------- | ----------- | -------------- | ---- | ----------------------- |
| `/`                 | —           | —              | —    | Redirects to `/entries` |
| `/login`            | login       | Login.vue      | No   | User login form         |
| `/register`         | register    | Register.vue   | No   | New user registration   |
| `/entries`          | entries     | Entries.vue    | Yes  | Browse all entries      |
| `/entries/new`      | new         | New.vue        | Yes  | Create new entry        |
| `/entries/:id`      | show        | Show.vue       | Yes  | View single entry       |
| `/entries/:id/edit` | edit        | Edit.vue       | Yes  | Edit existing entry     |
| `/dashboard`        | dashboard   | Dashboard.vue  | Yes  | Analytics dashboard     |
| `/tickets`          | tickets     | Tickets.vue    | Yes  | Browse all tickets      |
| `/tickets/new`      | ticket-new  | TicketNew.vue  | Yes  | Create new ticket       |
| `/tickets/:id`      | ticket-show | TicketShow.vue | Yes  | View single ticket      |
| `/chat`             | chat        | Chat.vue       | Yes  | Real-time chat          |
| `/admin`            | admin       | AdminPanel.vue | Yes  | User management         |
| `/profile`          | profile     | Profile.vue    | Yes  | Account settings        |
| `/test`             | test        | Test.vue       | Yes  | Quiz placeholder        |

## Component Architecture

```
App.vue (root shell — navbar, theme, router-view)
│
├── NotificationBell          (navbar — always visible when logged in)
│   └── NotificationPanel     (dropdown child)
│
├── ToastContainer            (global — always visible)
│
└── <router-view>             (swaps based on current route)
    │
    ├── Dashboard             (homepage)
    ├── Entries               (entry listing)
    │   └── SearchBar         (fuzzy search)
    ├── New                   (create entry)
    │   ├── EntryForm         (CRUD form)
    │   └── AiSuggestion      (AI panel)
    ├── Show                  (entry detail)
    │   └── AiSuggestion
    ├── Edit                  (edit entry)
    │   └── EntryForm
    ├── Tickets               (ticket listing)
    ├── TicketNew             (create ticket)
    │   └── TicketForm
    │       ├── AiSuggestion
    │       ├── SimilarTickets
    │       ├── TagInput
    │       └── ImageUpload
    ├── TicketShow            (ticket detail — most complex view)
    │   ├── VoteButtons       (ticket voting)
    │   ├── AnswerCard[]      (answer list)
    │   │   └── VoteButtons   (answer voting)
    │   └── AiSuggestion
    ├── Chat                  (real-time messaging)
    ├── Login / Register      (auth pages)
    ├── Profile               (user settings)
    └── AdminPanel            (user management)
```

## Key Patterns

### Two-Way Data Binding (v-model)
Vue's `v-model` directive creates reactive bindings between form inputs and component data.
When the user types, the data updates; when the data changes, the input reflects it.

### Props Down, Events Up
- **Parent → Child**: Data flows down via `props` (e.g., `:ticket="ticket"`)
- **Child → Parent**: Events flow up via `$emit` (e.g., `@submit="onSubmit"`)

### Debounced API Calls
Components like SearchBar, AiSuggestion, and TagInput use `setTimeout` debouncing
to avoid spamming the API on every keystroke (300-500ms delay).

### Domain-Aware Config
The `services/config.js` module fetches domain configuration from `/api/config`
at startup, enabling the UI to adapt dynamically to the active preset
(helpdesk, clinic, retail) without code changes.

### JWT Authentication Flow
1. User submits login form → `POST /api/auth/login`
2. Server validates credentials → returns `{ token, user }`
3. `auth.setSession()` stores token + user in `localStorage`
4. All subsequent API calls include `Authorization: Bearer <token>` header
5. Route guard checks `auth.isAuthenticated()` before protected routes

## Environment

| Variable          | Default                 | Description                       |
| ----------------- | ----------------------- | --------------------------------- |
| `VUE_APP_API_URL` | `http://localhost:5000` | Backend API base URL              |
| `BASE_URL`        | `/`                     | Router base path (set by Vue CLI) |

## Related

- **Backend**: See `server/README.md` for the Express + MongoDB backend
- **Infrastructure**: See `docker-compose.yml` for MongoDB and mongo-express containers
- **Plan**: See `plan/report-structure.md` for coursework video/PDF walkthrough plan
