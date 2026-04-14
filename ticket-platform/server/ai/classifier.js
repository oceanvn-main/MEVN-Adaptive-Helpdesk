// Keyword-Based Classifier Strategy — Pipe-and-Filter Architecture
// Pipeline: tokenize → stem → score → classify
// No training data needed — works from day 1 with hardcoded keyword rules

const natural = require('natural');
const AbstractClassifier = require('./AbstractClassifier');
const domainConfig = require('../config/domain'); // Phase 18: White-Label

const stemmer = natural.PorterStemmer;

// Keyword map — each category's signature words
const RAW_KEYWORDS = {
    IT: [
        'password', 'vpn', 'wifi', 'printer', 'laptop', 'email', 'software',
        'virus', 'login', 'account', 'reset', 'install', 'network', 'server',
        'monitor', 'backup', 'phishing', 'firewall', 'update', 'driver',
        'teams', 'remote', 'desktop', 'two-factor', '2fa', 'certificate',
        'browser', 'crash', 'reboot', 'restart', 'disconnect'
    ],
    Billing: [
        'invoice', 'payment', 'refund', 'subscription', 'charge', 'billing',
        'fee', 'price', 'receipt', 'credit', 'discount', 'overdue', 'expense',
        'budget', 'vendor', 'wire', 'transfer', 'tax', 'dunning', 'pro-rata',
        'currency', 'autopay', 'cost', 'paid', 'unpaid', 'money'
    ],
    HR: [
        'leave', 'salary', 'onboarding', 'benefits', 'training', 'grievance',
        'payslip', 'overtime', 'promotion', 'performance', 'review', 'contract',
        'hire', 'resign', 'holiday', 'sick', 'maternity', 'relocation',
        'employee', 'manager', 'dress', 'parking', 'badge', 'referral'
    ]
};

// Pre-stem all keywords at startup (so we only stem once)
//Stripping a word down to its root, eg. running -> run, runs -> run
const STEMMED_KEYWORDS = {};
for (const [category, words] of Object.entries(RAW_KEYWORDS)) {
    STEMMED_KEYWORDS[category] = words.map(w => stemmer.stem(w));
}

class KeywordClassifier extends AbstractClassifier {

    // Pipeline Stage 1: Tokenize
    tokenize(text) {
        return text.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1);
    }

    // Pipeline Stage 2: Stem
    stem(tokens) {
        return tokens.map(t => stemmer.stem(t));
    }

    // Pipeline Stage 3: Score per category
    score(stemmedTokens) {
        // Phase 18: Build scores dynamically from domain config categories
        const scores = {};
        for (const cat of domainConfig.categories) {
            scores[cat] = 0; // Initialize all categories to 0
        }
        for (const token of stemmedTokens) {
            for (const [category, keywords] of Object.entries(STEMMED_KEYWORDS)) {
                if (scores.hasOwnProperty(category) && keywords.includes(token)) {
                    scores[category]++;
                }
            }
        }
        return scores;
    }

    // Pipeline Stage 4: Pick winner
    pickCategory(scores) {
        const maxScore = Math.max(...Object.values(scores));
        if (maxScore === 0) return { category: domainConfig.categories[domainConfig.categories.length - 1], confidence: 'none' }; // Fallback to last category (e.g. "General")

        const category = Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0]; // Sort by score in descending order, then pick the first winner and value of that 
        let confidence;
        if (maxScore >= 3) confidence = 'high';
        else if (maxScore >= 2) confidence = 'medium';
        else confidence = 'low';

        return { category, confidence };
    }

    // Public API — implements AbstractClassifier.classify()
    classify(text) {
        if (!text || text.trim() === '') {
            // Phase 18: Build empty scores from config categories
            const emptyScores = {};
            for (const cat of domainConfig.categories) emptyScores[cat] = 0;
            return { category: domainConfig.categories[domainConfig.categories.length - 1], scores: emptyScores, confidence: 'none' };
        }

        // Pipe-and-Filter: text → tokenize → stem → score → classify
        const tokens = this.tokenize(text);
        const stemmed = this.stem(tokens);
        const scores = this.score(stemmed);
        const { category, confidence } = this.pickCategory(scores);

        return { category, scores, confidence };
    }
}

module.exports = KeywordClassifier;
