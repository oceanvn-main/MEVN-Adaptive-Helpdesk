
//Sync Setup
require('dotenv').config(); // RAM

const bodyParser = require('body-parser'); // Parser income http requests, raw text -> Js object
const path = require('path');
const jwt = require('jsonwebtoken');
//Socket.io
const { Server } = require('socket.io');
const chatHandler = require('./sockets/chatHandler');

// Get Factory that create strategies
const ServerFactory = require('./strategies/ServerFactory');
const domainConfig = require('./config/domain'); // Phase 18: White-Label


// Load factories functions
const createEntryController = require('./api/controllers/entryController'); // { list_all_entries, create_an_entry, ... }
const createAuthController = require('./api/controllers/authController'); // { register, login, getMe }
const createAuthMiddleware = require('./api/middleware/auth'); // { protect, requireRole }
const createAiController = require('./ai/aiController'); // { classify, suggest, train }
const upload = require('./middleware/upload');  // Multer file upload middleware

// ============================================
// Create strategy combination from .env
// ============================================
//Coursework Mode: MVEN stack. MongoDB, Vue, Express.js, Node.js.
// Frontend cannot be abstract currently.
const { router, parser, gatekeeper } = ServerFactory.create(
    process.env.ROUTER_MODE || 'express', // Express router by default
    process.env.PARSER_MODE || 'node', // Node parser by default
    process.env.GATEKEEPER_MODE || 'cors' // CORS gatekeeper by default
);

// ============================================
// Create repositories — MongoDB or CouchDB
// ============================================
const dbMode = process.env.DB_MODE || 'mongo';

async function initDatabase() {
    let entryRepo, userRepo, messageRepo, ticketRepo, answerRepo, tagRepo, voteRepo, notificationRepo;

    if (dbMode === 'mongo') {
        const mongoose = require('mongoose');
        require('./api/models/entryModel');
        require('./api/models/userModel');
        require('./api/models/messageModel'); // Chat messages
        require('./api/models/ticketModel');  // Tickets
        require('./api/models/answerModel');  // Answers
        require('./api/models/tagModel');      // Tags
        require('./api/models/voteModel');     // Votes (Phase 14)
        require('./api/models/notificationModel'); // Notifications (Phase 15)
        const Entry = mongoose.model('HelpdeskEntry');
        const User = mongoose.model('User');
        const Message = mongoose.model('Message');
        const Ticket = mongoose.model('Ticket');
        const Answer = mongoose.model('Answer');
        const Tag = mongoose.model('Tag');
        const Vote = mongoose.model('Vote');
        const Notification = mongoose.model('Notification');

        entryRepo = ServerFactory.createRepository('mongo', { Model: Entry });
        userRepo = ServerFactory.createRepository('mongo', { Model: User });
        messageRepo = ServerFactory.createRepository('mongo', { Model: Message });
        ticketRepo = ServerFactory.createRepository('mongo', { Model: Ticket });
        answerRepo = ServerFactory.createRepository('mongo', { Model: Answer });
        tagRepo = ServerFactory.createRepository('mongo', { Model: Tag });
        voteRepo = ServerFactory.createRepository('mongo', { Model: Vote });
        notificationRepo = ServerFactory.createRepository('mongo', { Model: Notification });

        mongoose.Promise = global.Promise;
        await mongoose.connect(process.env.MONGO_URI);
    } else if (dbMode === 'couch') {
        const couchUrl = process.env.COUCH_URI || 'http://admin:password@localhost:5984';

        entryRepo = ServerFactory.createRepository('couch', {
            url: couchUrl,
            dbName: 'helpdesk_entries'
        });
        userRepo = ServerFactory.createRepository('couch', {
            url: couchUrl,
            dbName: 'helpdesk_users'
        });
        messageRepo = ServerFactory.createRepository('couch', {
            url: couchUrl,
            dbName: 'helpdesk_messages'
        });
        ticketRepo = ServerFactory.createRepository('couch', {
            url: couchUrl,
            dbName: 'helpdesk_tickets'
        });
        answerRepo = ServerFactory.createRepository('couch', {
            url: couchUrl,
            dbName: 'helpdesk_answers'
        });
        tagRepo = ServerFactory.createRepository('couch', {
            url: couchUrl,
            dbName: 'helpdesk_tags'
        });

        // CouchDB requires async init (create databases if needed)
        await entryRepo.init();
        await userRepo.init();
        await messageRepo.init();
        await ticketRepo.init();
        await answerRepo.init();
        await tagRepo.init();
        voteRepo = ServerFactory.createRepository('couch', {
            url: couchUrl,
            dbName: 'helpdesk_votes'
        });
        await voteRepo.init();
        notificationRepo = ServerFactory.createRepository('couch', {
            url: couchUrl,
            dbName: 'helpdesk_notifications'
        });
        await notificationRepo.init();
    }

    console.log(`[ServerFactory] Database: ${dbMode}`);
    return { entryRepo, userRepo, messageRepo, ticketRepo, answerRepo, tagRepo, voteRepo, notificationRepo };
}

// ============================================
// Start server after database is ready. Async setup
// ============================================
initDatabase().then(async ({ entryRepo, userRepo, messageRepo, ticketRepo, answerRepo, tagRepo, voteRepo, notificationRepo }) => {
    //After the database is connected
    // Create AI strategies from .env (default: keyword + tfidf)
    const { classifier, suggester } = ServerFactory.createAi(
        process.env.AI_CLASSIFIER || 'keyword',
        process.env.AI_SUGGESTER || 'tfidf'
    );

    // Build suggestion index on startup
    await suggester.buildIndex(entryRepo, ticketRepo);

    // Create Controller
    // Create middleware + controllers with injected repositories
    const { protect, requireRole } = createAuthMiddleware(userRepo);
    const entryController = createEntryController(entryRepo);
    const authController = createAuthController(userRepo);
    // Create AI controller using this settings classifier and suggester
    const aiController = createAiController(entryRepo, classifier, suggester, ticketRepo);
    // Create Ticket controller — receives ticketRepo, userRepo, assigner, notificationRepo
    const createTicketController = require('./api/controllers/ticketController');
    // Create Assignment Strategy (Phase 15) — swappable via ASSIGN_MODE in .env
    const LeastBusyAssigner = require('./strategies/assignment/LeastBusyAssigner');
    const assignMode = process.env.ASSIGN_MODE || 'least-busy';
    let assigner;
    if (assignMode === 'least-busy') {
        assigner = new LeastBusyAssigner();
    } else {
        assigner = new LeastBusyAssigner(); // fallback, extend with more strategies later
    }
    console.log(`[ServerFactory] Assigner: ${assignMode}`);
    const ticketController = createTicketController(ticketRepo, userRepo, assigner, notificationRepo);
    // Create Answer controller — receives answerRepo, ticketRepo, userRepo, notificationRepo
    const createAnswerController = require('./api/controllers/answerController');
    const answerController = createAnswerController(answerRepo, ticketRepo, userRepo, notificationRepo);
    // Create Tag controller
    const createTagController = require('./api/controllers/tagController');
    const tagController = createTagController(tagRepo);
    // Create Vote controller (Phase 14)
    const createVoteController = require('./api/controllers/voteController');
    const voteController = createVoteController(voteRepo, ticketRepo, answerRepo);
    // Create Notification controller (Phase 15)
    const createNotificationController = require('./api/controllers/notificationController');
    const notificationController = createNotificationController(notificationRepo);
    // Create Export controller (Phase 17)
    const createExportController = require('./api/controllers/exportController');
    const exportController = createExportController(ticketRepo);
    // Create User controller (Admin Panel)
    const createUserController = require('./api/controllers/userController');
    const userController = createUserController(userRepo);

    // Register middleware
    router.useMiddleware(gatekeeper.createMiddleware());

    if (process.env.ROUTER_MODE !== 'custom') { // Express doesn't parse body automatically. CustomRouter already parsered
        router.useMiddleware(bodyParser.urlencoded({ extended: true })); // Handle x-www-form-urlencoded
        router.useMiddleware(bodyParser.json());
    }

    // ============================================
    // Register routes (SAME for all strategies). 
    // Chain of Responsibility (Pipeline)
    // ============================================

    // Search and Stats must come BEFORE :entryId to avoid matching as param
    router.addRoute('get', '/api/entries/search', protect, entryController.search_entries);
    router.addRoute('get', '/api/entries/stats', protect, entryController.get_stats);

    // Entry CRUD
    router.addRoute('get', '/api/entries', protect, entryController.list_all_entries);
    router.addRoute('post', '/api/entries', protect, requireRole('admin'), entryController.create_an_entry);
    router.addRoute('get', '/api/entries/:entryId', protect, entryController.read_an_entry);
    router.addRoute('put', '/api/entries/:entryId', protect, requireRole('admin'), entryController.update_an_entry);
    router.addRoute('delete', '/api/entries/:entryId', protect, requireRole('admin'), entryController.delete_an_entry);

    // Auth
    router.addRoute('post', '/api/auth/register', authController.register);
    router.addRoute('post', '/api/auth/login', authController.login);
    router.addRoute('get', '/api/auth/me', protect, authController.getMe);

    router.addRoute('post', '/api/ai/classify', protect, aiController.classify);
    router.addRoute('post', '/api/ai/suggest', protect, aiController.suggest);
    router.addRoute('post', '/api/ai/train', protect, aiController.train);
    router.addRoute('post', '/api/ai/auto-tag', protect, aiController.autoTag);
    router.addRoute('post', '/api/ai/find-similar', protect, aiController.findSimilar);

    // Ticket routes (protected)
    // Stats must come BEFORE :ticketId to avoid matching as param
    router.addRoute('get', '/api/tickets/stats', protect, ticketController.get_ticket_stats);
    router.addRoute('get', '/api/tickets', protect, ticketController.list_tickets);
    router.addRoute('post', '/api/tickets', protect, ticketController.create_ticket);
    router.addRoute('get', '/api/tickets/:ticketId', protect, ticketController.read_ticket);
    router.addRoute('put', '/api/tickets/:ticketId', protect, ticketController.update_ticket);
    router.addRoute('delete', '/api/tickets/:ticketId', protect, ticketController.delete_ticket);
    router.addRoute('put', '/api/tickets/:ticketId/assign', protect, requireRole('admin'), ticketController.assign_ticket);
    router.addRoute('put', '/api/tickets/:ticketId/status', protect, ticketController.change_status);

    // Answer routes (nested under tickets)
    router.addRoute('get', '/api/tickets/:ticketId/answers', protect, answerController.list_answers);
    router.addRoute('post', '/api/tickets/:ticketId/answers', protect, requireRole('agent', 'admin'), answerController.create_answer);
    router.addRoute('put', '/api/answers/:answerId', protect, answerController.update_answer);
    router.addRoute('delete', '/api/answers/:answerId', protect, answerController.delete_answer);
    router.addRoute('post', '/api/answers/:answerId/accept', protect, answerController.accept_answer);

    // Tag routes
    router.addRoute('get', '/api/tags', protect, tagController.list_tags);
    router.addRoute('get', '/api/tags/search', protect, tagController.search_tags);
    router.addRoute('post', '/api/tags', protect, requireRole('agent', 'admin'), tagController.create_tag);
    router.addRoute('delete', '/api/tags/:tagId', protect, requireRole('admin'), tagController.delete_tag);

    // Vote routes (Phase 14)
    router.addRoute('post', '/api/tickets/:ticketId/vote', protect, voteController.vote_on_ticket);
    router.addRoute('post', '/api/answers/:answerId/vote', protect, voteController.vote_on_answer);

    // Notification routes (Phase 15)
    // read-all must come BEFORE :notifId to avoid matching as param
    router.addRoute('get', '/api/notifications/count', protect, notificationController.unread_count);
    router.addRoute('put', '/api/notifications/read-all', protect, notificationController.mark_all_read);
    router.addRoute('get', '/api/notifications', protect, notificationController.list_notifications);
    router.addRoute('put', '/api/notifications/:notifId/read', protect, notificationController.mark_read);

    // Export routes (Phase 17)
    router.addRoute('get', '/api/export/tickets', protect, exportController.export_tickets);

    // Domain config route (Phase 18) — serves active preset to frontend
    router.addRoute('get', '/api/config', (req, res) => {
        res.json(domainConfig);
    });

    // User management routes (Admin Panel)
    router.addRoute('put', '/api/users/me', protect, userController.update_profile);  // Must come before :userId
    router.addRoute('get', '/api/users', protect, userController.list_users);
    router.addRoute('put', '/api/users/:userId/role', protect, userController.update_role);
    router.addRoute('delete', '/api/users/:userId', protect, userController.delete_user);

    // Vote routes (Phase 14)
    router.addRoute('post', '/api/tickets/:ticketId/vote', protect, voteController.vote_on_ticket);
    router.addRoute('post', '/api/answers/:answerId/vote', protect, voteController.vote_on_answer);

    // Upload route (Phase 13) — multer handles multipart/form-data
    router.addRoute('post', '/api/uploads', protect, upload.single('image'), (req, res) => { // Multer only saves the file. next node respond for talk to client
        if (!req.file) {
            return res.status(400).json({ message: 'No image file provided or invalid format' });
        }
        res.json({
            url: '/uploads/' + req.file.filename,
            originalName: req.file.originalname,
            size: req.file.size
        });
    });

    // Serve uploaded images as static files
    if (router.app) {
        // Express router — use express.static
        const express = require('express');
        router.app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
    } else {
        // Custom router — serve static files manually
        const fs = require('fs');
        const MIME_TYPES = {
            '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
            '.png': 'image/png', '.gif': 'image/gif',
            '.webp': 'image/webp'
        };
        router.addRoute('get', '/uploads/:filename', (req, res) => {
            const filePath = path.join(__dirname, 'uploads', req.params.filename);
            const ext = path.extname(filePath).toLowerCase();
            const mime = MIME_TYPES[ext] || 'application/octet-stream';

            fs.readFile(filePath, (err, data) => {
                if (err) {
                    res.writeHead(404, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ message: 'File not found' }));
                    return;
                }
                res.writeHead(200, { 'Content-Type': mime });
                res.end(data);
            });
        });
    }

    // Start HTTP server
    const port = process.env.PORT || 3000;
    router.listen(port, () => {
        console.log(`Server started on port ${port}`);
    });

    // ============================================
    // Attach Socket.IO to the HTTP server
    // ============================================
    const httpServer = router.getServer();
    const io = new Server(httpServer, { // new Server , the Server come from socket.io line ~5
        cors: {
            origin: true,   // Allow all origins in dev (localhost vs 127.0.0.1)
            methods: ['GET', 'POST']
        }
    }); // Now both share same port

    // JWT authentication middleware for socket connections
    io.use(async (socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error('Authentication required'));
        }
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            // Fetch fresh user from database to get the latest avatar
            const dbUser = await userRepo.findById(decoded.id);
            // Attach user info to socket for use in handlers
            socket.user = { 
                _id: decoded.id, 
                name: decoded.name || 'User', 
                role: decoded.role,
                avatar: dbUser ? dbUser.avatar : null
            };
            next(); // Pass through the next node in the chain
        } catch (err) {
            return next(new Error('Invalid token'));
        }
    });

    // Register socket event handlers (pass messageRepo for database-agnostic chat)
    chatHandler(io, messageRepo);
    console.log('[Socket.IO] Ready');

    // Make io accessible to entry controller for live updates
    router.useMiddleware((req, res, next) => {
        req.io = io;
        next(); // End of the setting if success
    });
});



