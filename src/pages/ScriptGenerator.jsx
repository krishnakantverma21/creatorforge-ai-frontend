
import { useState } from "react";

import {
  WandSparkles,
  Copy,
  Check,
  RefreshCw,
  FileText,
  Coins,
  Sparkles,
  Clock,
  Languages,
  Target
} from "lucide-react";

import api from "../services/api";
import "../styles/script-generator.css";

export default function ScriptGenerator({ onCreditsUpdate }) {

  const [form, setForm] = useState({
    topic: "",
    platform: "YOUTUBE_SHORTS",
    durationSeconds: 45,
    language: "English",
    tone: "Energetic and engaging",
    targetAudience: "",
    keyPoints: ""
  });

  const [generated, setGenerated] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value
    }));
  };

  const handleGenerate = async (e) => {
    e.preventDefault();

    setError("");
    setGenerated(null);
    setCopied(false);
    setLoading(true);

    try {
      const response = await api.post(
        "/ai/scripts/generate",
        {
          topic: form.topic.trim(),
          platform: form.platform,
          durationSeconds: Number(form.durationSeconds),
          language: form.language,
          tone: form.tone,
          targetAudience: form.targetAudience.trim(),
          keyPoints: form.keyPoints.trim()
        }
      );

      setGenerated(response.data);

      if (onCreditsUpdate) {
        onCreditsUpdate(response.data.creditsRemaining);
      }

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Script generation failed. Please check that Ollama is running and try again."
      );

      // Refresh credits in case the backend refunded a failed request.
      if (onCreditsUpdate) {
        try {
          const balanceResponse = await api.get("/credits/balance");
          onCreditsUpdate(balanceResponse.data.balance);
        } catch {
          // Keep the existing balance if refresh fails.
        }
      }

    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!generated?.script) return;

    try {
      await navigator.clipboard.writeText(generated.script);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy the script. Please select and copy it manually.");
    }
  };

  const platformNames = {
    YOUTUBE_SHORTS: "YouTube Shorts",
    YOUTUBE_LONG: "YouTube Long-form",
    INSTAGRAM_REELS: "Instagram Reels"
  };

  return (
    <div className="script-generator-page">

      {/* PAGE HEADING */}
      <section className="generator-heading">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} />
            AI CONTENT CREATION
          </span>

          <h1>AI Script Generator</h1>

          <p>
            Turn your ideas into engaging video scripts in seconds.
          </p>
        </div>

        <div className="generator-credit">
          <Coins size={18} />
          <span>
            {generated
              ? `${generated.creditsRemaining} Credits Remaining`
              : "AI Powered"}
          </span>
        </div>
      </section>

      <div className="generator-layout">

        {/* INPUT FORM */}
        <section className="generator-form-card">

          <div className="generator-card-heading">
            <div className="generator-heading-icon">
              <WandSparkles size={21} />
            </div>

            <div>
              <h2>Script Configuration</h2>
              <p>Tell the AI what kind of script you need.</p>
            </div>
          </div>

          <form onSubmit={handleGenerate}>

            <div className="generator-field">
              <label>Video Topic *</label>

              <textarea
                value={form.topic}
                onChange={(e) =>
                  updateField("topic", e.target.value)
                }
                placeholder="Example: Top 5 strongest anime characters..."
                rows={3}
                maxLength={500}
                required
              />

              <small>{form.topic.length}/500 characters</small>
            </div>

            <div className="generator-field">
              <label>Platform *</label>

              <select
                value={form.platform}
                onChange={(e) =>
                  updateField("platform", e.target.value)
                }
              >
                <option value="YOUTUBE_SHORTS">YouTube Shorts</option>
                <option value="YOUTUBE_LONG">YouTube Long-form</option>
                <option value="INSTAGRAM_REELS">Instagram Reels</option>
              </select>
            </div>

            <div className="generator-two-columns">

              <div className="generator-field">
                <label>
                  <Clock size={14} /> Duration
                </label>

                <select
                  value={form.durationSeconds}
                  onChange={(e) =>
                    updateField("durationSeconds", e.target.value)
                  }
                >
                  <option value="15">15 seconds</option>
                  <option value="30">30 seconds</option>
                  <option value="45">45 seconds</option>
                  <option value="60">60 seconds</option>
                  <option value="90">90 seconds</option>
                  <option value="120">2 minutes</option>
                  <option value="180">3 minutes</option>
                  <option value="300">5 minutes</option>
                  <option value="600">10 minutes</option>
                </select>
              </div>

              <div className="generator-field">
                <label>
                  <Languages size={14} /> Language
                </label>

                <select
                  value={form.language}
                  onChange={(e) =>
                    updateField("language", e.target.value)
                  }
                >
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Odia</option>
                  <option>Spanish</option>
                  <option>Japanese</option>
                  <option>French</option>
                </select>
              </div>

            </div>

            <div className="generator-field">
              <label>Tone *</label>

              <select
                value={form.tone}
                onChange={(e) =>
                  updateField("tone", e.target.value)
                }
              >
                <option>Energetic and engaging</option>
                <option>Professional and informative</option>
                <option>Funny and entertaining</option>
                <option>Emotional and motivational</option>
                <option>Suspenseful and dramatic</option>
                <option>Educational and simple</option>
                <option>Storytelling</option>
              </select>
            </div>

            <div className="generator-field">
              <label>
                <Target size={14} /> Target Audience
              </label>

              <input
                type="text"
                value={form.targetAudience}
                onChange={(e) =>
                  updateField("targetAudience", e.target.value)
                }
                placeholder="Example: Anime fans aged 16-30"
                maxLength={200}
              />
            </div>

            <div className="generator-field">
              <label>Key Points / Instructions</label>

              <textarea
                value={form.keyPoints}
                onChange={(e) =>
                  updateField("keyPoints", e.target.value)
                }
                placeholder="What should the AI include in the script?"
                rows={4}
                maxLength={3000}
              />
            </div>

            {error && (
              <div className="generator-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="generate-button"
              disabled={loading || !form.topic.trim()}
            >
              {loading ? (
                <>
                  <RefreshCw size={18} className="loading-icon" />
                  Generating Script...
                </>
              ) : (
                <>
                  <WandSparkles size={18} />
                  Generate Script
                </>
              )}
            </button>

            <p className="generator-note">
              Successful generations are automatically saved to My Projects.
            </p>

          </form>
        </section>

        {/* GENERATED SCRIPT */}
        <section className="generated-card">

          <div className="generated-heading">

            <div>
              <h2>Generated Script</h2>
              <p>Your AI-generated content will appear here.</p>
            </div>

            {generated && (
              <button
                className="copy-button"
                onClick={handleCopy}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? "Copied" : "Copy"}
              </button>
            )}

          </div>

          {loading ? (

            <div className="generated-loading">
              <div className="generation-animation">
                <WandSparkles size={32} />
              </div>

              <h3>Creating your script...</h3>

              <p>
                Your local AI model is working on your content.
                Please wait.
              </p>
            </div>

          ) : generated ? (

            <div className="generated-result">

              <div className="generated-meta">
                <span>{platformNames[generated.platform] || generated.platform}</span>
                <span>
                  <Coins size={13} />
                  {generated.creditsCharged} credits charged
                </span>
              </div>

              <h3>{generated.title}</h3>

              <div className="script-content">
                {generated.script}
              </div>

              <div className="generated-footer">
                <div>
                  <Check size={15} />
                  Project saved successfully
                </div>

                <span>
                  Remaining: {generated.creditsRemaining} credits
                </span>
              </div>

              <div className="project-id">
                Project ID: {generated.projectId}
              </div>

            </div>

          ) : (

            <div className="generated-empty">

              <div className="generated-empty-icon">
                <FileText size={32} />
              </div>

              <h3>Your script will appear here</h3>

              <p>
                Enter your topic and preferences, then click
                Generate Script to create your content.
              </p>

              <div className="empty-tip">
                <Sparkles size={16} />
                Tip: Add detailed key points for better results.
              </div>

            </div>

          )}

        </section>

      </div>
    </div>
  );
}
