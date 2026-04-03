/**
 * PIPELINE ORCHESTRATOR
 * Runs the full agent pipeline:
 *   Step 1: Generator Agent  → draft content
 *   Step 2: Reviewer Agent   → evaluate draft
 *   Step 3: Refinement Pass  → re-generate if reviewer returned "fail" (max 1 pass)
 *
 * Input:  { grade: number, topic: string }
 * Output: { generated, review, refined }
 *
 * API: Groq  (https://api.groq.com/openai/v1/chat/completions)
 * Model: llama-3.3-70b-versatile
 */

import { runGeneratorAgent } from "./generatorAgent.js";
import { runReviewerAgent }  from "./reviewerAgent.js";

const GROQ_MODEL = "llama-3.3-70b-versatile";

const REFINER_SYSTEM_PROMPT = (grade, topic, feedback) => `
You are an expert educational content creator for school students.
The previous draft for Grade ${grade} on "${topic}" FAILED the review.

Reviewer feedback that must be fixed:
${feedback.map((f, i) => `${i + 1}. ${f}`).join("\n")}

Generate an IMPROVED version that addresses every point above.

Rules:
- Use simple vocabulary appropriate for Grade ${grade} students
- Explanation must be 2-3 short paragraphs separated by \\n\\n
- Generate exactly 3 multiple choice questions
- Each MCQ must test a concept covered in the explanation
- Answer must be one of "A", "B", "C", or "D"
- All concepts must be factually correct

You MUST respond with ONLY valid JSON — no markdown fences, no preamble, no trailing text.

Required JSON structure:
{
  "explanation": "paragraph 1\\n\\nparagraph 2\\n\\nparagraph 3",
  "mcqs": [
    { "question": "...", "options": ["A) ...", "B) ...", "C) ...", "D) ..."], "answer": "A" },
    { "question": "...", "options": ["A) ...", "B) ...", "C) ...", "D) ..."], "answer": "B" },
    { "question": "...", "options": ["A) ...", "B) ...", "C) ...", "D) ..."], "answer": "C" }
  ]
}
`.trim();

async function runRefinerAgent({ grade, topic, feedback }, apiKey) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0.7,
      max_tokens: 1200,
      messages: [
        { role: "system", content: REFINER_SYSTEM_PROMPT(grade, topic, feedback) },
        { role: "user",   content: `Improve the Grade ${grade} content on "${topic}" based on reviewer feedback.` }
      ]
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`RefinerAgent API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const rawText = data.choices[0].message.content.trim();
  const cleaned = rawText.replace(/```json|```/gi, "").trim();

  let parsed;
  try { parsed = JSON.parse(cleaned); }
  catch { throw new Error("RefinerAgent: Failed to parse response as JSON."); }

  return { explanation: parsed.explanation, mcqs: parsed.mcqs };
}

/**
 * Runs the full pipeline, calling onStep(stepName, data) at each stage.
 *
 * @param {{ grade: number, topic: string }} input
 * @param {string} apiKey                        — Groq API key
 * @param {(step: string, data: any) => void} onStep
 * @returns {Promise<{ generated, review, refined }>}
 */
export async function runPipeline(input, apiKey, onStep = () => {}) {
  const { grade, topic } = input;

  // Step 1: Generate
  onStep("generator:start", { grade, topic });
  const generated = await runGeneratorAgent({ grade, topic }, apiKey);
  onStep("generator:done", generated);

  // Step 2: Review
  onStep("reviewer:start", { grade, content: generated });
  const review = await runReviewerAgent({ grade, content: generated }, apiKey);
  onStep("reviewer:done", review);

  // Step 3: Refine (only if review failed — max 1 pass)
  let refined = null;
  if (review.status === "fail") {
    onStep("refiner:start", { feedback: review.feedback });
    refined = await runRefinerAgent({ grade, topic, feedback: review.feedback }, apiKey);
    onStep("refiner:done", refined);
  }

  return { generated, review, refined };
}