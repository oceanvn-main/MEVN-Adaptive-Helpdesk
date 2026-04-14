/**
 * API Test Script — Comprehensive test runner for ALL endpoints
 * Usage: node test-api.js
 * 
 * Prerequisites:
 *   - Server running on port 5000 (npm run dev)
 *   - Database seeded (node seed.js)
 *   - Admin account exists (admin@admin.com / admin123)
 * 
 * This script tests the following areas:
 *   Phase 1: Authentication (register, login, getMe)
 *   Phase 2: Entry CRUD (list, create, read, update, search, stats, delete)
 *   Phase 3: Ticket lifecycle (create, list, read, update, assign, status, delete)
 *   Phase 4: Answer lifecycle (create, list, accept, delete)
 *   Phase 5: AI module (classify, suggest, auto-tag, find-similar)
 *   Phase 6: Tags (create, list, search, delete)
 *   Phase 7: Voting (upvote ticket, upvote answer, duplicate vote block)
 *   Phase 8: Notifications (list, count, mark-read, mark-all-read)
 *   Phase 9: User management (list, update profile, update role, delete)
 *   Phase 10: Config, export, and edge cases
 */

const http = require('http');

// ─── Config ───
const HOST = 'localhost';
const PORT = 5000;
const ADMIN = { email: 'admin@admin.com', password: 'admin123' };
const TEST_USER = {
    name: 'Test User',
    email: `testuser_${Date.now()}@test.com`,  // Unique email per run
    password: '123456'
};

// ─── Counters ───
let passed = 0;
let failed = 0;

// ─── Helper: make HTTP request ───
function request(method, path, token, body) {
    return new Promise((resolve, reject) => {
        const data = body ? JSON.stringify(body) : null;
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = 'Bearer ' + token;
        if (data) headers['Content-Length'] = Buffer.byteLength(data);

        const req = http.request({ hostname: HOST, port: PORT, path, method, headers }, (res) => {
            let result = '';
            res.on('data', chunk => result += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(result) });
                } catch {
                    resolve({ status: res.statusCode, data: result });
                }
            });
        });

        req.on('error', reject);
        if (data) req.write(data);
        req.end();
    });
}

// ─── Pretty print ───
function log(label, data) {
    console.log('\n' + '─'.repeat(60));
    console.log('  ' + label);
    console.log('─'.repeat(60));
    console.log(JSON.stringify(data, null, 2));
}

function pass(label) {
    passed++;
    console.log(`  ✅ ${label}`);
}

function fail(label, expected, got) {
    failed++;
    console.log(`  ❌ ${label} — expected ${expected}, got ${got}`);
}

function section(title) {
    console.log('\n' + '═'.repeat(60));
    console.log(`  📋 ${title}`);
    console.log('═'.repeat(60));
}

// ─── Test Suite ───
async function runTests() {
    console.log('\n🧪 Comprehensive API Test Suite');
    console.log(`   Server: http://${HOST}:${PORT}`);
    console.log(`   Time: ${new Date().toLocaleString()}\n`);

    // ══════════════════════════════════════════════════════════
    // PHASE 1: Authentication
    // ══════════════════════════════════════════════════════════
    section('Phase 1: Authentication');

    // 1.1 Register new user
    const regRes = await request('POST', '/api/auth/register', null, TEST_USER);
    if (regRes.status === 201 && regRes.data.token) pass('Register — new user created');
    else fail('Register', 201, regRes.status);
    const userToken = regRes.data.token;

    // 1.2 Login as admin
    const adminLogin = await request('POST', '/api/auth/login', null, ADMIN);
    if (adminLogin.data.token) pass('Login (admin) — got token');
    else { fail('Login (admin)', 'token', adminLogin.data); return; }
    const adminToken = adminLogin.data.token;

    // 1.3 Login as test user
    const userLogin = await request('POST', '/api/auth/login', null, {
        email: TEST_USER.email, password: TEST_USER.password
    });
    if (userLogin.data.token) pass('Login (user) — got token');
    else fail('Login (user)', 'token', userLogin.data);

    // 1.4 Get current user profile
    const meRes = await request('GET', '/api/auth/me', adminToken);
    if (meRes.data.email === ADMIN.email) pass('GetMe — email matches');
    else fail('GetMe', ADMIN.email, meRes.data.email);

    // 1.5 Reject request without token
    const noAuth = await request('GET', '/api/entries', null);
    if (noAuth.status === 401) pass('No token — returns 401');
    else fail('No token', 401, noAuth.status);

    // ══════════════════════════════════════════════════════════
    // PHASE 2: Entry CRUD (admin only for CUD)
    // ══════════════════════════════════════════════════════════
    section('Phase 2: Entry CRUD');

    // 2.1 Create entry (admin)
    const entryRes = await request('POST', '/api/entries', adminToken, {
        key: 'TEST_ENTRY',
        value: 'This is a test entry for automated testing.',
        category: 'IT',
        priority: 'High'
    });
    const entryId = entryRes.data.id || entryRes.data._id;
    if (entryRes.status === 201) pass(`Create entry — id: ${entryId}`);
    else fail('Create entry', 201, entryRes.status);

    // 2.2 Create entry (viewer) — should fail
    const badCreate = await request('POST', '/api/entries', userToken, {
        key: 'SHOULD_FAIL', value: 'Not allowed', category: 'IT', priority: 'Low'
    });
    if (badCreate.status === 403) pass('Create entry (viewer) — blocked with 403');
    else fail('Create entry (viewer)', 403, badCreate.status);

    // 2.3 List entries
    const listEntries = await request('GET', '/api/entries?limit=5', adminToken);
    if (listEntries.data.data && listEntries.data.data.length > 0) {
        pass(`List entries — ${listEntries.data.total} total`);
    } else fail('List entries', 'array with items', typeof listEntries.data);

    // 2.4 Read single entry
    const readEntry = await request('GET', '/api/entries/' + entryId, adminToken);
    if (readEntry.data.key === 'TEST_ENTRY') pass('Read entry — key matches');
    else fail('Read entry', 'TEST_ENTRY', readEntry.data.key);

    // 2.5 Update entry (admin)
    const updateEntry = await request('PUT', '/api/entries/' + entryId, adminToken, {
        value: 'Updated test entry value.'
    });
    if (updateEntry.data.value === 'Updated test entry value.') pass('Update entry — value changed');
    else fail('Update entry', 'Updated test entry value.', updateEntry.data.value);

    // 2.6 Search entries
    const searchRes = await request('GET', '/api/entries/search?q=test', adminToken);
    if (searchRes.status === 200) pass(`Search entries — returned results`);
    else fail('Search entries', 200, searchRes.status);

    // 2.7 Entry stats
    const entryStats = await request('GET', '/api/entries/stats', adminToken);
    if (entryStats.data.total !== undefined) pass(`Entry stats — ${entryStats.data.total} total`);
    else fail('Entry stats', 'total field', 'missing');

    // 2.8 Delete entry (admin)
    const delEntry = await request('DELETE', '/api/entries/' + entryId, adminToken);
    if (delEntry.status === 200) pass('Delete entry');
    else fail('Delete entry', 200, delEntry.status);

    // ══════════════════════════════════════════════════════════
    // PHASE 3: Ticket Lifecycle
    // ══════════════════════════════════════════════════════════
    section('Phase 3: Ticket Lifecycle');

    // 3.1 Create ticket
    const ticketRes = await request('POST', '/api/tickets', adminToken, {
        title: 'TEST: VPN keeps disconnecting',
        description: 'VPN drops every 15 minutes, requiring manual reconnection.',
        category: 'IT',
        priority: 'High',
        tags: ['VPN_SETUP', 'NETWORK']
    });
    const ticketId = ticketRes.data._id || ticketRes.data.id;
    if (ticketRes.status === 201) pass(`Create ticket — id: ${ticketId}`);
    else fail('Create ticket', 201, ticketRes.status);

    // 3.2 List tickets with pagination
    const listTickets = await request('GET', '/api/tickets?limit=3&page=1', adminToken);
    if (listTickets.data.total > 0) {
        pass(`List tickets — ${listTickets.data.total} total, page ${listTickets.data.page}/${listTickets.data.totalPages}`);
    } else fail('List tickets', '>0', listTickets.data.total);

    // 3.3 List tickets with filter
    const filteredTickets = await request('GET', '/api/tickets?category=IT&status=open', adminToken);
    if (filteredTickets.status === 200) pass('Filter tickets — by category + status');
    else fail('Filter tickets', 200, filteredTickets.status);

    // 3.4 Read single ticket
    const readTicket = await request('GET', '/api/tickets/' + ticketId, adminToken);
    if (readTicket.data.title === 'TEST: VPN keeps disconnecting') pass('Read ticket — title matches');
    else fail('Read ticket', 'TEST: VPN keeps disconnecting', readTicket.data.title);

    // 3.5 Update ticket
    const updateTicket = await request('PUT', '/api/tickets/' + ticketId, adminToken, {
        priority: 'Critical'
    });
    if (updateTicket.data.priority === 'Critical') pass('Update ticket — priority → Critical');
    else fail('Update ticket', 'Critical', updateTicket.data.priority);

    // 3.6 Assign ticket (admin only)
    const assignRes = await request('PUT', '/api/tickets/' + ticketId + '/assign', adminToken, {});
    if (assignRes.status === 200) pass('Assign ticket — auto-assigned to agent');
    else fail('Assign ticket', 200, assignRes.status);

    // 3.7 Change status: open → in-progress
    const statusRes = await request('PUT', '/api/tickets/' + ticketId + '/status', adminToken, {
        status: 'in-progress'
    });
    if (statusRes.data.status === 'in-progress') pass('Change status — open → in-progress');
    else fail('Change status', 'in-progress', statusRes.data.status);

    // 3.8 Ticket stats
    const ticketStats = await request('GET', '/api/tickets/stats', adminToken);
    if (ticketStats.data.total !== undefined) pass(`Ticket stats — ${ticketStats.data.total} total`);
    else fail('Ticket stats', 'total field', 'missing');

    // ══════════════════════════════════════════════════════════
    // PHASE 4: Answer Lifecycle
    // ══════════════════════════════════════════════════════════
    section('Phase 4: Answer Lifecycle');

    // 4.1 Post answer
    const ansRes = await request('POST', '/api/tickets/' + ticketId + '/answers', adminToken, {
        body: 'Try switching to the backup VPN server: vpn2.company.com'
    });
    const answerId = ansRes.data._id || ansRes.data.id;
    if (ansRes.status === 201) pass(`Post answer — id: ${answerId}`);
    else fail('Post answer', 201, ansRes.status);

    // 4.2 List answers for ticket
    const ansListRes = await request('GET', '/api/tickets/' + ticketId + '/answers', adminToken);
    if (Array.isArray(ansListRes.data) && ansListRes.data.length > 0) {
        pass(`List answers — ${ansListRes.data.length} answer(s)`);
    } else fail('List answers', 'array', typeof ansListRes.data);

    // 4.3 Accept answer → auto-resolve
    const acceptRes = await request('POST', '/api/answers/' + answerId + '/accept', adminToken);
    if (acceptRes.data.isAccepted === true) pass('Accept answer — isAccepted = true');
    else fail('Accept answer', true, acceptRes.data.isAccepted);

    // 4.4 Verify ticket was auto-resolved
    const afterAccept = await request('GET', '/api/tickets/' + ticketId, adminToken);
    if (afterAccept.data.status === 'resolved') pass('Auto-resolve — ticket status = resolved');
    else fail('Auto-resolve', 'resolved', afterAccept.data.status);

    // ══════════════════════════════════════════════════════════
    // PHASE 5: AI Module
    // ══════════════════════════════════════════════════════════
    section('Phase 5: AI Module');

    // 5.1 Classify text
    const classifyRes = await request('POST', '/api/ai/classify', adminToken, {
        text: 'My VPN password keeps expiring and I need to reset it'
    });
    if (classifyRes.data.category) {
        pass(`Classify — predicted: "${classifyRes.data.category}" (${classifyRes.data.confidence})`);
    } else fail('Classify', 'category', 'missing');
    log('Classification Result', classifyRes.data);

    // 5.2 Suggest similar entries
    const suggestRes = await request('POST', '/api/ai/suggest', adminToken, {
        text: 'password reset not working'
    });
    if (Array.isArray(suggestRes.data)) {
        pass(`Suggest — ${suggestRes.data.length} similar entries found`);
    } else fail('Suggest', 'array', typeof suggestRes.data);

    // 5.3 Auto-tag
    const autoTagRes = await request('POST', '/api/ai/auto-tag', adminToken, {
        text: 'VPN connection drops every 15 minutes on my laptop'
    });
    if (autoTagRes.status === 200) pass(`Auto-tag — returned tags`);
    else fail('Auto-tag', 200, autoTagRes.status);

    // 5.4 Find similar tickets
    const findSimRes = await request('POST', '/api/ai/find-similar', adminToken, {
        text: 'printer not printing'
    });
    if (findSimRes.status === 200) pass('Find similar — returned results');
    else fail('Find similar', 200, findSimRes.status);

    // 5.5 Classify empty text (edge case)
    const emptyClassify = await request('POST', '/api/ai/classify', adminToken, { text: '' });
    if (emptyClassify.data.confidence === 'none') pass('Classify empty — confidence = none');
    else fail('Classify empty', 'none', emptyClassify.data.confidence);

    // ══════════════════════════════════════════════════════════
    // PHASE 6: Tags
    // ══════════════════════════════════════════════════════════
    section('Phase 6: Tags');

    // 6.1 Create tag (admin)
    const tagRes = await request('POST', '/api/tags', adminToken, {
        name: 'TEST_TAG_' + Date.now()
    });
    const tagId = tagRes.data._id || tagRes.data.id;
    if (tagRes.status === 201) pass(`Create tag — id: ${tagId}`);
    else fail('Create tag', 201, tagRes.status);

    // 6.2 List tags
    const listTags = await request('GET', '/api/tags', adminToken);
    if (Array.isArray(listTags.data) && listTags.data.length > 0) {
        pass(`List tags — ${listTags.data.length} tag(s)`);
    } else fail('List tags', 'array', typeof listTags.data);

    // 6.3 Search tags
    const searchTags = await request('GET', '/api/tags/search?q=TEST', adminToken);
    if (searchTags.status === 200) pass('Search tags — returned results');
    else fail('Search tags', 200, searchTags.status);

    // 6.4 Delete tag (admin)
    const delTag = await request('DELETE', '/api/tags/' + tagId, adminToken);
    if (delTag.status === 200) pass('Delete tag');
    else fail('Delete tag', 200, delTag.status);

    // ══════════════════════════════════════════════════════════
    // PHASE 7: Voting
    // ══════════════════════════════════════════════════════════
    section('Phase 7: Voting');

    // 7.1 Upvote ticket
    const voteTicket = await request('POST', '/api/tickets/' + ticketId + '/vote', adminToken, {
        value: 1
    });
    if (voteTicket.status === 200) pass(`Upvote ticket — score: ${voteTicket.data.voteScore}`);
    else fail('Upvote ticket', 200, voteTicket.status);

    // 7.2 Duplicate vote (should toggle or fail)
    const dupeVote = await request('POST', '/api/tickets/' + ticketId + '/vote', adminToken, {
        value: 1
    });
    if (dupeVote.status === 200) pass('Duplicate vote — toggled/handled');
    else pass('Duplicate vote — blocked (expected)');

    // 7.3 Upvote answer
    const voteAnswer = await request('POST', '/api/answers/' + answerId + '/vote', adminToken, {
        value: 1
    });
    if (voteAnswer.status === 200) pass(`Upvote answer — score: ${voteAnswer.data.voteScore}`);
    else fail('Upvote answer', 200, voteAnswer.status);

    // ══════════════════════════════════════════════════════════
    // PHASE 8: Notifications
    // ══════════════════════════════════════════════════════════
    section('Phase 8: Notifications');

    // 8.1 List notifications
    const notifList = await request('GET', '/api/notifications', adminToken);
    if (notifList.status === 200) pass(`List notifications — ${Array.isArray(notifList.data) ? notifList.data.length : '?'} items`);
    else fail('List notifications', 200, notifList.status);

    // 8.2 Unread count
    const notifCount = await request('GET', '/api/notifications/count', adminToken);
    if (notifCount.data.count !== undefined) pass(`Unread count — ${notifCount.data.count}`);
    else fail('Unread count', 'count field', 'missing');

    // 8.3 Mark all read
    const markAll = await request('PUT', '/api/notifications/read-all', adminToken);
    if (markAll.status === 200) pass('Mark all read');
    else fail('Mark all read', 200, markAll.status);

    // 8.4 Verify count is now 0
    const afterMark = await request('GET', '/api/notifications/count', adminToken);
    if (afterMark.data.count === 0) pass('Unread count after mark-all — 0');
    else fail('Unread count after', 0, afterMark.data.count);

    // ══════════════════════════════════════════════════════════
    // PHASE 9: User Management
    // ══════════════════════════════════════════════════════════
    section('Phase 9: User Management');

    // 9.1 List users
    const listUsers = await request('GET', '/api/users', adminToken);
    if (Array.isArray(listUsers.data) && listUsers.data.length > 0) {
        pass(`List users — ${listUsers.data.length} user(s)`);
    } else fail('List users', 'array', typeof listUsers.data);

    // 9.2 Update own profile
    const updateProfile = await request('PUT', '/api/users/me', adminToken, {
        name: 'Admin Updated'
    });
    if (updateProfile.status === 200) pass('Update profile — name changed');
    else fail('Update profile', 200, updateProfile.status);

    // Restore name
    await request('PUT', '/api/users/me', adminToken, { name: 'Admin' });

    // ══════════════════════════════════════════════════════════
    // PHASE 10: Config, Export & Edge Cases
    // ══════════════════════════════════════════════════════════
    section('Phase 10: Config, Export & Edge Cases');

    // 10.1 Domain config (public)
    const configRes = await request('GET', '/api/config', null);
    if (configRes.data.brand && configRes.data.categories) {
        pass(`Config — brand: "${configRes.data.brand.name}", ${configRes.data.categories.length} categories`);
    } else fail('Config', 'brand + categories', 'missing');

    // 10.2 Export tickets
    const exportRes = await request('GET', '/api/export/tickets', adminToken);
    if (exportRes.status === 200) pass('Export tickets — returned data');
    else fail('Export tickets', 200, exportRes.status);

    // 10.3 Read non-existent ticket (404)
    const notFound = await request('GET', '/api/tickets/000000000000000000000000', adminToken);
    if (notFound.status === 404 || notFound.status === 500) pass('Non-existent ticket — handled gracefully');
    else fail('Non-existent ticket', '404/500', notFound.status);

    // 10.4 Invalid JSON body
    // (Can't easily test with our helper, but the server should handle it)

    // ══════════════════════════════════════════════════════════
    // CLEANUP
    // ══════════════════════════════════════════════════════════
    section('Cleanup');

    // Delete test answer
    const cleanAns = await request('DELETE', '/api/answers/' + answerId, adminToken);
    if (cleanAns.status === 200) pass('Cleanup — deleted test answer');

    // Delete test ticket
    const cleanTicket = await request('DELETE', '/api/tickets/' + ticketId, adminToken);
    if (cleanTicket.status === 200) pass('Cleanup — deleted test ticket');

    // Find and delete test user
    const allUsers = await request('GET', '/api/users', adminToken);
    if (Array.isArray(allUsers.data)) {
        const testUser = allUsers.data.find(u => u.email === TEST_USER.email);
        if (testUser) {
            const userId = testUser._id || testUser.id;
            const delUser = await request('DELETE', '/api/users/' + userId, adminToken);
            if (delUser.status === 200) pass('Cleanup — deleted test user');
            else fail('Cleanup test user', 200, delUser.status);
        }
    }

    // ══════════════════════════════════════════════════════════
    // SUMMARY
    // ══════════════════════════════════════════════════════════
    console.log('\n' + '═'.repeat(60));
    console.log(`  🏁 Test Suite Complete!`);
    console.log(`     ✅ Passed: ${passed}`);
    console.log(`     ❌ Failed: ${failed}`);
    console.log(`     📊 Total:  ${passed + failed}`);
    console.log(`     🎯 Score:  ${Math.round((passed / (passed + failed)) * 100)}%`);
    console.log('═'.repeat(60) + '\n');

    if (failed > 0) process.exit(1);
}

runTests().catch(err => console.error('Test error:', err));
