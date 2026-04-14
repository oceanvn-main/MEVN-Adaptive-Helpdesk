// Socket.IO Chat Handler — Event-Driven Architecture
// All real-time events: chat messages, online presence, live entry updates
// Database-agnostic: uses messageRepo (AbstractRepository) instead of Mongoose directly

module.exports = function chatHandler(io, messageRepo) {
    // Track online users: socketId → { userId, name, room }
    const onlineUsers = new Map(); // Stores whos's online

    io.on('connection', (socket) => { // io.on('connection') fires every time a browser connect
        const user = socket.user; // Attached by JWT auth middleware
        console.log(`[Socket] ${user.name} connected (${socket.id})`);

        // ============================================
        // Chat: Join Room
        // ============================================
        socket.on('chat:join', async ({ room }) => {
            // Leave previous room if any
            const prev = onlineUsers.get(socket.id);
            if (prev && prev.room) {
                socket.leave(prev.room);
            }

            // Join new room
            socket.join(room); // Add this socket to the room
            onlineUsers.set(socket.id, { userId: user._id, name: user.name, room }); // Update tracker
            console.log(`[Socket] ${user.name} joined room: ${room}`); // 

            // Send chat history (last 50 messages in this room)
            try {
                const history = await messageRepo.find(
                    { room },                                    // Filter: only this room
                    { sort: { createdAt: -1 }, limit: 50 }       // Options: newest first, max 50
                );

                // Send in chronological order (oldest first)
                socket.emit('chat:history', history.reverse());
            } catch (err) {
                console.error('[Socket] Error loading history:', err.message);
                socket.emit('chat:history', []);
            }

            // Broadcast updated online list to ALL connected clients
            broadcastOnlineUsers();
        });

        // ============================================
        // Chat: Send Message
        // ============================================
        socket.on('chat:message', async ({ room, text }) => {
            if (!text || text.trim() === '') return;

            const messageData = {
                from: user._id,
                fromName: user.name,
                fromAvatar: user.avatar || '',
                room: room || 'General',
                text: text.trim()
            };

            // Save to database (via repository — works with Mongo or Couch)
            try {
                const saved = await messageRepo.create(messageData);

                // Broadcast to everyone in the room (including sender)
                io.to(room).emit('chat:message', {
                    _id: saved._id,
                    from: saved.from,
                    fromName: saved.fromName,
                    fromAvatar: saved.fromAvatar,
                    room: saved.room,
                    text: saved.text,
                    createdAt: saved.createdAt
                });
            } catch (err) {
                console.error('[Socket] Error saving message:', err.message);
            }
        });

        // ============================================
        // Chat: Leave Room
        // ============================================
        socket.on('chat:leave', ({ room }) => {
            socket.leave(room);
            const userData = onlineUsers.get(socket.id);
            if (userData) {
                userData.room = null;
            }
            broadcastOnlineUsers();
        });

        // ============================================
        // Disconnect
        // ============================================
        socket.on('disconnect', () => {
            console.log(`[Socket] ${user.name} disconnected`);
            onlineUsers.delete(socket.id);
            broadcastOnlineUsers();
        });
    });

    // ============================================
    // Helper: Broadcast online user list
    // ============================================
    function broadcastOnlineUsers() {
        const users = [];
        // Deduplicate by userId (same user might have multiple tabs)
        const seen = new Set(); // No duplicate
        for (const [, userData] of onlineUsers) {
            if (!seen.has(userData.userId)) {
                seen.add(userData.userId);
                users.push({ name: userData.name, room: userData.room });
            }
        }
        io.emit('users:online', users);
    }

    return io;
};
