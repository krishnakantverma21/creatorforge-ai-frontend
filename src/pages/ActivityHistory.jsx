
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Coins,
  Download,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Maximize2,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  WandSparkles,
  X,
  AlertCircle,
  LoaderCircle
} from "lucide-react";

import api from "../services/api";
import "../styles/activity-history.css";

const PAGE_SIZE = 10;

const FILTERS = [
  { label: "All activity", value: "ALL" },
  { label: "Scripts", value: "SCRIPTS" },
  { label: "Projects", value: "PROJECTS" },
  { label: "Images", value: "IMAGES" },
  { label: "Credits", value: "CREDITS" }
];

// =========================================
// ACTIVITY HELPERS
// =========================================

function getCategory(type = "") {
  if (type === "SCRIPT_GENERATED") return "SCRIPTS";
  if (type.startsWith("PROJECT_")) return "PROJECTS";
  if (type.startsWith("CREDIT_")) return "CREDITS";
  return "OTHER";
}

function getActivityStyle(type = "") {
  switch (type) {
    case "SCRIPT_GENERATED":
      return {
        icon: WandSparkles,
        className: "emerald-script",
        label: "Script"
      };

    case "PROJECT_CREATED":
      return {
        icon: FolderOpen,
        className: "emerald-project",
        label: "Project"
      };

    case "PROJECT_UPDATED":
      return {
        icon: FileText,
        className: "emerald-project",
        label: "Project"
      };

    case "CREDIT_DEBIT":
      return {
        icon: ArrowUpRight,
        className: "emerald-debit",
        label: "Credit usage"
      };

    case "CREDIT_REFUND":
      return {
        icon: ArrowDownLeft,
        className: "emerald-refund",
        label: "Credit refund"
      };

    default:
      return {
        icon: Activity,
        className: "emerald-other",
        label: "Activity"
      };
  }
}

// =========================================
// DATE HELPERS
// =========================================

function formatDateHeading(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Other dates";

  const today = new Date();
  const yesterday = new Date();

  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (sameDay(date, today)) return "Today";
  if (sameDay(date, yesterday)) return "Yesterday";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function formatTime(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatFullDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

// =========================================
// MAIN COMPONENT
// =========================================

function ActivityHistory() {
  const [activities, setActivities] = useState([]);
  const [images, setImages] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [imageError, setImageError] = useState("");

  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Image preview and regeneration states
  const [selectedImage, setSelectedImage] = useState(null);
  const [regeneratingId, setRegeneratingId] = useState(null);
  const [imageActionMessage, setImageActionMessage] = useState("");

  const imageUrlsRef = useRef([]);

  // =========================================
  // LOAD ACTIVITY HISTORY
  // =========================================

  const loadActivities = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");
    setImageError("");

    try {
      const response = await api.get("/activity", {
        params: { limit: 50 }
      });

      setActivities(
        Array.isArray(response.data) ? response.data : []
      );

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Unable to load your activity history. Please try again."
      );
    }

    // Load image history independently.
    // An image-history error should not break other activities.

    try {
      const response = await api.get("/ai/images/history");

      const history = Array.isArray(response.data)
        ? response.data
        : [];

      const loadedImages = await Promise.all(
        history.map(async (item) => {

          if (item.status !== "COMPLETED" || !item.imageUrl) {
            return {
              ...item,
              previewUrl: null
            };
          }

          try {
            const filename = item.imageUrl.split("/").pop();

            const imageResponse = await api.get(
              `/ai/images/files/${filename}`,
              { responseType: "blob" }
            );

            const previewUrl = URL.createObjectURL(
              imageResponse.data
            );

            imageUrlsRef.current.push(previewUrl);

            return {
              ...item,
              previewUrl
            };

          } catch (err) {
            console.error("Unable to load generated image:", err);

            return {
              ...item,
              previewUrl: null
            };
          }
        })
      );

      setImages(loadedImages);

    } catch (err) {
      console.error("Image history error:", err);

      setImageError(
        err.response?.data?.message ||
        "Unable to load generated image history."
      );
    }

    setVisibleCount(PAGE_SIZE);
    setLoading(false);
    setRefreshing(false);

  }, []);

  // =========================================
  // INITIAL LOAD
  // =========================================

  useEffect(() => {
    loadActivities();

    return () => {
      imageUrlsRef.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });

      imageUrlsRef.current = [];
    };
  }, [loadActivities]);

  // =========================================
  // FILTER ACTIVITIES
  // =========================================

  const filteredActivities = useMemo(() => {
    const query = search.trim().toLowerCase();

    return activities.filter((item) => {

      const matchesFilter =
        filter === "ALL" ||
        getCategory(item.type) === filter;

      const searchableText = [
        item.title,
        item.description,
        item.type
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        matchesFilter &&
        (!query || searchableText.includes(query))
      );
    });

  }, [activities, filter, search]);

  // =========================================
  // FILTER GENERATED IMAGES
  // =========================================

  const filteredImages = useMemo(() => {
    const query = search.trim().toLowerCase();

    return images.filter((item) => {

      const searchableText = [
        item.prompt,
        item.status,
        item.message,
        item.promptId
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return !query || searchableText.includes(query);
    });

  }, [images, search]);

  const visibleActivities = filteredActivities.slice(
    0,
    visibleCount
  );

  const visibleImages = filteredImages.slice(
    0,
    visibleCount
  );

  // =========================================
  // GROUP ACTIVITIES BY DATE
  // =========================================

  const groupedActivities = useMemo(() => {
    const groups = [];

    visibleActivities.forEach((item) => {

      const heading = formatDateHeading(item.createdAt);

      let group = groups.find(
        (entry) => entry.heading === heading
      );

      if (!group) {
        group = {
          heading,
          items: []
        };

        groups.push(group);
      }

      group.items.push(item);
    });

    return groups;

  }, [visibleActivities]);

  // =========================================
  // SUMMARY COUNTS
  // =========================================

  const scriptCount = activities.filter(
    (item) => getCategory(item.type) === "SCRIPTS"
  ).length;

  const projectCount = activities.filter(
    (item) => getCategory(item.type) === "PROJECTS"
  ).length;

  const creditCount = activities.filter(
    (item) => getCategory(item.type) === "CREDITS"
  ).length;

  const totalCount = activities.length + images.length;

  // =========================================
  // DOWNLOAD GENERATED IMAGE
  // =========================================

  const handleImageDownload = (image) => {

    if (!image.previewUrl) return;

    const link = document.createElement("a");

    link.href = image.previewUrl;

    link.download = `creatorforge-${image.promptId}.png`;

    document.body.appendChild(link);

    link.click();

    link.remove();
  };

  // =========================================
  // REGENERATE IMAGE
  // =========================================

  const handleRegenerate = async (image) => {
    if (regeneratingId) return;

    try {
      setRegeneratingId(image.promptId);
      setImageActionMessage("");

      await api.post("/ai/images/generate", {
        prompt: image.prompt,
        width: image.width || 512,
        height: image.height || 512
      });

      setFilter("IMAGES");
      setSearch("");
      setVisibleCount(PAGE_SIZE);

      setImageActionMessage(
        "New image generation has been added to your queue."
      );

      await loadActivities(true);

    } catch (err) {
      setImageActionMessage(
        err.response?.data?.message ||
        err.response?.data?.detail ||
        "Unable to regenerate this image. Please try again."
      );

    } finally {
      setRegeneratingId(null);
    }
  };

  // =========================================
  // IMAGE STATUS
  // =========================================

  const getImageStatus = (status) => {

    if (status === "COMPLETED") {
      return {
        icon: CheckCircle2,
        label: "Completed",
        className: "history-status-completed"
      };
    }

    if (status === "FAILED") {
      return {
        icon: AlertCircle,
        label: "Failed",
        className: "history-status-failed"
      };
    }

    return {
      icon: LoaderCircle,
      label: status || "Processing",
      className: "history-status-processing"
    };
  };

  const clearSearch = () => setSearch("");

  // =========================================
  // RENDER
  // =========================================

  return (
    <section className="activity-history-page">

      {/* PAGE HEADER */}

      <div className="activity-page-header">

        <div>
          <div className="activity-page-eyebrow">
            <Sparkles size={15} />
            YOUR WORKSPACE JOURNEY
          </div>

          <h1>Activity History</h1>

          <p>
            Keep track of your scripts, projects, images and credit activity.
          </p>
        </div>

        <button
          className="activity-refresh-button"
          onClick={() => loadActivities(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "activity-spinning" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>

      </div>

      {/* SUMMARY CARDS */}

      <div className="activity-summary-grid">

        <SummaryCard
          icon={Activity}
          label="Total activities"
          value={totalCount}
          tone="total"
        />

        <SummaryCard
          icon={WandSparkles}
          label="Scripts generated"
          value={scriptCount}
          tone="scripts"
        />

        <SummaryCard
          icon={ImageIcon}
          label="Images generated"
          value={images.length}
          tone="images"
        />

        <SummaryCard
          icon={FolderOpen}
          label="Project activities"
          value={projectCount}
          tone="projects"
        />

        <SummaryCard
          icon={Coins}
          label="Credit transactions"
          value={creditCount}
          tone="credits"
        />

      </div>

      {/* MAIN CONTENT */}

      <div className="activity-content-card">

        {imageActionMessage && (
          <div className="activity-image-action-message">
            {imageActionMessage}
          </div>
        )}

        <div className="activity-content-heading">

          <div>
            <h2>
              {filter === "IMAGES"
                ? "Generated images"
                : filter === "ALL"
                  ? "All activity"
                  : `${FILTERS.find(item => item.value === filter)?.label || "Activity"} activity`}
            </h2>

            <p>
              {filter === "IMAGES"
                ? `${filteredImages.length} images found`
                : `${filteredActivities.length} records found`}
            </p>
          </div>

          <div className="activity-live-indicator">
            <span />
            Connected to your workspace
          </div>

        </div>

        {/* FILTERS AND SEARCH */}

        <div className="activity-toolbar">

          <div
            className="activity-filter-tabs"
            role="tablist"
            aria-label="Filter activities"
          >

            {FILTERS.map((item) => (

              <button
                key={item.value}
                className={filter === item.value ? "selected" : ""}
                onClick={() => {
                  setFilter(item.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                role="tab"
                aria-selected={filter === item.value}
              >
                {item.label}
              </button>

            ))}

          </div>

          <div className="activity-search-box">

            <Search size={17} />

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder={
                filter === "IMAGES"
                  ? "Search generated images..."
                  : "Search activity..."
              }
              aria-label="Search activity"
            />

            {search && (
              <button
                onClick={clearSearch}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}

          </div>

        </div>

        {/* LOADING */}

        {loading ? (

          <div className="activity-page-state">
            <RefreshCw
              size={27}
              className="activity-spinning"
            />

            <h3>Loading your activity</h3>

            <p>
              Getting the latest records from your workspace.
            </p>
          </div>

        ) : (

          <>

            {/* IMAGE HISTORY */}

            {filter === "IMAGES" ? (

              <>

                {imageError && (
                  <div className="activity-image-error">
                    <AlertCircle size={17} />
                    {imageError}
                  </div>
                )}

                {filteredImages.length > 0 ? (

                  <div className="activity-image-gallery">

                    {visibleImages.map((image) => {

                      const status = getImageStatus(image.status);
                      const StatusIcon = status.icon;

                      return (

                        <article
                          className="activity-image-card"
                          key={image.promptId}
                        >

                          {/* IMAGE PREVIEW */}

                          <div className="activity-image-preview">

                            {image.previewUrl ? (

                              <button
                                type="button"
                                className="activity-image-preview-trigger"
                                onClick={() => setSelectedImage(image)}
                                aria-label="Open image preview"
                              >
                                <img
                                  src={image.previewUrl}
                                  alt={image.prompt}
                                  loading="lazy"
                                />

                                <span className="activity-image-preview-overlay">
                                  <Maximize2 size={22} />
                                  View image
                                </span>
                              </button>

                            ) : (

                              <div className="activity-image-placeholder">
                                <ImageIcon size={35} />

                                <span>
                                  {image.status === "COMPLETED"
                                    ? "Preview unavailable"
                                    : image.status}
                                </span>
                              </div>

                            )}

                          </div>

                          {/* IMAGE INFORMATION */}

                          <div className="activity-image-details">

                            <div className="activity-image-status-row">

                              <span className={`activity-image-status ${status.className}`}>
                                <StatusIcon size={15} />
                                {status.label}
                              </span>

                              <span className="activity-image-resolution">
                                {image.width} × {image.height}
                              </span>

                            </div>

                            <p className="activity-image-prompt">
                              {image.prompt}
                            </p>

                            <div className="activity-image-date">
                              <Clock3 size={14} />

                              {formatFullDate(image.createdAt)}
                            </div>

                            {image.status === "FAILED" && image.message && (
                              <p className="activity-image-error-message">
                                {image.message}
                              </p>
                            )}

                            {/* IMAGE ACTIONS */}

                            <div className="activity-image-actions">

                              <button
                                className="activity-image-download"
                                onClick={() => handleImageDownload(image)}
                                disabled={!image.previewUrl}
                              >
                                <Download size={16} />
                                Download PNG
                              </button>

                              <button
                                className="activity-image-regenerate"
                                onClick={() => handleRegenerate(image)}
                                disabled={!!regeneratingId}
                              >
                                {regeneratingId === image.promptId ? (
                                  <RefreshCw
                                    size={16}
                                    className="activity-spinning"
                                  />
                                ) : (
                                  <RotateCcw size={16} />
                                )}

                                {regeneratingId === image.promptId
                                  ? "Generating..."
                                  : "Regenerate"}
                              </button>

                            </div>

                          </div>

                        </article>

                      );

                    })}

                  </div>

                ) : (

                  <div className="activity-page-state">

                    <div className="activity-empty-icon">
                      <ImageIcon size={28} />
                    </div>

                    <h3>
                      {search
                        ? "No matching images"
                        : "No images generated yet"}
                    </h3>

                    <p>
                      {search
                        ? "Try another search term."
                        : "Your generated images will appear here."}
                    </p>

                    {search && (
                      <button
                        className="activity-reset-button"
                        onClick={clearSearch}
                      >
                        Clear search
                      </button>
                    )}

                  </div>

                )}

                {filteredImages.length > 0 && (
                  <div className="activity-results-footer">

                    <span>
                      Showing {visibleImages.length} of {filteredImages.length} images
                    </span>

                    {visibleCount < filteredImages.length && (
                      <button
                        className="activity-load-more"
                        onClick={() =>
                          setVisibleCount((count) => count + PAGE_SIZE)
                        }
                      >
                        Load more
                        <ArrowUpRight size={16} />
                      </button>
                    )}

                    {visibleCount >= filteredImages.length && (
                      <span className="activity-end-message">
                        <CheckCircle2 size={15} />
                        You're all caught up
                      </span>
                    )}

                  </div>
                )}

              </>

            ) : (

              /* NORMAL ACTIVITY HISTORY */

              <>

                {error ? (

                  <div className="activity-page-state activity-page-error">

                    <Activity size={30} />

                    <h3>Couldn't load activity</h3>

                    <p>{error}</p>

                    <button onClick={() => loadActivities()}>
                      <RefreshCw size={15} />
                      Try again
                    </button>

                  </div>

                ) : groupedActivities.length > 0 ? (

                  <div className="activity-timeline">

                    {groupedActivities.map((group) => (

                      <section
                        className="activity-date-group"
                        key={group.heading}
                      >

                        <div className="activity-date-heading">
                          <CalendarDays size={16} />
                          <h3>{group.heading}</h3>
                        </div>

                        {group.items.map((item, index) => {

                          const style = getActivityStyle(item.type);
                          const Icon = style.icon;

                          return (

                            <article
                              className="activity-history-item"
                              key={`${item.type}-${item.projectId || item.createdAt}-${index}`}
                            >

                              <div className={`activity-history-icon ${style.className}`}>
                                <Icon size={20} />
                              </div>

                              <div className="activity-history-main">

                                <div className="activity-history-title-row">

                                  <h4>{item.title || "Activity"}</h4>

                                  <span className={`activity-type-label ${style.className}`}>
                                    {style.label}
                                  </span>

                                </div>

                                <p>
                                  {item.description ||
                                    "Activity recorded in your workspace."}
                                </p>

                                {item.projectId && (
                                  <span className="activity-reference">
                                    Project ID: {item.projectId}
                                  </span>
                                )}

                                {typeof item.amount === "number" && (
                                  <span className={`activity-amount ${item.amount < 0 ? "used" : "refunded"}`}>
                                    {item.amount > 0 ? "+" : ""}
                                    {item.amount} credits
                                  </span>
                                )}

                              </div>

                              <div
                                className="activity-history-time"
                                title={formatFullDate(item.createdAt)}
                              >
                                <Clock3 size={14} />
                                {formatTime(item.createdAt)}
                              </div>

                            </article>

                          );

                        })}

                      </section>

                    ))}

                    <div className="activity-results-footer">

                      <span>
                        Showing {visibleActivities.length} of {filteredActivities.length} loaded records
                      </span>

                      {visibleCount < filteredActivities.length && (
                        <button
                          className="activity-load-more"
                          onClick={() =>
                            setVisibleCount((count) => count + PAGE_SIZE)
                          }
                        >
                          Load more
                          <ArrowUpRight size={16} />
                        </button>
                      )}

                      {visibleCount >= filteredActivities.length &&
                        filteredActivities.length > 0 && (
                          <span className="activity-end-message">
                            <CheckCircle2 size={15} />
                            You're all caught up
                          </span>
                        )}

                    </div>

                  </div>

                ) : (

                  <div className="activity-page-state">

                    <div className="activity-empty-icon">
                      <Activity size={27} />
                    </div>

                    <h3>
                      {search || filter !== "ALL"
                        ? "No matching activity"
                        : "No activity yet"}
                    </h3>

                    <p>
                      {search || filter !== "ALL"
                        ? "Try changing your search or selecting another filter."
                        : "Your generated scripts, projects and credit transactions will appear here."}
                    </p>

                    {(search || filter !== "ALL") && (
                      <button
                        className="activity-reset-button"
                        onClick={() => {
                          setSearch("");
                          setFilter("ALL");
                        }}
                      >
                        Clear filters
                      </button>
                    )}

                  </div>

                )}

              </>

            )}

          </>

        )}

      </div>

      {/* IMAGE PREVIEW MODAL */}

      {selectedImage && (
        <div
          className="activity-image-modal"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="activity-image-modal-content"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="activity-image-modal-header">

              <h3>Image Preview</h3>

              <button
                onClick={() => setSelectedImage(null)}
                aria-label="Close image preview"
              >
                <X size={22} />
              </button>

            </div>

            <img
              src={selectedImage.previewUrl}
              alt={selectedImage.prompt}
            />

            <div className="activity-image-modal-details">

              <p>{selectedImage.prompt}</p>

              <span>
                {selectedImage.width} × {selectedImage.height}
              </span>

              <button
                className="activity-image-download"
                onClick={() => handleImageDownload(selectedImage)}
              >
                <Download size={16} />
                Download PNG
              </button>

            </div>

          </div>
        </div>
      )}

      {/* FOOTNOTE */}

      <div className="activity-page-footnote">
        <CheckCircle2 size={15} />

        Activity is shown using records currently available in your CreatorForge AI account.
      </div>

    </section>
  );
}

// =========================================
// SUMMARY CARD
// =========================================

function SummaryCard({ icon: Icon, label, value, tone }) {

  return (

    <div className={`activity-summary-card ${tone}`}>

      <div className="activity-summary-icon">
        <Icon size={21} />
      </div>

      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>

    </div>

  );
}

export default ActivityHistory;
