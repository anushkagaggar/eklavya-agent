/**
 * StepCard
 * Wraps each agent step with:
 *   - Step number + color
 *   - Title, description
 *   - Structured I/O labels
 *   - Status dot (idle / loading / done / fail)
 *   - Children = agent output display
 */

const STATUS_LABELS = {
  idle:    { label: "Waiting",    cls: "dot-idle"    },
  loading: { label: "Running…",  cls: "dot-loading"  },
  done:    { label: "Done",       cls: "dot-done"    },
  fail:    { label: "Failed",     cls: "dot-fail"    },
  skip:    { label: "Skipped",    cls: "dot-skip"    }
};

export default function StepCard({
  number, title, description, status,
  colorClass, input, outputLabel, children
}) {
  const { label, cls } = STATUS_LABELS[status] || STATUS_LABELS.idle;

  return (
    <div className={`step-card step-${colorClass} ${status !== "idle" ? "step-active" : ""}`}>
      <div className="step-header">
        <div className={`step-num num-${colorClass}`}>{number}</div>
        <div className="step-meta">
          <span className="step-title">{title}</span>
          <span className="step-desc">{description}</span>
        </div>
        <div className="step-status">
          <div className={`status-dot ${cls}`} />
          <span className="status-label">{label}</span>
        </div>
      </div>

      {/* I/O spec */}
      <div className="step-io">
        <div className="io-row">
          <span className="io-key">input</span>
          <span className="io-val">
            {typeof input === "object"
              ? Object.entries(input).map(([k, v]) => (
                  <span key={k} className="io-tag"><b>{k}:</b> {v}</span>
                ))
              : <span className="io-tag">{input}</span>
            }
          </span>
        </div>
        <div className="io-row">
          <span className="io-key">output</span>
          <span className="io-val"><span className="io-tag">{outputLabel}</span></span>
        </div>
      </div>

      {/* Agent output */}
      <div className="step-body">
        {status === "idle"
          ? <p className="placeholder-text">Waiting to run…</p>
          : children
        }
      </div>
    </div>
  );
}
