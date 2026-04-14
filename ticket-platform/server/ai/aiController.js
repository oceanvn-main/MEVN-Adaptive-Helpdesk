// AI Controller Factory — receives repositories + AI modules, returns route handlers
// Follows the same factory pattern as entryController.js and authController.js

const natural = require('natural');
const stemmer = natural.PorterStemmer;

// Tag keyword map — maps keywords to tag names for auto-tagging
const TAG_KEYWORDS = {
    'PWD_RESET': ['password', 'reset', 'forgot', 'change password', 'locked out'],
    'VPN_SETUP': ['vpn', 'connect', 'remote', 'certificate', 'tunnel'],
    'WIFI_ISSUE': ['wifi', 'wireless', 'network', 'disconnect', 'signal', 'dropping'],
    'PRINTER_JAM': ['printer', 'print', 'paper', 'toner', 'jam', 'offline'],
    'EMAIL_ISSUE': ['email', 'outlook', 'inbox', 'spam', 'send', 'receive'],
    'INVOICE': ['invoice', 'payment', 'billing', 'charge', 'receipt'],
    'LEAVE_REQ': ['leave', 'holiday', 'vacation', 'sick', 'absence', 'day off'],
    'ONBOARDING': ['onboarding', 'new hire', 'orientation', 'training', 'induction'],
    'SOFTWARE': ['install', 'software', 'update', 'license', 'crash', 'bug'],
    'HARDWARE': ['monitor', 'keyboard', 'mouse', 'laptop', 'dock', 'charger'],
    'ACCOUNT': ['account', 'login', 'access', '2fa', 'permission', 'role'],
    'PERFORMANCE': ['slow', 'performance', 'lag', 'freeze', 'hang', 'loading']
};

// Pre-stem tag keywords for matching
const STEMMED_TAG_KEYWORDS = {};
for (const [tag, words] of Object.entries(TAG_KEYWORDS)) { // Object.entries() turn object into array of [key, value] pair
    STEMMED_TAG_KEYWORDS[tag] = words.map(w => stemmer.stem(w)); // words.map : run on every element of (...)
}

module.exports = function createAiController(entryRepo, classifier, tfidfEngine, ticketRepo) {

    // POST /api/ai/classify — Predict category from free text
    const classify = async (req, res) => {
        try {
            const { text } = req.body;

            if (!text || text.trim() === '') {
                return res.status(400).json({ message: 'Text is required' });
            }

            const result = classifier.classify(text);

            res.json({
                category: result.category,
                scores: result.scores,
                confidence: result.confidence,
                input: text
            });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // POST /api/ai/suggest — Get top matching entries via TF-IDF
    const suggest = async (req, res) => {
        try {
            const { text, limit = 3 } = req.body;

            if (!text || text.trim() === '') {
                return res.status(400).json({ message: 'Text is required' });
            }

            if (!tfidfEngine.isReady()) {
                return res.status(503).json({ message: 'AI index not ready. Call /api/ai/train first.' });
            }

            const suggestions = tfidfEngine.suggest(text, parseInt(limit));

            res.json({
                suggestions: suggestions.map(s => ({
                    entry: s.entry.toObject ? s.entry.toObject() : s.entry,
                    score: s.score
                })),
                query: text,
                total: suggestions.length
            });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // POST /api/ai/train — Rebuild TF-IDF index with current entries + tickets
    const train = async (req, res) => {
        try {
            await tfidfEngine.buildIndex(entryRepo, ticketRepo);

            res.json({
                message: 'AI index rebuilt successfully',
                entryCount: (await entryRepo.findAll()).length
            });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // ─── POST /api/ai/auto-tag — AI-powered tag suggestion ───
    // Combines keyword extraction + TF-IDF similar ticket mining
    const autoTag = async (req, res) => {
        try {
            const { text } = req.body;

            if (!text || text.trim() === '') {
                return res.status(400).json({ message: 'Text is required' });
            }

            // Step 1: Classify text → get category
            const { category, scores, confidence } = classifier.classify(text);

            // Step 2: Extract tags from keyword matching
            const tokens = text.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1);
            const stemmed = tokens.map(t => stemmer.stem(t)); //somthing.map() run every instruction inside () on every element of the array, return a new array of results
            const suggestedTags = [];

            for (const [tag, keywords] of Object.entries(STEMMED_TAG_KEYWORDS)) {
                const matchCount = stemmed.filter(s => keywords.includes(s)).length; // How many user words match this tag's keywords
                if (matchCount > 0) {
                    suggestedTags.push({ tag, score: matchCount });
                }
            }

            // Sort by match score, return tag names
            suggestedTags.sort((a, b) => b.score - a.score);
            const extractedTags = suggestedTags.map(s => s.tag); // Keep only name

            // Step 3: Mine tags from similar resolved tickets via TF-IDF
            let relatedTags = [];
            if (ticketRepo && tfidfEngine.isReady()) {
                try {
                    const similar = tfidfEngine.suggest(text, 5);
                    const tagFrequency = {};
                    //How often each tag appears across similar entries
                    for (const s of similar) {
                        const entry = s.entry.toObject ? s.entry.toObject() : s.entry;
                        (entry.tags || []).forEach(t => { // .forEach runs function , return nothing
                            tagFrequency[t] = (tagFrequency[t] || 0) + 1;
                        });
                    }
                    // Sort by frequency, return unique tags not already suggested
                    relatedTags = Object.entries(tagFrequency)
                        .sort((a, b) => b[1] - a[1]) // Highest first
                        .map(([tag]) => tag) // Keep only name
                        .filter(t => !extractedTags.includes(t)); // Remove duplicates
                } catch (e) {
                    // TF-IDF may not have ticket data — that's OK
                }
            }

            res.json({
                category,
                confidence,
                suggestedTags: extractedTags,
                relatedTags,
                scores
            });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };
    // ─── POST /api/ai/find-similar — Duplicate detection ───
    // Searches both tickets and entries via TF-IDF for similar content
    const findSimilar = async (req, res) => {
        try {
            const { text, limit = 5 } = req.body;

            if (!text || text.trim() === '') {
                return res.status(400).json({ message: 'Text is required' });
            }

            if (!tfidfEngine.isReady()) {
                return res.status(503).json({ message: 'AI index not ready. Call /api/ai/train first.' });
            }

            const results = tfidfEngine.suggest(text, parseInt(limit));
            //Ticket have: title, description, status, tags,
            // Entries have: key, value
            res.json({
                results: results.map(r => ({
                    id: r.entry._id || r.entry.id, // Support both Mongoose _id and CouchDB id
                    title: r.entry.title || r.entry.key || '',
                    description: r.entry.description || r.entry.value || '',
                    type: r.entry._sourceType || 'entry',
                    status: r.entry.status || null,
                    tags: r.entry.tags || [],
                    category: r.entry.category || 'General',
                    score: r.score
                })),
                query: text,
                total: results.length
            });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    return { classify, suggest, train, autoTag, findSimilar };
};
