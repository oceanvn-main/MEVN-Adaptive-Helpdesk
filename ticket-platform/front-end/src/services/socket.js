// Socket.IO Client Service — manages WebSocket connection
import { io } from 'socket.io-client';
import { auth } from '../../api/auth';

let socket = null;

/**
 * Connect to Socket.IO server with JWT authentication
 * Reuses existing connection if already connected
 */
export function connectSocket() {
    if (socket && socket.connected) return socket;


    //Execute part
    const token = auth.getToken(); // Get JWT token
    if (!token) {
        console.warn('[Socket] No token — cannot connect');
        return null;
    }


    //Recipes
    socket = io('http://localhost:5000', { // Connect to server on port 5000 along with token
        auth: { token }
    });

    socket.on('connect', () => {
        console.log('[Socket] Connected:', socket.id); // Log when connected
    });

    socket.on('connect_error', (err) => {
        console.error('[Socket] Connection error:', err.message);
    });

    socket.on('disconnect', (reason) => {
        console.log('[Socket] Disconnected:', reason); // Log when disconnected
    });

    return socket;
}

/**
 * Get the current socket instance (may be null)
 */
export function getSocket() {
    return socket;
}

/**
 * Disconnect and clean up
 */
export function disconnectSocket() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}
