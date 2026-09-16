require('dotenv').config();
const { Pinecone } = require('@pinecone-database/pinecone');

const run = async () => {
    console.log("--- Pinecone Debug Script ---");

    // 1. Check ENV
    const apiKey = process.env.PINECONE_API_KEY;
    const indexName = process.env.PINECONE_INDEX || 'parentpal';

    console.log(`Checking Config:`);
    console.log(`- API Key exists? ${apiKey ? 'YES (' + apiKey.substring(0, 6) + '...)' : 'NO'}`);
    console.log(`- Index Name: ${indexName}`);

    if (!apiKey) {
        console.error("❌ CRITICAL: PINECONE_API_KEY is missing in .env");
        process.exit(1);
    }

    try {
        // 2. Initialize Client
        console.log("Initializing Pinecone Client...");
        const pc = new Pinecone({ apiKey });

        // 3. List Indexes
        console.log("Listing Indexes...");
        const list = await pc.listIndexes();
        console.log("Available Indexes:", list);

        const indexExists = list.indexes && list.indexes.some(i => i.name === indexName);
        if (!indexExists) {
            console.error(`❌ CRITICAL: Index '${indexName}' not found in your Pinecone project.`);
            console.log("Please create it with Dimensions: 768, Metric: Cosine");
            return;
        }

        // 4. Describe Index (Check Dimensions)
        // Note: listTests usually gives info, but let's try to get specific details if possible or assume from list
        const indexModel = list.indexes.find(i => i.name === indexName);
        if (indexModel) {
            console.log(`Index Status: ${indexModel.status.state}`);
            console.log(`Index Dimensions: ${indexModel.dimension}`);

            if (indexModel.dimension !== 768) {
                console.error(`❌ DIMENSION MISMATCH: Index is ${indexModel.dimension}, but Gemini uses 768.`);
                console.error("FIX: Delete this index and create a new one with 768 dimensions.");
                return;
            }
        }

        // 5. Try Upsert (Mock Data)
        console.log("Attempting Test Upsert (Mock Vector)...");
        const index = pc.index(indexName);

        // Create a fake 768-dim vector
        const fakeVector = Array(768).fill(0.1);
        const testId = "test_debug_" + Date.now();

        await index.upsert([{
            id: testId,
            values: fakeVector,
            metadata: { test: true, message: "Debug script run" }
        }]);

        console.log(`✅ Upsert Successful! ID: ${testId}`);
        console.log("Please check your Pinecone Console to see if record count increased.");

    } catch (error) {
        console.error("❌ ERROR during Pinecone operations:");
        console.error(error);
    }
};

run();
