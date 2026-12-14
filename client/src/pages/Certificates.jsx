import { useEffect, useState } from "react";
import api from "../api/axios";
import DashboardNav from "../components/DashboardNav";
import MotionBackground from "../components/MotionBackground";
import ConfirmModal from "../components/ConfirmModal";
import Toast from "../components/Toast";
import AppleFieldError from "../components/AppleFieldError";
import { AppleSpinner } from "../components/AppleLoader";
import { uploadMediaImage } from "../utils/imageUploader";
import { isLegacyDiskUrl } from "../utils/imageUrl";
import PortfolioImage from "../components/PortfolioImage";
import { clearPublicDataCache } from "../utils/publicDataCache";

const emptyForm = {
  course: "",
  instructor: "",
  description: "",
  issued_on: "",
  image: "",
};

const Certificates = () => {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState({ type: "success", message: "" });

  const [form, setForm] = useState(emptyForm);
  const [validationErrors, setValidationErrors] = useState({});
  const [editingId, setEditingId] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCertificates = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/certificates/my");
      setCertificates(data.certificates || []);
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to load certificates",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, []);

  const validate = () => {
    const errors = {};
    if (!form.course.trim()) {
      errors.course = "Enter the course or certificate name.";
    } else if (form.course.trim().length < 3) {
      errors.course = "Course name must be at least 3 characters.";
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      const result = await uploadMediaImage(file, "/uploads/certificate-image", {
        maxWidth: 1200,
        maxHeight: 900,
        quality: 0.85,
      });

      setForm((prev) => ({
        ...prev,
        image: result.url,
      }));

      const msg =
        result.provider === "database"
          ? editingId
            ? "Certificate saved — click Update Certificate to publish."
            : "Certificate saved — fill details & save to publish."
          : "Certificate image added!";
      setToast({ type: "success", message: msg });
    } catch (err) {
      setToast({
        type: "error",
        message: err.message || "Image processing failed",
      });
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setValidationErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);

    try {
      const payload = {
        course: form.course.trim(),
        instructor: form.instructor.trim(),
        description: form.description.trim(),
        issued_on: form.issued_on || null,
        image: form.image || null,
      };

      if (editingId) {
        await api.put(`/certificates/${editingId}`, payload);
        setToast({
          type: "success",
          message: `Certificate "${form.course}" updated successfully!`,
        });
      } else {
        await api.post("/certificates", payload);
        setToast({
          type: "success",
          message: `Certificate "${form.course}" created successfully!`,
        });
      }

      resetForm();
      clearPublicDataCache();
      fetchCertificates();
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to save certificate",
      });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (cert) => {
    setEditingId(cert.id);
    setValidationErrors({});
    setForm({
      course: cert.course || "",
      instructor: cert.instructor || "",
      description: cert.description || "",
      issued_on: cert.issued_on ? cert.issued_on.split("T")[0] : "",
      image: cert.image || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/certificates/${deleteTarget.id}`);
      setToast({
        type: "success",
        message: `Certificate "${deleteTarget.course}" deleted successfully`,
      });
      setDeleteTarget(null);
      clearPublicDataCache();
      fetchCertificates();
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to delete certificate",
      });
    } finally {
      setDeleting(false);
    }
  };

  const inputBase =
    "w-full px-4 py-3 rounded-2xl bg-[#f5f5f7]/80 dark:bg-[#0b101d]/80 border text-[#1d1d1f] dark:text-white placeholder-[#86868b] dark:placeholder-slate-500 text-base sm:text-sm focus:outline-none focus:ring-[3px] transition-all";
  const labelBase =
    "block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6e6e73] dark:text-slate-400 mb-1.5";

  return (
    <div className="min-h-[100dvh] bg-[#fafafa] dark:bg-[#070b14] text-[#1d1d1f] dark:text-[#f5f5f7] relative overflow-x-clip selection:bg-[#0071e3] selection:text-white">
      <MotionBackground />

      <div className="relative z-10">
        <DashboardNav />

        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast({ type: "success", message: "" })}
        />

        <ConfirmModal
          isOpen={Boolean(deleteTarget)}
          title="Delete Certificate"
          message={`Are you sure you want to permanently delete "${deleteTarget?.course}"?`}
          confirmText="Yes, Delete"
          cancelText="Cancel"
          isDanger={true}
          loading={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-6 sm:space-y-8 pb-16">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/[0.07] dark:border-white/[0.08] pb-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-violet-600 dark:text-violet-400">
                Admin Studio
              </p>
              <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f] dark:text-white">
                Certificates
              </h1>
              <p className="text-[#6e6e73] dark:text-slate-400 text-sm mt-1">
                Upload credentials, completed courses, and verified achievements.
              </p>
            </div>
            <span className="self-start sm:self-auto px-4 py-1.5 rounded-full bg-violet-500/15 dark:bg-violet-500/20 border border-violet-500/25 dark:border-violet-400/30 text-violet-700 dark:text-violet-300 text-xs font-bold tabular-nums shadow-sm">
              {certificates.length} Total{" "}
              {certificates.length === 1 ? "Certificate" : "Certificates"}
            </span>
          </div>

          {(form.image && isLegacyDiskUrl(form.image)) ||
          certificates.some(
            (c) => c.image_missing || isLegacyDiskUrl(c.image),
          ) ? (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300/60 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 text-sm">
              <strong>Action required:</strong> Some certificate images were
              stored on temporary disk. Please re-upload them to save
              permanently.
            </div>
          ) : null}

          <div className="grid lg:grid-cols-12 gap-6 lg:gap-8">
            {/* Create / Edit Form */}
            <div className="lg:col-span-5 relative overflow-hidden rounded-[28px] bg-white/95 dark:bg-[#101727]/95 border border-violet-500/15 dark:border-violet-400/25 shadow-[0_14px_40px_-20px_rgba(124,58,237,0.16)] dark:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] p-6 sm:p-8 h-fit">
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-violet-600 via-indigo-500 to-[#0071e3]"
              />
              <div className="flex items-center justify-between gap-3 mb-6">
                <h2 className="text-xl font-bold tracking-[-0.02em] text-[#1d1d1f] dark:text-white flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-violet-600" />
                  <span>
                    {editingId ? "Edit Certificate" : "Add New Certificate"}
                  </span>
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs font-semibold text-[#6e6e73] hover:text-[#1d1d1f] dark:text-slate-400 dark:hover:text-white transition-colors"
                  >
                    Reset
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label htmlFor="cert-course" className={labelBase}>
                    Course / Certificate Name
                  </label>
                  <input
                    id="cert-course"
                    type="text"
                    name="course"
                    value={form.course}
                    onChange={handleChange}
                    className={`${inputBase} ${
                      validationErrors.course
                        ? "border-[#d70015] dark:border-[#ff453a] bg-[#fff5f5] dark:bg-[#ff453a]/[0.07] focus:ring-[#d70015]/15"
                        : "border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15"
                    }`}
                  />
                  <AppleFieldError message={validationErrors.course} />
                </div>

                <div>
                  <label htmlFor="cert-instructor" className={labelBase}>
                    Instructor / Organization
                  </label>
                  <input
                    id="cert-instructor"
                    type="text"
                    name="instructor"
                    value={form.instructor}
                    onChange={handleChange}
                    className={`${inputBase} border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15`}
                  />
                </div>

                <div>
                  <label htmlFor="cert-issued" className={labelBase}>
                    Issued Date
                  </label>
                  <input
                    id="cert-issued"
                    type="date"
                    name="issued_on"
                    value={form.issued_on}
                    onChange={handleChange}
                    className={`${inputBase} border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15`}
                  />
                </div>

                <div>
                  <label htmlFor="cert-desc" className={labelBase}>
                    Description
                  </label>
                  <textarea
                    id="cert-desc"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows={3}
                    className={`${inputBase} border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15`}
                  />
                </div>

                <div>
                  <label className={labelBase}>Certificate Image</label>
                  <div className="space-y-2.5">
                    <label className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-2xl border border-dashed border-[#d2d2d7] dark:border-white/[0.18] bg-[#f5f5f7]/70 dark:bg-white/[0.03] hover:border-[#0071e3] dark:hover:border-[#2997ff] text-[#1d1d1f] dark:text-slate-200 hover:text-[#0071e3] dark:hover:text-[#2997ff] text-xs font-semibold cursor-pointer transition-colors">
                      {uploading ? (
                        <>
                          <AppleSpinner size={15} />
                          <span>Uploading…</span>
                        </>
                      ) : (
                        <>
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.9}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                          <span>Upload Certificate Image</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={uploadImage}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>

                    {form.image && (
                      <div className="p-2.5 bg-[#f5f5f7] dark:bg-white/[0.04] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] flex items-center gap-3">
                        <PortfolioImage
                          src={form.image}
                          alt="Preview"
                          className="w-14 h-12 object-cover rounded-xl flex-shrink-0"
                          fallback={
                            <span className="text-xs text-[#6e6e73]">
                              No preview
                            </span>
                          }
                        />
                        <span className="text-xs text-[#6e6e73] dark:text-slate-400 truncate flex-1">
                          {form.image.startsWith("data:")
                            ? "Image ready to publish"
                            : form.image}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, image: "" }))
                          }
                          className="w-7 h-7 rounded-full bg-black/[0.07] dark:bg-white/[0.1] hover:bg-[#d70015] hover:text-white text-xs font-bold flex items-center justify-center transition-colors"
                          title="Remove image"
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 h-12 px-5 rounded-2xl bg-gradient-to-r from-violet-600 to-[#0071e3] hover:from-violet-500 hover:to-[#0077ed] active:scale-[0.99] text-white font-semibold text-sm shadow-md shadow-violet-600/25 disabled:opacity-65 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {saving ? (
                      <>
                        <AppleSpinner size={16} className="text-white" />
                        <span>Saving…</span>
                      </>
                    ) : (
                      <span>
                        {editingId ? "Update Certificate" : "Add Certificate"}
                      </span>
                    )}
                  </button>

                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-4 h-12 rounded-2xl bg-black/[0.06] hover:bg-black/[0.1] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[#1d1d1f] dark:text-slate-200 font-medium text-sm transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Certificates List */}
            <div className="lg:col-span-7 space-y-4">
              {loading ? (
                <div className="p-14 rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] flex flex-col items-center gap-3 text-[#6e6e73] dark:text-slate-400">
                  <AppleSpinner
                    size={34}
                    duration={1.6}
                    className="text-[#1d1d1f] dark:text-white"
                  />
                  <p className="text-sm font-medium">Loading certificates…</p>
                </div>
              ) : certificates.length === 0 ? (
                <div className="p-14 text-center rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] text-[#6e6e73] dark:text-slate-400 text-sm">
                  No certificates added yet. Add your first certificate using
                  the form.
                </div>
              ) : (
                <div className="space-y-4">
                  {certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="rounded-[24px] bg-white/95 dark:bg-[#101727]/95 border border-black/[0.08] dark:border-white/[0.12] hover:border-violet-500/40 dark:hover:border-violet-400/45 p-5 sm:p-6 shadow-[0_12px_34px_-18px_rgba(0,0,0,0.12)] dark:shadow-[0_18px_46px_-18px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] flex flex-col md:flex-row gap-5 justify-between group transition-all"
                    >
                      {cert.image && (
                        <div className="w-full md:w-44 h-36 md:h-32 rounded-2xl bg-[#f5f5f7] dark:bg-black/40 border border-black/[0.06] dark:border-white/[0.08] overflow-hidden flex-shrink-0">
                          <PortfolioImage
                            src={cert.image}
                            alt={cert.course}
                            variant="certificate"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            fallback={
                              <div className="w-full h-full flex items-center justify-center text-xs text-amber-500 p-2 text-center">
                                Re-upload image
                              </div>
                            }
                          />
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-2">
                        <h3 className="text-lg font-bold tracking-[-0.015em] text-[#1d1d1f] dark:text-white leading-snug">
                          {cert.course}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          {cert.instructor && (
                            <span className="font-semibold text-violet-600 dark:text-violet-400">
                              {cert.instructor}
                            </span>
                          )}
                          {cert.instructor && cert.issued_on && (
                            <span className="text-[#86868b]">·</span>
                          )}
                          {cert.issued_on && (
                            <span className="text-[#6e6e73] dark:text-slate-400 tabular-nums">
                              Issued{" "}
                              {new Date(cert.issued_on).toLocaleDateString()}
                            </span>
                          )}
                        </div>

                        <p className="text-[#6e6e73] dark:text-slate-400 text-xs sm:text-[13px] leading-relaxed line-clamp-2">
                          {cert.description || "No description provided."}
                        </p>

                        <div className="flex items-center gap-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                          <button
                            type="button"
                            onClick={() => startEdit(cert)}
                            className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-black/[0.06] hover:bg-black/[0.11] dark:bg-white/[0.08] dark:hover:bg-white/[0.15] text-[#1d1d1f] dark:text-white transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cert)}
                            className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-red-500/10 text-[#d70015] dark:text-[#ff453a] hover:bg-[#d70015] hover:text-white transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Certificates;
