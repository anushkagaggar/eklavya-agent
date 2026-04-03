/**
 * ContentBlock
 * Renders the structured output from Generator or Refiner Agent:
 *   - explanation (paragraphs)
 *   - mcqs[] with options and highlighted correct answer
 */

const OPTION_KEYS = ["A", "B", "C", "D"];

export default function ContentBlock({ content, refined = false }) {
  if (!content) return null;
  const { explanation, mcqs } = content;

  return (
    <div className={`content-block ${refined ? "content-refined" : ""}`}>
      {refined && <div className="refined-badge">Refined output</div>}

      {/* Explanation */}
      <div className="explanation-section">
        <div className="section-label">Explanation</div>
        {(explanation || "").split("\n\n").map((para, i) => (
          <p key={i} className="explanation-para">{para}</p>
        ))}
      </div>

      {/* MCQs */}
      {Array.isArray(mcqs) && mcqs.length > 0 && (
        <div className="mcq-section">
          <div className="section-label">Multiple Choice Questions</div>
          {mcqs.map((q, qi) => (
            <div key={qi} className="mcq-card">
              <div className="mcq-question">Q{qi + 1}. {q.question}</div>
              <div className="mcq-options">
                {(q.options || []).map((opt, oi) => {
                  const key = OPTION_KEYS[oi];
                  const isCorrect = key === q.answer;
                  return (
                    <div key={oi} className={`mcq-option ${isCorrect ? "option-correct" : ""}`}>
                      <span className={`option-key ${isCorrect ? "key-correct" : ""}`}>{key}</span>
                      <span className="option-text">{opt.replace(/^[A-D]\)\s*/, "")}</span>
                      {isCorrect && <span className="correct-tick">✓</span>}
                    </div>
                  );
                })}
              </div>
              <div className="mcq-answer">Answer: {q.answer}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
