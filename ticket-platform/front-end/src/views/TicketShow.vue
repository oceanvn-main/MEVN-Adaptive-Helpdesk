<!--
  TicketShow.vue — Full ticket detail page (StackOverflow-style)
  
  Role: The most complex view in the application. Displays a single ticket
        with its full details, voting, answers list, answer form, status
        management, assignment, and AI suggestions. Follows a Q&A layout
        inspired by StackOverflow.
  
  Route: /tickets/:id
  
  Features:
    - Ticket header: title, category, priority, status, author, timestamps
    - Voting: upvote/downvote on the ticket itself
    - Answer list: all answers with voting, accept, edit, delete
    - Answer form: Markdown-supported textarea for posting answers
    - Status management: open → in-progress → resolved → closed
    - Agent assignment: admin/agents can assign tickets
    - AI suggestions: shows related knowledge-base entries
    - Image gallery: attached images with lightbox preview
  
  Child components:
    - VoteButtons   : Upvote/downvote on ticket and answers
    - AnswerCard    : Individual answer display
    - AiSuggestion  : AI response suggestions
-->
<template>
    <div v-if="ticket" class="ticket-detail">

        <!-- ═══════════════════════════════ -->
        <!-- Ticket Header                   -->
        <!-- ═══════════════════════════════ -->
        <div class="ticket-header">
            <div class="header-left">
                <h1 class="ticket-title">
                    <!-- Combine class name for display CSS correctly -->
                    <span class="status-pill" :class="'status-' + ticket.status" :style="{ color: domainConfig.statusColors[ticket.status] || '#9ca3af' }">
                        {{ domainConfig.statusLabels[ticket.status] || ticket.status }}
                    </span>
                    {{ ticket.title }}
                </h1>
            </div>
            <div class="header-right">
                <button v-if="canDelete" class="delete-btn" @click="onDelete">
                    <i class="trash icon"></i> Delete
                </button>
            </div>
        </div>

        <!-- ═══════════════════════════════ -->
        <!-- Metadata Grid                   -->
        <!-- ═══════════════════════════════ -->
        <div class="meta-card">
            <div class="meta-grid">
                <div class="meta-item">
                    <span class="meta-icon">📁</span>
                    <span class="meta-label">Category</span>
                    <span class="meta-value">{{ ticket.category }}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-icon">🔥</span>
                    <span class="meta-label">Priority</span>
                    <span class="meta-value">
                        <span class="priority-dot" :class="'priority-' + (ticket.priority || '').toLowerCase()"></span>
                        {{ ticket.priority }}
                    </span>
                </div>
                <div class="meta-item">
                    <span class="meta-icon">👤</span>
                    <span class="meta-label">{{ domainConfig.labels.asker }}</span>
                    <span class="meta-value">{{ ticket.askedByUser ? ticket.askedByUser.name : 'Unknown' }}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-icon">🎯</span>
                    <span class="meta-label">{{ domainConfig.labels.solver }}</span>
                    <span class="meta-value">{{ ticket.assignedToUser ? ticket.assignedToUser.name : 'Unassigned' }}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-icon">👁</span>
                    <span class="meta-label">Views</span>
                    <span class="meta-value">{{ ticket.viewCount || 0 }}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-icon">💬</span>
                    <span class="meta-label">Answers</span>
                    <span class="meta-value">{{ answers.length }}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-icon">📅</span>
                    <span class="meta-label">Created</span>
                    <span class="meta-value">{{ formatDate(ticket.createdAt) }}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-icon">🔄</span>
                    <span class="meta-label">Updated</span>
                    <span class="meta-value">{{ formatDate(ticket.updatedAt) }}</span>
                </div>
            </div>
        </div>

        <!-- Tags -->
        <div v-if="ticket.tags && ticket.tags.length" class="tags-row">
            <span class="tag-pill" v-for="tag in ticket.tags" :key="tag">
                <i class="tag icon"></i> {{ tag }}
            </span>
        </div>

        <!-- ═══════════════════════════════ -->
        <!-- Description                     -->
        <!-- ═══════════════════════════════ -->
        <div class="content-card">
            <h3 class="section-title"><i class="align left icon"></i> Description</h3>
            <div class="markdown-body" v-html="renderedDescription"></div>
        </div>

        <!-- Images -->
        <div v-if="ticket.images && ticket.images.length" class="content-card">
            <h3 class="section-title"><i class="images icon"></i> Attachments</h3>
            <div class="image-gallery">
                <img v-for="(img, i) in ticket.images" :key="i"
                     :src="getImageUrl(img)" class="gallery-img"
                     @click="openImage(img)" />
            </div>
        </div>

        <!-- ═══════════════════════════════ -->
        <!-- Actions (role-based)            -->
        <!-- ═══════════════════════════════ -->
        <div class="content-card" v-if="canChangeStatus || isAdmin">
            <h3 class="section-title">Actions</h3>
            <div class="action-row">
                <button
                    v-for="status in availableTransitions"
                    :key="status"
                    class="status-action-btn"
                    :class="'action-' + status"
                    @click="changeStatus(status)"
                >
                    {{ domainConfig.statusActionLabels[status] || status }}
                </button>
            </div>

            <!-- Admin: Assign to agent -->
            <div v-if="isAdmin" class="assign-row">
                <label class="assign-label">Assign to agent:</label>
                <div class="assign-controls">
                    <select v-model="selectedAgent" class="assign-select">
                        <option value="">Unassigned</option>
                        <option v-for="agent in agents" :key="agent.id" :value="agent.id">
                            {{ agent.name }} ({{ agent.role }})
                        </option>
                    </select>
                    <button class="assign-btn" @click="assignAgent">Assign</button>
                </div>
            </div>
        </div>

        <!-- ═══════════════════════════════ -->
        <!-- Answer Thread                   -->
        <!-- ═══════════════════════════════ -->
        <div class="answers-section">
            <div class="answers-header">
                <h3 class="section-title"><i class="comments icon"></i> {{ answers.length }} Answer{{ answers.length !== 1 ? 's' : '' }}</h3>
                <div class="sort-tabs" v-if="answers.length > 1">
                    <span class="sort-label">Sort by:</span>
                    <button class="sort-btn" :class="{ active: sortBy === 'votes' }" @click="sortBy = 'votes'">Votes</button>
                    <button class="sort-btn" :class="{ active: sortBy === 'newest' }" @click="sortBy = 'newest'">Newest</button>
                    <button class="sort-btn" :class="{ active: sortBy === 'oldest' }" @click="sortBy = 'oldest'">Oldest</button>
                </div>
            </div>

            <!-- Answer list -->
            <div v-if="sortedAnswers.length > 0">
                <!-- key is special reserve attribute . It signal Vue that this is for ME. do not pass through to child component-->
                <answer-card
                    v-for="answer in sortedAnswers"
                    :key="answer.id"
                    :answer="answer"
                    :currentUser="currentUser"
                    :isTicketOwner="isOwner"
                    :ticketStatus="ticket.status"
                    @accept="onAcceptAnswer"
                    @edit="onEditAnswer"
                    @delete="onDeleteAnswer"
                />
            </div>
            <div v-else class="empty-answers">
                <i class="comments outline icon" style="font-size: 2em; opacity: 0.3;"></i>
                <p>{{ canAnswer ? 'No answers yet. Be the first to respond!' : 'Waiting for an agent to respond.' }}</p>
            </div>

            <!-- ═══════════════════════════════ -->
            <!-- Rich Answer Editor              -->
            <!-- ═══════════════════════════════ -->
            <div v-if="canAnswer && ticket.status !== 'closed'" class="editor-section">
                <h3 class="section-title"><i class="reply icon"></i> Your Answer</h3>

                <div class="editor-card">
                    <!-- Tabs -->
                    <div class="editor-tabs">
                        <button class="tab-btn" :class="{ active: editorMode === 'write' }" @click="editorMode = 'write'">
                            ✏️ Write
                        </button>
                        <button class="tab-btn" :class="{ active: editorMode === 'preview' }" @click="editorMode = 'preview'">
                            👁 Preview
                        </button>
                    </div>

                    <!-- Toolbar (write mode only) -->
                     <!-- v-show control visibility . If falsy element get diplay: none-->
                      <!-- editMode is var form data ()-->
                       <!-- v-if remove element from DOM, v-show only hidden ( flip css)-->
                        <!-- This block user for display button, hidden input, the user interact with hidden input-->
                    <div class="editor-toolbar" v-show="editorMode === 'write'">
                        <button class="tool-btn" @click="insertFormat('**', '**')" title="Bold"><strong>B</strong></button>
                        <button class="tool-btn" @click="insertFormat('*', '*')" title="Italic"><em>I</em></button>
                        <button class="tool-btn" @click="insertFormat('`', '`')" title="Inline Code">&lt;/&gt;</button>
                        <button class="tool-btn" @click="insertFormat('\n```\n', '\n```\n')" title="Code Block">{ }</button>
                        <button class="tool-btn" @click="insertFormat('[', '](url)')" title="Link">🔗</button>
                        <button class="tool-btn" @click="insertFormat('\n- ', '')" title="List">☰</button>
                        <button class="tool-btn" @click="$refs.imageUpload.click()" title="Upload Image" :disabled="uploading">
                            {{ uploading ? '⏳' : '📷' }}
                        </button>
                        <input type="file" ref="imageUpload" accept="image/*" style="display: none;" @change="uploadImage" />
                    </div>

                    <!-- Write mode -->
                    <textarea
                        ref="answerInput"
                        v-show="editorMode === 'write'"
                        class="editor-textarea"
                        rows="6"
                        v-model="newAnswerBody"
                        placeholder="Write your answer here... Markdown is supported."
                    ></textarea>

                    <!-- Preview mode -->
                    <div v-show="editorMode === 'preview'" class="preview-pane">
                        <div v-if="newAnswerBody.trim()" class="markdown-body" v-html="previewHtml"></div>
                        <div v-else class="preview-empty">Nothing to preview yet...</div>
                    </div>

                    <!-- Footer -->
                    <div class="editor-footer">
                        <span class="editor-hint">✨ Supports Markdown</span>
                        <span class="char-count">{{ charCount }} chars</span>
                        <button
                            class="post-btn"
                            :class="{ loading: submitting }"
                            :disabled="!newAnswerBody.trim() || submitting"
                            @click="postAnswer"
                        >
                            <i class="paper plane icon"></i> Post Answer
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import { api } from '../../api/helpers';
import { auth } from '../../api/auth';
import AnswerCard from '../components/AnswerCard.vue';
import { connectSocket } from '../services/socket';
import { marked } from 'marked';
import { getConfig } from '../services/config'; // Phase 18: Domain config

// Phase 18: Read from domain config instead of hardcoded object
const domainConfig = getConfig();
const STATUS_TRANSITIONS = domainConfig.statusTransitions;

export default {
    name: 'TicketShow', // name  for displaying in Vue DevTools
    components: {
        'answer-card': AnswerCard // register component so we can use answer-card in template
    },
    data() { // A fucntion that return an OBJECT, new fresh instance
        return {
            ticket: null,
            answers: [],
            agents: [],
            selectedAgent: '',
            currentUser: auth.getUser(),
            newAnswerBody: '',
            submitting: false,
            socket: null,
            editorMode: 'write',
            sortBy: 'votes',
            uploading: false,
            domainConfig: domainConfig // Phase 18: Domain config
        };
    },
    computed: {

        //Role & Permission Checks
        isOwner() {
            if (!this.ticket || !this.currentUser) return false;
            return (
                String(this.ticket.askedBy) === String(this.currentUser.id) ||
                String(this.ticket.askedBy) === String(this.currentUser.id)
            );
        },
        isAssignee() {
            if (!this.ticket || !this.currentUser) return false;
            return this.ticket.assignedTo && (
                String(this.ticket.assignedTo) === String(this.currentUser.id) ||
                String(this.ticket.assignedTo) === String(this.currentUser.id)
            );
        },
        isAdmin() {
            return this.currentUser && this.currentUser.role === 'admin';
        },
        isAgent() {
            return this.currentUser && this.currentUser.role === 'agent';
        },
        canDelete() {
            return this.isOwner || this.isAdmin;
        },
        canChangeStatus() {
            return this.isOwner || this.isAssignee || this.isAdmin;
        },
        canAnswer() {
            return this.isAdmin || this.isAgent;
        },

        //Content Rendering
        availableTransitions() {
            if (!this.ticket) return [];
            return STATUS_TRANSITIONS[this.ticket.status] || [];
        },
        renderedDescription() {
            if (!this.ticket || !this.ticket.description) return '';
            return marked(this.ticket.description, { breaks: true });
        },
        previewHtml() {
            if (!this.newAnswerBody) return '';
            return marked(this.newAnswerBody, { breaks: true });
        },
        charCount() {
            return this.newAnswerBody.length;
        },
        sortedAnswers() {
            const arr = [...this.answers];
            if (this.sortBy === 'votes') {
                arr.sort((a, b) => (b.voteScore || 0) - (a.voteScore || 0));
            } else if (this.sortBy === 'newest') {
                arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            } else {
                arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            }
            // Always keep accepted answer on top
            arr.sort((a, b) => (b.isAccepted ? 1 : 0) - (a.isAccepted ? 1 : 0));
            return arr;
        }
    },
    methods: {
        async loadTicket() {
            this.ticket = await api.getTicket(this.$route.params.id);
            if (this.ticket) {
                this.selectedAgent = this.ticket.assignedTo || '';
            }
        },
        async loadAnswers() {
            const result = await api.getAnswers(this.$route.params.id);
            if (result) {
                this.answers = result;
            }
        },
        async loadAgents() {
            this.agents = [];
        },
        async postAnswer() {
            if (!this.newAnswerBody.trim()) return;
            this.submitting = true;
            const result = await api.createAnswer(this.ticket.id, this.newAnswerBody);
            this.submitting = false;
            if (result) {
                this.answers.push(result);
                this.newAnswerBody = '';
                this.editorMode = 'write';
            }
        },
        async onAcceptAnswer(answerId) {
            const result = await api.acceptAnswer(answerId);
            if (result) {
                await this.loadTicket();
                await this.loadAnswers();
            }
        },
        async onEditAnswer(answerId, newBody) {
            const result = await api.updateAnswer(answerId, newBody);
            if (result) {
                await this.loadAnswers();
            }
        },
        async onDeleteAnswer(answerId) {
            if (!window.confirm('Are you sure you want to delete this answer?')) return;
            await api.deleteAnswer(answerId);
            await this.loadTicket();
            await this.loadAnswers();
        },
        async changeStatus(newStatus) {
            const res = await api.changeTicketStatus(this.ticket.id, newStatus);
            if (res) {
                await this.loadTicket();
            }
        },
        async assignAgent() {
            const res = await api.assignTicket(this.ticket.id, this.selectedAgent || null);
            if (res) {
                await this.loadTicket();
            }
        },
        async onDelete() {
            if (!window.confirm('Are you sure you want to delete this ticket?')) return;
            await api.deleteTicket(this.ticket.id);
            alert('Ticket deleted.');
            this.$router.push('/tickets');
        },
        getImageUrl(url) {
            if (url && url.startsWith('/uploads')) return 'http://localhost:5000' + url;
            return url;
        },
        openImage(img) {
            window.open(this.getImageUrl(img), '_blank');
        },
        insertFormat(before, after) {
            const textarea = this.$refs.answerInput;
            if (!textarea) return;
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const selected = this.newAnswerBody.substring(start, end) || 'text';
            const replacement = before + selected + after;
            this.newAnswerBody = this.newAnswerBody.substring(0, start) + replacement + this.newAnswerBody.substring(end);
            this.$nextTick(() => {
                textarea.focus();
                textarea.selectionStart = start + before.length;
                textarea.selectionEnd = start + before.length + selected.length;
            });
        },
        async uploadImage(event) {
            const file = event.target.files[0];
            if (!file) return;
            this.uploading = true;
            try {
                const formData = new FormData();
                formData.append('image', file);
                const token = auth.getToken();
                const res = await fetch('http://localhost:5000/api/uploads', {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}` },
                    body: formData
                });
                const data = await res.json();
                if (data.url) {
                    const markdown = `\n![${data.originalName || 'image'}](http://localhost:5000${data.url})\n`;
                    const textarea = this.$refs.answerInput;
                    const pos = textarea ? textarea.selectionStart : this.newAnswerBody.length;
                    this.newAnswerBody = this.newAnswerBody.substring(0, pos) + markdown + this.newAnswerBody.substring(pos);
                }
            } catch (err) {
                console.error('Image upload failed:', err);
                alert('Image upload failed');
            } finally {
                this.uploading = false;
                event.target.value = '';
            }
        },
        statusLabel(status) {
            return domainConfig.statusLabels[status] || status;
        },
        priorityClass(priority) {
            const c = { Low: 'ui green label', Medium: 'ui yellow label', High: 'ui orange label', Critical: 'ui red label' };
            return c[priority] || 'ui label';
        },
        statusClass(status) {
            const c = { 'open': 'ui blue label', 'in-progress': 'ui yellow label', 'resolved': 'ui green label', 'closed': 'ui grey label' };
            return c[status] || 'ui label';
        },
        statusButtonColor(status) {
            const c = { 'open': 'blue', 'in-progress': 'yellow', 'resolved': 'green', 'closed': 'grey' };
            return c[status] || '';
        },
        statusActionLabel(status) {
            return domainConfig.statusActionLabels[status] || status;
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
    },
    async mounted() {
        await this.loadTicket();
        await this.loadAnswers();
        if (this.isAdmin) {
            await this.loadAgents();
        }

        // Real-time updates via Socket.IO
        this.socket = connectSocket();
        if (this.socket) {
            this.socket.on('ticket:answered', (data) => {
                if (data.ticketId === this.$route.params.id) {
                    this.loadAnswers();
                }
            });
            this.socket.on('answer:accepted', (data) => {
                if (data.ticketId === this.$route.params.id) {
                    this.loadTicket();
                    this.loadAnswers();
                }
            });
            this.socket.on('ticket:changed', (data) => {
                if (data.ticketId === this.$route.params.id) {
                    this.loadTicket();
                }
            });
        }
    },
    beforeUnmount() {
        if (this.socket) {
            this.socket.off('ticket:answered');
            this.socket.off('answer:accepted');
            this.socket.off('ticket:changed');
        }
    }
};
</script>

<style scoped>
/* ── Ticket Header ── */
.ticket-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 20px;
}
.ticket-title {
    font-size: 1.6em;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.3;
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
}
.status-pill {
    font-size: 0.45em;
    padding: 4px 12px;
    border-radius: 20px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    white-space: nowrap;
}
.status-open { background: rgba(59,130,246,0.15); color: #60a5fa; }
.status-in-progress { background: rgba(245,158,11,0.15); color: #fbbf24; }
.status-resolved { background: rgba(34,197,94,0.15); color: #4ade80; }
.status-closed { background: rgba(107,114,128,0.15); color: #9ca3af; }

.delete-btn {
    background: rgba(239,68,68,0.1) !important;
    color: #f87171 !important;
    border: 1px solid rgba(239,68,68,0.2) !important;
    border-radius: 8px;
    padding: 8px 16px;
    cursor: pointer;
    font-weight: 500;
    font-size: 0.88em;
    transition: all 0.2s ease;
    white-space: nowrap;
}
.delete-btn:hover {
    background: rgba(239,68,68,0.2) !important;
    transform: translateY(-1px);
}

/* ── Metadata Card ── */
.meta-card {
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 16px;
}
.meta-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
}
.meta-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
}
.meta-icon {
    font-size: 1.1em;
}
.meta-label {
    font-size: 0.72em;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.4;
    font-weight: 600;
}
.meta-value {
    font-weight: 600;
    font-size: 0.92em;
    display: flex;
    align-items: center;
    gap: 6px;
}
.priority-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
}
.priority-dot.priority-low { background: #4ade80; }
.priority-dot.priority-medium { background: #fbbf24; }
.priority-dot.priority-high { background: #f97316; }
.priority-dot.priority-critical { background: #ef4444; box-shadow: 0 0 8px rgba(239,68,68,0.4); }

/* ── Tags ── */
.tags-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 16px;
}
.tag-pill {
    background: rgba(var(--primary-values, 33,133,208), 0.1);
    color: var(--primary, #58a6ff);
    padding: 4px 12px;
    border-radius: 20px;
    font-size: 0.8em;
    font-weight: 500;
}

/* ── Content Cards ── */
.content-card {
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 16px;
}
.section-title {
    font-size: 1.05em;
    font-weight: 600;
    margin-bottom: 14px;
    display: flex;
    align-items: center;
    gap: 6px;
}
.section-title i.icon {
    opacity: 0.5;
    margin: 0 !important;
}

/* ── Image Gallery ── */
.image-gallery {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
}
.gallery-img {
    width: 120px;
    height: 90px;
    object-fit: cover;
    border-radius: 8px;
    border: 1px solid var(--border, rgba(255,255,255,0.1));
    cursor: pointer;
    transition: all 0.2s ease;
}
.gallery-img:hover {
    transform: scale(1.05);
    box-shadow: 0 4px 16px rgba(0,0,0,0.3);
}

/* ── Action Buttons ── */
.action-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
}
.status-action-btn {
    padding: 8px 18px;
    border-radius: 8px;
    border: none;
    cursor: pointer;
    font-weight: 500;
    font-size: 0.88em;
    transition: all 0.2s ease;
}
.status-action-btn:hover { transform: translateY(-1px); }
.action-in-progress { background: rgba(245,158,11,0.15); color: #fbbf24; }
.action-resolved { background: rgba(34,197,94,0.15); color: #4ade80; }
.action-closed { background: rgba(107,114,128,0.15); color: #9ca3af; }
.action-open { background: rgba(59,130,246,0.15); color: #60a5fa; }

/* ── Assign ── */
.assign-row {
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid var(--border, rgba(255,255,255,0.06));
}
.assign-label {
    font-size: 0.85em;
    font-weight: 600;
    margin-bottom: 6px;
    display: block;
}
.assign-controls {
    display: flex;
    gap: 8px;
}
.assign-select {
    flex: 1;
    padding: 8px 12px;
}
.assign-btn {
    padding: 8px 18px;
    border-radius: 8px;
    border: none;
    background: rgba(var(--primary-values, 33,133,208), 0.15);
    color: var(--primary, #58a6ff);
    cursor: pointer;
    font-weight: 500;
    transition: all 0.2s ease;
}
.assign-btn:hover {
    background: rgba(var(--primary-values, 33,133,208), 0.25);
}

/* ── Answers Section ── */
.answers-section {
    margin-top: 8px;
}
.answers-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
}
.answers-header .section-title {
    margin-bottom: 0;
}

/* Sort tabs */
.sort-tabs {
    display: flex;
    align-items: center;
    gap: 4px;
}
.sort-label {
    font-size: 0.8em;
    opacity: 0.4;
    margin-right: 4px;
}
.sort-btn {
    background: transparent;
    border: 1px solid transparent;
    padding: 4px 12px;
    border-radius: 6px;
    color: var(--text, #e1e4e8);
    opacity: 0.5;
    cursor: pointer;
    font-size: 0.8em;
    font-weight: 500;
    transition: all 0.2s ease;
}
.sort-btn:hover { opacity: 0.8; }
.sort-btn.active {
    opacity: 1;
    background: rgba(var(--primary-values, 33,133,208), 0.12);
    color: var(--primary, #58a6ff);
    border-color: rgba(var(--primary-values, 33,133,208), 0.2);
}

/* Empty state */
.empty-answers {
    text-align: center;
    padding: 40px 20px;
    opacity: 0.5;
    background: var(--card-bg, rgba(255,255,255,0.02));
    border: 1px dashed var(--border, rgba(255,255,255,0.08));
    border-radius: 12px;
}

/* ── Rich Editor ── */
.editor-section {
    margin-top: 24px;
    padding-top: 24px;
    border-top: 1px solid var(--border, rgba(255,255,255,0.06));
}
.editor-card {
    border: 1px solid var(--border, rgba(255,255,255,0.1));
    border-radius: 12px;
    overflow: hidden;
    background: var(--card-bg, rgba(255,255,255,0.02));
}
.editor-tabs {
    display: flex;
    border-bottom: 1px solid var(--border, rgba(255,255,255,0.06));
}
.tab-btn {
    padding: 10px 20px;
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    color: var(--text, #e1e4e8);
    opacity: 0.5;
    cursor: pointer;
    font-weight: 500;
    font-size: 0.88em;
    transition: all 0.2s ease;
}
.tab-btn:hover { opacity: 0.8; }
.tab-btn.active {
    opacity: 1;
    color: var(--primary, #58a6ff);
    border-bottom-color: var(--primary, #58a6ff);
}

/* Toolbar */
.editor-toolbar {
    display: flex;
    gap: 2px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--border, rgba(255,255,255,0.04));
    background: rgba(255,255,255,0.02);
}
.tool-btn {
    background: transparent;
    border: 1px solid transparent;
    border-radius: 6px;
    padding: 4px 10px;
    color: var(--text, #e1e4e8);
    opacity: 0.5;
    cursor: pointer;
    font-size: 0.85em;
    transition: all 0.15s ease;
    min-width: 32px;
    text-align: center;
}
.tool-btn:hover {
    opacity: 1;
    background: rgba(var(--primary-values, 33,133,208), 0.1);
    border-color: rgba(var(--primary-values, 33,133,208), 0.15);
}

/* Textarea */
.editor-textarea {
    width: 100%;
    min-height: 140px;
    padding: 16px;
    background: transparent !important;
    color: var(--text, #e1e4e8) !important;
    border: none !important;
    resize: vertical;
    font-family: 'JetBrains Mono', monospace !important;
    font-size: 0.9em;
    line-height: 1.6;
    outline: none;
    box-shadow: none !important;
}

/* Preview */
.preview-pane {
    min-height: 140px;
    padding: 16px;
}
.preview-empty {
    opacity: 0.3;
    font-style: italic;
    padding: 20px;
}

/* Footer */
.editor-footer {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 16px;
    border-top: 1px solid var(--border, rgba(255,255,255,0.04));
    background: rgba(255,255,255,0.02);
}
.editor-hint {
    font-size: 0.78em;
    opacity: 0.35;
}
.char-count {
    font-size: 0.75em;
    opacity: 0.3;
    font-family: 'JetBrains Mono', monospace;
}
.post-btn {
    margin-left: auto;
    padding: 8px 20px;
    border-radius: 8px;
    border: none;
    background: linear-gradient(135deg, var(--primary, #2185d0), rgba(var(--primary-values, 33,133,208), 0.8)) !important;
    color: #fff !important;
    cursor: pointer;
    font-weight: 600;
    font-size: 0.88em;
    transition: all 0.2s ease;
    box-shadow: 0 2px 12px rgba(var(--primary-values, 33,133,208), 0.25);
}
.post-btn:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 20px rgba(var(--primary-values, 33,133,208), 0.35);
}
.post-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

/* ── Markdown body global ── */
.markdown-body {
    line-height: 1.7;
    font-size: 0.95em;
}
.markdown-body :deep(code) {
    background: rgba(var(--primary-values, 33,133,208), 0.08);
    padding: 2px 6px;
    border-radius: 4px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.88em;
}
.markdown-body :deep(pre) {
    background: rgba(0,0,0,0.2);
    padding: 12px 16px;
    border-radius: 8px;
    overflow-x: auto;
}
.markdown-body :deep(pre code) {
    background: none;
    padding: 0;
}
.markdown-body :deep(img) {
    max-width: 100%;
    border-radius: 8px;
    margin: 8px 0;
    border: 1px solid var(--border, rgba(255,255,255,0.06));
}

/* ── Image Gallery ── */
.image-gallery {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}
.gallery-img {
    width: 120px;
    height: 120px;
    object-fit: cover;
    border-radius: 8px;
    border: 1px solid var(--border, rgba(255,255,255,0.08));
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
}
.gallery-img:hover {
    transform: scale(1.05);
    box-shadow: 0 4px 16px rgba(0,0,0,0.3);
}

/* ── Responsive ── */
@media (max-width: 768px) {
    .meta-grid {
        grid-template-columns: repeat(2, 1fr);
    }
    .ticket-title {
        font-size: 1.2em;
    }
    .answers-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
    }
}
</style>
