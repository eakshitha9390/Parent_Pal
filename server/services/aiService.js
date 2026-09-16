const { GoogleGenerativeAI } = require("@google/generative-ai");

const apiKey = process.env.GOOGLE_API_KEY;
console.log("DEBUG: Google API Key loaded?", apiKey ? "YES (Starts with " + apiKey.substring(0, 4) + "...)" : "NO");

const genAI = new GoogleGenerativeAI(apiKey);

const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
const embeddingModel = genAI.getGenerativeModel({ model: "gemini-embedding-001" });

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

exports.generateContent = async (prompt, imageBase64 = null, retries = 3) => {
    try {
        let result;
        if (imageBase64) {
            // Vision Request
            // Remove header if present (data:image/png;base64,)
            const cleanBase64 = imageBase64.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");

            const imagePart = {
                inlineData: {
                    data: cleanBase64,
                    mimeType: "image/png"
                }
            };

            // Use flash model which supports vision
            const visionModel = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            result = await visionModel.generateContent([prompt, imagePart]);
        } else {
            // Text Request
            result = await model.generateContent(prompt);
        }

        const response = await result.response;
        return response.text();
    } catch (error) {
        if (error.message.includes("429") && retries > 0) {
            console.warn(`⚠️ 429 (Quota Exceeded) on ${model.model}. Retrying in 4s... (${retries} attempts left)`);
            await delay(4000);
            return exports.generateContent(prompt, imageBase64, retries - 1);
        }

        // Fallback or Mock Logic
        console.warn("⚠️ Google Gemini API Failed. Falling back to MOCK data.");
        console.warn(`Error: ${error.message}`);

        // Return mock data based on prompt context
        if (prompt.includes("activities")) {
            return JSON.stringify([
                { title: `⚠️ ERROR: ${error.message}`, description: "This is the reason the Real AI failed.", materials_needed: "Check Server Log", educational_benefit: "Debugging" },
                { title: "Sensory Bin (Mock)", description: "Fill a bin with rice and hidden toys.", materials_needed: "Rice, bin, small toys", educational_benefit: "Sensory play" },
                { title: "Color Sort (Mock)", description: "Sort blocks by color.", materials_needed: "Colored blocks", educational_benefit: "Cognitive skills" }
            ]);
        }
        if (prompt.toLowerCase().includes("story")) {
            return "Once upon a time, in a land filled with rainbow clouds, there lived a tiny explorer named Pip. Pip loved to find new friends. One day, Pip found a glowing stone that hummed a happy tune... (Demo Story)";
        }

        // Mock Art Evaluator
        if (prompt.toLowerCase().includes("drawing") || prompt.toLowerCase().includes("art") || prompt.toLowerCase().includes("analyze")) {
            return JSON.stringify({
                "score": "5 stars",
                "creativity": "High",
                "recognition": "A beautiful masterpiece",
                "feedback": "I love the colors you used! It looks amazing! (Offline Mode)"
            });
        }

        if (prompt.includes("storyteller")) return "Once upon a time, there was a brave little explorer who loved to learn... (Demo Story)";

        // Mock Progress Report
        if (prompt.includes("report") || prompt.includes("analyze")) {
            return `
### 🌟 Progress Update
Your child is doing great! They have shown consistent engagement.
- **Strengths**: Great focus and problem-solving.
- **Focus Area**: Try encouraging more variety.
Keep up the great work! (Mock Report)
            `;
        }

        return "Hoot hoot! I am currently in Demo Mode because the API Key is missing. But I can still be your friend! 🦉";
    }
};

exports.getEmbedding = async (text) => {
    try {
        const result = await embeddingModel.embedContent(text);
        return result.embedding.values;
    } catch (error) {
        console.warn("⚠️ Google Gemini Embedding Failed. Using Mock Vector.");
        // Return a random 768-dimensional vector for demo purposes
        return Array(768).fill(0).map(() => Math.random());
    }
};


