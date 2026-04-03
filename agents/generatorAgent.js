/**
 * GENERATOR AGENT
 * Responsibility: Generate draft educational content for a given grade and topic.
 *
 * Input:  { grade: number, topic: string }
 * Output: { explanation: string, mcqs: Array<{ question, options, answer }> }
 */

const GENERATOR_SYSTEM_PROMPT = (grade, topic) => `
You are an expert educational content creator for school students.
Generate age-appropriate educational content for Grade ${grade} on the topic: "${topic}".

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

/**
 * Calls the Anthropic API and returns structured generator output.
 * @param {{ grade: number, topic: string }} input
 * @returns {Promise<{ explanation: string, mcqs: Array }>}
 */
export async function runGeneratorAgent(input) {
  const { grade, topic } = input;

  if (!grade || !topic) {
    throw new Error("GeneratorAgent requires both 'grade' and 'topic' in input.");
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1200,
      system: GENERATOR_SYSTEM_PROMPT(grade, topic),
      messages: [
        {
          role: "user",
          content: `Generate Grade ${grade} educational content on the topic: "${topic}"`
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
    throw new Error("GeneratorAgent: Failed to parse response as JSON.\n" + cleaned);
  }

  // Validate output structure
  if (!parsed.explanation || !Array.isArray(parsed.mcqs) || parsed.mcqs.length === 0) {
    throw new Error("GeneratorAgent: Output missing required fields (explanation or mcqs).");
  }

  return {
    explanation: parsed.explanation,
    mcqs: parsed.mcqs
  };
}
