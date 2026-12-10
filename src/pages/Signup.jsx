
import { useState } from "react";

import {
  Sparkles,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle
} from "lucide-react";

import api from "../services/api";
import "../styles/signup.css";

const gmailPattern =
  /^(?!.*\.\.)[a-z0-9](?:[a-z0-9.]{0,28}[a-z0-9])?@gmail\.com$/i;

export default function Signup({ onLogin }) {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSignup = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const normalizedEmail = email.trim().toLowerCase();

    // Check Gmail domain
    if (!normalizedEmail.endsWith("@gmail.com")) {
      setError(
        "Only Gmail addresses ending in @gmail.com are allowed."
      );
      return;
    }

    // Check proper Gmail format
    if (!gmailPattern.test(normalizedEmail)) {
      setError(
        "Please enter a valid Gmail address. Check the username and avoid consecutive, leading or trailing dots."
      );
      return;
    }

    // Check display name
    if (displayName.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (displayName.trim().length > 80) {
      setError("Name cannot exceed 80 characters.");
      return;
    }

    // Check password
    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password.length > 72) {
      setError("Password cannot exceed 72 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/register", {
        email: normalizedEmail,
        password,
        displayName: displayName.trim()
      });

      setEmail(normalizedEmail);

      setSuccess(
        "Your account has been created successfully!"
      );

      setTimeout(() => {
        onLogin(normalizedEmail);
      }, 1200);

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-card">

        {/* BRAND */}
        <div className="signup-brand">
          <div className="signup-logo">
            <Sparkles size={25} />
          </div>

          <h2>
            CreatorForge <span>AI</span>
          </h2>
        </div>

        {/* HEADING */}
        <div className="signup-heading">
          <h1>Create your account</h1>
          <p>
            Start turning your ideas into amazing content.
          </p>
        </div>

        <form onSubmit={handleSignup}>

          {/* FULL NAME */}
          <label>Full Name</label>

          <div className="signup-input">
            <User size={18} />

            <input
              type="text"
              placeholder="Enter your full name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              minLength={2}
              maxLength={80}
              required
              autoComplete="name"
            />
          </div>

          {/* EMAIL */}
          <label>Email Address</label>

          <div className="signup-input">
            <Mail size={18} />

            <input
              type="email"
              placeholder="Enter your Gmail address"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              maxLength={40}
              required
              autoComplete="email"
            />
          </div>

          <p className="signup-email-hint">
            <Mail size={13} />
            Only Gmail addresses (@gmail.com) are accepted.
          </p>

          {/* PASSWORD */}
          <label>Password</label>

          <div className="signup-input">
            <Lock size={18} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
              autoComplete="new-password"
            />

            <button
              type="button"
              className="signup-password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label="Toggle password visibility"
            >
              {showPassword
                ? <EyeOff size={18} />
                : <Eye size={18} />}
            </button>
          </div>

          {/* CONFIRM PASSWORD */}
          <label>Confirm Password</label>

          <div className="signup-input">
            <Lock size={18} />

            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
              autoComplete="new-password"
            />

            <button
              type="button"
              className="signup-password-toggle"
              onClick={() =>
                setShowConfirmPassword(!showConfirmPassword)
              }
              aria-label="Toggle confirm password visibility"
            >
              {showConfirmPassword
                ? <EyeOff size={18} />
                : <Eye size={18} />}
            </button>
          </div>

          {/* ERROR */}
          {error && (
            <div className="signup-error">
              {error}
            </div>
          )}

          {/* SUCCESS */}
          {success && (
            <div className="signup-success">
              <CheckCircle size={17} />
              {success}
            </div>
          )}

          {/* SUBMIT */}
          <button
            type="submit"
            className="signup-submit"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        {/* LOGIN NAVIGATION */}
        <p className="signup-switch">
          Already have an account?{" "}

          <button
            type="button"
            onClick={() => onLogin()}
          >
            Sign In
          </button>
        </p>

        <p className="signup-footer">
          AI-powered creativity, all in one place.
        </p>

      </div>
    </div>
  );
}
