import { useEffect, useState } from "react";
import api from "../api/axios";
import DashboardNav from "../components/DashboardNav";
import MotionBackground from "../components/MotionBackground";
import ConfirmModal from "../components/ConfirmModal";
import Toast from "../components/Toast";
import AppleFieldError from "../components/AppleFieldError";
import { AppleSpinner } from "../components/AppleLoader";
import { uploadMediaImage } from "../utils/imageUploader";
import {
  hasLegacyProjectImages,
  keepPermanentImages,
} from "../utils/projectImages";
import PortfolioImage from "../components/PortfolioImage";
import { clearPublicDataCache } from "../utils/publicDataCache";

const emptyForm = {
  title: "",
  description: "",
  tech_stack: "",
  images: [],
  is_featured: false,
};

const emptyLink = {
  label: "",
  url: "",
};

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState({ type: "success", message: "" });

  const [form, setForm] = useState(emptyForm);
  const [validationErrors, setValidationErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [links, setLinks] = useState([{ ...emptyLink }]);

  // Delete Confirm Modal State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/projects/my");
      setProjects(data.projects || []);
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to load projects",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const validate = () => {
    const errors = {};
    if (!form.title.trim()) {
      errors.title = "Enter a project title.";
    } else if (form.title.trim().length < 3) {
      errors.title = "Project title must be at least 3 characters.";
    }
    if (!form.description.trim()) {
      errors.description = "Enter a project description.";
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleLinkChange = (index, field, value) => {
    setLinks((prev) =>
      prev.map((link, i) =>
        i === index ? { ...link, [field]: value } : link,
      ),
    );
  };

  const addLink = () => {
    setLinks((prev) => [...prev, { ...emptyLink }]);
  };

  const removeLink = (index) => {
    setLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      const result = await uploadMediaImage(file, "/uploads/project-image", {
        maxWidth: 1200,
        maxHeight: 900,
        quality: 0.85,
      });

      setForm((prev) => {
        const kept = keepPermanentImages(prev.images);
        return {
          ...prev,
          images: [...kept, result.url],
        };
      });

      const msg =
        result.provider === "database"
          ? editingId
            ? "Image saved — click Update Project to publish."
            : "Image saved — click Publish Project when ready."
          : "Image uploaded — click save to publish.";
      setToast({
        type: "success",
        message: msg,
      });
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
    setLinks([{ ...emptyLink }]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);

    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        tech_stack: form.tech_stack
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        images: form.images,
        links: links.filter((link) => link.label && link.url),
        is_featured: form.is_featured,
      };

      if (editingId) {
        await api.put(`/projects/${editingId}`, payload);
        setToast({
          type: "success",
          message: `Project "${form.title}" updated successfully!`,
        });
      } else {
        await api.post("/projects", payload);
        setToast({
          type: "success",
          message: `Project "${form.title}" published successfully!`,
        });
      }

      resetForm();
      clearPublicDataCache();
      fetchProjects();
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to save project",
      });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (project) => {
    setEditingId(project.id);
    setValidationErrors({});
    const images = keepPermanentImages(project.images);
    setForm({
      title: project.title || "",
      description: project.description || "",
      tech_stack: (project.tech_stack || []).join(", "),
      images,
      is_featured: project.is_featured || false,
    });
    if (hasLegacyProjectImages(project.images)) {
      setToast({
        type: "error",
        message: `"${project.title}" had broken images — please re-upload screenshots below.`,
      });
    }
    setLinks(project.links?.length ? project.links : [{ ...emptyLink }]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/projects/${deleteTarget.id}`);
      setToast({
        type: "success",
        message: `Project "${deleteTarget.title}" deleted successfully`,
      });
      setDeleteTarget(null);
      clearPublicDataCache();
      fetchProjects();
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to delete project",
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
          title="Delete Project"
          message={`Are you sure you want to permanently delete "${deleteTarget?.title}"? All images and links associated with it will be removed.`}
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
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0066cc] dark:text-[#2997ff]">
                Admin Studio
              </p>
              <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f] dark:text-white">
                Projects
              </h1>
              <p className="text-[#6e6e73] dark:text-slate-400 text-sm mt-1">
                Create, edit, and publish your portfolio project showcases.
              </p>
            </div>
            <span className="self-start sm:self-auto px-4 py-1.5 rounded-full bg-[#0071e3]/15 dark:bg-[#0071e3]/20 border border-[#0071e3]/25 dark:border-[#60a5fa]/30 text-[#0066cc] dark:text-[#60a5fa] text-xs font-bold tabular-nums shadow-sm">
              {projects.length} Total {projects.length === 1 ? "Project" : "Projects"}
            </span>
          </div>

          {(form.images.length === 0 && editingId) ||
          hasLegacyProjectImages(projects.flatMap((p) => p.images)) ? (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300/60 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 text-sm">
              <strong>Action required:</strong> Some project images were stored
              on temporary disk. Edit each project and re-upload images to save
              permanently.
            </div>
          ) : null}

          <div className="grid lg:grid-cols-12 gap-6 lg:gap-8">
            {/* Create / Edit Form */}
            <div className="lg:col-span-5 relative overflow-hidden rounded-[28px] bg-white/95 dark:bg-[#101727]/95 border border-[#0071e3]/15 dark:border-[#60a5fa]/25 shadow-[0_14px_40px_-20px_rgba(0,113,227,0.16)] dark:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] p-6 sm:p-8 h-fit">
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0071e3] via-indigo-500 to-sky-400"
              />
              <div className="flex items-center justify-between gap-3 mb-6">
                <h2 className="text-xl font-bold tracking-[-0.02em] text-[#1d1d1f] dark:text-white flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0071e3]" />
                  <span>{editingId ? "Edit Project" : "Create New Project"}</span>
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
                  <label htmlFor="proj-title" className={labelBase}>
                    Project Title
                  </label>
                  <input
                    id="proj-title"
                    type="text"
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    className={`${inputBase} ${
                      validationErrors.title
                        ? "border-[#d70015] dark:border-[#ff453a] bg-[#fff5f5] dark:bg-[#ff453a]/[0.07] focus:ring-[#d70015]/15"
                        : "border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15"
                    }`}
                  />
                  <AppleFieldError message={validationErrors.title} />
                </div>

                <div>
                  <label htmlFor="proj-desc" className={labelBase}>
                    Description
                  </label>
                  <textarea
                    id="proj-desc"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows={4}
                    className={`${inputBase} ${
                      validationErrors.description
                        ? "border-[#d70015] dark:border-[#ff453a] bg-[#fff5f5] dark:bg-[#ff453a]/[0.07] focus:ring-[#d70015]/15"
                        : "border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15"
                    }`}
                  />
                  <AppleFieldError message={validationErrors.description} />
                </div>

                <div>
                  <label htmlFor="proj-stack" className={labelBase}>
                    Tech Stack (Comma Separated)
                  </label>
                  <input
                    id="proj-stack"
                    type="text"
                    name="tech_stack"
                    value={form.tech_stack}
                    onChange={handleChange}
                    className={`${inputBase} border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15`}
                  />
                </div>

                <div>
                  <label className={labelBase}>Project Images</label>
                  <div className="space-y-2.5">
                    <label className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-2xl border border-dashed border-[#d2d2d7] dark:border-white/[0.18] bg-[#f5f5f7]/70 dark:bg-white/[0.03] hover:border-[#0071e3] dark:hover:border-[#2997ff] text-[#1d1d1f] dark:text-slate-200 hover:text-[#0071e3] dark:hover:text-[#2997ff] text-xs font-semibold cursor-pointer transition-colors">
                      {uploading ? (
                        <>
                          <AppleSpinner size={15} />
                          <span>Uploading Image…</span>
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
                          <span>Upload Screenshot / Image</span>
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

                    {form.images.length > 0 && (
                      <div className="grid grid-cols-2 gap-2.5">
                        {form.images.map((img, idx) => (
                          <div
                            key={idx}
                            className="relative rounded-2xl overflow-hidden border border-black/[0.08] dark:border-white/[0.1] bg-[#f5f5f7] dark:bg-black/40 h-24"
                          >
                            <PortfolioImage
                              src={img}
                              alt={`Preview ${idx + 1}`}
                              variant="project"
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  images: prev.images.filter(
                                    (_, i) => i !== idx,
                                  ),
                                }))
                              }
                              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/75 hover:bg-[#d70015] text-white text-xs font-bold flex items-center justify-center transition-colors"
                              title="Remove image"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-[11px] text-[#6e6e73] dark:text-slate-500">
                      {form.images.length} image
                      {form.images.length !== 1 ? "s" : ""} ready
                    </p>
                  </div>
                </div>

                {/* Links Management */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6e6e73] dark:text-slate-400">
                      Live Demo / GitHub Links
                    </label>
                    <button
                      type="button"
                      onClick={addLink}
                      className="text-xs font-semibold text-[#0066cc] dark:text-[#2997ff] hover:underline"
                    >
                      + Add Link
                    </button>
                  </div>

                  <div className="space-y-2">
                    {links.map((link, index) => (
                      <div key={index} className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Label"
                          value={link.label}
                          onChange={(e) =>
                            handleLinkChange(index, "label", e.target.value)
                          }
                          className="w-1/3 px-3 py-2.5 rounded-xl bg-[#f5f5f7]/80 dark:bg-white/[0.04] border border-[#d2d2d7] dark:border-white/[0.14] text-[#1d1d1f] dark:text-white placeholder-[#86868b] text-xs focus:outline-none focus:border-[#0071e3]"
                        />
                        <input
                          type="url"
                          placeholder="https://"
                          value={link.url}
                          onChange={(e) =>
                            handleLinkChange(index, "url", e.target.value)
                          }
                          className="flex-1 px-3 py-2.5 rounded-xl bg-[#f5f5f7]/80 dark:bg-white/[0.04] border border-[#d2d2d7] dark:border-white/[0.14] text-[#1d1d1f] dark:text-white placeholder-[#86868b] text-xs focus:outline-none focus:border-[#0071e3]"
                        />
                        {links.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeLink(index)}
                            className="px-2.5 rounded-xl bg-red-500/10 text-[#d70015] dark:text-[#ff453a] hover:bg-[#d70015] hover:text-white transition-colors text-xs"
                            aria-label="Remove link"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    id="is_featured"
                    name="is_featured"
                    checked={form.is_featured}
                    onChange={handleChange}
                    className="w-4 h-4 rounded accent-[#0071e3]"
                  />
                  <span className="text-xs font-medium text-[#1d1d1f] dark:text-slate-300">
                    ★ Highlight as Featured Project
                  </span>
                </label>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 h-12 px-5 rounded-2xl bg-gradient-to-r from-[#0071e3] to-indigo-600 hover:from-[#0077ed] hover:to-indigo-500 active:scale-[0.99] text-white font-semibold text-sm shadow-md shadow-[#0071e3]/25 disabled:opacity-65 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {saving ? (
                      <>
                        <AppleSpinner size={16} className="text-white" />
                        <span>Saving…</span>
                      </>
                    ) : (
                      <span>
                        {editingId ? "Update Project" : "Publish Project"}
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

            {/* Projects List */}
            <div className="lg:col-span-7 space-y-4">
              {loading ? (
                <div className="p-14 rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] flex flex-col items-center gap-3 text-[#6e6e73] dark:text-slate-400">
                  <AppleSpinner
                    size={34}
                    duration={1.6}
                    className="text-[#1d1d1f] dark:text-white"
                  />
                  <p className="text-sm font-medium">Loading projects…</p>
                </div>
              ) : projects.length === 0 ? (
                <div className="p-14 text-center rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] text-[#6e6e73] dark:text-slate-400 text-sm">
                  No projects added yet. Create your first project using the
                  form.
                </div>
              ) : (
                <div className="space-y-4">
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      className="rounded-[24px] bg-white/95 dark:bg-[#101727]/95 border border-black/[0.08] dark:border-white/[0.12] hover:border-[#0071e3]/40 dark:hover:border-[#60a5fa]/45 p-5 sm:p-6 shadow-[0_12px_34px_-18px_rgba(0,0,0,0.12)] dark:shadow-[0_18px_46px_-18px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] flex flex-col md:flex-row gap-5 justify-between group transition-all"
                    >
                      {project.images && project.images.length > 0 && (
                        <div className="w-full md:w-44 h-36 md:h-32 rounded-2xl bg-[#f5f5f7] dark:bg-black/40 border border-black/[0.06] dark:border-white/[0.08] overflow-hidden flex-shrink-0">
                          <PortfolioImage
                            src={project.images[0]}
                            alt={project.title}
                            variant="project"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            fallback={
                              <div className="w-full h-full flex items-center justify-center text-xs text-amber-500 p-2 text-center">
                                Re-upload image
                              </div>
                            }
                          />
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-lg font-bold tracking-[-0.015em] text-[#1d1d1f] dark:text-white leading-snug">
                            {project.title}
                          </h3>
                          {project.is_featured && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#0071e3]/15 dark:bg-[#0071e3]/20 border border-[#0071e3]/25 dark:border-[#60a5fa]/30 text-[#0066cc] dark:text-[#60a5fa] text-[10px] font-bold flex-shrink-0">
                              ★ Featured
                            </span>
                          )}
                        </div>

                        <p className="text-[#6e6e73] dark:text-slate-400 text-xs sm:text-[13px] leading-relaxed line-clamp-2">
                          {project.description || "No description provided."}
                        </p>

                        {project.tech_stack && project.tech_stack.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {project.tech_stack.map((tech) => (
                              <span
                                key={tech}
                                className="px-2.5 py-0.5 rounded-full bg-[#0071e3]/[0.08] dark:bg-[#0071e3]/[0.16] text-[#0066cc] dark:text-[#93c5fd] text-[11px] font-semibold border border-[#0071e3]/15 dark:border-[#60a5fa]/20"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}

                        {project.links && project.links.length > 0 && (
                          <div className="flex flex-wrap gap-3 pt-0.5">
                            {project.links.map((link, idx) => (
                              <a
                                key={idx}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-[#0066cc] dark:text-[#2997ff] hover:underline font-medium inline-flex items-center gap-0.5"
                              >
                                <span>{link.label}</span>
                                <span aria-hidden="true">↗</span>
                              </a>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center gap-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                          <button
                            type="button"
                            onClick={() => startEdit(project)}
                            className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-black/[0.06] hover:bg-black/[0.11] dark:bg-white/[0.08] dark:hover:bg-white/[0.15] text-[#1d1d1f] dark:text-white transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(project)}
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

export default Projects;
