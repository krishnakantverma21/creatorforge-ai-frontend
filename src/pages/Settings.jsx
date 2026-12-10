
import { useEffect, useState, useCallback } from "react";
import Cropper from "react-easy-crop";

import {
  UserRound,
  ShieldCheck,
  CalendarDays,
  Save,
  LockKeyhole,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Camera,
  Upload,
  Trash2,
  X,
  ZoomIn,
  ZoomOut
} from "lucide-react";

import api from "../services/api";
import "../styles/settings.css";

// Convert the selected crop area into a JPEG image.
const createCroppedImage = (imageSrc, croppedAreaPixels) => {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;

      context.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        croppedAreaPixels.width,
        croppedAreaPixels.height
      );

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Unable to crop image"));
            return;
          }

          resolve(blob);
        },
        "image/jpeg",
        0.92
      );
    };

    image.onerror = () => reject(
      new Error("Unable to load selected image")
    );

    image.src = imageSrc;
  });
};

function Settings({ onProfileUpdate }) {
  const [profile, setProfile] = useState(null);
  const [displayName, setDisplayName] = useState("");

  const [profilePicture, setProfilePicture] = useState(null);
  const [pictureLoading, setPictureLoading] = useState(false);
  const [pictureError, setPictureError] = useState("");
  const [pictureMessage, setPictureMessage] = useState("");

  const [selectedImage, setSelectedImage] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [cropSaving, setCropSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Load the profile picture using the authenticated API.
  const loadProfilePicture = useCallback(async () => {
    try {
      const response = await api.get(
        "/users/me/profile-picture",
        { responseType: "blob" }
      );

      const imageUrl = URL.createObjectURL(response.data);

      setProfilePicture((previousUrl) => {
        if (previousUrl) {
          URL.revokeObjectURL(previousUrl);
        }

        return imageUrl;
      });
    } catch (error) {
      if (error.response?.status === 404) {
        setProfilePicture(null);
      } else {
        console.error("Unable to load profile picture:", error);
      }
    }
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);

      const response = await api.get("/users/me");

      setProfile(response.data);
      setDisplayName(response.data.displayName || "");

      if (response.data.profilePictureUrl) {
        await loadProfilePicture();
      }
    } catch (error) {
      setProfileError(
        error.response?.data?.message ||
        "Unable to load your profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();

    return () => {
      if (profilePicture) {
        URL.revokeObjectURL(profilePicture);
      }
    };
    // Initial profile load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // =====================================
  // PROFILE PICTURE SELECTION
  // =====================================

  const handleImageSelection = (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    setPictureError("");
    setPictureMessage("");

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
      setPictureError("Please select a JPEG or PNG image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPictureError("Image size must not exceed 5 MB.");
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    setSelectedImage(imageUrl);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  };

  const onCropComplete = useCallback((_, croppedPixels) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const closeCropper = () => {
    if (selectedImage) {
      URL.revokeObjectURL(selectedImage);
    }

    setSelectedImage(null);
    setCroppedAreaPixels(null);
    setZoom(1);
  };

  const saveCroppedPicture = async () => {
    if (!selectedImage || !croppedAreaPixels) {
      setPictureError("Please select and crop an image first.");
      return;
    }

    try {
      setCropSaving(true);
      setPictureError("");
      setPictureMessage("");

      const croppedBlob = await createCroppedImage(
        selectedImage,
        croppedAreaPixels
      );

      const formData = new FormData();

      formData.append(
        "file",
        croppedBlob,
        "profile-picture.jpg"
      );

      await api.post(
        "/users/me/profile-picture",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data"
          }
        }
      );

      await loadProfilePicture();

      const updatedProfile = {
        ...profile,
        profilePictureUrl: "/api/v1/users/me/profile-picture"
      };

      setProfile(updatedProfile);

      if (onProfileUpdate) {
        onProfileUpdate(updatedProfile);
      }

      setPictureMessage("Profile picture updated successfully.");

      closeCropper();
    } catch (error) {
      setPictureError(
        error.response?.data?.message ||
        "Unable to upload profile picture. Please try again."
      );
    } finally {
      setCropSaving(false);
    }
  };

  const removeProfilePicture = async () => {
    if (!window.confirm("Are you sure you want to remove your profile picture?")) {
      return;
    }

    try {
      setPictureLoading(true);
      setPictureError("");
      setPictureMessage("");

      await api.delete("/users/me/profile-picture");

      setProfilePicture((previousUrl) => {
        if (previousUrl) {
          URL.revokeObjectURL(previousUrl);
        }

        return null;
      });

      const updatedProfile = {
        ...profile,
        profilePictureUrl: null
      };

      setProfile(updatedProfile);

      if (onProfileUpdate) {
        onProfileUpdate(updatedProfile);
      }

      setPictureMessage("Profile picture removed successfully.");
    } catch (error) {
      setPictureError(
        error.response?.data?.message ||
        "Unable to remove profile picture."
      );
    } finally {
      setPictureLoading(false);
    }
  };

  // =====================================
  // PROFILE UPDATE
  // =====================================

  const handleProfileSubmit = async (event) => {
    event.preventDefault();

    setProfileMessage("");
    setProfileError("");

    const cleanedName = displayName.trim();

    if (cleanedName.length < 2) {
      setProfileError(
        "Display name must contain at least 2 characters."
      );
      return;
    }

    try {
      setSavingProfile(true);

      const response = await api.put("/users/me", {
        displayName: cleanedName
      });

      setProfile((previous) => ({
        ...previous,
        ...response.data
      }));

      setDisplayName(response.data.displayName);

      if (onProfileUpdate) {
        onProfileUpdate(response.data);
      }

      setProfileMessage("Profile updated successfully.");
    } catch (error) {
      setProfileError(
        error.response?.data?.message ||
        "Unable to update profile. Please try again."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  // =====================================
  // PASSWORD UPDATE
  // =====================================

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (newPassword.length < 8 || newPassword.length > 72) {
      setPasswordError(
        "New password must contain between 8 and 72 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(
        "New password and confirmation do not match."
      );
      return;
    }

    try {
      setSavingPassword(true);

      const response = await api.post("/users/me/password", {
        currentPassword,
        newPassword
      });

      setPasswordMessage(
        response.data.message || "Password changed successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setPasswordError(
        error.response?.data?.message ||
        "Unable to change password. Please check your current password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
  };

  const initials = (profile?.displayName || "Creator")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (loading) {
    return (
      <div className="settings-loading">
        <RefreshCw size={24} className="settings-spinner" />
        <p>Loading your settings...</p>
      </div>
    );
  }

  return (
    <div className="settings-page">

      {/* PAGE HEADING */}
      <div className="settings-heading">
        <div>
          <span className="settings-eyebrow">
            ACCOUNT PREFERENCES
          </span>

          <h1>Settings</h1>

          <p>
            Manage your profile and keep your account secure.
          </p>
        </div>

        <div className="settings-heading-icon">
          <ShieldCheck size={27} />
        </div>
      </div>

      {/* PROFILE PICTURE */}
      <section className="settings-card">

        <div className="settings-card-heading">
          <div className="settings-section-icon">
            <Camera size={21} />
          </div>

          <div>
            <h2>Profile Picture</h2>
            <p>
              Personalize your CreatorForge AI account.
            </p>
          </div>
        </div>

        <div className="settings-picture-content">

          <div className="settings-profile-avatar">
            {profilePicture ? (
              <img
                src={profilePicture}
                alt="Your profile"
              />
            ) : (
              <span>{initials}</span>
            )}
          </div>

          <div className="settings-picture-actions">

            <strong>
              {profile?.displayName || "Your Profile"}
            </strong>

            <p>
              Upload a JPEG or PNG image. Maximum size: 5 MB.
            </p>

            <div className="settings-picture-buttons">

              <label className="settings-upload-button">
                <Upload size={16} />
                Change Photo

                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handleImageSelection}
                  hidden
                />
              </label>

              {profilePicture && (
                <button
                  type="button"
                  className="settings-remove-picture"
                  onClick={removeProfilePicture}
                  disabled={pictureLoading}
                >
                  <Trash2 size={16} />
                  {pictureLoading ? "Removing..." : "Remove Photo"}
                </button>
              )}

            </div>

          </div>

        </div>

        {pictureError && (
          <div className="settings-alert settings-alert-error">
            <AlertCircle size={17} />
            {pictureError}
          </div>
        )}

        {pictureMessage && (
          <div className="settings-alert settings-alert-success">
            <CheckCircle2 size={17} />
            {pictureMessage}
          </div>
        )}

      </section>

      {/* PROFILE INFORMATION */}
      <section className="settings-card">

        <div className="settings-card-heading">
          <div className="settings-section-icon">
            <UserRound size={21} />
          </div>

          <div>
            <h2>Profile Information</h2>
            <p>
              Update your personal account information.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit}>

          <div className="settings-form-grid">

            <div className="settings-field">
              <label>Email Address</label>

              <input
                type="email"
                value={profile?.email || ""}
                disabled
              />

              <small>
                Your registered email cannot be changed here.
              </small>
            </div>

            <div className="settings-field">
              <label>Display Name</label>

              <input
                type="text"
                value={displayName}
                onChange={(event) =>
                  setDisplayName(event.target.value)
                }
                placeholder="Enter your display name"
                minLength={2}
                maxLength={80}
                required
              />
            </div>

          </div>

          {profileError && (
            <div className="settings-alert settings-alert-error">
              <AlertCircle size={17} />
              {profileError}
            </div>
          )}

          {profileMessage && (
            <div className="settings-alert settings-alert-success">
              <CheckCircle2 size={17} />
              {profileMessage}
            </div>
          )}

          <div className="settings-form-actions">
            <button
              type="submit"
              className="settings-primary-button"
              disabled={savingProfile}
            >
              <Save size={17} />
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </div>

        </form>
      </section>

      {/* PASSWORD SECURITY */}
      <section className="settings-card">

        <div className="settings-card-heading">
          <div className="settings-section-icon">
            <LockKeyhole size={21} />
          </div>

          <div>
            <h2>Security</h2>
            <p>
              Change your password to protect your account.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit}>

          <div className="settings-password-grid">

            <div className="settings-field">
              <label>Current Password</label>

              <div className="settings-password-input">
                <input
                  type={showCurrent ? "text" : "password"}
                  value={currentPassword}
                  onChange={(event) =>
                    setCurrentPassword(event.target.value)
                  }
                  placeholder="Enter current password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  aria-label="Toggle current password visibility"
                >
                  {showCurrent
                    ? <EyeOff size={18} />
                    : <Eye size={18} />
                  }
                </button>
              </div>
            </div>

            <div className="settings-field">
              <label>New Password</label>

              <div className="settings-password-input">
                <input
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(event) =>
                    setNewPassword(event.target.value)
                  }
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  aria-label="Toggle new password visibility"
                >
                  {showNew
                    ? <EyeOff size={18} />
                    : <Eye size={18} />
                  }
                </button>
              </div>
            </div>

            <div className="settings-field">
              <label>Confirm New Password</label>

              <div className="settings-password-input">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirm
                    ? <EyeOff size={18} />
                    : <Eye size={18} />
                  }
                </button>
              </div>
            </div>

          </div>

          <p className="settings-password-hint">
            Your new password must contain at least 8 characters.
          </p>

          {passwordError && (
            <div className="settings-alert settings-alert-error">
              <AlertCircle size={17} />
              {passwordError}
            </div>
          )}

          {passwordMessage && (
            <div className="settings-alert settings-alert-success">
              <CheckCircle2 size={17} />
              {passwordMessage}
            </div>
          )}

          <div className="settings-form-actions">
            <button
              type="submit"
              className="settings-primary-button"
              disabled={savingPassword}
            >
              <LockKeyhole size={17} />
              {savingPassword ? "Updating..." : "Update Password"}
            </button>
          </div>

        </form>
      </section>

      {/* ACCOUNT INFORMATION */}
      <section className="settings-card">

        <div className="settings-card-heading">
          <div className="settings-section-icon">
            <CalendarDays size={21} />
          </div>

          <div>
            <h2>Account Information</h2>
            <p>
              Details about your CreatorForge AI account.
            </p>
          </div>
        </div>

        <div className="settings-account-grid">

          <div className="settings-account-item">
            <span>Account ID</span>
            <strong>{profile?.id || "Not available"}</strong>
          </div>

          <div className="settings-account-item">
            <span>Account Role</span>
            <strong>{profile?.role || "USER"}</strong>
          </div>

          <div className="settings-account-item">
            <span>Member Since</span>
            <strong>{formatDate(profile?.createdAt)}</strong>
          </div>

        </div>

      </section>

      {/* IMAGE CROPPER MODAL */}
      {selectedImage && (
        <div className="settings-crop-overlay">

          <div className="settings-crop-modal">

            <div className="settings-crop-header">
              <div>
                <h2>Adjust Profile Picture</h2>
                <p>Move and zoom your photo to fit the circle.</p>
              </div>

              <button
                type="button"
                onClick={closeCropper}
                className="settings-crop-close"
                aria-label="Close cropper"
                disabled={cropSaving}
              >
                <X size={21} />
              </button>
            </div>

            <div className="settings-crop-area">
              <Cropper
                image={selectedImage}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>

            <div className="settings-zoom-control">
              <ZoomOut size={19} />

              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(event) =>
                  setZoom(Number(event.target.value))
                }
              />

              <ZoomIn size={19} />

              <span>{zoom.toFixed(1)}x</span>
            </div>

            <div className="settings-crop-actions">
              <button
                type="button"
                className="settings-crop-cancel"
                onClick={closeCropper}
                disabled={cropSaving}
              >
                Cancel
              </button>

              <button
                type="button"
                className="settings-primary-button"
                onClick={saveCroppedPicture}
                disabled={cropSaving || !croppedAreaPixels}
              >
                <Save size={17} />
                {cropSaving ? "Uploading..." : "Save Picture"}
              </button>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}

export default Settings;
