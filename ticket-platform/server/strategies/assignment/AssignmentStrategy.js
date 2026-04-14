// Abstract Assignment Strategy — base class for auto-assignment
// Subclasses implement assign() to decide which agent gets a new ticket
// Strategy Pattern: swap assignment logic via .env without changing controller code

class AssignmentStrategy {
    /**
     * Assign an agent to a ticket
     * @param {Object} ticket - The newly created ticket
     * @param {Object} userRepo - Repository to query users/agents
     * @param {Object} ticketRepo - Repository to query existing tickets
     * @returns {Object|null} - The selected agent user object, or null if none available
     */
    async assign(ticket, userRepo, ticketRepo) {
        throw new Error('Subclass must implement assign()');
    }
}

module.exports = AssignmentStrategy;
