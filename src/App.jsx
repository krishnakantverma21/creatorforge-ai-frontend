
import { useEffect, useState, useCallback } from "react";

import {
  LayoutDashboard,
  WandSparkles,
  Image as ImageIcon,
  FolderOpen,
  Coins,
  Settings as SettingsIcon,
  Activity,
  Bell,
  Check,
  CheckCheck,
  Trash2,
  RefreshCw,
  Sparkles,
  Menu,
  X,
  LogOut
} from "lucide-react";

// =====================================
// PAGE COMPONENTS
// =====================================
import PublicHome from "./pages/PublicHome";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import ScriptGenerator from "./pages/ScriptGenerator";
import ImageGenerator from "./pages/ImageGenerator";
import Projects from "./pages/Projects";
import Credits from "./pages/Credits";
import SettingsPage from "./pages/Settings";
import ActivityHistory from "./pages/ActivityHistory";

// =====================================
// API SERVICE
// =====================================

import api from "./services/api";

// =====================================
// GLOBAL STYLES
// =====================================

import "./styles/dashboard.css";
import "./styles/notifications.css";


function App() {

  // =====================================
  // AUTHENTICATION STATE
  // =====================================

  const [user, setUser] = useState(() => {

    const token = localStorage.getItem("accessToken");

    if (!token) return null;

    try {

      return JSON.parse(
        localStorage.getItem("user") || "null"
      );

    } catch {

      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");

      return null;
    }

  });


  // =====================================
  // LOGIN / SIGNUP NAVIGATION
  // =====================================

  const [authPage, setAuthPage] = useState("login");
  const [showPublicHome, setShowPublicHome] = useState(true);

  const [signupEmail, setSignupEmail] = useState("");


  // =====================================
  // DASHBOARD STATE
  // =====================================

  const [activePage, setActivePage] = useState("Dashboard");

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [credits, setCredits] = useState(null);

  const [profilePicture, setProfilePicture] = useState(null);

  // =====================================
  // NOTIFICATION CENTER STATE
  // =====================================

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");



  // =====================================
  // FETCH REAL CREDIT BALANCE
  // =====================================

  useEffect(() => {

    if (!user) {

      setCredits(null);

      return;
    }

    let active = true;

    const fetchCredits = async () => {

      try {

        const response = await api.get("/credits/balance");

        if (active) {
          setCredits(response.data.balance);
        }

      } catch (error) {

        console.error(
          "Unable to fetch credit balance:",
          error
        );

      }

    };

    fetchCredits();

    return () => {
      active = false;
    };

  }, [user]);


  // =====================================
  // FETCH AUTHENTICATED PROFILE PICTURE
  // =====================================

  useEffect(() => {

    let active = true;
    let imageUrl = null;

    const fetchProfilePicture = async () => {

      if (!user || !user.profilePictureUrl) {
        setProfilePicture(null);
        return;
      }

      try {

        const response = await api.get(
          "/users/me/profile-picture",
          { responseType: "blob" }
        );

        if (!active) return;

        imageUrl = URL.createObjectURL(response.data);

        setProfilePicture(imageUrl);

      } catch (error) {

        if (active) {
          setProfilePicture(null);

          if (error.response?.status !== 404) {
            console.error(
              "Unable to load profile picture:",
              error
            );
          }
        }

      }

    };

    fetchProfilePicture();

    return () => {

      active = false;

      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }

    };

  }, [user]);


  // =====================================

  // =====================================
  // FETCH NOTIFICATIONS
  // =====================================

  const fetchNotifications = useCallback(async (showLoading = false) => {
    if (!user) return;

    if (showLoading) setNotificationsLoading(true);
    setNotificationError("");

    try {
      const [listResponse, countResponse] = await Promise.all([
        api.get("/notifications"),
        api.get("/notifications/unread-count")
      ]);

      setNotifications(Array.isArray(listResponse.data) ? listResponse.data : []);
      setUnreadCount(Number(countResponse.data?.unreadCount || 0));
    } catch (error) {
      console.error("Unable to fetch notifications:", error);
      setNotificationError("Unable to load notifications. Please try again.");
    } finally {
      if (showLoading) setNotificationsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setNotificationsOpen(false);
      return;
    }

    fetchNotifications();

    // Refresh periodically so new notifications appear automatically.
    const intervalId = window.setInterval(() => {
      fetchNotifications();
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, [user, fetchNotifications]);

  // =====================================
  // NOTIFICATION ACTIONS
  // =====================================

  const handleToggleNotifications = () => {
    const nextOpen = !notificationsOpen;
    setNotificationsOpen(nextOpen);

    if (nextOpen) fetchNotifications(true);
  };

  const handleMarkNotificationRead = async (notificationId) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`);

      setNotifications((current) =>
        current.map((item) =>
          item.id === notificationId ? { ...item, read: true } : item
        )
      );

      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (error) {
      console.error("Unable to mark notification as read:", error);
      setNotificationError("Unable to update this notification.");
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await api.patch("/notifications/read-all");

      setNotifications((current) =>
        current.map((item) => ({ ...item, read: true }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Unable to mark all notifications as read:", error);
      setNotificationError("Unable to mark all notifications as read.");
    }
  };

  const handleDeleteNotification = async (notificationId) => {
    const notification = notifications.find((item) => item.id === notificationId);

    try {
      await api.delete(`/notifications/${notificationId}`);

      setNotifications((current) =>
        current.filter((item) => item.id !== notificationId)
      );

      if (notification && !notification.read) {
        setUnreadCount((current) => Math.max(0, current - 1));
      }
    } catch (error) {
      console.error("Unable to delete notification:", error);
      setNotificationError("Unable to delete this notification.");
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "SCRIPT_GENERATED":
        return <WandSparkles size={18} />;
      case "CREDIT_DEBIT":
      case "CREDIT_REFUND":
        return <Coins size={18} />;
      case "PROJECT_CREATED":
      case "PROJECT_UPDATED":
        return <FolderOpen size={18} />;
      default:
        return <Bell size={18} />;
    }
  };

  const formatNotificationTime = (dateValue) => {
    if (!dateValue) return "";

    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(date);
  };


  // LOGOUT
  // =====================================

  const handleLogout = () => {

    localStorage.removeItem("accessToken");

    localStorage.removeItem("user");

    setUser(null);

    setCredits(null);

    setProfilePicture(null);
    setNotifications([]);
    setUnreadCount(0);
    setNotificationsOpen(false);

    setAuthPage("login");

    setShowPublicHome(true);

    setActivePage("Dashboard");

    setSidebarOpen(false);

  };


  // =====================================
  // LOGIN / SIGNUP SCREENS
  // =====================================

  if (!user) {

    // Show the public landing page before authentication.
    if (showPublicHome) {
      return (
        <PublicHome
          onLogin={() => {
            setAuthPage("login");
            setShowPublicHome(false);
          }}
          onSignup={() => {
            setAuthPage("signup");
            setShowPublicHome(false);
          }}
        />
      );
    }

    // Signup screen.
    if (authPage === "signup") {
      return (
        <Signup
          onLogin={(email) => {
            setSignupEmail(email || "");
            setAuthPage("login");
          }}
        />
      );
    }

    // Login screen.
    return (
      <Login
        onLogin={(loggedInUser) => {
          setUser(loggedInUser);
          setSignupEmail("");
        }}
        onSignup={() => setAuthPage("signup")}
        initialEmail={signupEmail}
      />
    );
  }

  // =====================================
  // SIDEBAR NAVIGATION
  // =====================================

  const navigation = [

    {
      name: "Dashboard",
      icon: LayoutDashboard
    },

    {
      name: "AI Script Generator",
      icon: WandSparkles
    },

    {
      name: "AI Image Generator",
      icon: ImageIcon
    },

    {
      name: "My Projects",
      icon: FolderOpen
    },

    {
      name: "Activity History",
      icon: Activity
    },

    {
      name: "Credits",
      icon: Coins
    },

    {
      name: "Settings",
      icon: SettingsIcon
    }

  ];


  // =====================================
  // USER INFORMATION
  // =====================================

  const displayName =
    user.displayName || user.name || "Creator";

  const initials = displayName

    .split(" ")

    .filter(Boolean)

    .map((part) => part[0])

    .join("")

    .slice(0, 2)

    .toUpperCase();


  // =====================================
  // PAGE NAVIGATION
  // =====================================

  const handleNavigation = (page) => {

    setActivePage(page);

    setSidebarOpen(false);

  };


  // =====================================
  // UPDATE USER PROFILE
  // =====================================

  const handleProfileUpdate = (updatedProfile) => {

    const updatedUser = {
      ...user,
      ...updatedProfile
    };

    setUser(updatedUser);

    localStorage.setItem(
      "user",
      JSON.stringify(updatedUser)
    );

  };


  // =====================================
  // AVATAR DISPLAY
  // =====================================

  const renderAvatar = () => {

    if (profilePicture) {

      return (
        <img
          src={profilePicture}
          alt="Profile"
          className="app-profile-picture"
        />
      );

    }

    return initials;

  };


  // =====================================
  // MAIN APPLICATION
  // =====================================

  return (

    <div className="app-layout">


      {/* =====================================
          SIDEBAR
      ===================================== */}

      <aside

        className={`sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}

      >

        {/* BRAND */}

        <div className="brand">

          <div className="brand-icon">

            <Sparkles size={22} />

          </div>

          <span>

            CreatorForge <b>AI</b>

          </span>

          <button

            className="mobile-close"

            onClick={() => setSidebarOpen(false)}

            aria-label="Close sidebar"

          >

            <X size={20} />

          </button>

        </div>


        {/* NAVIGATION LABEL */}

        <p className="nav-label">

          WORKSPACE

        </p>


        {/* SIDEBAR MENU */}

        <nav>

          {navigation.map(({ name, icon: Icon }) => (

            <button

              key={name}

              className={`nav-item ${
                activePage === name ? "active" : ""
              }`}

              onClick={() => handleNavigation(name)}

            >

              <Icon size={19} />

              <span>{name}</span>

            </button>

          ))}

        </nav>


        {/* SIDEBAR BOTTOM */}

        <div className="sidebar-bottom">


          {/* HELP CARD */}

          <div className="help-card">

            <Sparkles size={20} />

            <strong>

              Create without limits

            </strong>

            <p>

              Your creative journey starts here.

            </p>

          </div>


          {/* USER PROFILE */}

          <div className="profile">

            <div className="avatar">

              {renderAvatar()}

            </div>

            <div>

              <strong>{displayName}</strong>

              <small>{user.email}</small>

            </div>

          </div>

        </div>

      </aside>


      {/* =====================================
          MOBILE SIDEBAR OVERLAY
      ===================================== */}

      {sidebarOpen && (

        <div

          className="sidebar-overlay"

          onClick={() => setSidebarOpen(false)}

        />

      )}


      {/* =====================================
          MAIN CONTENT
      ===================================== */}

      <main className="main-content">


        {/* TOP HEADER */}

        <header className="topbar">


          {/* MOBILE MENU */}

          <button

            className="mobile-menu"

            onClick={() => setSidebarOpen(true)}

            aria-label="Open sidebar"

          >

            <Menu size={22} />

          </button>


          {/* BREADCRUMB */}

          <div className="breadcrumb">

            Workspace / <b>{activePage}</b>

          </div>


          {/* HEADER ACTIONS */}

          <div className="topbar-right">


            {/* LIVE CREDIT BALANCE */}

            <div className="credit-pill">

              <Coins size={17} />

              <span>

                {credits === null

                  ? "Credits"

                  : `${credits} Credits`

                }

              </span>

            </div>


            {/* NOTIFICATIONS */}

            <div className="notification-menu">
              <button
                className={`icon-button notification-trigger ${
                  notificationsOpen ? "notification-trigger-active" : ""
                }`}
                title="Notifications"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                aria-expanded={notificationsOpen}
                onClick={handleToggleNotifications}
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="notification-count">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <>
                  <button
                    className="notification-dismiss"
                    aria-label="Close notifications"
                    onClick={() => setNotificationsOpen(false)}
                  />

                  <section className="notification-dropdown" aria-label="Notifications">
                    <div className="notification-dropdown-header">
                      <div>
                        <h3>Notifications</h3>
                        <p>
                          {unreadCount === 0
                            ? "You're all caught up"
                            : `${unreadCount} unread ${
                                unreadCount === 1 ? "notification" : "notifications"
                              }`}
                        </p>
                      </div>

                      <button
                        className="notification-refresh"
                        onClick={() => fetchNotifications(true)}
                        title="Refresh notifications"
                        aria-label="Refresh notifications"
                        disabled={notificationsLoading}
                      >
                        <RefreshCw
                          size={17}
                          className={notificationsLoading ? "notification-spinning" : ""}
                        />
                      </button>
                    </div>

                    {notificationError && (
                      <div className="notification-error" role="alert">
                        {notificationError}
                      </div>
                    )}

                    {unreadCount > 0 && notifications.length > 0 && (
                      <button
                        className="notification-mark-all"
                        onClick={handleMarkAllNotificationsRead}
                      >
                        <CheckCheck size={15} />
                        Mark all as read
                      </button>
                    )}

                    <div className="notification-list">
                      {notificationsLoading && notifications.length === 0 ? (
                        <div className="notification-empty">Loading notifications...</div>
                      ) : notifications.length === 0 ? (
                        <div className="notification-empty">
                          <Bell size={25} />
                          <strong>No notifications yet</strong>
                          <span>We'll let you know when something happens.</span>
                        </div>
                      ) : (
                        notifications.map((notification) => (
                          <article
                            key={notification.id}
                            className={`notification-item ${
                              notification.read ? "notification-read" : "notification-unread"
                            }`}
                          >
                            <div className={`notification-item-icon notification-type-${String(
                              notification.type || "general"
                            ).toLowerCase()}`}>
                              {getNotificationIcon(notification.type)}
                            </div>

                            <div className="notification-item-content">
                              <div className="notification-item-title-row">
                                <strong>{notification.title}</strong>
                                {!notification.read && (
                                  <span className="notification-unread-dot" />
                                )}
                              </div>

                              <p>{notification.message}</p>
                              <time>{formatNotificationTime(notification.createdAt)}</time>

                              <div className="notification-item-actions">
                                {!notification.read && (
                                  <button
                                    onClick={() => handleMarkNotificationRead(notification.id)}
                                  >
                                    <Check size={14} />
                                    Mark as read
                                  </button>
                                )}

                                <button
                                  className="notification-delete"
                                  onClick={() => handleDeleteNotification(notification.id)}
                                >
                                  <Trash2 size={14} />
                                  Delete
                                </button>
                              </div>
                            </div>
                          </article>
                        ))
                      )}
                    </div>

                    <div className="notification-dropdown-footer">
                      <button
                        onClick={() => {
                          setNotificationsOpen(false);
                          handleNavigation("Activity History");
                        }}
                      >
                        View activity history
                      </button>
                    </div>
                  </section>
                </>
              )}
            </div>


            {/* USER AVATAR */}

            <div className="avatar">

              {renderAvatar()}

            </div>


            {/* LOGOUT */}

            <button

              className="icon-button"

              title="Logout"

              aria-label="Logout"

              onClick={handleLogout}

            >

              <LogOut size={19} />

            </button>

          </div>

        </header>


        {/* =====================================
            PAGE CONTENT
        ===================================== */}

        <div className="page-content">


          {/* DASHBOARD */}

          {activePage === "Dashboard" && (

            <Dashboard

              onNavigate={handleNavigation}

            />

          )}


          {/* AI SCRIPT GENERATOR */}

          {activePage === "AI Script Generator" && (

            <ScriptGenerator

              onCreditsUpdate={setCredits}

            />

          )}


          {/* AI IMAGE GENERATOR */}

          {activePage === "AI Image Generator" && (

            <ImageGenerator />

          )}


          {/* MY PROJECTS */}

          {activePage === "My Projects" && (

            <Projects />

          )}


          {/* ACTIVITY HISTORY */}

          {activePage === "Activity History" && (

            <ActivityHistory />

          )}


          {/* CREDITS MANAGEMENT */}

          {activePage === "Credits" && (

            <Credits />

          )}


          {/* SETTINGS PAGE */}

          {activePage === "Settings" && (

            <SettingsPage

              onProfileUpdate={handleProfileUpdate}

            />

          )}


          {/* OTHER PAGES */}

          {activePage !== "Dashboard" &&

            activePage !== "AI Script Generator" &&

            activePage !== "AI Image Generator" &&

            activePage !== "My Projects" &&

            activePage !== "Activity History" &&

            activePage !== "Credits" &&

            activePage !== "Settings" && (

              <section className="placeholder-page">

                <div className="tool-icon">

                  <Sparkles size={27} />

                </div>

                <h1>{activePage}</h1>

                <p>

                  This section is being prepared.
                  We'll connect it to your backend next.

                </p>

                <button

                  className="primary-button"

                  onClick={() =>
                    handleNavigation("Dashboard")
                  }

                >

                  Back to Dashboard

                </button>

              </section>

            )}

        </div>

      </main>

    </div>

  );

}


export default App;
