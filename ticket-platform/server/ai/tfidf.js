// TF-IDF Suggestion Strategy — uses Natural.js TfIdf. 
//Term Frequency - Inverse Document Frequency
// Ranks existing helpdesk entries by text similarity to a query
// Not machine learning — just smart word counting with stemming + term weighting

const natural = require('natural');
const AbstractSuggester = require('./AbstractSuggester');

class TfidfSuggester extends AbstractSuggester {
    constructor() {
        super();
        this.tfidf = null;       // The TF-IDF instance
        this.entries = [];       // Cached entries (parallel array with TF-IDF documents)
        this.ready = false;      // Whether the index has been built
    }

    // Build index from database — implements AbstractSuggester.buildIndex()
    // Indexes both helpdesk entries AND tickets for cross-entity similarity search
    async buildIndex(entryRepo, ticketRepo) {
        this.tfidf = new natural.TfIdf();
        this.entries = []; // Fresh

        // Load all entries from database (via repository — works with Mongo or Couch)
        const allEntries = await entryRepo.findAll();

        // Add each entry as a TF-IDF document
        for (const entry of allEntries) {
            const documentText = `${entry.key} ${entry.value}`; // Fed text to TF-IDF
            this.tfidf.addDocument(documentText); // Tokenizes, stems, counts internally
            const entryObj = entry.toObject ? entry.toObject() : { ...entry }; // Mongooes return special documents that are protected. We need convert to plain Js object
            entryObj._sourceType = 'entry';  // mark source for frontend to display correct icon
            this.entries.push(entryObj);    // Keep parallel array for result lookup. Sync with TF-IDF documents
        }

        // Index tickets if ticketRepo is provided (Phase 12)
        if (ticketRepo) {
            try {
                const allTickets = await ticketRepo.find({});
                for (const ticket of allTickets) {
                    const ticketText = `${ticket.title || ''} ${ticket.description || ''} ${(ticket.tags || []).join(' ')}`; //Combine tickets fields into one searhcable string
                    this.tfidf.addDocument(ticketText); // Tokenizes, stems, counts internally
                    const ticketObj = ticket.toObject ? ticket.toObject() : { ...ticket };
                    ticketObj._sourceType = 'ticket'; // Add property for identify the source of result
                    this.entries.push(ticketObj); // Keep parallel array for result lookup. Sync with TF-IDF documents
                }
                console.log(`[AI] TF-IDF index built with ${allEntries.length} entries + ${allTickets.length} tickets`);
            } catch (e) {
                console.log(`[AI] TF-IDF index built with ${allEntries.length} entries (tickets skipped)`);
            }
        } else {
            console.log(`[AI] TF-IDF index built with ${this.entries.length} documents`);
        }

        this.ready = true;
    }

    // Find similar entries — implements AbstractSuggester.suggest()
    suggest(queryText, topN = 3) {
        if (!this.ready || this.entries.length === 0) return [];
        if (!queryText || queryText.trim() === '') return [];

        // Score every document against the query
        const scored = [];
        this.tfidf.tfidfs(queryText, (docIndex, measure) => { // Checks the query against every document in the index
            if (measure > 0) {
                scored.push({
                    entry: this.entries[docIndex],
                    score: Math.round(measure * 1000) / 1000 // Round
                });
            }
        });

        // Sort by highest score first, take top N
        scored.sort((a, b) => b.score - a.score);
        return scored.slice(0, topN);
    }

    // Check readiness — implements AbstractSuggester.isReady()
    isReady() {
        return this.ready;
    }
}

module.exports = TfidfSuggester;
