
import { useEffect, useRef, useState } from "react";

import {
  Image as ImageIcon,
  Sparkles,
  Download,
  LoaderCircle,
  RefreshCw,
  WandSparkles,
  AlertCircle,
  XCircle,
  CheckCircle2
} from "lucide-react";

import api from "../services/api";
import "../styles/image-generator.css";

function ImageGenerator() {

  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");

  const [width, setWidth] = useState(512);
  const [height, setHeight] = useState(512);

  const [promptId, setPromptId] = useState(null);
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [imageUrl, setImageUrl] = useState(null);

  const [loading, setLoading] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const pollingTimeoutRef = useRef(null);
  const stopPollingRef = useRef(false);

  // =====================================
  // GENERATE IMAGE
  // =====================================

  const handleGenerate = async () => {

    if (!prompt.trim()) {
      setError("Please enter an image description.");
      return;
    }

    stopPollingRef.current = false;

    setLoading(true);
    setIsCancelling(false);
    setError("");
    setSuccessMessage("");
    setImageUrl(null);
    setPromptId(null);
    setProgress(0);
    setStatus("SUBMITTING");

    try {

      const response = await api.post("/ai/images/generate", {
        prompt: prompt.trim(),
        negativePrompt: negativePrompt.trim(),
        width,
        height
      });

      if (stopPollingRef.current) return;

      setPromptId(response.data.promptId);
      setStatus(response.data.status || "QUEUED");
      setProgress(0);

    } catch (err) {

      console.error("Image generation failed:", err);

      setError(
        err.response?.data?.message ||
        "Unable to submit image-generation request."
      );

      setStatus("FAILED");
      setLoading(false);
    }
  };

  // =====================================
  // CHECK GENERATION STATUS
  // =====================================

  useEffect(() => {

    if (!promptId) return;

    let cancelled = false;

    stopPollingRef.current = false;

    const checkStatus = async () => {

      if (cancelled || stopPollingRef.current) return;

      try {

        const response = await api.get(
          `/ai/images/${promptId}`
        );

        if (cancelled || stopPollingRef.current) return;

        const result = response.data;

        setStatus(result.status);

        setProgress(
          Math.max(
            0,
            Math.min(100, Number(result.progress) || 0)
          )
        );

        // IMAGE COMPLETED
        if (result.status === "COMPLETED") {

          setProgress(100);

          const filename = result.imageUrl
            ?.split("/")
            .pop();

          if (!filename) {
            throw new Error("Image filename was not returned.");
          }

          const imageResponse = await api.get(
            `/ai/images/files/${filename}`,
            {
              responseType: "blob"
            }
          );

          if (cancelled || stopPollingRef.current) return;

          const objectUrl = URL.createObjectURL(
            imageResponse.data
          );

          setImageUrl(objectUrl);
          setLoading(false);
          setIsCancelling(false);

          return;
        }

        // IMAGE FAILED
        if (result.status === "FAILED") {

          setError(
            result.message || "Image generation failed."
          );

          setLoading(false);
          setIsCancelling(false);

          return;
        }

        // IMAGE CANCELLED
        if (result.status === "CANCELLED") {

          setProgress(0);
          setSuccessMessage("Image generation cancelled.");
          setLoading(false);
          setIsCancelling(false);

          return;
        }

        // CHECK AGAIN AFTER 2 SECONDS
        pollingTimeoutRef.current = window.setTimeout(
          checkStatus,
          2000
        );

      } catch (err) {

        if (cancelled || stopPollingRef.current) return;

        console.error("Unable to check image status:", err);

        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to retrieve generated image."
        );

        setStatus("FAILED");
        setLoading(false);
        setIsCancelling(false);
      }
    };

    checkStatus();

    return () => {

      cancelled = true;

      if (pollingTimeoutRef.current) {
        window.clearTimeout(pollingTimeoutRef.current);
      }
    };

  }, [promptId]);

  // =====================================
  // CANCEL IMAGE GENERATION
  // =====================================

  const handleCancel = async () => {

    if (!promptId || isCancelling) return;

    setIsCancelling(true);
    setError("");
    setSuccessMessage("");

    try {

      const response = await api.post(
        `/ai/images/${promptId}/cancel`
      );

      const result = response.data;

      // Stop further status requests after successful cancellation.
      stopPollingRef.current = true;

      if (pollingTimeoutRef.current) {
        window.clearTimeout(pollingTimeoutRef.current);
      }

      setStatus(result.status || "CANCELLED");
      setProgress(0);
      setLoading(false);
      setIsCancelling(false);

      setSuccessMessage(
        result.message || "Image generation cancelled."
      );

    } catch (err) {

      console.error("Image cancellation failed:", err);

      setError(
        err.response?.data?.message ||
        "Unable to cancel image generation. Please try again."
      );

      setIsCancelling(false);
    }
  };

  // =====================================
  // CLEAN UP IMAGE PREVIEW
  // =====================================

  useEffect(() => {

    return () => {

      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };

  }, [imageUrl]);

  // =====================================
  // CLEAN UP POLLING TIMER
  // =====================================

  useEffect(() => {

    return () => {

      if (pollingTimeoutRef.current) {
        window.clearTimeout(pollingTimeoutRef.current);
      }
    };

  }, []);

  // =====================================
  // DOWNLOAD IMAGE
  // =====================================

  const handleDownload = () => {

    if (!imageUrl) return;

    const link = document.createElement("a");

    link.href = imageUrl;
    link.download = `creatorforge-image-${Date.now()}.png`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // =====================================
  // RESET GENERATOR
  // =====================================

  const handleReset = () => {

    stopPollingRef.current = true;

    if (pollingTimeoutRef.current) {
      window.clearTimeout(pollingTimeoutRef.current);
    }

    setPrompt("");
    setNegativePrompt("");
    setImageUrl(null);
    setPromptId(null);
    setStatus("");
    setProgress(0);
    setError("");
    setSuccessMessage("");
    setLoading(false);
    setIsCancelling(false);
  };

  // =====================================
  // STATUS LABEL
  // =====================================

  const getStatusLabel = () => {

    if (status === "QUEUED") return "Waiting in queue";

    if (status === "PROCESSING") return "Processing image";

    if (status === "COMPLETED") return "Completed";

    if (status === "CANCELLED") return "Cancelled";

    return "Preparing image";
  };

  // =====================================
  // RENDER
  // =====================================

  return (

    <div className="image-generator-page">

      {/* PAGE HEADER */}

      <div className="image-page-header">

        <div>

          <div className="image-page-eyebrow">
            <Sparkles size={16} />
            AI CREATION STUDIO
          </div>

          <h1>AI Image Generator</h1>

          <p>
            Turn your imagination into beautiful images
            using local AI.
          </p>

        </div>

        <div className="image-header-icon">
          <ImageIcon size={30} />
        </div>

      </div>

      {/* MAIN CONTENT */}

      <div className="image-generator-layout">

        {/* GENERATION FORM */}

        <section className="image-settings-card">

          <div className="image-card-heading">
            <WandSparkles size={20} />
            <h2>Image Settings</h2>
          </div>

          {/* POSITIVE PROMPT */}

          <div className="image-form-group">

            <label htmlFor="image-prompt">
              Describe your image
            </label>

            <textarea
              id="image-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Example: A beautiful anime girl with silver hair standing in a magical flower garden..."
              rows={6}
              maxLength={2000}
              disabled={loading}
            />

            <span className="image-character-count">
              {prompt.length}/2000 characters
            </span>

          </div>

          {/* NEGATIVE PROMPT */}

          <div className="image-form-group">

            <label htmlFor="negative-prompt">
              Negative Prompt
              <span className="optional-label">Optional</span>
            </label>

            <textarea
              id="negative-prompt"
              value={negativePrompt}
              onChange={(e) => setNegativePrompt(e.target.value)}
              placeholder="Example: blurry, low quality, distorted face, extra fingers..."
              rows={3}
              maxLength={2000}
              disabled={loading}
            />

          </div>

          {/* IMAGE DIMENSIONS */}

          <div className="image-form-group">

            <label>Image Resolution</label>

            <div className="image-resolution-options">

              <button
                type="button"
                className={
                  width === 512 && height === 512
                    ? "resolution-option selected"
                    : "resolution-option"
                }
                onClick={() => {
                  setWidth(512);
                  setHeight(512);
                }}
                disabled={loading}
              >
                <strong>512 × 512</strong>
                <span>Square</span>
              </button>

              <button
                type="button"
                className={
                  width === 512 && height === 384
                    ? "resolution-option selected"
                    : "resolution-option"
                }
                onClick={() => {
                  setWidth(512);
                  setHeight(384);
                }}
                disabled={loading}
              >
                <strong>512 × 384</strong>
                <span>Landscape</span>
              </button>

              <button
                type="button"
                className={
                  width === 384 && height === 512
                    ? "resolution-option selected"
                    : "resolution-option"
                }
                onClick={() => {
                  setWidth(384);
                  setHeight(512);
                }}
                disabled={loading}
              >
                <strong>384 × 512</strong>
                <span>Portrait</span>
              </button>

            </div>

          </div>

          {/* GENERATE BUTTON */}

          <button
            type="button"
            className="image-generate-button"
            onClick={handleGenerate}
            disabled={loading || !prompt.trim()}
          >

            {loading ? (
              <>
                <LoaderCircle className="image-spinning" size={19} />
                Generating Image...
              </>
            ) : (
              <>
                <Sparkles size={19} />
                Generate Image
              </>
            )}

          </button>

          {loading && (
            <p className="image-processing-note">
              Image generation is running locally.
              CPU generation may take several minutes.
            </p>
          )}

          {/* ERROR MESSAGE */}

          {error && (
            <div className="image-error-message" role="alert">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {/* SUCCESS MESSAGE */}

          {successMessage && (
            <div className="image-success-message" role="status">
              <CheckCircle2 size={18} />
              {successMessage}
            </div>
          )}

        </section>

        {/* IMAGE PREVIEW */}

        <section className="image-preview-card">

          <div className="image-card-heading">
            <ImageIcon size={20} />
            <h2>Generated Image</h2>
          </div>

          <div className="image-preview-area">

            {imageUrl ? (

              <img
                src={imageUrl}
                alt="AI generated artwork"
                className="generated-image"
              />

            ) : loading ? (

              <div className="image-loading-state">

                <LoaderCircle
                  size={42}
                  className="image-spinning"
                />

                <h3>Creating your image</h3>

                <p>
                  Your AI artwork is being generated.
                  Please wait...
                </p>

                <span className="image-status-label">
                  {getStatusLabel()}
                </span>

                {/* PROGRESS BAR */}

                <div className="image-progress-container">

                  <div className="image-progress-heading">

                    <span>Generation progress</span>

                    <strong>{progress}%</strong>

                  </div>

                  <div
                    className="image-progress-track"
                    role="progressbar"
                    aria-valuenow={progress}
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-label="Image generation progress"
                  >

                    <div
                      className="image-progress-fill"
                      style={{
                        width: `${progress}%`
                      }}
                    />

                  </div>

                  <p className="image-progress-description">
                    {status === "QUEUED"
                      ? "Waiting for the image generator..."
                      : "Processing your image..."}
                  </p>

                </div>

                {/* CANCEL BUTTON */}

                <button
                  type="button"
                  className="image-cancel-button"
                  onClick={handleCancel}
                  disabled={isCancelling || !promptId}
                >

                  {isCancelling ? (
                    <>
                      <LoaderCircle
                        size={17}
                        className="image-spinning"
                      />
                      Cancelling...
                    </>
                  ) : (
                    <>
                      <XCircle size={17} />
                      Cancel Generation
                    </>
                  )}

                </button>

              </div>

            ) : (

              <div className="image-empty-state">

                <div className="image-empty-icon">
                  <ImageIcon size={38} />
                </div>

                <h3>Your artwork will appear here</h3>

                <p>
                  Enter a prompt and click Generate Image
                  to create your first artwork.
                </p>

              </div>

            )}

          </div>

          {/* PREVIEW ACTIONS */}

          {imageUrl && (

            <div className="image-preview-actions">

              <button
                type="button"
                className="image-download-button"
                onClick={handleDownload}
              >
                <Download size={18} />
                Download PNG
              </button>

              <button
                type="button"
                className="image-reset-button"
                onClick={handleReset}
              >
                <RefreshCw size={17} />
                Create Another
              </button>

            </div>

          )}

          {status && !loading && (
            <div className="image-completion-status">
              Status: {status}
            </div>
          )}

        </section>

      </div>

    </div>
  );
}

export default ImageGenerator;
