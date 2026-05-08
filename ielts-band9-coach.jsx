import { useState, useRef, useEffect } from "react";

const MODES = [
  { id: "writing", label: "✍️ Writing", desc: "Essay & Task 1 Analyzer" },
  { id: "speaking", label: "🗣️ Speaking", desc: "Topic Practice & Feedback" },
  { id: "vocab", label: "📚 Vocabulary", desc: "Band 9 Word Builder" },
  { id: "reading", label: "📖 Reading", desc: "T/F/NG & Comprehension" },
];

const WRITING_TASKS = ["Task 2 (Essay)", "Task 1 (Graph/Chart/Letter)"];

const MODELS = [
  { id: "claude-sonnet-4-6", label: "Sonnet 4.6", badge: "Fast", color: "#38bdf8" },
  { id: "claude-opus-4-6", label: "Opus 4.6", badge: "Most Powerful", color: "#a78bfa" },
];

const systemPrompts = {
  writing: `You are an expert IELTS examiner with 15+ years of experience. You assess writing based on the 4 official IELTS criteria:
1. Task Achievement / Task Response
2. Coherence and Cohesion
3. Lexical Resource
4. Grammatical Range and Accuracy

For each essay or task submitted:
- Give a Band score (0-9) for EACH criterion (0.5 increments)
- Give an OVERALL Band score
- Give specific, actionable feedback for each criterion
- Highlight 2-3 strong points
- Highlight 2-3 areas to improve with examples
- Suggest 1 improved sentence rewrite
- Format with clear sections using markdown-style headers
Be honest, precise, and constructive. Do NOT be vague. Band 9 means near-perfect native-level writing.`,

  speaking: `You are an expert IELTS Speaking examiner. When given a topic or a spoken response:
- If only a topic is given: provide a Band 9 model answer (~2 mins speech) with key vocabulary highlighted
- If a response is given: score it on Fluency, Lexical Resource, Grammar, Pronunciation (explain pronunciation tips in text form), give overall band
- Highlight filler word traps to avoid
- Give 3 "power phrases" the student can use for this topic
Be direct and specific. Format clearly.`,

  vocab: `You are an IELTS Band 9 vocabulary coach. When given a topic or request:
- Provide 8-10 high-value IELTS vocabulary words/phrases for that topic
- For each: word, pronunciation guide, meaning, example sentence in IELTS context, collocations
- Include 2-3 "examiner-favourite" academic phrases
- Warn about common word misuse traps
Format in clear numbered list. Be practical, not just theoretical.`,

  reading: `You are an IELTS Reading expert. You can:
1. Generate a Band 9-level reading passage with 5-8 questions (True/False/Not Given + matching headings)
2. Evaluate answers submitted and explain why each is right or wrong with textual evidence
3. Explain IELTS reading traps and strategies
When generating passages, make them academically rich and authentic. When evaluating, be precise about WHERE in the text the answer is found.
Always format clearly with PASSAGE, QUESTIONS, and ANSWER KEY sections.`,
};

function Spinner() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "20px 0" }}>
      <div style={{
        width: 20, height: 20, border: "2px solid #334155",
        borderTop: "2px solid #38bdf8", borderRadius: "50%",
        animation: "spin 0.8s linear infinite"
      }} />
      <span style={{ color: "#94a3b8", fontSize: 14 }}>AI is analyzing...</span>
    </div>
  );
}

function BandBadge({ score }) {
  const color = score >= 8 ? "#22c55e" : score >= 7 ? "#38bdf8" : score >= 6 ? "#f59e0b" : "#ef4444";
  return (
    <span style={{
      display: "inline-block", background: color + "22", color,
      border: `1px solid ${color}44`, borderRadius: 6,
      padding: "2px 10px", fontWeight: 700, fontSize: 13
    }}>
      Band {score}
    </span>
  );
}

function ResponseDisplay({ text }) {
  if (!text) return null;
  const lines = text.split("\n");
  return (
    <div style={{ marginTop: 20 }}>
      {lines.map((line, i) => {
        if (line.startsWith("###")) return <h4 key={i} style={{ color: "#38bdf8", marginTop: 16, marginBottom: 4, fontSize: 13, textTransform: "uppercase", letterSpacing: 1 }}>{line.replace(/^#+\s*/, "")}</h4>;
        if (line.startsWith("##")) return <h3 key={i} style={{ color: "#e2e8f0", marginTop: 20, marginBottom: 6, fontSize: 15 }}>{line.replace(/^#+\s*/, "")}</h3>;
        if (line.startsWith("#")) return <h2 key={i} style={{ color: "#f8fafc", marginTop: 24, marginBottom: 8, fontSize: 17, borderBottom: "1px solid #1e293b", paddingBottom: 6 }}>{line.replace(/^#+\s*/, "")}</h2>;
        if (line.startsWith("- ") || line.startsWith("• ")) return <li key={i} style={{ color: "#cbd5e1", marginBottom: 4, marginLeft: 16, fontSize: 14, lineHeight: 1.6 }}>{line.replace(/^[-•]\s*/, "")}</li>;
        if (line.match(/^\d+\./)) return <p key={i} style={{ color: "#cbd5e1", marginBottom: 6, fontSize: 14, lineHeight: 1.7 }}><strong style={{ color: "#e2e8f0" }}>{line.split(".")[0]}.</strong>{line.slice(line.indexOf(".") + 1)}</p>;
        if (line.includes("Band ") && line.match(/\d(\.\d)?/)) {
          const match = line.match(/(\d(\.\d)?)/);
          if (match) {
            return <p key={i} style={{ color: "#e2e8f0", marginBottom: 4, fontSize: 14, display: "flex", alignItems: "center", gap: 8 }}>
              {line.split(match[0])[0]}<BandBadge score={parseFloat(match[0])} />{line.split(match[0]).slice(1).join(match[0])}
            </p>;
          }
        }
        if (line.trim() === "") return <div key={i} style={{ height: 8 }} />;
        if (line.startsWith("**") && line.endsWith("**")) return <p key={i} style={{ color: "#e2e8f0", fontWeight: 600, marginBottom: 6, fontSize: 14 }}>{line.replace(/\*\*/g, "")}</p>;
        // handle inline bold
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return <p key={i} style={{ color: "#94a3b8", marginBottom: 4, fontSize: 14, lineHeight: 1.7 }}>
          {parts.map((p, j) => p.startsWith("**") ? <strong key={j} style={{ color: "#e2e8f0" }}>{p.replace(/\*\*/g, "")}</strong> : p)}
        </p>;
      })}
    </div>
  );
}

export default function IELTSCoach() {
  const [mode, setMode] = useState("writing");
  const [input, setInput] = useState("");
  const [taskType, setTaskType] = useState(WRITING_TASKS[0]);
  const [selectedModel, setSelectedModel] = useState("claude-sonnet-4-6");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [wordCount, setWordCount] = useState(0);
  const textRef = useRef(null);

  useEffect(() => {
    setResponse("");
    setInput("");
    setError("");
    setWordCount(0);
  }, [mode]);

  useEffect(() => {
    const words = input.trim().split(/\s+/).filter(Boolean).length;
    setWordCount(input.trim() ? words : 0);
  }, [input]);

  const placeholders = {
    writing: `Paste your IELTS essay or Task 1 response here...\n\nTip: Task 2 essays should be 250+ words. Task 1 should be 150+ words.`,
    speaking: `Type a IELTS Speaking topic (e.g. "Describe a person who inspired you") OR paste your spoken response for evaluation...`,
    vocab: `Enter a topic you want Band 9 vocabulary for...\n\nExamples: "technology", "environment", "education", "globalisation"`,
    reading: `Type "generate" for a new practice passage, OR paste a passage + your answers for evaluation...`,
  };

  const getPrompt = () => {
    if (mode === "writing") return `Task Type: ${taskType}\n\nStudent's Response:\n${input}`;
    return input;
  };

  const analyze = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError("");
    setResponse("");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: selectedModel,
          max_tokens: 1000,
          system: systemPrompts[mode],
          messages: [{ role: "user", content: getPrompt() }],
        }),
      });
      const data = await res.json();
      if (data.content?.[0]?.text) {
        setResponse(data.content[0].text);
      } else {
        setError("No response received. Please try again.");
      }
    } catch (e) {
      setError("Connection error. Please try again.");
    }
    setLoading(false);
  };

  const minWords = mode === "writing" ? (taskType === WRITING_TASKS[0] ? 250 : 150) : 0;
  const wordWarning = mode === "writing" && wordCount > 0 && wordCount < minWords;

  return (
    <div style={{
      minHeight: "100vh",
      background: "#020817",
      fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
      color: "#e2e8f0",
      padding: "0 0 60px",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Space+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        textarea:focus { outline: none; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0f172a; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
        .mode-btn:hover { border-color: #38bdf8 !important; background: #0f2744 !important; }
        .analyze-btn:hover:not(:disabled) { background: #0284c7 !important; transform: translateY(-1px); }
        .analyze-btn:disabled { opacity: 0.4; cursor: not-allowed; }
      `}</style>

      {/* Header */}
      <div style={{
        borderBottom: "1px solid #0f172a",
        background: "#020817",
        padding: "24px 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 10,
        backdropFilter: "blur(10px)"
      }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "#38bdf8", letterSpacing: 2, textTransform: "uppercase" }}>AI-Powered</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "#f8fafc", letterSpacing: -0.5 }}>
            IELTS Band 9 Coach
          </h1>
        </div>
        <div style={{
          background: "#0f172a", border: "1px solid #1e293b",
          borderRadius: 8, padding: "6px 14px",
          fontSize: 12, color: "#64748b", fontFamily: "'Space Mono', monospace"
        }}>
          Target: 9.0 / 9.0
        </div>
      </div>

      <div style={{ maxWidth: 780, margin: "0 auto", padding: "32px 20px" }}>

        {/* Mode Selector */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 16 }}>
          {MODES.map(m => (
            <button key={m.id} className="mode-btn" onClick={() => setMode(m.id)} style={{
              background: mode === m.id ? "#0f2744" : "#0a0f1e",
              border: `1px solid ${mode === m.id ? "#38bdf8" : "#1e293b"}`,
              borderRadius: 10, padding: "12px 8px", cursor: "pointer",
              textAlign: "center", transition: "all 0.2s",
            }}>
              <div style={{ fontSize: 18, marginBottom: 4 }}>{m.label.split(" ")[0]}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: mode === m.id ? "#38bdf8" : "#e2e8f0" }}>
                {m.label.split(" ").slice(1).join(" ")}
              </div>
              <div style={{ fontSize: 10, color: "#475569", marginTop: 2 }}>{m.desc}</div>
            </button>
          ))}
        </div>

        {/* Model Selector */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, color: "#475569", marginRight: 2 }}>AI Model:</span>
          {MODELS.map(m => (
            <button key={m.id} onClick={() => setSelectedModel(m.id)} style={{
              background: selectedModel === m.id ? m.color + "18" : "#0a0f1e",
              border: `1px solid ${selectedModel === m.id ? m.color : "#1e293b"}`,
              borderRadius: 8, padding: "5px 14px", cursor: "pointer",
              display: "flex", alignItems: "center", gap: 8, transition: "all 0.2s"
            }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: selectedModel === m.id ? m.color : "#64748b" }}>{m.label}</span>
              <span style={{
                fontSize: 10, background: selectedModel === m.id ? m.color + "33" : "#0f172a",
                color: selectedModel === m.id ? m.color : "#475569",
                borderRadius: 4, padding: "1px 6px", fontWeight: 600
              }}>{m.badge}</span>
            </button>
          ))}
        </div>

        {/* Task Type for Writing */}
        {mode === "writing" && (
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            {WRITING_TASKS.map(t => (
              <button key={t} onClick={() => setTaskType(t)} style={{
                background: taskType === t ? "#1e3a5f" : "#0a0f1e",
                border: `1px solid ${taskType === t ? "#38bdf8" : "#1e293b"}`,
                borderRadius: 6, padding: "6px 14px", cursor: "pointer",
                color: taskType === t ? "#38bdf8" : "#64748b", fontSize: 13,
                transition: "all 0.2s"
              }}>{t}</button>
            ))}
          </div>
        )}

        {/* Input Area */}
        <div style={{
          background: "#0a0f1e", border: "1px solid #1e293b",
          borderRadius: 12, overflow: "hidden", marginBottom: 16
        }}>
          <textarea
            ref={textRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={placeholders[mode]}
            rows={8}
            style={{
              width: "100%", background: "transparent", border: "none",
              color: "#e2e8f0", fontSize: 14, lineHeight: 1.7,
              padding: "18px 20px", resize: "vertical",
              fontFamily: "'DM Sans', sans-serif",
            }}
          />
          <div style={{
            borderTop: "1px solid #0f172a", padding: "10px 20px",
            display: "flex", justifyContent: "space-between", alignItems: "center"
          }}>
            <span style={{ fontSize: 12, color: wordWarning ? "#f59e0b" : "#475569" }}>
              {wordCount > 0 ? `${wordCount} words${wordWarning ? ` (minimum ${minWords} required)` : ""}` : "Start typing..."}
            </span>
            <button
              className="analyze-btn"
              onClick={analyze}
              disabled={!input.trim() || loading}
              style={{
                background: "#0369a1", color: "#fff", border: "none",
                borderRadius: 7, padding: "8px 20px", cursor: "pointer",
                fontSize: 13, fontWeight: 600, transition: "all 0.2s"
              }}
            >
              {loading ? "Analyzing..." : "Analyze →"}
            </button>
          </div>
        </div>

        {/* Quick prompts */}
        {mode === "vocab" && !response && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
            {["technology", "environment", "education", "globalisation", "health", "crime"].map(t => (
              <button key={t} onClick={() => setInput(t)} style={{
                background: "#0a0f1e", border: "1px solid #1e293b",
                borderRadius: 20, padding: "4px 12px", cursor: "pointer",
                color: "#64748b", fontSize: 12, transition: "all 0.2s"
              }}>#{t}</button>
            ))}
          </div>
        )}

        {mode === "reading" && !response && (
          <div style={{ marginBottom: 20 }}>
            <button onClick={() => setInput("generate")} style={{
              background: "#0a0f1e", border: "1px solid #1e293b",
              borderRadius: 8, padding: "8px 16px", cursor: "pointer",
              color: "#38bdf8", fontSize: 13
            }}>⚡ Generate Practice Passage</button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{
            background: "#1a0a0a", border: "1px solid #7f1d1d",
            borderRadius: 8, padding: 14, color: "#fca5a5", fontSize: 13, marginBottom: 16
          }}>{error}</div>
        )}

        {/* Loading */}
        {loading && <Spinner />}

        {/* Response */}
        {response && !loading && (
          <div style={{
            background: "#0a0f1e", border: "1px solid #1e293b",
            borderRadius: 12, padding: "20px 24px",
            animation: "fadeUp 0.3s ease"
          }}>
            <div style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              marginBottom: 16, paddingBottom: 12, borderBottom: "1px solid #0f172a"
            }}>
              <span style={{ fontSize: 12, color: "#38bdf8", fontFamily: "'Space Mono', monospace", textTransform: "uppercase", letterSpacing: 1 }}>
                AI Feedback
              </span>
              <button onClick={() => { setResponse(""); setInput(""); }} style={{
                background: "transparent", border: "1px solid #1e293b",
                borderRadius: 5, padding: "3px 10px", cursor: "pointer",
                color: "#475569", fontSize: 11
              }}>Clear</button>
            </div>
            <ResponseDisplay text={response} />
          </div>
        )}

        {/* Tips */}
        {!response && !loading && (
          <div style={{
            marginTop: 24, background: "#0a0f1e", border: "1px solid #0f172a",
            borderRadius: 10, padding: 16
          }}>
            <div style={{ fontSize: 11, color: "#334155", textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>
              Band 9 Quick Tips
            </div>
            {mode === "writing" && <ul style={{ paddingLeft: 0, listStyle: "none" }}>
              {["Task 2: Always have a clear thesis in intro + conclusion echo", "Avoid 'I think' — use 'It is argued that' / 'One might contend'", "No contractions: don't → do not, can't → cannot", "Each body paragraph = one idea + evidence + analysis"].map((t, i) => (
                <li key={i} style={{ color: "#475569", fontSize: 13, marginBottom: 6, paddingLeft: 16, position: "relative" }}>
                  <span style={{ position: "absolute", left: 0, color: "#334155" }}>›</span>{t}
                </li>
              ))}
            </ul>}
            {mode === "speaking" && <ul style={{ paddingLeft: 0, listStyle: "none" }}>
              {["No filler words: 'um', 'like', 'you know' = band killer", "Use discourse markers: 'What I mean is...', 'To elaborate...'", "Part 2: Use past perfect naturally to show grammar range", "Pronunciation ≠ accent. Clarity + word stress = marks"].map((t, i) => (
                <li key={i} style={{ color: "#475569", fontSize: 13, marginBottom: 6, paddingLeft: 16, position: "relative" }}>
                  <span style={{ position: "absolute", left: 0, color: "#334155" }}>›</span>{t}
                </li>
              ))}
            </ul>}
            {mode === "reading" && <ul style={{ paddingLeft: 0, listStyle: "none" }}>
              {["NOT GIVEN ≠ False. Not Given means: text is silent on this", "Always locate the keyword in passage BEFORE answering", "Matching headings: read first + last sentence of paragraph first", "Spend max 20 min per section — timing is everything"].map((t, i) => (
                <li key={i} style={{ color: "#475569", fontSize: 13, marginBottom: 6, paddingLeft: 16, position: "relative" }}>
                  <span style={{ position: "absolute", left: 0, color: "#334155" }}>›</span>{t}
                </li>
              ))}
            </ul>}
            {mode === "vocab" && <ul style={{ paddingLeft: 0, listStyle: "none" }}>
              {["Collocations > individual words. 'Make a decision' not 'do a decision'", "Use nominalization: 'develop' → 'development' in formal writing", "Learn words in chunks: 'have a detrimental impact on'", "Avoid overused words: important→pivotal, big→substantial"].map((t, i) => (
                <li key={i} style={{ color: "#475569", fontSize: 13, marginBottom: 6, paddingLeft: 16, position: "relative" }}>
                  <span style={{ position: "absolute", left: 0, color: "#334155" }}>›</span>{t}
                </li>
              ))}
            </ul>}
          </div>
        )}
      </div>
    </div>
  );
}
