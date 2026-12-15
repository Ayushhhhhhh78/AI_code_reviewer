import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json({ limit: "100kb" }));

// 1. Zod Schema for Incoming Request Validation
const ReviewRequestSchema = z.object({
    code: z
        .string()
        .trim()
        .min(1, "Please paste some code to review.")
        .max(12000, "Code exceeds the 12,000-character limit."),
    language: z.string().default("Auto-detect"),
    focus: z.enum(["All", "Security", "Performance & Bugs"]).default("All"),
});

// 2. Zod Schema for AI Output Validation
const IssueSchema = z.object({
    severity: z.enum(["High", "Medium", "Low"]),
    category: z.enum(["Bug", "Security", "Performance", "Readability"]),
    location: z.string().describe("Line number, function name, or code snippet"),
    problem: z.string().describe("Clear explanation of the issue"),
    suggestion: z.string().describe("Actionable fix"),
});

const ReviewResponseSchema = z.object({
    summary: z.string().describe("1-2 sentence overview of overall code quality"),
    score: z.number().int().min(1).max(10).describe("Code quality score out of 10"),
    issues: z.array(IssueSchema),
    refactored_code: z.string().describe("Complete, clean, improved version of the code"),
});

// Convert Zod schema to JSON Schema for Gemini Structured Outputs
const geminiJsonSchema = z.toJSONSchema(ReviewResponseSchema);

// Render main EJS UI
app.get("/", (req, res) => {
    res.render("index", {
        languages: ["Auto-detect", "JavaScript", "TypeScript", "Python", "C/C++", "Java", "HTML/CSS", "SQL"],
        focusModes: ["All", "Security", "Performance & Bugs"],
    });
});

// Code Review API Endpoint
app.post("/api/review", async (req, res) => {
    const parsedInput = ReviewRequestSchema.safeParse(req.body);
    if (!parsedInput.success) {
        return res.status(400).json({ error: parsedInput.error.issues[0].message });
    }

    const { code, language, focus } = parsedInput.data;

    try {
        const prompt = `Language: ${language}\nReview Focus: ${focus}\n\nCode to review:\n\`\`\`\n${code}\n\`\`\``;
        const config = {
            systemInstruction: `You are a pragmatic senior software engineer conducting a focused code review.
Analyze the submitted code for real bugs, edge cases, security vulnerabilities, performance bottlenecks, and readability issues.
Rules:
- Be concise and specific; reference exact variable names, functions, or line numbers.
- If the code is already clean, return an empty issues array and a high score (9 or 10). Never invent fake bugs.
- Skip trivial whitespace/formatting nitpicks unless they cause actual bugs.
- Provide the complete working improved code in refactored_code.`,
            responseMimeType: "application/json",
            responseJsonSchema: geminiJsonSchema,
        };

        // Retry transient 503/429 errors a couple of times before failing
        let response;
        const modelsToTry = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
        let lastError;

        for (const modelName of modelsToTry) {
            for (let attempt = 1; attempt <= 2; attempt++) {
                try {
                    response = await ai.models.generateContent({
                        model: modelName,
                        contents: prompt,
                        config,
                    });
                    lastError = null;
                    break;
                } catch (err) {
                    lastError = err;
                    const isTransient = err?.status === 503 || err?.status === 429;
                    if (!isTransient || attempt === 2) break;
                    await new Promise((r) => setTimeout(r, 800 * attempt));
                }
            }
            if (response) break;
        }

        if (!response) throw lastError;

        const rawJson = JSON.parse(response.text);
        const validatedReview = ReviewResponseSchema.parse(rawJson);

        res.json(validatedReview);
    } catch (err) {
        console.error("Review error:", err);
        const msg =
            err?.status === 503
                ? "Gemini is temporarily overloaded right now. Wait a few seconds and click Review Code again."
                : "Failed to generate code review. Check your API key or try again.";
        res.status(err?.status === 503 ? 503 : 500).json({ error: msg });
    }

});

app.listen(PORT, () => {
    console.log(`AI Code Reviewer running at http://localhost:${PORT}`);
});
