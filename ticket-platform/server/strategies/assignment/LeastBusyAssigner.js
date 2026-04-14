// LeastBusy Assignment Strategy
// Assigns ticket to the agent with fewest open/in-progress tickets
// Default strategy — selected via ASSIGN_MODE=least-busy in .env

const AssignmentStrategy = require('./AssignmentStrategy');

class LeastBusyAssigner extends AssignmentStrategy {
    /**
     * Find the agent with the fewest active tickets and assign them
     * @param {Object} ticket - The newly created ticket
     * @param {Object} userRepo - Repository to query agents
     * @param {Object} ticketRepo - Repository to count assigned tickets
     * @returns {Object|null} - The selected agent, or null
     */
    async assign(ticket, userRepo, ticketRepo) {
        // Step 1: Find all agents
        const agents = await userRepo.find({ role: 'agent' });
        if (!agents || agents.length === 0) {
            console.log('[AutoAssign] No agents available');
            return null;
        }

        // Step 2: Count active tickets per agent
        let leastBusy = null;
        let lowestCount = Infinity;

        for (const agent of agents) {
            const activeCount = await ticketRepo.count({
                assignedTo: String(agent._id),
                status: { $in: ['open', 'in-progress'] } // Only count active tickets
            });

            if (activeCount < lowestCount) {
                lowestCount = activeCount;
                leastBusy = agent;
            }
        }

        if (leastBusy) {
            console.log(`[AutoAssign] Least busy: ${leastBusy.name} (${lowestCount} active tickets)`);
        }

        return leastBusy;
    }
}

module.exports = LeastBusyAssigner;
