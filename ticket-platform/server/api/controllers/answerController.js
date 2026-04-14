// Controller factory — receives answerRepo, ticketRepo, userRepo
// Follows the same pattern as ticketController.js
const AnswerDTO = require('../../dto/AnswerDTO');
const UserDTO = require('../../dto/UserDTO');

module.exports = function createAnswerController(answerRepo, ticketRepo, userRepo, notificationRepo) {
    // GET /api/tickets/:ticketId/answers
    // ─── List answers for a ticket (with author names) ───
    const list_answers = async (req, res) => {
        try {
            const { ticketId } = req.params; // Get ticketId from URL

            // Verify ticket exists
            const ticket = await ticketRepo.findById(ticketId);
            if (!ticket) {
                return res.status(404).json({ message: 'Ticket not found' });
            }

            // Find all answers for this ticket, newest first
            const answers = await answerRepo.find(
                { ticketId }, // {ticketId} is shorthand for {ticketId: ticketId}
                { sort: { createdAt: 1 } }  // 1 = oldest first (chronological thread)
            );

            // Populate author names for each answer
            const populated = await Promise.all(
                answers.map(async (answer) => {
                    const dto = AnswerDTO.fromDoc(answer);
                    const author = await userRepo.findById(answer.authorId);
                    dto.author = author
                        ? UserDTO.fromDoc(author)
                        : { name: 'Unknown', role: 'unknown' };
                    return dto;
                })
            );

            res.json(populated);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Post answer (agent/admin only — enforced by requireRole in route) ───
    const create_answer = async (req, res) => {
        try {
            const { ticketId } = req.params;
            const { body } = req.body;

            if (!body || !body.trim()) {
                return res.status(400).json({ message: 'Answer body cannot be empty' });
            }

            // Verify ticket exists
            const ticket = await ticketRepo.findById(ticketId);
            if (!ticket) {
                return res.status(404).json({ message: 'Ticket not found' });
            }

            // Don't allow answers on closed tickets
            if (ticket.status === 'closed') {
                return res.status(400).json({ message: 'Cannot answer a closed ticket' });
            }

            // Create the answer
            const answer = await answerRepo.create({
                ticketId,
                body: body.trim(),
                authorId: req.user._id,     // from JWT — system controlled
                isAccepted: false
            });

            // Increment ticket.answerCount
            await ticketRepo.updateById(ticketId, {
                answerCount: (ticket.answerCount || 0) + 1
            });

            // Broadcast real-time events
            if (req.io) {
                req.io.emit('ticket:answered', { ticketId, answer });
                req.io.emit('ticket:changed', { action: 'answered', ticketId });
            }

            // Populate author info before returning
            const dto = AnswerDTO.fromDoc(answer);
            dto.author = UserDTO.fromDoc(req.user);

            // ── Notify the ticket owner that they got a reply ──
            if (notificationRepo && String(ticket.askedBy) !== String(req.user._id)) { // Don't nofity yourself if you are the ticket owner
                try {
                    await notificationRepo.create({
                        userId: String(ticket.askedBy),
                        type: 'ticket:answered',
                        message: `${req.user.name} replied to your ticket "${ticket.title}"`,
                        ticketId: ticketId,
                        read: false
                    });
                    // Push real-time notification to the ticket owner
                    if (req.io) {
                        req.io.emit('notification:new', { userId: String(ticket.askedBy) });
                    }
                } catch (notifErr) {
                    console.error('Failed to create answer notification:', notifErr.message);
                }
            }

            res.status(201).json(dto);
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Edit answer (author only) ───
    // PUT /api/answers/:answerId
    const update_answer = async (req, res) => {
        try {
            //Does the answer exists?
            const answer = await answerRepo.findById(req.params.answerId);
            if (!answer) {
                return res.status(404).json({ message: 'Answer not found' });
            }

            // Permission: author only
            const isAuthor = String(answer.authorId) === String(req.user._id);
            const isAdmin = req.user.role === 'admin';
            if (!isAuthor && !isAdmin) {
                return res.status(403).json({ message: 'Not authorized to edit this answer' });
            }
            //Body empty are NOT allowed
            const { body } = req.body;
            if (!body || !body.trim()) {
                return res.status(400).json({ message: 'Answer body cannot be empty' });
            }

            const updated = await answerRepo.updateById(req.params.answerId, { body: body.trim() }); // Only update body.

            if (req.io) req.io.emit('ticket:answered', { ticketId: answer.ticketId, action: 'updated' }); //Broadcast

            res.json(AnswerDTO.fromDoc(updated));
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Delete answer (author or admin) ───
    const delete_answer = async (req, res) => {
        try {
            const answer = await answerRepo.findById(req.params.answerId);
            if (!answer) {
                return res.status(404).json({ message: 'Answer not found' });
            }

            // Permission: author or admin
            const isAuthor = String(answer.authorId) === String(req.user._id);
            const isAdmin = req.user.role === 'admin';
            if (!isAuthor && !isAdmin) {
                return res.status(403).json({ message: 'Not authorized to delete this answer' });
            }

            await answerRepo.deleteById(req.params.answerId);

            // Decrement ticket.answerCount
            const ticket = await ticketRepo.findById(answer.ticketId);
            if (ticket) {
                await ticketRepo.updateById(answer.ticketId, {
                    answerCount: Math.max((ticket.answerCount || 1) - 1, 0)
                });
            }

            if (req.io) {
                req.io.emit('ticket:answered', { ticketId: answer.ticketId, action: 'deleted' });
                req.io.emit('ticket:changed', { action: 'answered', ticketId: answer.ticketId });
            }

            res.json({ message: 'Answer deleted' });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── Accept answer (ticket owner only → auto-resolves ticket) ───
    //POST /api/answers/:answerId/accept
    const accept_answer = async (req, res) => {
        try {
            const answer = await answerRepo.findById(req.params.answerId);
            if (!answer) {
                return res.status(404).json({ message: 'Answer not found' });
            }

            // Get the ticket this answer belongs to
            const ticket = await ticketRepo.findById(answer.ticketId);
            if (!ticket) {
                return res.status(404).json({ message: 'Ticket not found' });
            }

            // Permission: only the ticket OWNER can accept an answer
            const isOwner = String(ticket.askedBy) === String(req.user._id);
            const isAdmin = req.user.role === 'admin';
            if (!isOwner && !isAdmin) {
                return res.status(403).json({ message: 'Only the ticket owner can accept an answer' });
            }

            // Unset any previously accepted answer on this ticket
            // Only one answer can be accepeted at a time
            const allAnswers = await answerRepo.find({ ticketId: answer.ticketId });
            for (const a of allAnswers) {
                if (a.isAccepted) {
                    await answerRepo.updateById(a._id, { isAccepted: false });
                }
            }

            // Set this answer as accepted
            const accepted = await answerRepo.updateById(req.params.answerId, { isAccepted: true });

            // Auto-transition ticket to "resolved"
            if (ticket.status === 'in-progress' || ticket.status === 'open') {
                await ticketRepo.updateById(answer.ticketId, { status: 'resolved' });
            }

            // Broadcast events
            if (req.io) {
                req.io.emit('answer:accepted', { ticketId: answer.ticketId, answerId: req.params.answerId });
                req.io.emit('ticket:changed', { action: 'resolved', ticketId: answer.ticketId });
            }

            res.json(AnswerDTO.fromDoc(accepted));
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    return {
        list_answers,
        create_answer,
        update_answer,
        delete_answer,
        accept_answer
    };
};
