# Eklavya — AI Agent Pipeline

Educational content generation system powered by two AI agents.

---

## Project Structure

```
eklavya-agent/
├── agents/
│   ├── generatorAgent.js   # Agent 1 — generates explanation + MCQs
│   ├── reviewerAgent.js    # Agent 2 — evaluates content quality
│   └── pipeline.js         # Orchestrator — Generator → Reviewer → Refiner
│
├── src/
│   ├── App.jsx             # Root component
│   ├── main.jsx            # React entry point
│   ├── styles/
│   │   └── app.css         # Global styles
│   └── components/
│       ├── PipelineUI.jsx  # Main UI — drives the full pipeline
│       ├── StepCard.jsx    # Step wrapper with status + I/O display
│       ├── ContentBlock.jsx # Renders Generator/Refiner output
│       └── ReviewBlock.jsx  # Renders Reviewer output
│
├── public/
│   └── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Setup & Run

```bash
npm install
npm run dev
```

Open http://localhost:5173

---

## Agent Specifications

### 1. Generator Agent (`agents/generatorAgent.js`)

**Responsibility:** Generate draft educational content for a given grade and topic.

**Input:**
```json
{
  "grade": 4,
  "topic": "Types of angles"
}
```

**Output:**
```json
{
  "explanation": "An angle is formed when two rays...\n\nThere are different types of angles...",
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

### 2. Reviewer Agent (`agents/reviewerAgent.js`)

**Responsibility:** Evaluate the Generator's output for quality.

**Input:**
```json
{
  "grade": 4,
  "content": { ...generator output... }
}
```

**Output:**
```json
{
  "status": "pass | fail",
  "feedback": [
    "Explanation uses age-appropriate vocabulary for Grade 4",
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

### 3. Refinement (inline in `agents/pipeline.js`)

**Triggered when:** Reviewer returns `status: "fail"`  
**Max passes:** 1  
**Logic:** Re-runs the generator with reviewer feedback embedded in the system prompt.

---

## Pipeline Flow

```
User Input (grade, topic)
        │
        ▼
  Generator Agent
  → explanation + mcqs[]
        │
        ▼
  Reviewer Agent
  → status + feedback[]
        │
   ┌────┴────┐
 pass      fail
   │          │
   ▼          ▼
  Done    Refiner (1 pass)
          → improved explanation + mcqs[]
```

---

## UI Requirements (per assessment)

- [x] Trigger the agent pipeline from UI controls (grade selector + topic input)
- [x] Display Generator output (explanation + MCQs with correct answers highlighted)
- [x] Display Reviewer feedback (pass/fail badge + individual feedback points)
- [x] Display Refined output only when refinement is triggered
- [x] Agent flow made visually obvious via numbered step cards and pipeline arrows
- [x] Structured I/O labels shown on each step card

---

## Tech Stack

| Layer     | Choice          |
|-----------|-----------------|
| Framework | React 18 + Vite |
| AI calls  | Anthropic API (`claude-sonnet-4-20250514`) |
| Styling   | Plain CSS (no UI library) |
| Agents    | Vanilla JS modules (no agent framework) |
