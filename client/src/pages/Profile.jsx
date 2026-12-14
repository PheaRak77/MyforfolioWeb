import { useEffect, useState } from "react";
import api from "../api/axios";
import DashboardNav from "../components/DashboardNav";
import MotionBackground from "../components/MotionBackground";
import AppleFieldError from "../components/AppleFieldError";
import { AppleSpinner } from "../components/AppleLoader";
import { useAuth } from "../context/AuthContext";
import { uploadMediaImage } from "../utils/imageUploader";
import { isLegacyDiskUrl } from "../utils/imageUrl";
import PortfolioImage from "../components/PortfolioImage";
import { clearPublicDataCache } from "../utils/publicDataCache";

const Profile = () => {
  const { user, updateUser } = useAuth();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    dob: "",
    profile_image: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || "",
        phone: user.phone || "",
        dob: user.dob ? user.dob.split("T")[0] : "",
        profile_image: user.profile_image || "",
      });
    }
  }, [user]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (name === "name" && nameError) setNameError("");
  };

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      setError("");
      const result = await uploadMediaImage(file, "/uploads/profile-image", {
        maxWidth: 600,
        maxHeight: 600,
        quality: 0.85,
      });

      setForm((prev) => ({
        ...prev,
        profile_image: result.url,
      }));

      setMessage("Avatar ready — click Save Profile to publish.");
    } catch (err) {
      setError(err.message || "Image processing failed");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!form.name.trim()) {
      setNameError("Enter your display name.");
      return;
    }

    setNameError("");
    setSaving(true);

    try {
      const { data } = await api.put("/users/profile", {
        ...form,
        name: form.name.trim(),
        dob: form.dob || null,
      });

      updateUser(data.user);
      clearPublicDataCache();
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const inputBase =
    "w-full px-4 py-3 rounded-2xl bg-[#f5f5f7]/80 dark:bg-[#0b101d]/80 border text-[#1d1d1f] dark:text-white text-base sm:text-sm focus:outline-none focus:ring-[3px] transition-all";
  const labelBase =
    "block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6e6e73] dark:text-slate-400 mb-1.5";

  return (
    <div className="min-h-[100dvh] bg-[#fafafa] dark:bg-[#070b14] text-[#1d1d1f] dark:text-[#f5f5f7] relative overflow-x-clip selection:bg-[#0071e3] selection:text-white">
      <MotionBackground />

      <div className="relative z-10">
        <DashboardNav />

        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-6 sm:space-y-8 pb-16">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/[0.07] dark:border-white/[0.08] pb-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-amber-600 dark:text-amber-400">
                Admin Studio
              </p>
              <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f] dark:text-white">
                Profile &amp; Identity
              </h1>
              <p className="text-[#6e6e73] dark:text-slate-400 text-sm mt-1">
                Customize your display name, avatar photo, and contact details.
              </p>
            </div>
            <span className="self-start sm:self-auto px-4 py-1.5 rounded-full bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/30 dark:border-amber-400/35 text-amber-700 dark:text-amber-300 text-xs font-bold uppercase tracking-wider shadow-sm">
              {user?.role || "Admin"} Account
            </span>
          </div>

          {/* Alerts */}
          {message && (
            <div className="px-4 py-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-sm font-medium flex items-center gap-2">
              <span>✓</span>
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="px-4 py-3.5 rounded-2xl bg-[#fff5f5] dark:bg-[#ff453a]/10 border border-[#d70015]/25 dark:border-[#ff453a]/30 text-[#d70015] dark:text-[#ff453a] text-sm font-medium flex items-center gap-2">
              <span>⚠</span>
              <span>{error}</span>
            </div>
          )}

          {form.profile_image && isLegacyDiskUrl(form.profile_image) && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300/60 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 text-sm">
              <strong>Action required:</strong> Your profile photo was stored on
              temporary disk. Upload a new photo below and click Save Profile to
              store permanently.
            </div>
          )}

          {/* Profile Card */}
          <div className="relative overflow-hidden rounded-[28px] bg-white/95 dark:bg-[#101727]/95 border border-amber-500/15 dark:border-amber-400/25 shadow-[0_14px_40px_-20px_rgba(217,119,6,0.14)] dark:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] p-6 sm:p-10">
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-amber-500 via-orange-400 to-[#0071e3]"
            />
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {/* Avatar Section */}
              <div>
                <label className={labelBase}>Profile Avatar</label>
                <div className="flex flex-col sm:flex-row items-center gap-6 p-5 rounded-2xl bg-[#f5f5f7]/80 dark:bg-[#0b101d]/80 border border-black/[0.06] dark:border-white/[0.1]">
                  <div className="relative">
                    {form.profile_image ? (
                      <PortfolioImage
                        src={form.profile_image}
                        alt="Profile preview"
                        variant="profile"
                        className="w-24 h-24 rounded-full object-cover ring-4 ring-[#0071e3]/25 dark:ring-[#60a5fa]/30 shadow-lg"
                        fallback={
                          <div className="w-24 h-24 rounded-full bg-[#1d1d1f] dark:bg-white text-white dark:text-[#1d1d1f] flex items-center justify-center text-3xl font-bold shadow-lg">
                            {form.name?.charAt(0)?.toUpperCase() || "A"}
                          </div>
                        }
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-full bg-[#1d1d1f] dark:bg-white text-white dark:text-[#1d1d1f] flex items-center justify-center text-3xl font-bold shadow-lg">
                        {form.name?.charAt(0)?.toUpperCase() || "A"}
                      </div>
                    )}
                    {uploading && (
                      <div className="absolute inset-0 rounded-full bg-black/55 flex items-center justify-center">
                        <AppleSpinner size={24} className="text-white" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2 text-center sm:text-left">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs font-semibold shadow-sm shadow-[#0071e3]/25 cursor-pointer transition-colors">
                      <span>
                        {uploading ? "Uploading…" : "Choose New Photo"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={uploadImage}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                    <p className="text-xs text-[#6e6e73] dark:text-slate-400">
                      Square JPG, PNG, or WebP recommended (max 5MB).
                    </p>
                  </div>
                </div>
              </div>

              {/* Profile Fields */}
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="prof-name" className={labelBase}>
                    Display Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    className={`${inputBase} ${
                      nameError
                        ? "border-[#d70015] dark:border-[#ff453a] bg-[#fff5f5] dark:bg-[#ff453a]/[0.07] focus:ring-[#d70015]/15"
                        : "border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15"
                    }`}
                  />
                  <AppleFieldError message={nameError} />
                </div>

                <div>
                  <label htmlFor="prof-email" className={labelBase}>
                    Email (Read-only)
                  </label>
                  <input
                    id="prof-email"
                    type="text"
                    value={user?.email || ""}
                    disabled
                    className="w-full px-4 py-3 rounded-2xl bg-black/[0.04] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] text-[#6e6e73] dark:text-slate-400 text-base sm:text-sm cursor-not-allowed"
                  />
                </div>

                <div>
                  <label htmlFor="prof-phone" className={labelBase}>
                    Phone Number
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    className={`${inputBase} border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15`}
                  />
                </div>

                <div>
                  <label htmlFor="prof-dob" className={labelBase}>
                    Date of Birth
                  </label>
                  <input
                    id="prof-dob"
                    type="date"
                    name="dob"
                    value={form.dob}
                    onChange={handleChange}
                    className={`${inputBase} border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15`}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="h-12 px-8 rounded-full bg-gradient-to-r from-[#0071e3] to-indigo-600 hover:from-[#0077ed] hover:to-indigo-500 active:scale-[0.99] text-white font-semibold shadow-md shadow-[#0071e3]/25 disabled:opacity-65 transition-all text-sm flex items-center gap-2 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <AppleSpinner size={16} className="text-white" />
                      <span>Saving Changes…</span>
                    </>
                  ) : (
                    <span>Save Profile</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Profile;
