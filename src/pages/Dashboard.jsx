import { useEffect, useState } from "react";

import {
  FolderOpen,
  Coins,
  WandSparkles,
  FileText,
  ArrowUpRight,
  Sparkles,
  RefreshCw,
  Clapperboard,
  Clock3,
  ArrowRight,
  Play
} from "lucide-react";

import api from "../services/api";
import "../styles/dashboard.css";

export default function Dashboard({ onNavigate }) {
  const [user, setUser] = useState(null);
  const [credits, setCredits] = useState(0);
  const [projects, setProjects] = useState([]);
  const [activities, setActivities] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const [userResponse, creditResponse, projectResponse, activityResponse] =
        await Promise.all([
          api.get("/users/me"),
          api.get("/credits/balance"),
          api.get("/projects"),
          api.get("/activity", { params: { limit: 5 } })
            .catch(() => ({ data: [] }))
        ]);

      setUser(userResponse.data);
      setCredits(creditResponse.data.balance);
      setProjects(projectResponse.data);
      setActivities(Array.isArray(activityResponse.data) ? activityResponse.data : []);

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Unable to load dashboard information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <RefreshCw size={28} className="loading-icon" />
        <p>Preparing your creative workspace...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-error">
        <p>{error}</p>
        <button className="primary-button" onClick={loadDashboard}>
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  const displayName = user?.displayName || "Creator";

  return (
    <div className="dashboard-page">

      {/* WELCOME BANNER */}
      <section className="welcome-banner">

        <div className="welcome-content">
          <span className="eyebrow">
            <Sparkles size={16} />
            YOUR AI CREATIVE STUDIO
          </span>

          <h1>
            Welcome back, <span>{displayName}!</span>
          </h1>

          <p>
            Turn your ideas into amazing content with AI.
          </p>
        </div>

        <div className="welcome-art" aria-hidden="true">
          <div className="art-glow"></div>
          <FileText className="art-document" size={78} />
          <div className="art-screen">
            <Play size={34} fill="currentColor" />
          </div>
          <Clapperboard className="art-clapper" size={76} />
          <Sparkles className="art-spark art-spark-one" size={25} />
          <Sparkles className="art-spark art-spark-two" size={18} />
        </div>

        <button
          className="banner-button"
          onClick={() => onNavigate("AI Script Generator")}
        >
          <WandSparkles size={19} />
          Create New Project
        </button>

      </section>

      {/* STATISTICS */}
      <section className="stats-grid">

        <StatCard
          title="Total Projects"
          value={projects.length}
          icon={FolderOpen}
          color="purple"
          note="Your saved projects"
        />

        <StatCard
          title="Available Credits"
          value={credits}
          icon={Coins}
          color="green"
          note="Ready to use"
        />

        <StatCard
          title="AI Tools"
          value="01"
          icon={WandSparkles}
          color="blue"
          note="Tools available"
        />

      </section>

      {/* LOWER DASHBOARD CONTENT */}
      <section className="dashboard-bottom-grid">

        {/* START CREATING */}
        <div className="creating-column">

          <div className="section-heading">
            <div>
              <h2>Start Creating</h2>
              <p>Choose a tool to bring your ideas to life.</p>
            </div>
          </div>

          <div className="tool-card">

            <div className="tool-icon">
              <WandSparkles size={29} />
            </div>

            <div className="tool-info">
              <h3>AI Script Generator</h3>

              <p>
                Create engaging scripts for YouTube Shorts,
                YouTube videos and Instagram Reels.
              </p>

              <button
                className="tool-action"
                onClick={() => onNavigate("AI Script Generator")}
              >
                Open Generator
                <ArrowUpRight size={17} />
              </button>
            </div>

            <div className="tool-decoration" aria-hidden="true">
              <div className="decoration-sheet">
                <span></span>
                <span></span>
                <span></span>
                <div className="decoration-play">
                  <Play size={28} fill="currentColor" />
                </div>
              </div>
              <Clapperboard size={80} className="decoration-clapper" />
              <Sparkles size={22} className="decoration-sparkle" />
            </div>

          </div>

          {/* RECENT PROJECTS */}
          <div className="recent-projects-section">

            <div className="section-heading">
              <div>
                <h2>Recent Projects</h2>
                <p>Your latest saved projects.</p>
              </div>

              <button
                className="view-all-button"
                onClick={() => onNavigate("My Projects")}
              >
                View All
                <ArrowRight size={16} />
              </button>
            </div>

            {projects.length > 0 ? (
              <div className="recent-projects">

                {projects.slice(0, 3).map((project) => (
                  <div className="recent-project" key={project.id}>

                    <div className="project-file-icon">
                      <FileText size={21} />
                    </div>

                    <div className="recent-project-info">
                      <h3>{project.title}</h3>
                      <p>{project.projectType || "AI Project"}</p>
                    </div>

                    <span className="project-status">
                      {project.status}
                    </span>

                  </div>
                ))}

              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">
                  <FileText size={26} />
                </div>

                <h3>Your projects will appear here</h3>
                <p>Start creating your first AI-powered project.</p>

                <button
                  className="tool-action"
                  onClick={() => onNavigate("AI Script Generator")}
                >
                  Start Creating
                  <ArrowUpRight size={16} />
                </button>
              </div>
            )}

          </div>

        </div>

        {/* RECENT ACTIVITY */}
        <aside className="dashboard-side-panel">

          <div className="side-panel-heading">
            <div className="side-panel-title">
              <div className="activity-icon">
                <Clock3 size={21} />
              </div>
              <h2>Recent Activity</h2>
            </div>
          </div>

          {activities.length > 0 ? (
            <div className="activity-list">
              {activities.slice(0, 5).map((activity, index) => {
                const presentation = getActivityPresentation(activity.type);
                const ActivityIcon = presentation.icon;

                return (
                  <div
                    className="activity-row"
                    key={`${activity.type || "activity"}-${activity.projectId || activity.createdAt || index}-${index}`}
                  >
                    <div className={`activity-item-icon ${presentation.color}`}>
                      <ActivityIcon size={20} />
                    </div>

                    <div className="activity-item-info">
                      <h3>{activity.title || "Activity"}</h3>
                      <p>{activity.description || "An update occurred in your workspace."}</p>
                    </div>

                    <span className="activity-time">
                      {formatActivityTime(activity.createdAt)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="activity-empty">
              <Clock3 size={28} />
              <h3>No recent activity yet</h3>
              <p>Your generated scripts, project updates and credit transactions will appear here.</p>
            </div>
          )}

          <div className="activity-footer">
            <div>
              <span className="status-dot"></span>
              Activity updates from your workspace
            </div>
            <button
              onClick={() => onNavigate("Credits")}
              className="overview-link"
            >
              Manage Credits
              <ArrowUpRight size={15} />
            </button>
          </div>

        </aside>

      </section>

    </div>
  );
}


function getActivityPresentation(type) {
  switch (type) {
    case "SCRIPT_GENERATED":
      return { icon: WandSparkles, color: "purple" };

    case "CREDIT_DEBIT":
      return { icon: Coins, color: "green" };

    case "CREDIT_REFUND":
    case "CREDIT_REFUNDED":
      return { icon: RefreshCw, color: "green" };

    case "PROJECT_CREATED":
    case "PROJECT_SAVED":
    case "PROJECT_UPDATED":
      return { icon: FolderOpen, color: "blue" };

    default:
      return { icon: FileText, color: "purple" };
  }
}

function formatActivityTime(timestamp) {
  if (!timestamp) return "";

  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";

  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));

  if (elapsedSeconds < 60) return "Just now";

  const minutes = Math.floor(elapsedSeconds / 60);
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;

  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short"
  });
}


function StatCard({ title, value, icon: Icon, color, note }) {
  return (
    <div className={`stat-card stat-${color}`}>

      <div className="stat-icon">
        <Icon size={27} />
      </div>

      <div className="stat-details">
        <p>{title}</p>
        <h2>{value}</h2>
        <small>{note}</small>
      </div>

      <StatArtwork type={color} />

    </div>
  );
}

function StatArtwork({ type }) {
  return (
    <div className={`stat-artwork artwork-${type}`}>

      {type === "purple" && (
        <svg viewBox="0 0 120 100" fill="none">
          <path
            d="M13 29L24 13H69L83 29"
            fill="#C7A8FF"
            stroke="#9460F5"
            strokeWidth="3"
          />
          <rect x="9" y="29" width="88" height="56"
            rx="13" fill="#A77AF6" />
          <path d="M9 42L25 32H97V72Q97 85 84 85H22Q9 85 9 72Z"
            fill="url(#folder1)" />
          <path d="M26 13H68L83 29H16Z"
            fill="#D8C4FF" />
          <rect x="24" y="42" width="86" height="48"
            rx="12" fill="#8955ED" />
          <path d="M24 53L39 43H110V78Q110 90 98 90H36Q24 90 24 78Z"
            fill="url(#folder2)" />
          <defs>
            <linearGradient id="folder1" x1="9" y1="29" x2="97" y2="85">
              <stop stopColor="#C8A9FF"/>
              <stop offset="1" stopColor="#8451E8"/>
            </linearGradient>
            <linearGradient id="folder2" x1="24" y1="43" x2="110" y2="90">
              <stop stopColor="#B78CFF"/>
              <stop offset="1" stopColor="#7541DE"/>
            </linearGradient>
          </defs>
        </svg>
      )}

      {type === "green" && (
        <svg viewBox="0 0 120 100" fill="none">
          <ellipse cx="48" cy="76" rx="28" ry="10" fill="#00A981"/>
          <path d="M20 62V76C20 82 32 87 48 87S76 82 76 76V62"
            fill="#08C6A0"/>
          <ellipse cx="48" cy="62" rx="28" ry="10" fill="#46E3C1"/>
          <path d="M20 45V60C20 66 32 71 48 71S76 66 76 60V45"
            fill="#00B990"/>
          <ellipse cx="48" cy="45" rx="28" ry="10" fill="#5BE8CB"/>
          <path d="M20 29V44C20 50 32 55 48 55S76 50 76 44V29"
            fill="#00A982"/>
          <ellipse cx="48" cy="29" rx="28" ry="10" fill="#61EBD0"/>
          <circle cx="86" cy="69" r="24" fill="#00A982"/>
          <circle cx="86" cy="69" r="18" fill="#20D5B0"/>
          <path d="M86 55L90 64L100 65L93 72L95 82L86 77L77 82L79 72L72 65L82 64Z"
            fill="white"/>
        </svg>
      )}

      {type === "blue" && (
        <svg viewBox="0 0 120 100" fill="none">
          <path d="M37 72L80 29" stroke="#2589EF" strokeWidth="12"
            strokeLinecap="round"/>
          <path d="M70 18L91 39L103 27L82 6Z"
            fill="#72B9FF"/>
          <path d="M28 81L39 70L46 77L35 88L22 91Z"
            fill="#2589EF"/>
          <path d="M27 19L30 29L40 32L30 36L27 46L23 36L13 32L23 29Z"
            fill="#56A9FF"/>
          <path d="M92 57L95 66L104 69L95 72L92 81L89 72L80 69L89 66Z"
            fill="#56A9FF"/>
          <path d="M54 8L57 17L66 20L57 23L54 32L51 23L42 20L51 17Z"
            fill="#8CCAFF"/>
        </svg>
      )}

    </div>
  );
}

