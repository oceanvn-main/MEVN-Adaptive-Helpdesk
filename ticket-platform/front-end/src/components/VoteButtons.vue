<!--
  VoteButtons.vue — Upvote/Downvote UI (StackOverflow-style)
  
  Role: Renders a vertical vote column with upvote arrow, score, and
        downvote arrow. Sends vote requests to the API and updates the
        display optimistically. Supports both tickets and answers.
  
  Used by: TicketShow.vue (ticket voting), AnswerCard.vue (answer voting)
  
  Props:
    - targetId (String)        : ID of the ticket or answer being voted on
    - targetType (String)      : 'ticket' or 'answer' — determines API endpoint
    - initialScore (Number)    : Starting vote score from the database
    - initialUserVote (Number) : Current user's vote: 1 (up), -1 (down), 0 (none)
  
  Key behaviour:
    - Toggle: clicking the same vote direction again removes the vote
    - Visual feedback: active state with glow effect on the clicked arrow
    - Score color: orange for positive, blue for negative, grey for zero
-->
<template>
    <div class="vote-buttons">
        <button
            class="vote-btn upvote"
            :class="{ active: userVote === 1 }"
            @click="vote(1)"
            title="Upvote"
        >
            ▲
        </button>
        <span class="vote-score" :class="scoreClass">{{ displayScore }}</span>
        <button
            class="vote-btn downvote"
            :class="{ active: userVote === -1 }"
            @click="vote(-1)"
            title="Downvote"
        >
            ▼
        </button>
    </div>
</template>

<script>
import { api } from '../../api/helpers';

export default {
    name: 'VoteButtons',
    props: {
        targetId: { type: String, required: true },
        targetType: { type: String, required: true },   // 'ticket' or 'answer'
        initialScore: { type: Number, default: 0 },
        initialUserVote: { type: Number, default: 0 }   // 1, -1, or 0
    },
    data() {
        return {
            voteScore: this.initialScore,
            userVote: this.initialUserVote,
            loading: false
        };
    },
    computed: {
        displayScore() {
            return this.voteScore;
        },
        scoreClass() {
            if (this.voteScore > 0) return 'positive';
            if (this.voteScore < 0) return 'negative';
            return 'zero';
        }
    },
    watch: {
        initialScore(val) { this.voteScore = val; },
        initialUserVote(val) { this.userVote = val; }
    },
    methods: {
        async vote(value) {
            if (this.loading) return;
            this.loading = true;

            try {
                let result;
                if (this.targetType === 'ticket') {
                    result = await api.voteOnTicket(this.targetId, value);
                } else {
                    result = await api.voteOnAnswer(this.targetId, value);
                }

                if (result) {
                    this.voteScore = result.voteScore;
                    this.userVote = result.userVote;
                }
            } catch (err) {
                console.error('Vote failed:', err);
            }

            this.loading = false;
        }
    }
};
</script>

<style scoped>
.vote-buttons {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 40px;
    padding-top: 4px;
}
.vote-btn {
    background: transparent;
    border: 1px solid var(--border, rgba(255,255,255,0.1));
    border-radius: 8px;
    cursor: pointer;
    font-size: 1em;
    padding: 6px 10px;
    color: var(--text, #e1e4e8);
    opacity: 0.35;
    transition: all 0.2s ease;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
}
.vote-btn:hover {
    opacity: 0.75;
    transform: scale(1.15);
    background: rgba(var(--primary-values, 33,133,208), 0.08);
    border-color: rgba(var(--primary-values, 33,133,208), 0.2);
}
.vote-btn:active {
    transform: scale(0.95);
}

/* Active states with glow */
.vote-btn.upvote.active {
    color: #f97316;
    opacity: 1;
    border-color: rgba(249, 115, 22, 0.4);
    background: rgba(249, 115, 22, 0.1);
    box-shadow: 0 0 12px rgba(249, 115, 22, 0.2);
}
.vote-btn.downvote.active {
    color: #60a5fa;
    opacity: 1;
    border-color: rgba(96, 165, 250, 0.4);
    background: rgba(96, 165, 250, 0.1);
    box-shadow: 0 0 12px rgba(96, 165, 250, 0.2);
}

/* Score */
.vote-score {
    font-weight: 700;
    font-size: 1.15em;
    line-height: 1.4;
    transition: color 0.3s ease;
    font-family: 'Inter', sans-serif;
}
.vote-score.positive { color: #f97316; }
.vote-score.negative { color: #60a5fa; }
.vote-score.zero { color: var(--text, #888); opacity: 0.4; }
</style>
