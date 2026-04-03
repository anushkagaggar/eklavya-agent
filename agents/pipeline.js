/**
 * PIPELINE ORCHESTRATOR
 * Runs the full agent pipeline:
 *   Step 1: Generator Agent  → draft content
 *   Step 2: Reviewer Agent   → evaluate draft
 *   Step 3: Refinement Pass  → re-generate if reviewer returned "fail" (max 1 pass)
 *
 * Input:  { grade: number, topic: string }
 * Output: {
 *   generated:  { explanation, mcqs },
 *   review:     { status, feedback },
 *   refined:    { explanation, mcqs } | null   (null if review passed)
 * }
 */

import { runGeneratorAgent } from "./generatorAgent.js";
import { runReviewerAgent }  from "./reviewerAgent.js";

const REFINER_SYSTEM_PROMPT = (grade, topic, feedback) => `
You are an expert educational content creator for school students.
A previous draft for Grade ${grade} on "${topic}" was reviewed and FAILED quality checks.

Reviewer feedback that must be addressed:
${feedback.map((f, i) => `${i + 1}. ${f}`).join("\n")}

Generate an IMPROVED version that fixes every point above.

Rules:
- Use simple vocabulary appropriate for Grade ${grade} students
- Explanation should be 2-3 short paragraphs
- Generate exactly 3 multiple choice questions
- Each MCQ must test a concept covered in the explanation
- Answer must be one of "A", "B", "C", or "D"
- All concepts must be factually correct

You MUST respond with ONLY valid JSON — no markdown fences, no preamble, no trailing text.

Required JSON structure:
{
  "explanation": "string — 2-3 paragraphs separated by \\n\\n",
  "mcqs": [
    {
      "question": "string",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "answer": "A" | "B" | "C" | "D"
    }
  ]
}
`.trim();

async function runRefinerAgent({ grade, topic, feedback }) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1200,
      system: REFINER_SYSTEM_PROMPT(grade, topic, feedback),
      messages: [
        {
          role: "user",
          content: `Improve the Grade ${grade} content on "${topic}" based on the reviewer feedback.`
        }
      ]
    })
  });

  if (!response.ok) throw new Error(`Refiner API error: ${response.status}`);

  const data = await response.json();
  const rawText = data.content.map(b => b.text || "").join("").trim();
  const cleaned = rawText.replace(/```json|```/gi, "").trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("RefinerAgent: Failed to parse response as JSON.");
  }

  return { explanation: parsed.explanation, mcqs: parsed.mcqs };
}

/**
 * Runs the full pipeline and calls onStep(stepName, data) at each stage.
 *
 * @param {{ grade: number, topic: string }} input
 * @param {(step: string, data: any) => void} onStep  — progress callback
 * @returns {Promise<{ generated, review, refined }>}
 */
export async function runPipeline(input, onStep = () => {}) {
  const { grade, topic } = input;

  // Step 1: Generate
  onStep("generator:start", { grade, topic });
  const generated = await runGeneratorAgent({ grade, topic });
  onStep("generator:done", generated);

  // Step 2: Review
  onStep("reviewer:start", { grade, content: generated });
  const review = await runReviewerAgent({ grade, content: generated });
  onStep("reviewer:done", review);

  // Step 3: Refine (only if review failed)
  let refined = null;
  if (review.status === "fail") {
    onStep("refiner:start", { feedback: review.feedback });
    refined = await runRefinerAgent({ grade, topic, feedback: review.feedback });
    onStep("refiner:done", refined);
  }

  return { generated, review, refined };
}
