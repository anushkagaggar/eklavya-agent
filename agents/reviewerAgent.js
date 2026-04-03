/**
 * REVIEWER AGENT
 * Responsibility: Evaluate the Generator Agent's output for quality and appropriateness.
 *
 * Input:  { grade: number, content: { explanation: string, mcqs: Array } }
 * Output: { status: "pass" | "fail", feedback: string[] }
 */

const REVIEWER_SYSTEM_PROMPT = (grade) => `
You are a strict educational content reviewer.
Evaluate the content provided for Grade ${grade} students on the following criteria:

1. AGE APPROPRIATENESS — Is the vocabulary and sentence complexity suitable for Grade ${grade}?
2. CONCEPTUAL CORRECTNESS — Are all facts, definitions, and answers accurate?
3. CLARITY — Is the explanation easy to understand? Are the MCQ options unambiguous?
4. MCQ QUALITY — Does each question test a concept actually introduced in the explanation?

Evaluation guidelines:
- "fail" if ANY of the above criteria is violated
- "pass" only if ALL criteria are fully satisfied
- Feedback must be specific (mention sentence number, question number, or exact phrase)
- Even for "pass", list 2-3 things done well as feedback

You MUST respond with ONLY valid JSON — no markdown, no preamble, no trailing text.

Required JSON structure:
{
  "status": "pass" | "fail",
  "feedback": ["specific point 1", "specific point 2", ...]
}
`.trim();

/**
 * Calls the Anthropic API and returns structured review output.
 * @param {{ grade: number, content: { explanation: string, mcqs: Array } }} input
 * @returns {Promise<{ status: "pass"|"fail", feedback: string[] }>}
 */
export async function runReviewerAgent(input) {
  const { grade, content } = input;

  if (!grade || !content) {
    throw new Error("ReviewerAgent requires 'grade' and 'content' in input.");
  }

  const contentStr = JSON.stringify(content, null, 2);

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 800,
      system: REVIEWER_SYSTEM_PROMPT(grade),
      messages: [
        {
          role: "user",
          content: `Review this Grade ${grade} educational content:\n\n${contentStr}`
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const rawText = data.content.map(b => b.text || "").join("").trim();
  const cleaned = rawText.replace(/```json|```/gi, "").trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("ReviewerAgent: Failed to parse response as JSON.\n" + cleaned);
  }

  if (!["pass", "fail"].includes(parsed.status) || !Array.isArray(parsed.feedback)) {
    throw new Error("ReviewerAgent: Invalid output — status must be 'pass' or 'fail', feedback must be an array.");
  }

  return {
    status: parsed.status,
    feedback: parsed.feedback
  };
}
