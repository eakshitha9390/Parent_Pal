// using native fetch
// Using node's native fetch (available in Node 22)

async function verifyStorage() {
    try {
        const response = await fetch('http://localhost:5000/api/child', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: "Test Child",
                age: 5,
                interests: ["Testing"],
                strengths: ["Debugging"],
                challenges: ["None"]
            })
        });

        if (response.ok) {
            const data = await response.json();
            console.log("SUCCESS: Child stored. ID:", data._id);
        } else {
            console.error("FAIL: Status", response.status, await response.text());
        }
    } catch (e) {
        console.error("FAIL: Request error", e);
    }
}

verifyStorage();
