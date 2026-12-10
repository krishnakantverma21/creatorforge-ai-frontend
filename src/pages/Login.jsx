
import { useState } from "react";

import {
  Sparkles,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  KeyRound,
  CheckCircle2
} from "lucide-react";

import api from "../services/api";
import "../styles/login.css";

export default function Login({
  onLogin,
  onSignup,
  initialEmail = ""
}) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // forgot password states
  const [forgotMode, setForgotMode] = useState(false);
  const [resetStep, setResetStep] = useState("email");

  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const getErrorMessage = (err, fallback) => {
    return (
      err.response?.data?.detail ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      fallback
    );
  };

  // LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email: email.trim(),
        password
      });

      const data = response.data;

      if (!data.accessToken || !data.user) {
        throw new Error("Invalid login response from server.");
      }

      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("user", JSON.stringify(data.user));

      onLogin(data.user);

    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Login failed. Please check your email and password."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // SEND OTP
  const handleForgotPassword = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await api.post("/auth/forgot-password", {
        email: email.trim()
      });

      setResetStep("otp");

      setSuccess(
        "If an account exists with this email, a password reset code has been sent."
      );

    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to send the reset code. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // VERIFY OTP AND RESET PASSWORD
  const handleResetPassword = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (otp.length !== 6) {
      setError("Please enter the complete six-digit OTP.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/reset-password", {
        email: email.trim(),
        otp: otp.trim(),
        newPassword
      });

      setResetStep("success");
      setPassword(newPassword);

      setSuccess("Your password has been reset successfully.");

    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Password reset failed. Please check your OTP and try again."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // OPEN FORGOT PASSWORD
  const openForgotPassword = () => {
    setForgotMode(true);
    setResetStep("email");
    setError("");
    setSuccess("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
  };

  // BACK TO LOGIN
  const backToLogin = () => {
    setForgotMode(false);
    setResetStep("email");
    setError("");
    setSuccess("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
  };

  // BRAND
  const Brand = () => (
    <div className="auth-brand">
      <div className="auth-logo">
        <Sparkles size={25} />
      </div>

      <h2>
        CreatorForge <span>AI</span>
      </h2>
    </div>
  );

  return (
    <div className="auth-page">
      <div className="auth-card">

        <Brand />

        {/* NORMAL LOGIN */}
        {!forgotMode && (
          <>
            <div className="auth-heading">
              <h1>Welcome back!</h1>
              <p>
                Sign in to continue your creative journey.
              </p>
            </div>

            <form onSubmit={handleLogin}>
              <label>Email Address</label>

              <div className="auth-input">
                <Mail size={18} />

                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <label>Password</label>

              <div className="auth-input">
                <Lock size={18} />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />
                  }
                </button>
              </div>

              <div className="forgot-password-row">
                <button
                  type="button"
                  onClick={openForgotPassword}
                >
                  Forgot Password?
                </button>
              </div>

              {error && (
                <div className="auth-error">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <p className="auth-switch">
              Don't have an account?{" "}
              <button type="button" onClick={onSignup}>
                Create Account
              </button>
            </p>

            <p className="auth-footer">
              AI-powered creativity, all in one place.
            </p>
          </>
        )}

        {/* FORGOT PASSWORD - EMAIL */}
        {forgotMode && resetStep === "email" && (
          <>
            <div className="auth-heading">
              <h1>Forgot Password?</h1>
              <p>
                Enter your registered email address.
                We'll send you a password reset code.
              </p>
            </div>

            <form onSubmit={handleForgotPassword}>
              <label>Email Address</label>

              <div className="auth-input">
                <Mail size={18} />

                <input
                  type="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              {error && (
                <div className="auth-error">{error}</div>
              )}

              {success && (
                <div className="auth-success">{success}</div>
              )}

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? "Sending code..." : "Send Reset Code"}
              </button>
            </form>

            <button
              type="button"
              className="auth-back"
              onClick={backToLogin}
            >
              <ArrowLeft size={16} />
              Back to Login
            </button>
          </>
        )}

        {/* FORGOT PASSWORD - OTP AND NEW PASSWORD */}
        {forgotMode && resetStep === "otp" && (
          <>
            <div className="auth-heading">
              <div className="reset-icon">
                <KeyRound size={25} />
              </div>

              <h1>Reset Your Password</h1>

              <p>
                Enter the six-digit code sent to
                <strong> {email}</strong>.
              </p>
            </div>

            <form onSubmit={handleResetPassword}>
              <label>Verification Code</label>

              <div className="auth-input">
                <KeyRound size={18} />

                <input
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  maxLength={6}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                />
              </div>

              <label>New Password</label>

              <div className="auth-input">
                <Lock size={18} />

                <input
                  type={showNewPassword ? "text" : "password"}
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowNewPassword(!showNewPassword)
                  }
                  aria-label="Toggle new password visibility"
                >
                  {showNewPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />
                  }
                </button>
              </div>

              <label>Confirm New Password</label>

              <div className="auth-input">
                <Lock size={18} />

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  required
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />
                  }
                </button>
              </div>

              {error && (
                <div className="auth-error">{error}</div>
              )}

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? "Resetting password..." : "Reset Password"}
              </button>
            </form>

            <button
              type="button"
              className="auth-back"
              onClick={() => {
                setResetStep("email");
                setOtp("");
                setError("");
                setSuccess("");
              }}
            >
              <ArrowLeft size={16} />
              Back
            </button>
          </>
        )}

        {/* PASSWORD RESET SUCCESS */}
        {forgotMode && resetStep === "success" && (
          <div className="reset-success-section">
            <div className="reset-success-icon">
              <CheckCircle2 size={42} />
            </div>

            <div className="auth-heading">
              <h1>Password Reset!</h1>

              <p>
                Your password has been changed successfully.
                You can now sign in using your new password.
              </p>
            </div>

            <button
              type="button"
              className="auth-submit"
              onClick={backToLogin}
            >
              Continue to Login
            </button>
          </div>
        )}

        {forgotMode && (
          <p className="auth-footer">
            Secure account recovery by CreatorForge AI.
          </p>
        )}

      </div>
    </div>
  );
}
