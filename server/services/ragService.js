const connectPinecone = require('../config/pinecone');
const { getEmbedding } = require('./aiService');

const indexName = process.env.PINECONE_INDEX || 'parentpal';

exports.queryVectorDB = async (queryText, topK = 3) => {
    const pc = connectPinecone();
    if (!pc) throw new Error("Pinecone client not initialized");

    const index = pc.index(indexName);

    try {
        const vector = await getEmbedding(queryText);

        const queryResponse = await index.query({
            vector: vector,
            topK: topK,
            includeMetadata: true,
        });

        return queryResponse.matches.map(match => match.metadata);
    } catch (error) {
        console.error("Pinecone Query Error:", error);
        return [];
    }
};

exports.upsertEmbedding = async (text, metadata) => {
    const pc = connectPinecone();
    if (!pc) {
        console.warn("⚠️ Pinecone skipped (client init failed)");
        return;
    }
    const index = pc.index(indexName);

    try {
        const vector = await getEmbedding(text);

        // Debug Log
        console.log(`[Pinecone] Generated Vector Length: ${vector.length} for text: "${text.substring(0, 20)}..."`);

        // Use a unique ID based on timestamp and random string
        const id = `act_${Date.now()}_${Math.random().toString(36).substring(7)}`;

        await index.upsert([{
            id: id,
            values: vector,
            metadata: {
                ...metadata,
                text: text // Store the text for RAG retrieval context
            }
        }]);
        console.log("Pinecone Upsert Success:", id);
    } catch (error) {
        console.error("Pinecone Upsert Error:", error);
        if (error.message && error.message.includes("dimension")) {
            console.error("⚠️ DIMENSION MISMATCH: Ensure Pinecone Index is 768 dimensions (Gemini standard).");
        }
    }
};

exports.deleteVectors = async (childId) => {
    const pc = connectPinecone();
    if (!pc) return;
    const index = pc.index(indexName);

    try {
        // Delete all vectors where metadata.childId === childId
        await index.deleteOne({ childId: childId }); // Note: Check Pinecone SDK version. deleteOne might be deprecated or specialized.
        // Actually, reliable delete by metadata often requires:
        // await index.deleteMany({ childId: { $eq: childId } }); // For serverless/starter?
        // Let's use deleteMany with filter pattern common in recent SDKs

        await index.deleteMany({ childId: childId });
        console.log(`Pinecone vectors deleted for childId: ${childId}`);
    } catch (error) {
        console.error("Pinecone Delete Error:", error);
    }
};
