import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import DashboardNav from "../components/DashboardNav";
import MotionBackground from "../components/MotionBackground";
import ConfirmModal from "../components/ConfirmModal";
import Toast from "../components/Toast";
import { AppleSpinner } from "../components/AppleLoader";

const DATE_FORMATTER = new Intl.DateTimeFormat("en", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const Messages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState({ type: "success", message: "" });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/contact/messages");
      setMessages(data.messages || []);
    } catch (err) {
      setToast({
        type: "error",
        message:
          err.response?.data?.message || "Failed to load contact messages",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const filteredMessages = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return messages;
    return messages.filter(
      (msg) =>
        msg.name?.toLowerCase().includes(query) ||
        msg.email?.toLowerCase().includes(query) ||
        msg.subject?.toLowerCase().includes(query) ||
        msg.message?.toLowerCase().includes(query),
    );
  }, [messages, search]);

  const handleCopyEmail = (email) => {
    navigator.clipboard.writeText(email);
    setToast({ type: "info", message: `Copied ${email}` });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/contact/messages/${deleteTarget.id}`);
      setMessages((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setToast({
        type: "success",
        message: `Deleted message from "${deleteTarget.name}"`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to delete message",
      });
    } finally {
      setDeleting(false);
    }
  };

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
          title="Delete Message"
          message={`Are you sure you want to permanently delete the message from "${deleteTarget?.name}"?`}
          confirmText="Yes, Delete"
          cancelText="Cancel"
          loading={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />

        <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-6 sm:space-y-8 pb-16">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/[0.07] dark:border-white/[0.08] pb-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-sky-600 dark:text-sky-400">
                Admin Studio
              </p>
              <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f] dark:text-white">
                Messages
              </h1>
              <p className="text-[#6e6e73] dark:text-slate-400 text-sm mt-1">
                Read and reply to inquiries sent from your portfolio contact
                form.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <span className="px-4 py-1.5 rounded-full bg-sky-500/15 dark:bg-sky-500/20 border border-sky-500/25 dark:border-sky-400/30 text-sky-700 dark:text-sky-300 text-xs font-bold tabular-nums shadow-sm">
                {messages.length}{" "}
                {messages.length === 1 ? "Message" : "Messages"}
              </span>
              <button
                type="button"
                onClick={fetchMessages}
                disabled={loading}
                className="px-4 py-1.5 rounded-full bg-black/[0.06] hover:bg-black/[0.11] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[#1d1d1f] dark:text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {loading ? "Refreshing…" : "Refresh"}
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <svg
              className="w-4 h-4 text-[#86868b] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-5.2-5.2m1.7-4.8a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"
              />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search messages…"
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white/95 dark:bg-[#101727]/95 border border-black/[0.08] dark:border-white/[0.12] text-base sm:text-sm text-[#1d1d1f] dark:text-white placeholder-[#86868b] dark:placeholder-slate-500 focus:outline-none focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[3px] focus:ring-[#0071e3]/15 transition-all"
            />
          </div>

          {/* Messages List */}
          {loading ? (
            <div className="p-14 rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] flex flex-col items-center gap-3 text-[#6e6e73] dark:text-slate-400">
              <AppleSpinner
                size={34}
                duration={1.6}
                className="text-[#1d1d1f] dark:text-white"
              />
              <p className="text-sm font-medium">Loading messages…</p>
            </div>
          ) : filteredMessages.length === 0 ? (
            <div className="rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] p-14 text-center space-y-2">
              <p className="text-lg font-bold text-[#1d1d1f] dark:text-white">
                {messages.length === 0
                  ? "No messages yet"
                  : "No matching messages"}
              </p>
              <p className="text-sm text-[#6e6e73] dark:text-slate-400">
                {messages.length === 0
                  ? "Visitor inquiries submitted through your portfolio contact form will appear here."
                  : "Try adjusting your search keywords."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMessages.map((msg) => {
                const formattedDate = msg.created_at
                  ? DATE_FORMATTER.format(new Date(msg.created_at))
                  : "";
                const mailtoHref = `mailto:${msg.email}?subject=${encodeURIComponent(
                  `Re: ${msg.subject || "Portfolio Inquiry"}`,
                )}`;

                return (
                  <article
                    key={msg.id}
                    className="rounded-[26px] bg-white/95 dark:bg-[#101727]/95 border border-black/[0.08] dark:border-white/[0.12] hover:border-sky-500/40 dark:hover:border-sky-400/45 p-5 sm:p-6 space-y-4 shadow-[0_12px_34px_-18px_rgba(0,0,0,0.12)] dark:shadow-[0_18px_46px_-18px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] transition-all"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-full bg-sky-500/15 dark:bg-sky-500/20 border border-sky-500/25 dark:border-sky-400/30 text-sky-700 dark:text-sky-300 text-sm font-bold flex items-center justify-center flex-shrink-0">
                          {(msg.name || msg.email || "V")
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                        <div className="space-y-0.5 min-w-0">
                          <h2 className="text-lg font-bold text-[#1d1d1f] dark:text-white leading-snug">
                            {msg.subject}
                          </h2>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6e6e73] dark:text-slate-400">
                            <span className="font-semibold text-[#1d1d1f] dark:text-slate-200">
                              {msg.name}
                            </span>
                            <span>·</span>
                            <button
                              type="button"
                              onClick={() => handleCopyEmail(msg.email)}
                              title="Copy email address"
                              className="text-[#0066cc] dark:text-[#2997ff] hover:underline font-medium transition-colors"
                            >
                              {msg.email}
                            </button>
                          </div>
                        </div>
                      </div>

                      {formattedDate && (
                        <span className="text-xs text-[#86868b] dark:text-slate-500 tabular-nums flex-shrink-0">
                          {formattedDate}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-[#1d1d1f]/85 dark:text-slate-300 whitespace-pre-line leading-relaxed bg-[#f5f5f7]/80 dark:bg-white/[0.04] border border-black/[0.05] dark:border-white/[0.08] rounded-2xl p-4">
                      {msg.message}
                    </p>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleCopyEmail(msg.email)}
                        className="px-3.5 py-2 rounded-full bg-black/[0.06] hover:bg-black/[0.11] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[#1d1d1f] dark:text-slate-200 text-xs font-semibold transition-colors"
                      >
                        Copy Email
                      </button>
                      <a
                        href={mailtoHref}
                        className="px-4 py-2 rounded-full bg-gradient-to-r from-[#0071e3] to-sky-500 hover:from-[#0077ed] hover:to-sky-400 text-white text-xs font-semibold shadow-sm shadow-[#0071e3]/25 transition-all"
                      >
                        Reply via Email
                      </a>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(msg)}
                        className="px-3.5 py-2 rounded-full bg-red-500/10 text-[#d70015] dark:text-[#ff453a] hover:bg-[#d70015] hover:text-white text-xs font-semibold transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Messages;
