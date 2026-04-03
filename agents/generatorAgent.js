/**
 * GENERATOR AGENT
 * Responsibility: Generate draft educational content for a given grade and topic.
 *
 * Input:  { grade: number, topic: string }
 * Output: { explanation: string, mcqs: Array<{ question, options, answer }> }
 *
 * API: Groq  (https://api.groq.com/openai/v1/chat/completions)
 * Model: llama-3.3-70b-versatile
 */

const GROQ_MODEL = "llama-3.3-70b-versatile";

const GENERATOR_SYSTEM_PROMPT = (grade, topic) => `
You are an expert educational content creator for school students.
Generate age-appropriate educational content for Grade ${grade} on the topic: "${topic}".

Rules:
- Use simple vocabulary appropriate for Grade ${grade} students
- Explanation should be 2-3 short paragraphs separated by \\n\\n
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

/**
 * @param {{ grade: number, topic: string }} input
 * @param {string} apiKey  — Groq API key
 * @returns {Promise<{ explanation: string, mcqs: Array }>}
 */
export async function runGeneratorAgent(input, apiKey) {
  const { grade, topic } = input;

  if (!grade || !topic) throw new Error("GeneratorAgent: 'grade' and 'topic' are required.");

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
        { role: "system", content: GENERATOR_SYSTEM_PROMPT(grade, topic) },
        { role: "user",   content: `Generate Grade ${grade} educational content on: "${topic}"` }
      ]
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`GeneratorAgent API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const rawText = data.choices[0].message.content.trim();
  const cleaned = rawText.replace(/```json|```/gi, "").trim();

  let parsed;
  try { parsed = JSON.parse(cleaned); }
  catch { throw new Error("GeneratorAgent: Failed to parse response as JSON.\n" + cleaned); }

  if (!parsed.explanation || !Array.isArray(parsed.mcqs) || parsed.mcqs.length === 0)
    throw new Error("GeneratorAgent: Output missing required fields (explanation or mcqs).");

  return { explanation: parsed.explanation, mcqs: parsed.mcqs };
}