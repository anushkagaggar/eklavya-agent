import { useState } from "react";
import PipelineUI from "./components/PipelineUI";
import "./styles/app.css";

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <div className="brand-icon">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 3L4 7v5c0 5.25 3.4 10.15 8 11.35C16.6 22.15 20 17.25 20 12V7l-8-4z"
                fill="currentColor" opacity="0.15"/>
              <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <span className="brand-name">eklavya</span>
            <span className="brand-tag">making learning accessible</span>
          </div>
        </div>
        <div className="header-right">
          <span className="badge-system">AI Agent Pipeline</span>
        </div>
      </header>

      <main className="app-main">
        <div className="page-title-block">
          <h1>Educational Content Generator</h1>
          <p>Two-agent system: Generator → Reviewer → Refiner (triggered automatically on fail)</p>
        </div>
        <PipelineUI />
      </main>
    </div>
  );
}
