# Eklavya — AI Agent Pipeline

Educational content generation system powered by two AI agents.

**API:** Groq (free) · **Model:** LLaMA 3.3 70B Versatile
**Get a free API key:** https://console.groq.com

---

## How to Run

1. Download `eklavya-agent-pipeline.html`
2. Double-click it — opens in any browser
3. Paste your Groq API key (`gsk_...`)
4. Select grade, enter topic, click **▶ Run Pipeline**

No npm. No server. No install. Just open the file.

---

## Project Structure

```
eklavya-agent/
├── eklavya-agent-pipeline.html   ← Main app (open this)
├── agents/
│   ├── generatorAgent.js         ← Agent 1: generates content
│   ├── reviewerAgent.js          ← Agent 2: reviews content
│   └── pipeline.js               ← Orchestrator (Generator → Reviewer → Refiner)
└── README.md
```

> The agent JS files in `/agents/` mirror the logic inside the HTML exactly.
> They are the standalone ES module versions for reference or future backend use.

---

## Agent Specifications

### 1. Generator Agent

**Responsibility:** Generate draft educational content for a given grade and topic.

**Input:**
```json
{ "grade": 4, "topic": "Types of angles" }
```

**Output:**
```json
{
  "explanation": "An angle is formed when two rays meet...\n\nThere are different types...",
  "mcqs": [
    {
      "question": "What is an acute angle?",
      "options": ["A) Less than 90°", "B) Exactly 90°", "C) More than 90°", "D) Exactly 180°"],
      "answer": "A"
    }
  ]
}
```

---

### 2. Reviewer Agent

**Responsibility:** Evaluate the Generator's output for quality.

**Input:**
```json
{ "grade": 4, "content": { ...generator output... } }
```

**Output:**
```json
{
  "status": "pass | fail",
  "feedback": [
    "Vocabulary is well-suited for Grade 4",
    "Question 2 tests a concept not introduced in the explanation"
  ]
}
```

**Evaluation criteria:**
- Age appropriateness (vocabulary, sentence complexity)
- Conceptual correctness (accurate facts and MCQ answers)
- Clarity (unambiguous options, readable explanation)
- MCQ quality (tests only concepts from the explanation)

---

### 3. Refinement Pass (inline in pipeline.js)

- **Triggered when:** Reviewer returns `status: "fail"`
- **Max passes:** 1
- **Logic:** Re-runs the generator with reviewer feedback embedded in the system prompt

---

## Pipeline Flow

```
User Input (grade, topic)
        │
        ▼
  Generator Agent          → explanation + mcqs[]
  [Groq / LLaMA 3.3 70B]
        │
        ▼
  Reviewer Agent           → status + feedback[]
  [Groq / LLaMA 3.3 70B]
        │
   ┌────┴────┐
 pass      fail
   │          │
   ▼          ▼
  Done    Refiner (1 pass) → improved explanation + mcqs[]
```

---

## UI Requirements (per assessment)

- [x] Trigger the agent pipeline from grade selector + topic input
- [x] Display Generator output — explanation + MCQs with correct answers highlighted
- [x] Display Reviewer feedback — pass/fail badge + individual feedback points
- [x] Display Refined output only when refinement is triggered (fail case)
- [x] Agent flow made visually obvious — numbered step cards, arrows, status dots
- [x] Structured I/O labels shown on each step card

---

## Tech Stack

| Layer      | Choice                                |
|------------|---------------------------------------|
| UI         | Vanilla HTML + CSS + JS (no framework)|
| AI Agents  | Vanilla JS functions (no framework)   |
| API        | Groq (`llama-3.3-70b-versatile`)      |
| Hosting    | None needed — open HTML directly      |