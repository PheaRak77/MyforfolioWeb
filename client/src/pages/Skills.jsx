import { useEffect, useState } from "react";
import api from "../api/axios";
import DashboardNav from "../components/DashboardNav";
import MotionBackground from "../components/MotionBackground";
import ConfirmModal from "../components/ConfirmModal";
import Toast from "../components/Toast";
import AppleFieldError from "../components/AppleFieldError";
import { AppleSpinner } from "../components/AppleLoader";
import { clearPublicDataCache } from "../utils/publicDataCache";

const emptyForm = {
  name: "",
  category: "Backend",
  percentage: 80,
  level: "Advanced",
  color: "#3B82F6",
  icon: "",
  is_featured: true,
  display_order: 0,
};

const CATEGORIES = ["Backend", "Frontend", "Database", "Tools", "Other"];
const LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"];
const ICON_PRESETS = [
  {
    label: "Node.js",
    url: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nodejs/nodejs-original.svg",
  },
  {
    label: "Express",
    url: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/express/express-original.svg",
  },
  {
    label: "React",
    url: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg",
  },
  {
    label: "JS",
    url: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg",
  },
  {
    label: "Postgres",
    url: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/postgresql/postgresql-original.svg",
  },
  {
    label: "Tailwind",
    url: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/tailwindcss/tailwindcss-original.svg",
  },
  {
    label: "HTML5",
    url: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg",
  },
  {
    label: "Git",
    url: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/git/git-original.svg",
  },
];

const Skills = () => {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ type: "success", message: "" });

  const [form, setForm] = useState(emptyForm);
  const [validationErrors, setValidationErrors] = useState({});
  const [editingId, setEditingId] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSkills = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/skills/my");
      setSkills(data.skills || []);
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to load skills",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSkills();
  }, []);

  const validate = () => {
    const errors = {};
    if (!form.name.trim()) {
      errors.name = "Enter a skill name.";
    } else if (form.name.trim().length < 2) {
      errors.name = "Skill name must be at least 2 characters.";
    }
    if (form.percentage < 0 || form.percentage > 100) {
      errors.percentage = "Percentage must be between 0 and 100.";
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setValidationErrors({});
  };

  const startEdit = (skill) => {
    setEditingId(skill.id);
    setValidationErrors({});
    setForm({
      name: skill.name || "",
      category: skill.category || "Backend",
      percentage: skill.percentage ?? 80,
      level: skill.level || "Advanced",
      color: skill.color || "#3B82F6",
      icon: skill.icon || "",
      is_featured: skill.is_featured ?? true,
      display_order: skill.display_order ?? 0,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);

    try {
      if (editingId) {
        await api.put(`/skills/${editingId}`, form);
        setToast({
          type: "success",
          message: `Skill "${form.name}" updated successfully!`,
        });
      } else {
        await api.post("/skills", form);
        setToast({
          type: "success",
          message: `Skill "${form.name}" created successfully!`,
        });
      }

      resetForm();
      clearPublicDataCache();
      fetchSkills();
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to save skill",
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/skills/${deleteTarget.id}`);
      setToast({
        type: "success",
        message: `Skill "${deleteTarget.name}" deleted successfully`,
      });
      setDeleteTarget(null);
      clearPublicDataCache();
      fetchSkills();
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to delete skill",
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
          title="Delete Skill"
          message={`Are you sure you want to permanently remove "${deleteTarget?.name}" from your portfolio skills?`}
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
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
                Admin Studio
              </p>
              <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f] dark:text-white">
                Skills
              </h1>
              <p className="text-[#6e6e73] dark:text-slate-400 text-sm mt-1">
                Organize your technical stack, proficiency percentages, and tech
                icons.
              </p>
            </div>
            <span className="self-start sm:self-auto px-4 py-1.5 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/25 dark:border-emerald-400/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold tabular-nums shadow-sm">
              {skills.length} Total {skills.length === 1 ? "Skill" : "Skills"}
            </span>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 lg:gap-8">
            {/* Create / Edit Form */}
            <div className="lg:col-span-5 relative overflow-hidden rounded-[28px] bg-white/95 dark:bg-[#101727]/95 border border-emerald-500/15 dark:border-emerald-400/25 shadow-[0_14px_40px_-20px_rgba(5,150,105,0.16)] dark:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] p-6 sm:p-8 h-fit">
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-500 via-teal-500 to-[#0071e3]"
              />
              <div className="flex items-center justify-between gap-3 mb-6">
                <h2 className="text-xl font-bold tracking-[-0.02em] text-[#1d1d1f] dark:text-white flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span>{editingId ? "Edit Skill" : "Add New Skill"}</span>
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
                  <label htmlFor="skill-name" className={labelBase}>
                    Skill Name
                  </label>
                  <input
                    id="skill-name"
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    className={`${inputBase} ${
                      validationErrors.name
                        ? "border-[#d70015] dark:border-[#ff453a] bg-[#fff5f5] dark:bg-[#ff453a]/[0.07] focus:ring-[#d70015]/15"
                        : "border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15"
                    }`}
                  />
                  <AppleFieldError message={validationErrors.name} />
                </div>

                <div>
                  <label htmlFor="skill-cat" className={labelBase}>
                    Category
                  </label>
                  <select
                    id="skill-cat"
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className={`${inputBase} border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15`}
                  >
                    {CATEGORIES.map((cat) => (
                      <option
                        key={cat}
                        value={cat}
                        className="bg-white dark:bg-[#0e121b] text-[#1d1d1f] dark:text-white"
                      >
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="skill-icon" className={labelBase}>
                    Icon (SVG / Image URL)
                  </label>
                  <div className="flex gap-2 mb-2.5">
                    <input
                      id="skill-icon"
                      type="url"
                      name="icon"
                      value={form.icon}
                      onChange={handleChange}
                      className={`${inputBase} py-2.5 border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15`}
                    />
                    {form.icon && (
                      <div className="w-11 h-11 p-2 rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-[#f5f5f7] dark:bg-white/[0.06] flex items-center justify-center flex-shrink-0">
                        <img
                          src={form.icon}
                          alt=""
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.opacity = "0.3";
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Quick Icon Presets */}
                  <div className="flex flex-wrap gap-1.5">
                    {ICON_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({ ...p, icon: preset.url }))
                        }
                        className="px-2.5 py-1 text-[11px] font-medium rounded-full bg-black/[0.05] hover:bg-[#0071e3] dark:bg-white/[0.07] dark:hover:bg-[#0071e3] text-[#1d1d1f] dark:text-slate-300 hover:text-white transition-colors"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="skill-pct"
                      className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6e6e73] dark:text-slate-400"
                    >
                      Proficiency
                    </label>
                    <span className="text-sm font-bold text-[#0066cc] dark:text-[#2997ff] tabular-nums font-mono">
                      {form.percentage}%
                    </span>
                  </div>
                  <input
                    id="skill-pct"
                    type="range"
                    name="percentage"
                    min="0"
                    max="100"
                    value={form.percentage}
                    onChange={handleChange}
                    className="w-full h-2 bg-black/[0.08] dark:bg-white/[0.1] rounded-full appearance-none cursor-pointer accent-[#0071e3]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="skill-level" className={labelBase}>
                      Level
                    </label>
                    <select
                      id="skill-level"
                      name="level"
                      value={form.level}
                      onChange={handleChange}
                      className={`${inputBase} px-3.5 py-2.5 border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15`}
                    >
                      {LEVELS.map((lvl) => (
                        <option
                          key={lvl}
                          value={lvl}
                          className="bg-white dark:bg-[#0e121b] text-[#1d1d1f] dark:text-white"
                        >
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="skill-order" className={labelBase}>
                      Order
                    </label>
                    <input
                      id="skill-order"
                      type="number"
                      name="display_order"
                      value={form.display_order}
                      onChange={handleChange}
                      className={`${inputBase} px-3.5 py-2.5 border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[#0071e3]/15`}
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    id="skill_featured"
                    name="is_featured"
                    checked={form.is_featured}
                    onChange={handleChange}
                    className="w-4 h-4 rounded accent-[#0071e3]"
                  />
                  <span className="text-xs font-medium text-[#1d1d1f] dark:text-slate-300">
                    Featured (Highlight on portfolio)
                  </span>
                </label>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 h-12 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-[#0071e3] hover:from-emerald-500 hover:to-[#0077ed] active:scale-[0.99] text-white font-semibold text-sm shadow-md shadow-emerald-600/25 disabled:opacity-65 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {saving ? (
                      <>
                        <AppleSpinner size={16} className="text-white" />
                        <span>Saving…</span>
                      </>
                    ) : (
                      <span>{editingId ? "Update Skill" : "Add Skill"}</span>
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

            {/* Skills List */}
            <div className="lg:col-span-7 space-y-4">
              {loading ? (
                <div className="p-14 rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] flex flex-col items-center gap-3 text-[#6e6e73] dark:text-slate-400">
                  <AppleSpinner
                    size={34}
                    duration={1.6}
                    className="text-[#1d1d1f] dark:text-white"
                  />
                  <p className="text-sm font-medium">Loading skills…</p>
                </div>
              ) : skills.length === 0 ? (
                <div className="p-14 text-center rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] text-[#6e6e73] dark:text-slate-400 text-sm">
                  No skills added yet. Fill out the form to add your first
                  skill.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {skills.map((skill) => (
                    <div
                      key={skill.id}
                      className="rounded-[24px] bg-white/95 dark:bg-[#101727]/95 border border-black/[0.08] dark:border-white/[0.12] hover:border-emerald-500/40 dark:hover:border-emerald-400/45 p-5 shadow-[0_12px_34px_-18px_rgba(0,0,0,0.12)] dark:shadow-[0_18px_46px_-18px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] flex flex-col justify-between group transition-all"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="flex items-center gap-3 min-w-0">
                            {skill.icon ? (
                              <div className="w-10 h-10 p-2 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#f5f5f7] dark:bg-white/[0.06] flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                                <img
                                  src={skill.icon}
                                  alt={skill.name}
                                  className="w-full h-full object-contain"
                                  referrerPolicy="no-referrer"
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                    if (e.currentTarget.nextSibling) {
                                      e.currentTarget.nextSibling.style.display =
                                        "flex";
                                    }
                                  }}
                                />
                                <span className="text-[#1d1d1f] dark:text-white font-bold text-xs select-none hidden items-center justify-center w-full h-full">
                                  {skill.name?.charAt(0)}
                                </span>
                              </div>
                            ) : (
                              <div className="w-10 h-10 rounded-2xl bg-[#f5f5f7] dark:bg-white/[0.07] text-[#1d1d1f] dark:text-white border border-black/[0.06] dark:border-white/[0.08] font-bold flex items-center justify-center flex-shrink-0">
                                {skill.name?.charAt(0)}
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 dark:border-emerald-400/30">
                                  {skill.category}
                                </span>
                                {skill.is_featured && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                                    ★
                                  </span>
                                )}
                              </div>
                              <h3 className="text-base font-bold text-[#1d1d1f] dark:text-white mt-1 truncate">
                                {skill.name}
                              </h3>
                            </div>
                          </div>

                          <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums font-mono flex-shrink-0">
                            {skill.percentage}%
                          </span>
                        </div>

                        {/* Vibrant Progress Bar */}
                        <div className="w-full bg-black/[0.07] dark:bg-white/[0.09] rounded-full h-[7px] overflow-hidden my-3">
                          <div
                            className="bg-gradient-to-r from-[#0071e3] via-indigo-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                            style={{ width: `${skill.percentage}%` }}
                          />
                        </div>

                        <p className="text-xs text-[#6e6e73] dark:text-slate-400">
                          Level:{" "}
                          <span className="font-semibold text-[#1d1d1f] dark:text-slate-200">
                            {skill.level || "Advanced"}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-3 mt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                        <button
                          type="button"
                          onClick={() => startEdit(skill)}
                          className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-black/[0.06] hover:bg-black/[0.11] dark:bg-white/[0.08] dark:hover:bg-white/[0.15] text-[#1d1d1f] dark:text-white transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(skill)}
                          className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-red-500/10 text-[#d70015] dark:text-[#ff453a] hover:bg-[#d70015] hover:text-white transition-colors"
                        >
                          Delete
                        </button>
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

export default Skills;
