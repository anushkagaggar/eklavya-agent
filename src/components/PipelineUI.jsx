import { useState } from "react";
import { runPipeline } from "../../agents/pipeline.js";
import StepCard from "./StepCard";
import ContentBlock from "./ContentBlock";
import ReviewBlock from "./ReviewBlock";

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8];
const SAMPLE_TOPICS = [
  "Types of angles", "Water cycle", "Photosynthesis",
  "Fractions", "Newton's laws of motion", "Parts of a plant"
];

const STATUS = { idle: "idle", loading: "loading", done: "done", fail: "fail", skip: "skip" };

const initialSteps = () => ({
  generator: { status: STATUS.idle, data: null, error: null },
  reviewer:  { status: STATUS.idle, data: null, error: null },
  refiner:   { status: STATUS.idle, data: null, error: null, visible: false }
});

export default function PipelineUI() {
  const [grade, setGrade]   = useState(4);
  const [topic, setTopic]   = useState("Types of angles");
  const [steps, setSteps]   = useState(initialSteps());
  const [running, setRunning] = useState(false);

  const patchStep = (name, patch) =>
    setSteps(prev => ({ ...prev, [name]: { ...prev[name], ...patch } }));

  const handleRun = async () => {
    if (!topic.trim()) return;
    setRunning(true);
    setSteps(initialSteps());

    try {
      await runPipeline({ grade, topic }, (step, data) => {
        switch (step) {
          case "generator:start":
            patchStep("generator", { status: STATUS.loading });
            break;
          case "generator:done":
            patchStep("generator", { status: STATUS.done, data });
            break;
          case "reviewer:start":
            patchStep("reviewer", { status: STATUS.loading });
            break;
          case "reviewer:done":
            patchStep("reviewer", {
              status: data.status === "pass" ? STATUS.done : STATUS.fail,
              data
            });
            if (data.status === "fail") {
              patchStep("refiner", { visible: true });
            }
            break;
          case "refiner:start":
            patchStep("refiner", { status: STATUS.loading, visible: true });
            break;
          case "refiner:done":
            patchStep("refiner", { status: STATUS.done, data, visible: true });
            break;
        }
      });
    } catch (err) {
      console.error("Pipeline error:", err);
    }

    setRunning(false);
  };

  const { generator, reviewer, refiner } = steps;
  const showRefiner = refiner.visible;

  return (
    <div className="pipeline-wrapper">
      {/* ── Input Panel ── */}
      <div className="input-panel">
        <div className="input-group">
          <label>Grade</label>
          <select value={grade} onChange={e => setGrade(Number(e.target.value))} disabled={running}>
            {GRADES.map(g => <option key={g} value={g}>Grade {g}</option>)}
          </select>
        </div>

        <div className="input-group topic-group">
          <label>Topic</label>
          <input
            type="text"
            value={topic}
            onChange={e => setTopic(e.target.value)}
            placeholder="Enter topic..."
            disabled={running}
            onKeyDown={e => e.key === "Enter" && !running && handleRun()}
          />
          <div className="suggestions">
            {SAMPLE_TOPICS.map(t => (
              <button key={t} className="chip" onClick={() => setTopic(t)} disabled={running}>
                {t}
              </button>
            ))}
          </div>
        </div>

        <button className="run-btn" onClick={handleRun} disabled={running || !topic.trim()}>
          {running ? <><span className="spinner" /> Running…</> : "▶ Run Pipeline"}
        </button>
      </div>

      {/* ── Pipeline Steps ── */}
      <div className="pipeline-flow">

        {/* Step 1: Generator */}
        <StepCard
          number={1}
          title="Generator Agent"
          description="Produces explanation + 3 MCQs"
          status={generator.status}
          colorClass="green"
          input={{ grade: `Grade ${grade}`, topic }}
          outputLabel="explanation + mcqs[]"
        >
          {generator.status === STATUS.loading && (
            <div className="step-loading">Generating content for Grade {grade}…</div>
          )}
          {generator.data && <ContentBlock content={generator.data} />}
        </StepCard>

        <div className="pipeline-arrow">
          <div className="arrow-line" />
          <span className="arrow-label">structured JSON output</span>
          <div className="arrow-head">▼</div>
        </div>

        {/* Step 2: Reviewer */}
        <StepCard
          number={2}
          title="Reviewer Agent"
          description="Checks age-fit, correctness, clarity"
          status={reviewer.status}
          colorClass="blue"
          input="content JSON from Generator"
          outputLabel="status + feedback[]"
        >
          {reviewer.status === STATUS.loading && (
            <div className="step-loading">Evaluating content…</div>
          )}
          {reviewer.data && <ReviewBlock review={reviewer.data} />}
        </StepCard>

        {/* Step 3: Refiner (conditional) */}
        {showRefiner && (
          <>
            <div className="pipeline-arrow fail-arrow">
              <div className="arrow-line" />
              <span className="arrow-label fail-label">review failed → refine with feedback</span>
              <div className="arrow-head">▼</div>
            </div>

            <StepCard
              number={3}
              title="Refinement Pass"
              description="Re-generates using reviewer feedback (max 1 pass)"
              status={refiner.status}
              colorClass="amber"
              input="original content + feedback[]"
              outputLabel="improved explanation + mcqs[]"
            >
              {refiner.status === STATUS.loading && (
                <div className="step-loading">Refining based on reviewer feedback…</div>
              )}
              {refiner.data && <ContentBlock content={refiner.data} refined />}
            </StepCard>
          </>
        )}

        {/* Pass — no refiner needed */}
        {reviewer.data?.status === "pass" && (
          <div className="pass-banner">
            Content passed all review criteria — no refinement needed.
          </div>
        )}
      </div>
    </div>
  );
}
