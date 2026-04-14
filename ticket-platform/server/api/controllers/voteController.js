// Vote Controller Factory — receives voteRepo, ticketRepo, answerRepo
// Provides upvote/downvote toggle for tickets and answers
//module.exports is a box, container. Anyone call receive a box. require function implicitly DO OPEN the box.

module.exports = function createVoteController(voteRepo, ticketRepo, answerRepo) { // Who call this fill will receive function factory

    // Shared vote logic — works for both tickets and answers
    // Toggle behavior:
    //   No existing vote     → create vote
    //   Same value (▲ then ▲) → remove vote (toggle off)
    //   Diff value (▲ then ▼) → change direction
    const handleVote = async (req, res, targetType, targetRepo) => {
        try {
            const targetId = req.params.ticketId || req.params.answerId;
            const userId = req.user._id;
            const { value } = req.body;   // 1 = upvote, -1 = downvote

            // Validate vote value
            if (value !== 1 && value !== -1) {
                return res.status(400).json({ message: 'Vote value must be 1 (upvote) or -1 (downvote)' });
            }

            // Verify target exists
            const target = await targetRepo.findById(targetId);
            if (!target) {
                return res.status(404).json({ message: `${targetType} not found` });
            }

            // Check for existing vote by this user on this target
            const existingVotes = await voteRepo.find({ userId: String(userId), targetId: String(targetId) });
            const existing = existingVotes.length > 0 ? existingVotes[0] : null;

            let scoreDelta = 0;  // How much to change the voteScore

            if (existing) {
                if (existing.value === value) {
                    // Same vote again → toggle off (remove vote)
                    await voteRepo.deleteById(existing._id);
                    scoreDelta = -value;  // Undo the previous vote
                } else {
                    // Different vote → change direction (e.g., ▲ to ▼)
                    await voteRepo.updateById(existing._id, { value });
                    scoreDelta = value * 2;  // Swing from +1 to -1 = -2, or -1 to +1 = +2
                }
            } else {
                // No existing vote → create new vote
                await voteRepo.create({
                    userId: String(userId),
                    targetId: String(targetId),
                    targetType,
                    value
                });
                scoreDelta = value;  // +1 or -1
            }

            // Update the target's voteScore
            const currentScore = target.voteScore || 0;
            const newScore = currentScore + scoreDelta;
            await targetRepo.updateById(targetId, { voteScore: newScore });

            // Get updated vote status for this user
            const updatedVotes = await voteRepo.find({ userId: String(userId), targetId: String(targetId) });
            const userVote = updatedVotes.length > 0 ? updatedVotes[0].value : 0;

            res.json({
                voteScore: newScore,
                userVote,         // 1, -1, or 0 (no vote)
                targetId,
                targetType
            });
        } catch (err) {
            // Handle duplicate key error (race condition)
            if (err.code === 11000) {
                return res.status(409).json({ message: 'Vote already processing' });
            }
            res.status(500).json({ message: err.message });
        }
    };

    // POST /api/tickets/:ticketId/vote
    const vote_on_ticket = (req, res) => handleVote(req, res, 'ticket', ticketRepo);

    // POST /api/answers/:answerId/vote
    const vote_on_answer = (req, res) => handleVote(req, res, 'answer', answerRepo);

    return {
        vote_on_ticket,
        vote_on_answer
    };
};
