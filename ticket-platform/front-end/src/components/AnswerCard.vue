<!--
  AnswerCard.vue — Individual answer display card (StackOverflow-style)
  
  Role: Renders a single answer to a ticket with voting, acceptance badge,
        Markdown-rendered body, edit/delete actions, and author info.
        Composes with VoteButtons for the upvote/downvote UI.
  
  Used by: TicketShow.vue (rendered once per answer in a v-for loop)
  
  Props:
    - answer (Object)         : The answer data { id, body, author, isAccepted, voteScore }
    - currentUser (Object)    : Logged-in user — used to determine edit/delete permissions
    - isTicketOwner (Boolean) : Whether current user owns the parent ticket (can accept answers)
    - ticketStatus (String)   : Parent ticket status — blocks accepting answers on closed tickets
  
  Emits:
    - accept(answerId)        : When ticket owner clicks "Accept"
    - edit(answerId, newBody) : When author saves an edit
    - delete(answerId)        : When author/admin clicks "Delete"
-->
<template>
    <div class="answer-card-wrapper" :class="{ 'accepted-wrapper': answer.isAccepted }">
        <!-- Vote Buttons -->
        <vote-buttons
            :targetId="answer.id"
            targetType="answer"
            :initialScore="answer.voteScore || 0"
            :initialUserVote="answer.userVote || 0"
        />
        <!--answer-card-content + {dynamic class}-->
        <!-- : = v-bind. Treat the value as JS, not a string-->
         <!-- bind class with 'accepted' if condition true-->
        <div class="answer-card-content" :class="{ 'accepted': answer.isAccepted }">
            <!-- Accepted badge -->
            <div v-if="answer.isAccepted" class="accepted-badge">
                <i class="check icon"></i> Accepted Answer
            </div>

            <!-- Body: Markdown rendered or Edit mode -->
            <div v-if="!editing" class="answer-body markdown-body" v-html="renderedBody"></div>
            <div v-else class="answer-body">
                <textarea class="edit-textarea" v-model="editBody" rows="4"></textarea>
                <div class="edit-actions">
                    <button class="save-btn" @click="saveEdit">Save</button>
                    <button class="cancel-btn" @click="cancelEdit">Cancel</button>
                </div>
            </div>

            <!-- Footer: Actions (left) + Author (right) -->
            <div class="answer-footer">
                <div class="action-links" v-if="showActions">
                    <a v-if="isTicketOwner && !answer.isAccepted && ticketStatus !== 'closed'"
                       class="action-link accept" @click="$emit('accept', answer.id)">
                        ✓ Accept
                    </a>
                    <span v-if="isTicketOwner && !answer.isAccepted && ticketStatus !== 'closed' && canEdit" class="sep">·</span>
                    <a v-if="canEdit" class="action-link" @click="startEdit">Edit</a>
                    <span v-if="canEdit && canDelete" class="sep">·</span>
                    <a v-if="canDelete" class="action-link danger" @click="$emit('delete', answer.id)">Delete</a>
                </div>
                <div v-else></div>

                <!-- Author block (SO-style) -->
                <div class="author-block">
                    <img v-if="answer.author && answer.author.avatar" 
                         :src="answer.author.avatar.startsWith('/') ? 'http://localhost:5000' + answer.author.avatar : answer.author.avatar" 
                         class="author-avatar author-avatar-img" />
                    <div v-else class="author-avatar" :class="'role-' + (answer.author ? answer.author.role : '')">
                        {{ authorInitials }}
                    </div>
                    <div class="author-info">
                        <span class="author-name">{{ answer.author ? answer.author.name : 'Unknown' }}</span>
                        <span class="author-role" :class="'role-' + (answer.author ? answer.author.role : '')">
                            {{ answer.author ? answer.author.role : 'unknown' }}
                        </span>
                    </div>
                    <span class="answer-time">{{ formatDate(answer.createdAt) }}</span>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import VoteButtons from './VoteButtons.vue';
import { marked } from 'marked';

export default {
    name: 'AnswerCard',
    components: {
        'vote-buttons': VoteButtons
    },
    props: { // Expected to received
        answer: { type: Object, required: true },
        currentUser: { type: Object, default: null },
        isTicketOwner: { type: Boolean, default: false },
        ticketStatus: { type: String, default: 'open' }
    },
    data() { //Function return an object
        return {
            editing: false,
            editBody: ''
        };
    },
    computed: { // Value derived form data, auto-calculated. Cached until answer.body changes
        renderedBody() {
            if (!this.answer.body) return '';
            return marked(this.answer.body, { breaks: true });
        },
        authorInitials() {
            const name = this.answer.author ? this.answer.author.name : '?';
            return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
        },
        roleLabelClass() {
            const role = this.answer.author ? this.answer.author.role : '';
            if (role === 'admin') return 'red';
            if (role === 'agent') return 'blue';
            return 'grey';
        },
        canEdit() {
            if (!this.currentUser || !this.answer.author) return false;
            return (
                String(this.answer.authorId) === String(this.currentUser.id) ||
                String(this.answer.authorId) === String(this.currentUser.id) ||
                this.currentUser.role === 'admin'
            );
        },
        canDelete() {
            return this.canEdit; // Same rule: author or admin
        },
        showActions() {
            return this.isTicketOwner || this.canEdit || this.canDelete;
        }
    },
    methods: { // Holf functions, can call from other code or template
        startEdit() {
            this.editBody = this.answer.body;
            this.editing = true;
        },
        cancelEdit() {
            this.editing = false;
            this.editBody = '';
        },
        saveEdit() {
            this.$emit('edit', this.answer.id, this.editBody);
            this.editing = false;
        },
        formatDate(dateStr) {
            if (!dateStr) return '';
            const date = new Date(dateStr);
            const now = new Date();
            const diff = Math.floor((now - date) / 1000);
            if (diff < 60) return `${diff}s ago`;
            if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
            if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
            return date.toLocaleString();
        }
    }
};
</script>

<style scoped>
.answer-card-wrapper {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    margin-bottom: 16px;
    animation: fadeInUp 0.3s ease;
}

@keyframes fadeInUp {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
}

.answer-card-content {
    flex: 1;
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 12px;
    padding: 20px;
    transition: all 0.25s ease;
}
.answer-card-content:hover {
    border-color: var(--border, rgba(255,255,255,0.1));
}

/* Accepted answer */
.answer-card-content.accepted {
    border-left: 3px solid #21ba45;
    background: rgba(33, 186, 69, 0.04);
}
.accepted-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    background: rgba(33, 186, 69, 0.12);
    color: #4ade80;
    font-size: 0.78em;
    font-weight: 600;
    padding: 3px 10px;
    border-radius: 8px;
    margin-bottom: 12px;
}

/* Body */
.answer-body {
    line-height: 1.7;
    font-size: 0.95em;
    margin: 8px 0 16px 0;
}
.answer-body :deep(p) {
    margin-bottom: 0.6em;
}
.answer-body :deep(code) {
    background: rgba(var(--primary-values, 33,133,208), 0.08);
    padding: 2px 6px;
    border-radius: 4px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.88em;
}
.answer-body :deep(pre) {
    background: rgba(0,0,0,0.2);
    padding: 12px 16px;
    border-radius: 8px;
    overflow-x: auto;
}
.answer-body :deep(pre code) {
    background: none;
    padding: 0;
}

/* Edit mode */
.edit-textarea {
    width: 100%;
    padding: 12px;
    background: var(--card-bg, rgba(255,255,255,0.04)) !important;
    color: var(--text, #e1e4e8) !important;
    border: 1px solid var(--border, rgba(255,255,255,0.12)) !important;
    border-radius: 8px !important;
    resize: vertical;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.9em;
    line-height: 1.6;
}
.edit-actions {
    display: flex;
    gap: 8px;
    margin-top: 8px;
}
.save-btn, .cancel-btn {
    padding: 6px 16px;
    border-radius: 8px;
    border: none;
    cursor: pointer;
    font-weight: 500;
    font-size: 0.85em;
    transition: all 0.2s ease;
}
.save-btn {
    background: rgba(33, 186, 69, 0.15);
    color: #4ade80;
}
.save-btn:hover {
    background: rgba(33, 186, 69, 0.25);
}
.cancel-btn {
    background: rgba(255,255,255,0.06);
    color: var(--text, #e1e4e8);
}
.cancel-btn:hover {
    background: rgba(255,255,255,0.1);
}

/* Footer */
.answer-footer {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding-top: 12px;
    border-top: 1px solid var(--border, rgba(255,255,255,0.04));
}

/* Action links (compact text) */
.action-links {
    display: flex;
    align-items: center;
    gap: 6px;
}
.action-link {
    font-size: 0.82em;
    color: var(--text, #e1e4e8) !important;
    opacity: 0.5;
    cursor: pointer;
    transition: all 0.2s ease;
    text-decoration: none;
    font-weight: 500;
}
.action-link:hover {
    opacity: 1;
    color: var(--primary, #58a6ff) !important;
}
.action-link.accept:hover {
    color: #4ade80 !important;
}
.action-link.danger:hover {
    color: #f87171 !important;
}
.sep {
    color: var(--text, #e1e4e8);
    opacity: 0.2;
    font-size: 0.8em;
}

/* Author block (SO-style) */
.author-block {
    display: flex;
    align-items: center;
    gap: 8px;
    background: rgba(var(--primary-values, 33,133,208), 0.05);
    padding: 6px 12px;
    border-radius: 8px;
}
.author-avatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.65em;
    font-weight: 700;
    color: #fff;
    flex-shrink: 0;
}
.author-avatar-img {
    object-fit: cover;
}
.author-avatar.role-admin { background: linear-gradient(135deg, #ef4444, #dc2626); }
.author-avatar.role-agent { background: linear-gradient(135deg, #3b82f6, #2563eb); }
.author-avatar.role-viewer { background: linear-gradient(135deg, #6b7280, #4b5563); }

.author-info {
    display: flex;
    flex-direction: column;
    gap: 1px;
}
.author-name {
    font-size: 0.82em;
    font-weight: 600;
    color: var(--text, #e1e4e8);
}
.author-role {
    font-size: 0.68em;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}
.author-role.role-admin { color: #f87171; }
.author-role.role-agent { color: #60a5fa; }
.author-role.role-viewer { color: rgba(255,255,255,0.4); }

.answer-time {
    font-size: 0.75em;
    color: var(--text, #e1e4e8);
    opacity: 0.4;
    white-space: nowrap;
}
</style>
