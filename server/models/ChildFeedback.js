const mongoose = require('mongoose');

const ChildFeedbackSchema = new mongoose.Schema({
    childId: { type: mongoose.Schema.Types.ObjectId, ref: 'ChildProfile', required: true },
    activityType: { type: String, required: true }, // e.g., 'art', 'game', 'story'
    activityName: { type: String, required: true }, // e.g., 'Drawing', 'Memory Game'
    feedbackText: { type: String, required: true }, // The generated feedback or user input
    sentiment: { type: String }, // 'Positive', 'Neutral', 'Constructive' (Optional)
    score: { type: String }, // '5 stars', '100', etc.
    embeddingId: { type: String }, // ID in Pinecone for retrieval
    timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ChildFeedback', ChildFeedbackSchema);
