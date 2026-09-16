require('dotenv').config();
console.log("Dotenv loaded");
console.log("GOOGLE_API_KEY:", process.env.GOOGLE_API_KEY ? "Present" : "Missing");

const fs = require('fs');

function logError(name, error) {
    const msg = `FAIL: ${name}\n${error.stack || error}\n\n`;
    console.error(msg);
    fs.appendFileSync('error.log', msg);
}

try {
    console.log("Requiring ./config/db...");
    require('./config/db');
    console.log("PASS: ./config/db");
} catch (e) {
    logError("./config/db", e);
}

try {
    console.log("Requiring ./config/pinecone...");
    require('./config/pinecone');
    console.log("PASS: ./config/pinecone");
} catch (e) {
    logError("./config/pinecone", e);
}

try {
    console.log("Requiring ./services/aiService...");
    require('./services/aiService');
    console.log("PASS: ./services/aiService");
} catch (e) {
    logError("./services/aiService", e);
}

try {
    console.log("Requiring ./services/ragService...");
    require('./services/ragService');
    console.log("PASS: ./services/ragService");
} catch (e) {
    logError("./services/ragService", e);
}

try {
    console.log("Requiring ./routes/api...");
    require('./routes/api');
    console.log("PASS: ./routes/api");
} catch (e) {
    logError("./routes/api", e);
}
