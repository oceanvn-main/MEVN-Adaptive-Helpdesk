// Factory Pattern — creates the right strategy combination based on .env config
const ExpressRouter = require('./routing/ExpressRouter');
const CustomRouter = require('./routing/CustomRouter');
const NodeParser = require('./parsing/NodeParser');
const CustomParser = require('./parsing/CustomParser');
const CorsGatekeeper = require('./gatekeeper/CorsGatekeeper');
const CustomGatekeeper = require('./gatekeeper/CustomGatekeeper');
const MongoRepository = require('./database/MongoRepository');
const CouchRepository = require('./database/CouchRepository');

// AI strategies
const KeywordClassifier = require('../ai/classifier');
const TfidfSuggester = require('../ai/tfidf');

class ServerFactory {
    /**
     * Create a server with the chosen strategy combination
     */
    static create(routerMode = 'express', parserMode = 'node', gatekeeperMode = 'cors') {
        const parser = parserMode === 'custom'
            ? new CustomParser()
            : new NodeParser();

        const router = routerMode === 'custom'
            ? new CustomRouter(parser)
            : new ExpressRouter();

        const gatekeeper = gatekeeperMode === 'custom'
            ? new CustomGatekeeper()
            : new CorsGatekeeper();

        console.log(`[ServerFactory] Router: ${routerMode} | Parser: ${parserMode} | Gatekeeper: ${gatekeeperMode}`);
        return { router, parser, gatekeeper };
    }

    /**
     * Create a repository for a given collection/model
     * @param {string} dbMode - 'mongo' or 'couch'
     * @param {Object} options - { Model } for mongo, { url, dbName } for couch
     * @returns {AbstractRepository}
     */
    static createRepository(dbMode, options) {
        if (dbMode === 'couch') {
            return new CouchRepository(options.url, options.dbName);
        }
        return new MongoRepository(options.Model);
    }

    /**
     * Create AI strategies based on .env config
     * @param {string} classifierMode - 'keyword' (default) | future: 'bayes', 'openai'
     * @param {string} suggesterMode  - 'tfidf' (default)   | future: 'fuzzy', 'embedding'
     * @returns {{ classifier: AbstractClassifier, suggester: AbstractSuggester }}
     */
    static createAi(classifierMode = 'keyword', suggesterMode = 'tfidf') {
        let classifier;
        switch (classifierMode) {
            // Future strategies go here:
            // case 'bayes': classifier = new BayesClassifier(); break;
            // case 'openai': classifier = new OpenAiClassifier(); break;
            default: classifier = new KeywordClassifier();
        }

        let suggester;
        switch (suggesterMode) {
            // Future strategies go here:
            // case 'fuzzy': suggester = new FuzzySuggester(); break;
            // case 'embedding': suggester = new EmbeddingSuggester(); break;
            default: suggester = new TfidfSuggester();
        }

        console.log(`[ServerFactory] AI Classifier: ${classifierMode} | Suggester: ${suggesterMode}`);
        return { classifier, suggester };
    }
}

module.exports = ServerFactory;

