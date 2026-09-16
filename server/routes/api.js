const express = require('express');
const router = express.Router();
const ChildProfile = require('../models/ChildProfile');
const ChildFeedback = require('../models/ChildFeedback');
const { generateContent } = require('../services/aiService');
const { queryVectorDB, upsertEmbedding, deleteVectors } = require('../services/ragService');

// --- Child Profile Routes ---

// Create Profile
// Create Profile
// Create Profile
router.post('/child', async (req, res) => {
    console.log("POST /api/child called with body:", req.body);
    try {
        const { name, age, interests, strengths, challenges } = req.body;
        const child = new ChildProfile({ name, age, interests, strengths, challenges });
        await child.save();
        console.log("Child profile saved:", child._id);

        // --- Dual Storage: Upsert to Pinecone ---
        try {
            const profileText = `Child Profile: ${name}, Age ${age}. Interests: ${interests.join(', ')}. Strengths: ${strengths.join(', ')}. Challenges: ${challenges.join(', ')}.`;
            upsertEmbedding(profileText, {
                type: 'child_profile',
                childId: child._id.toString(),
                name: name,
                age: age,
                timestamp: new Date().toISOString()
            });
            console.log("Child profile upserted to Pinecone");
        } catch (pcError) {
            console.error("Failed to upsert child profile to Pinecone:", pcError);
            // Non-blocking, continue
        }
        // ----------------------------------------

        res.status(201).json(child);
    } catch (error) {
        console.error("Error saving child profile:", error);
        res.status(400).json({ error: error.message });
    }
});

// Get All Profiles
router.get('/children', async (req, res) => {
    try {
        const children = await ChildProfile.find().sort({ createdAt: -1 });
        res.json(children);
    } catch (error) {
        console.error("Error fetching children:", error);
        res.status(500).json({ error: "Failed to fetch child profiles" });
    }
});

// Get Profile
router.get('/child/:id', async (req, res) => {
    try {
        const child = await ChildProfile.findById(req.params.id);
        if (!child) return res.status(404).json({ message: "Child not found" });
        res.json(child);
    } catch (error) {
        res.status(404).json({ message: "Error fetching child profile" });
    }
});

// Delete Profile (Dual Storage: Mongo + Pinecone)
router.delete('/child/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const child = await ChildProfile.findByIdAndDelete(id);

        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        // Delete from Pinecone
        await deleteVectors(id);

        res.json({ message: "Profile deleted from MongoDB and Pinecone" });
    } catch (error) {
        console.error("Delete Error:", error);
        res.status(500).json({ error: "Failed to delete profile" });
    }
});

// Sync/Backfill Pinecone (Upload all Mongo profiles to Pinecone)
router.post('/sync-pinecone', async (req, res) => {
    console.log("Starting Pinecone Sync...");
    try {
        const children = await ChildProfile.find();
        let count = 0;

        for (const child of children) {
            const profileText = `Child Profile: ${child.name}, Age ${child.age}. Interests: ${child.interests.join(', ')}. Strengths: ${child.strengths.join(', ')}. Challenges: ${child.challenges.join(', ')}.`;

            await upsertEmbedding(profileText, {
                type: 'child_profile',
                childId: child._id.toString(),
                name: child.name,
                age: child.age,
                timestamp: new Date().toISOString()
            });
            count++;
        }

        res.json({ message: `Synced ${count} profiles to Pinecone` });
    } catch (error) {
        console.error("Sync Error:", error);
        res.status(500).json({ error: "Failed to sync profiles" });
    }
});

// Log Activity (Save to DB + Upsert to Pinecone)
router.post('/child/log-activity', async (req, res) => {
    const { childId, activityType, activityName, score, details } = req.body;

    try {
        // Handle Guest Mode (no logging)
        if (!childId || childId === 'guest') {
            console.log("Guest mode activity - not saved to DB");
            return res.json({ success: true, message: "Guest activity (not saved)" });
        }

        const child = await ChildProfile.findById(childId);
        if (!child) return res.status(404).json({ error: "Child not found" });

        // 1. Save to MongoDB
        const newLog = {
            activityType,
            activityName,
            score,
            details,
            timestamp: new Date()
        };
        child.activityLog.push(newLog);
        await child.save();

        // 2. Upsert to Pinecone for future RAG analysis
        const logText = `${child.name} played ${activityName} (${activityType}). Score: ${score}. Details: ${details}. Date: ${new Date().toLocaleDateString()}.`;

        // Run async (fire and forget) to speed up response
        upsertEmbedding(logText, {
            type: 'activity_log',
            childId: childId,
            activity: activityName,
            score: score,
            date: new Date().toISOString()
        });

        res.json({ success: true, message: "Activity logged" });
    } catch (error) {
        console.error("Log Activity Error:", error);
        res.status(500).json({ error: "Failed to log activity" });
    }
});


// --- Parent Mode: Reports ---

router.get('/parent/report/:childId', async (req, res) => {
    try {
        const child = await ChildProfile.findById(req.params.childId);
        if (!child) return res.status(404).json({ error: "Child not found" });

        // 1. Get recent activities from MongoDB (Immediate Context)
        const recentLogs = child.activityLog.slice(-10).reverse();
        const logsText = recentLogs.map(log =>
            `- ${log.activityName}: Score ${log.score}. ${log.details} (${new Date(log.timestamp).toLocaleDateString()})`
        ).join("\n");

        // 2. Query Pinecone for Long-term Patterns (RAG Context)
        // We ask for general insights, strengths, and challenges based on the child's profile patterns
        const queryText = `Developmental patterns for ${child.name}, age ${child.age}. Strengths: ${child.strengths.join(', ')}. Challenges: ${child.challenges.join(', ')}. Progress in games and art.`;

        let ragContext = "";
        try {
            const vectorDocs = await queryVectorDB(queryText, 5); // Get top 5 matches
            ragContext = vectorDocs.map(doc => doc.text).join("\n\n");
            console.log(`[Report] Retrieved ${vectorDocs.length} RAG contexts for ${child.name}`);
        } catch (ragError) {
            console.error("RAG Query failed for report:", ragError);
            // Continue without RAG if it fails
        }

        // 3. Generate Insight with Gemini
        const prompt = `
            You are an expert Child Development Specialist and Montessori Guide.
            
            **Child Profile**:
            - Name: ${child.name}
            - Age: ${child.age}
            - Interests: ${child.interests.join(', ')}
            
            **Recent Activity (Last 10 sessions)**:
            ${logsText || "No recent activity recorded yet."}
            
            **Historical Context & Patterns (from AI Memory)**:
            ${ragContext || "No historical patterns available yet."}
            
            **Task**:
            Write a "Developmental Insights" report for the parent.
            - **Tone**: Encouraging, professional, yet warm.
            - **Structure**:
                1. **Observation**: A brief summary of what the child has been doing recently.
                2. **Skills Spotligth**: specific cognitive or creative skills demonstrated (reference specific games/art).
                3. **Growth Area**: A gentle suggestion for what to focus on next (based on challenges or gaps).
                4. **Actionable Tip**: A quick real-world activity suggestion.
            - **Format**: Use Markdown (bolding, bullet points). Keep it under 200 words.
        `;

        const report = await generateContent(prompt);
        res.json({ report });

    } catch (error) {
        console.error("Report Generation Error:", error);
        res.status(500).json({ error: "Failed to generate report" });
    }
});


// --- Parent Mode: Activity Generator (RAG) ---

router.post('/generate-activity', async (req, res) => {
    const { childId, specificGoal } = req.body;

    try {
        const child = await ChildProfile.findById(childId);
        if (!child) return res.status(404).json({ message: "Child not found" });

        // 1. Construct Query for RAG
        const query = `${child.age} year old ${specificGoal || 'development'} ${child.challenges.join(' ')}`;

        // 2. Retrieve Relevant Milestones
        const retrievedDocs = await queryVectorDB(query, 3);
        const context = retrievedDocs.map(doc => doc.text).join("\n\n");

        // 3. Generate Activity with Gemini
        const prompt = `
      You are an expert Montessori pedagogical consultant.
      
      Child Profile:
      - Age: ${child.age}
      - Interests: ${child.interests.join(', ')}
      - Challenges: ${child.challenges.join(', ')}
      
      Goal: ${specificGoal || "General developmental support"}
      
      Relevant Developmental Context (from CDC/Montessori matches):
      ${context}
      
      Task: Suggest 3 specific, actionable, and fun activities for the parent to do with this child.
      Format the output as JSON with an array called "activities", where each object has "title", "description", "materials_needed", and "educational_benefit".
      Do not include markdown formatting.
    `;

        const aiResponse = await generateContent(prompt);

        // Attempt to clean and parse JSON if Gemini returns markdown blocks
        const cleanedResponse = aiResponse.replace(/```json/g, '').replace(/```/g, '').trim();
        const activities = JSON.parse(cleanedResponse);

        res.json({ activities, contextUsed: retrievedDocs });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to generate activities", details: error.message });
    }
});


// --- Child Mode: Safe AI Story/Chat ---

const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');

router.post('/story', async (req, res) => {
    console.log("POST /api/story called");
    const { childId, theme, topic, childName, childAge } = req.body;
    console.log("Payload:", { childId, theme, topic, childName, childAge });

    try {
        let child = null;
        // Try to find child if ID is valid
        if (childId && childId.match(/^[0-9a-fA-F]{24}$/)) {
            child = await ChildProfile.findById(childId);
        }

        // Fallback for Guest Mode or Invalid ID
        if (!child) {
            console.log("Using temporary child profile for story generation");
            child = {
                name: childName || "Explorer",
                age: childAge || 5
            };
        }

        let contextText = "";
        const pdfPath = path.join(__dirname, '../assets/story.pdf');

        // Check if server-side PDF exists
        if (fs.existsSync(pdfPath)) {
            try {
                // console.log("Found story.pdf, reading content...");
                const dataBuffer = fs.readFileSync(pdfPath);
                const pdfData = await pdf(dataBuffer);
                contextText = `\n\nSTORY CONTEXT (FROM LOCAL BOOK):\n${pdfData.text.substring(0, 3000)}...`;
            } catch (pdfError) {
                console.warn("Local PDF Parse Error:", pdfError);
            }
        }

        const prompt = `
      System: You are a friendly, safe AI storyteller.
      Target Audience: A ${child.age}-year-old child named ${child.name}.
      Theme: ${theme || 'A magical adventure'}
      ${contextText}
      Constraints:
      - Use age-appropriate vocabulary (Age ${child.age}).
      - NO scary content, violence, or negativity.
      - Keep it short (max 200 words).
      - Include a positive moral.
      - If PDF context is provided, base the story HEAVILY on that content.
    `;

        const story = await generateContent(prompt);
        res.json({ story });
    } catch (error) {
        console.error("Story API Error:", error);
        res.status(500).json({ error: error.message || "Failed to generate story" });
    }
});

router.post('/chat', async (req, res) => {
    const { message, age } = req.body;

    const systemPrompt = `
    You are Professor Owl, a friendly AI character depending on the child's age (${age || 5}).
    - Respond safely and kindly.
    - If the child asks about sensitive topics (violence, adult themes), gently redirect to something fun or educational.
    - Keep responses short.
  `;

    try {
        const response = await generateContent(`${systemPrompt}\n\nChild: ${message}\nProfessor Owl:`);
        res.json({ reply: response });
    } catch (error) {
        console.error("Chat API Error:", error);
        res.status(500).json({ error: error.message || "Chat error" });
    }
});



// --- Child Mode: Art Evaluator ---

router.post('/art-eval', async (req, res) => {
    const { childAge, target, childId, image } = req.body;
    try {
        console.log(`Art Eval Request: Child ${childAge}yo. Target: ${target}. Image provided: ${!!image}`);

        // Base Prompt
        let prompt = `Act as a friendly, enthusiastic art teacher for a ${childAge || 5} year old child. 
        Analyze the provided drawing. 
        1. Identify what is drawn.
        2. Provide a "score" (e.g., 5 stars, 10/10, Gold Medal).
        3. Rate "creativity" (High, Super, etc.).
        4. Provide "recognition" (What you see).
        5. Provide "feedback": A very short, encouraging sentence (Max 15 words) about the colors or details.
        
        Return ONLY valid JSON with keys: score, creativity, recognition, feedback.`;

        if (target) {
            prompt += ` The child was trying to draw: "${target}". Pay attention to how well they matched this.`;
        }

        // Call AI Service with optional image
        const response = await generateContent(prompt, image);

        // Ensure response is JSON
        let jsonResponse;
        try {
            const cleaned = response.replace(/```json/g, '').replace(/```/g, '').trim();
            jsonResponse = JSON.parse(cleaned);
        } catch (e) {
            console.warn("Art Eval response was not JSON:", response);
            jsonResponse = {
                score: "5 stars",
                creativity: "Super!",
                recognition: "Something colorful!",
                feedback: response.substring(0, 50) || "Great job!"
            };
        }

        // --- Store Feedback for Semantic Analysis ---
        try {
            if (childId && childId.match(/^[0-9a-fA-F]{24}$/)) {

                // 1. Save to MongoDB
                const feedbackRecord = new ChildFeedback({
                    childId,
                    activityType: 'art',
                    activityName: target ? `Drawing: ${target}` : 'Free Drawing',
                    feedbackText: jsonResponse.feedback,
                    score: jsonResponse.score,
                    sentiment: 'Positive',
                    embeddingId: null
                });
                await feedbackRecord.save();

                // --- NEW: Also Log to Main Activity Log for Charts ---
                const childProfile = await ChildProfile.findById(childId);
                if (childProfile) {
                    childProfile.activityLog.push({
                        activityType: 'art',
                        activityName: target ? `Art: ${target}` : 'Art: Free Draw',
                        score: parseInt(jsonResponse.score) || 5, // Try to parse score, default to 5
                        details: jsonResponse.feedback,
                        timestamp: new Date()
                    });
                    await childProfile.save();
                }
                // ---------------------------------------------------

                // 2. Upsert to Pinecone
                const vectorText = `Art Feedback for ${childAge}yo: ${jsonResponse.feedback}. Score: ${jsonResponse.score}. Recognition: ${jsonResponse.recognition}. Drawing of: ${target || 'something'}.`;

                upsertEmbedding(vectorText, {
                    type: 'feedback',
                    childId: childId,
                    activity: 'art',
                    score: jsonResponse.score,
                    date: new Date().toISOString()
                });

                console.log("Feedback saved to Mongo & Pinecone");
            }
        } catch (storageError) {
            console.error("Failed to store feedback:", storageError);
        }

        res.json(jsonResponse);
    } catch (error) {
        console.error("Art Eval API Error:", error);
        res.status(500).json({ error: "Failed to evaluate art" });
    }
});

module.exports = router;
