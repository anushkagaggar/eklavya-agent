/**
 * ReviewBlock
 * Renders the structured output from Reviewer Agent:
 *   - status badge (pass / fail)
 *   - feedback[] as individual points
 */

export default function ReviewBlock({ review }) {
  if (!review) return null;
  const { status, feedback } = review;
  const isPass = status === "pass";

  return (
    <div className="review-block">
      <div className="review-status-row">
        <div className={`review-badge ${isPass ? "badge-pass" : "badge-fail"}`}>
          {isPass ? "✓ Pass" : "✗ Fail"}
        </div>
        <span className="review-status-text">
          {isPass
            ? "Content passed all evaluation criteria."
            : "Content did not meet one or more criteria — refinement triggered."}
        </span>
      </div>

      <div className="feedback-list">
        <div className="section-label">Feedback</div>
        {(feedback || []).map((point, i) => (
          <div key={i} className={`feedback-item ${isPass ? "feedback-positive" : "feedback-negative"}`}>
            <span className="feedback-icon">{isPass ? "✓" : "!"}</span>
            <span>{point}</span>
          </div>
        ))}
      </div>

      {/* Evaluation criteria legend */}
      <div className="criteria-row">
        <div className="section-label" style={{ marginBottom: 6 }}>Criteria checked</div>
        <div className="criteria-tags">
          <span className="criteria-tag">Age appropriateness</span>
          <span className="criteria-tag">Conceptual correctness</span>
          <span className="criteria-tag">Clarity</span>
          <span className="criteria-tag">MCQ quality</span>
        </div>
      </div>
    </div>
  );
}
