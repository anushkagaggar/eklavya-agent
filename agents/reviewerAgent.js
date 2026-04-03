/**
 * REVIEWER AGENT
 * Responsibility: Evaluate the Generator Agent's output for quality and appropriateness.
 *
 * Input:  { grade: number, content: { explanation: string, mcqs: Array } }
 * Output: { status: "pass" | "fail", feedback: string[] }
 *
 * API: Groq  (https://api.groq.com/openai/v1/chat/completions)
 * Model: llama-3.3-70b-versatile
 */

const GROQ_MODEL = "llama-3.3-70b-versatile";

const REVIEWER_SYSTEM_PROMPT = (grade) => `
You are a strict educational content reviewer.
Evaluate the content provided for Grade ${grade} students on these criteria:

1. AGE APPROPRIATENESS — Is vocabulary and sentence complexity right for Grade ${grade}?
2. CONCEPTUAL CORRECTNESS — Are all facts, definitions, and MCQ answers accurate?
3. CLARITY — Is the explanation easy to understand? Are MCQ options unambiguous?
4. MCQ QUALITY — Does each question test a concept actually introduced in the explanation?

- Return "fail" if ANY criterion is violated
- Return "pass" only if ALL criteria are fully satisfied
- Feedback must be specific (mention Q number, sentence number, or exact phrase)
- Even on "pass", list 2-3 things done well as feedback

You MUST respond with ONLY valid JSON — no markdown, no preamble, no trailing text.

Required JSON structure:
{ "status": "pass" | "fail", "feedback": ["specific point 1", "specific point 2", ...] }
`.trim();

/**
 * @param {{ grade: number, content: { explanation: string, mcqs: Array } }} input
 * @param {string} apiKey  — Groq API key
 * @returns {Promise<{ status: "pass"|"fail", feedback: string[] }>}
 */
export async function runReviewerAgent(input, apiKey) {
  const { grade, content } = input;

  if (!grade || !content) throw new Error("ReviewerAgent: 'grade' and 'content' are required.");

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0.3,
      max_tokens: 800,
      messages: [
        { role: "system", content: REVIEWER_SYSTEM_PROMPT(grade) },
        { role: "user",   content: `Review this Grade ${grade} educational content:\n\n${JSON.stringify(content, null, 2)}` }
      ]
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`ReviewerAgent API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const rawText = data.choices[0].message.content.trim();
  const cleaned = rawText.replace(/```json|```/gi, "").trim();

  let parsed;
  try { parsed = JSON.parse(cleaned); }
  catch { throw new Error("ReviewerAgent: Failed to parse response as JSON.\n" + cleaned); }

  if (!["pass","fail"].includes(parsed.status) || !Array.isArray(parsed.feedback))
    throw new Error("ReviewerAgent: Invalid output — status must be 'pass'/'fail', feedback must be array.");

  return { status: parsed.status, feedback: parsed.feedback };
}