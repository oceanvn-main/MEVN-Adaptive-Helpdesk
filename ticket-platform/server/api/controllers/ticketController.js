// Controller factory — receives ticketRepo + userRepo + assigner + notificationRepo
// Follows the same pattern as entryController.js
const TicketDTO = require('../../dto/TicketDTO');
const UserDTO = require('../../dto/UserDTO');
const NotificationDTO = require('../../dto/NotificationDTO');
const domainConfig = require('../../config/domain'); // Phase 18: White-Label

module.exports = function createTicketController(ticketRepo, userRepo, assigner, notificationRepo) {

    // Valid status transitions: from → [allowed destinations]
    // Phase 18: Read from domain config instead of hardcoded object
    const STATUS_TRANSITIONS = domainConfig.statusTransitions;

    // ─── List tickets with pagination + filters ───
    const list_tickets = async (req, res) => {
        try {
            const { // destructuring 
                page = 1,
                limit = 10,
                status,
                category,
                priority,
                assignedTo,
                askedBy,
                sort = 'createdAt',
                order = 'desc'
            } = req.query; // Extract req.query.{name} or use default value

            // Build filter
            const filter = {};
            if (status) filter.status = status;
            if (category) filter.category = category;
            if (priority) filter.priority = priority;
            if (assignedTo) filter.assignedTo = assignedTo;
            if (askedBy) filter.askedBy = askedBy;

            // Build sort
            const sortObj = {};
            sortObj[sort] = order === 'asc' ? 1 : -1; //[] -> use the value of the variable as the key

            const total = await ticketRepo.count(filter);
            const tickets = await ticketRepo.find(filter, {
                sort: sortObj,
                skip: (page - 1) * limit,
                limit: parseInt(limit)
            });

            res.json({
                data: TicketDTO.fromArray(tickets),
                page: parseInt(page),
                totalPages: Math.ceil(total / limit),
                total
            });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Create ticket (askedBy = logged-in user) ───
    const create_ticket = async (req, res) => {
        try {
            const { title, description, category, priority, tags, images } = req.body;

            // Phase 18: Config-driven validation
            const defaultCategory = domainConfig.categories[domainConfig.categories.length - 1]; // Last category as default (e.g. "General")
            const defaultPriority = domainConfig.priorities[1] || domainConfig.priorities[0]; // Second priority as default (e.g. "Medium")
            const defaultStatus = domainConfig.statuses[0]; // First status as default (e.g. "open")

            if (category && !domainConfig.categories.includes(category)) {
                return res.status(400).json({ message: `Invalid category '${category}'. Allowed: ${domainConfig.categories.join(', ')}` });
            }
            if (priority && !domainConfig.priorities.includes(priority)) {
                return res.status(400).json({ message: `Invalid priority '${priority}'. Allowed: ${domainConfig.priorities.join(', ')}` });
            }

            const ticket = await ticketRepo.create({
                title,
                description,
                category: category || defaultCategory,
                priority: priority || defaultPriority,
                tags: tags || [],
                images: images || [],
                status: defaultStatus,
                askedBy: req.user._id,
                assignedTo: null,
                viewCount: 0,
                answerCount: 0
            });

            // Broadcast real-time event
            if (req.io) req.io.emit('ticket:changed', { action: 'created', ticket: TicketDTO.fromDoc(ticket) });

            // Auto-assignment (Phase 15) — Strategy Pattern
            if (assigner) {
                try {
                    const agent = await assigner.assign(ticket, userRepo, ticketRepo);
                    if (agent) {
                        // Assign ticket to selected agent
                        await ticketRepo.updateById(ticket._id, { //Update db
                            assignedTo: agent._id,
                            status: 'in-progress'
                        });
                        //Update local vars
                        ticket.assignedTo = agent._id;
                        ticket.status = 'in-progress';

                        // Create notification for the agent
                        if (notificationRepo) {
                            const notif = await notificationRepo.create({
                                userId: String(agent._id),
                                type: 'ticket:assigned',
                                message: `New ticket assigned to you: "${title}"`,
                                ticketId: String(ticket._id),
                                read: false
                            });

                            // Push real-time notification to agent
                            if (req.io) {
                                req.io.emit('notification:new', NotificationDTO.fromDoc(notif));
                                req.io.emit('ticket:changed', { action: 'assigned', ticket: TicketDTO.fromDoc(ticket) });
                            }
                        }
                    }
                } catch (assignErr) {
                    console.error('[AutoAssign] Error:', assignErr.message);
                    // Don't fail ticket creation if assignment fails
                }
            }

            res.status(201).json(TicketDTO.fromDoc(ticket));
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Read single ticket (increment viewCount) ───
    const read_ticket = async (req, res) => {
        try {
            const ticket = await ticketRepo.findById(req.params.ticketId);
            if (!ticket) {
                return res.status(404).json({ message: 'Ticket not found' });
            }

            // Increment view count
            await ticketRepo.updateById(ticket._id, {
                viewCount: (ticket.viewCount || 0) + 1
            });

            // Populate askedBy and assignedTo user names
            let askedByUser = null;
            let assignedToUser = null;

            //Look up who asked and who is assigned to
            if (ticket.askedBy) {
                askedByUser = await userRepo.findById(ticket.askedBy);
            }
            if (ticket.assignedTo) {
                assignedToUser = await userRepo.findById(ticket.assignedTo);
            }

            // Return ticket with populated user info
            const dto = TicketDTO.fromDoc(ticket);
            dto.askedByUser = askedByUser ? UserDTO.fromDoc(askedByUser) : null;
            dto.assignedToUser = assignedToUser ? UserDTO.fromDoc(assignedToUser) : null;
            dto.viewCount = (ticket.viewCount || 0) + 1;

            res.json(dto);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Update ticket (owner or admin only) ───
    const update_ticket = async (req, res) => {
        try {
            const ticket = await ticketRepo.findById(req.params.ticketId);
            if (!ticket) {
                return res.status(404).json({ message: 'Ticket not found' });
            }

            // Permission: owner or admin
            const isOwner = String(ticket.askedBy) === String(req.user._id);
            const isAdmin = req.user.role === 'admin';
            if (!isOwner && !isAdmin) {
                return res.status(403).json({ message: 'Not authorized to edit this ticket' });
            }

            const { title, description, category, priority, tags } = req.body;

            // Phase 18: Config-driven validation on update
            if (category !== undefined && !domainConfig.categories.includes(category)) {
                return res.status(400).json({ message: `Invalid category '${category}'. Allowed: ${domainConfig.categories.join(', ')}` });
            }
            if (priority !== undefined && !domainConfig.priorities.includes(priority)) {
                return res.status(400).json({ message: `Invalid priority '${priority}'. Allowed: ${domainConfig.priorities.join(', ')}` });
            }

            const updates = {};
            if (title !== undefined) updates.title = title;
            if (description !== undefined) updates.description = description; // Allow empty string and 0
            if (category !== undefined) updates.category = category;
            if (priority !== undefined) updates.priority = priority;
            if (tags !== undefined) updates.tags = tags;

            const updated = await ticketRepo.updateById(req.params.ticketId, updates);
            const dto = TicketDTO.fromDoc(updated);

            if (req.io) req.io.emit('ticket:changed', { action: 'updated', ticket: dto });

            res.json(dto);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Delete ticket (owner or admin only, must be open) ───
    const delete_ticket = async (req, res) => {
        try {
            const ticket = await ticketRepo.findById(req.params.ticketId);
            if (!ticket) {
                return res.status(404).json({ message: 'Ticket not found' });
            }

            // Permission: owner or admin
            const isOwner = String(ticket.askedBy) === String(req.user._id);
            const isAdmin = req.user.role === 'admin';
            if (!isOwner && !isAdmin) {
                return res.status(403).json({ message: 'Not authorized to delete this ticket' });
            }

            await ticketRepo.deleteById(req.params.ticketId);

            if (req.io) req.io.emit('ticket:changed', { action: 'deleted', ticketId: req.params.ticketId });

            res.json({ message: 'Ticket deleted' });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Assign ticket to an agent (admin only) ───
    const assign_ticket = async (req, res) => {
        try {
            const ticket = await ticketRepo.findById(req.params.ticketId);
            if (!ticket) {
                return res.status(404).json({ message: 'Ticket not found' });
            }

            const { assignedTo } = req.body;

            // Verify the target user exists and is an agent or admin
            if (assignedTo) {
                const agent = await userRepo.findById(assignedTo);
                if (!agent) {
                    return res.status(404).json({ message: 'Agent not found' });
                }
                if (agent.role === 'viewer') {
                    return res.status(400).json({ message: 'Cannot assign to a viewer role' });
                }
            }

            const updates = { assignedTo: assignedTo || null };

            // Auto-transition: open → in-progress when assigned
            if (assignedTo && ticket.status === 'open') {
                updates.status = 'in-progress';
            }
            // Auto-transition: in-progress → open when unassigned
            if (!assignedTo && ticket.status === 'in-progress') {
                updates.status = 'open';
            }

            const updated = await ticketRepo.updateById(req.params.ticketId, updates);
            const dto = TicketDTO.fromDoc(updated);

            if (req.io) req.io.emit('ticket:changed', { action: 'assigned', ticket: dto });

            res.json(dto);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Change ticket status (with transition validation) ───
    const change_status = async (req, res) => {
        try {
            const ticket = await ticketRepo.findById(req.params.ticketId);
            if (!ticket) {
                return res.status(404).json({ message: 'Ticket not found' });
            }

            const { status: newStatus } = req.body;
            const currentStatus = ticket.status;

            // Validate transition
            const allowed = STATUS_TRANSITIONS[currentStatus] || [];
            if (!allowed.includes(newStatus)) {
                return res.status(400).json({
                    message: `Cannot transition from '${currentStatus}' to '${newStatus}'. Allowed: [${allowed.join(', ')}]`
                });
            }

            // Permission check:
            // - Owner can: resolved → open (reopen), closed → open (reopen)
            // - Assignee can: in-progress → resolved, in-progress → open
            // - Admin can: any valid transition
            const isOwner = String(ticket.askedBy) === String(req.user._id);
            const isAssignee = ticket.assignedTo && String(ticket.assignedTo) === String(req.user._id);
            const isAdmin = req.user.role === 'admin';

            if (!isOwner && !isAssignee && !isAdmin) {
                return res.status(403).json({ message: 'Not authorized to change status' });
            }

            const updated = await ticketRepo.updateById(req.params.ticketId, { status: newStatus });
            const dto = TicketDTO.fromDoc(updated);

            if (req.io) req.io.emit('ticket:changed', { action: 'status', ticket: dto });

            res.json(dto);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Ticket stats for dashboard (Phase 16 — Enhanced) ───
    const get_ticket_stats = async (req, res) => {
        try {
            // Basic counts (existing)
            const total = await ticketRepo.count({});
            const byStatus = await ticketRepo.countByField('status');
            const byCategory = await ticketRepo.countByField('category');
            const byPriority = await ticketRepo.countByField('priority');
            const recent = await ticketRepo.find({}, {
                sort: { createdAt: -1 },
                limit: 10
            });

            // ── Weekly counts (Phase 16) ──
            const oneWeekAgo = new Date();
            oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

            const openThisWeek = await ticketRepo.count({
                createdAt: { $gte: oneWeekAgo }
            });

            const resolvedThisWeek = await ticketRepo.count({
                status: 'resolved',
                updatedAt: { $gte: oneWeekAgo }
            });

            // ── Average resolution time (Phase 16) ──
            // Find resolved tickets to calculate avg time
            const resolvedTickets = await ticketRepo.find(
                { status: { $in: ['resolved', 'closed'] } },
                { sort: { updatedAt: -1 }, limit: 100 }
            );

            let avgResolutionHours = 0;
            if (resolvedTickets.length > 0) {
                const totalHours = resolvedTickets.reduce((sum, t) => {
                    const created = new Date(t.createdAt);
                    const resolved = new Date(t.updatedAt);
                    return sum + (resolved - created) / (1000 * 60 * 60); // ms → hours
                }, 0);
                avgResolutionHours = Math.round((totalHours / resolvedTickets.length) * 10) / 10;
            }

            // ── Agent leaderboard (Phase 16) ──
            const agents = await userRepo.find({ role: { $in: ['agent', 'admin'] } });
            const agentLeaderboard = [];

            for (const agent of agents) {
                const resolved = await ticketRepo.count({
                    assignedTo: String(agent._id),
                    status: { $in: ['resolved', 'closed'] }
                });
                const activeTickets = await ticketRepo.count({
                    assignedTo: String(agent._id),
                    status: { $in: ['open', 'in-progress'] }
                });
                agentLeaderboard.push({
                    name: agent.name,
                    resolved,
                    activeTickets
                });
            }
            // Sort by most resolved (descending)
            agentLeaderboard.sort((a, b) => b.resolved - a.resolved);

            // ── Trending tags (Phase 16) ──
            // Collect all tags from recent tickets
            const recentTickets = await ticketRepo.find({}, {
                sort: { createdAt: -1 },
                limit: 50
            });
            const tagCounts = {};
            for (const t of recentTickets) {
                if (t.tags && t.tags.length > 0) {
                    for (const tag of t.tags) {
                        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
                    }
                }
            }
            const trendingTags = Object.entries(tagCounts)
                .map(([tag, count]) => ({ tag, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 10); // Top 10

            res.json({
                total, byStatus, byCategory, byPriority, recent: TicketDTO.fromArray(recent),
                openThisWeek, resolvedThisWeek, avgResolutionHours,
                agentLeaderboard, trendingTags
            });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    return {
        list_tickets,
        create_ticket,
        read_ticket,
        update_ticket,
        delete_ticket,
        assign_ticket,
        change_status,
        get_ticket_stats
    };
};
