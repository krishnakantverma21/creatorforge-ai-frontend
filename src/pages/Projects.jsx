
import { useEffect, useMemo, useState } from "react";

import {
  FolderOpen,
  Search,
  RefreshCw,
  FileText,
  Copy,
  Check,
  Eye,
  X,
  CalendarDays,
  Filter,
  ArrowLeft,
  Sparkles
} from "lucide-react";

import api from "../services/api";
import "../styles/projects.css";

const platformLabels = {
  YOUTUBE_SHORTS: "YouTube Shorts",
  YOUTUBE_LONG: "YouTube Long-form",
  INSTAGRAM_REELS: "Instagram Reels"
};

export default function Projects() {

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("ALL");

  const [selectedProject, setSelectedProject] = useState(null);
  const [copied, setCopied] = useState(false);

  // =====================================
  // FETCH PROJECTS
  // =====================================

  const loadProjects = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/projects");

      setProjects(
        Array.isArray(response.data) ? response.data : []
      );

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Unable to load your projects. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  // =====================================
  // SEARCH AND FILTER
  // =====================================

  const filteredProjects = useMemo(() => {

    return projects.filter((project) => {

      const matchesSearch =
        (project.title || "")
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesPlatform =
        platform === "ALL" ||
        project.projectType === platform;

      return matchesSearch && matchesPlatform;

    });

  }, [projects, search, platform]);

  // =====================================
  // COPY SCRIPT
  // =====================================

  const handleCopy = async (script) => {

    if (!script) return;

    try {
      await navigator.clipboard.writeText(script);

      setCopied(true);

      setTimeout(() => setCopied(false), 2000);

    } catch {
      setError("Unable to copy the script. Please try again.");
    }
  };

  // =====================================
  // FORMAT DATE
  // =====================================

  const formatDate = (date) => {

    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  // =====================================
  // PROJECT DETAILS VIEW
  // =====================================

  if (selectedProject) {

    return (
      <div className="projects-page">

        <button
          className="project-back-button"
          onClick={() => {
            setSelectedProject(null);
            setCopied(false);
          }}
        >
          <ArrowLeft size={17} />
          Back to My Projects
        </button>

        <section className="project-detail-card">

          <div className="project-detail-heading">

            <div>
              <span className="projects-eyebrow">
                <FileText size={14} />
                SAVED PROJECT
              </span>

              <h1>{selectedProject.title}</h1>

              <p>
                {platformLabels[selectedProject.projectType] ||
                  selectedProject.projectType}
              </p>
            </div>

            <button
              className="project-copy-button"
              onClick={() =>
                handleCopy(selectedProject.generatedContent)
              }
              disabled={!selectedProject.generatedContent}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? "Copied" : "Copy Script"}
            </button>

          </div>

          <div className="project-detail-meta">
            <span>
              <CalendarDays size={15} />
              {formatDate(selectedProject.createdAt)}
            </span>

            <span className="project-status-label">
              {selectedProject.status || "SAVED"}
            </span>
          </div>

          <div className="project-script-content">

            {selectedProject.generatedContent ? (
              selectedProject.generatedContent
            ) : (
              <div className="project-no-script">
                <FileText size={25} />
                <p>No generated script is available for this project.</p>
              </div>
            )}

          </div>

          <div className="project-prompt">
            <h3>Original Prompt</h3>
            <p>
              {selectedProject.prompt || "No prompt available."}
            </p>
          </div>

        </section>

      </div>
    );
  }

  // =====================================
  // MAIN PROJECT LIBRARY
  // =====================================

  return (

    <div className="projects-page">

      {/* PAGE HEADING */}

      <section className="projects-heading">

        <div>
          <span className="projects-eyebrow">
            <Sparkles size={14} />
            YOUR CONTENT LIBRARY
          </span>

          <h1>My Projects</h1>

          <p>
            Manage and revisit all your AI-generated content.
          </p>
        </div>

        <button
          className="projects-refresh-button"
          onClick={loadProjects}
          disabled={loading}
        >
          <RefreshCw
            size={16}
            className={loading ? "projects-spin" : ""}
          />
          Refresh
        </button>

      </section>

      {/* PROJECT STATISTICS */}

      <div className="projects-summary">

        <div className="projects-summary-icon">
          <FolderOpen size={21} />
        </div>

        <div>
          <h2>{projects.length}</h2>
          <p>Total Saved Projects</p>
        </div>

      </div>

      {/* SEARCH AND FILTER */}

      <section className="projects-toolbar">

        <div className="projects-search">

          <Search size={18} />

          <input
            type="text"
            placeholder="Search projects by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}

        </div>

        <div className="projects-filter">

          <Filter size={16} />

          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
          >
            <option value="ALL">All Platforms</option>
            <option value="YOUTUBE_SHORTS">YouTube Shorts</option>
            <option value="YOUTUBE_LONG">YouTube Long-form</option>
            <option value="INSTAGRAM_REELS">Instagram Reels</option>
          </select>

        </div>

      </section>

      {/* ERROR */}

      {error && (
        <div className="projects-error">
          {error}
          <button onClick={loadProjects}>Try Again</button>
        </div>
      )}

      {/* LOADING */}

      {loading ? (

        <div className="projects-loading">
          <RefreshCw size={25} className="projects-spin" />
          <p>Loading your projects...</p>
        </div>

      ) : filteredProjects.length > 0 ? (

        /* PROJECT GRID */

        <section className="projects-grid">

          {filteredProjects.map((project) => (

            <article className="project-card" key={project.id}>

              <div className="project-card-top">

                <div className="project-file-icon">
                  <FileText size={22} />
                </div>

                <span className="project-status-label">
                  {project.status || "SAVED"}
                </span>

              </div>

              <h3>{project.title}</h3>

              <div className="project-card-platform">
                {platformLabels[project.projectType] ||
                  project.projectType}
              </div>

              <div className="project-card-date">
                <CalendarDays size={14} />
                {formatDate(project.createdAt)}
              </div>

              <div className="project-card-actions">

                <button
                  className="project-view-button"
                  onClick={() => setSelectedProject(project)}
                >
                  <Eye size={15} />
                  View Project
                </button>

                <button
                  className="project-icon-button"
                  title="Copy script"
                  disabled={!project.generatedContent}
                  onClick={() =>
                    handleCopy(project.generatedContent)
                  }
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                </button>

              </div>

            </article>

          ))}

        </section>

      ) : (

        /* EMPTY STATE */

        <div className="projects-empty">

          <div className="projects-empty-icon">
            <FolderOpen size={34} />
          </div>

          <h2>
            {search || platform !== "ALL"
              ? "No matching projects found"
              : "No projects yet"}
          </h2>

          <p>
            {search || platform !== "ALL"
              ? "Try changing your search or platform filter."
              : "Your generated scripts will automatically appear here."}
          </p>

          {(search || platform !== "ALL") && (
            <button
              className="project-clear-button"
              onClick={() => {
                setSearch("");
                setPlatform("ALL");
              }}
            >
              Clear Filters
            </button>
          )}

        </div>

      )}

    </div>
  );
}
