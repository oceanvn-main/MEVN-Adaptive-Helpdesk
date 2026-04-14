// Abstract contract — all classifiers must implement classify()

class AbstractClassifier {
    /**
     * Classify text into a category
     * @param {string} text - Input text to classify
     * @returns {{ category: string, scores: Object, confidence: string }}
     */
    classify(text) {
        throw new Error('AbstractClassifier: classify() must be implemented');
    }
}

module.exports = AbstractClassifier;
