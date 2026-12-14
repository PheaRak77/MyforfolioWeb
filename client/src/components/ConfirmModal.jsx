import { AppleSpinner } from "./AppleLoader";

const ConfirmModal = ({
  isOpen,
  title = "Confirm Action",
  message = "Are you sure you want to proceed? This action cannot be undone.",
  confirmText = "Delete",
  cancelText = "Cancel",
  isDanger = true,
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => !loading && onCancel?.()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="apple-modal-enter bg-white dark:bg-[#111520] border border-black/[0.08] dark:border-white/[0.12] rounded-[28px] max-w-md w-full p-6 sm:p-8 shadow-[0_28px_80px_-16px_rgba(0,0,0,0.45)] relative space-y-6"
      >
        {/* Icon & Title */}
        <div className="flex items-start gap-4">
          <div
            className={`w-12 h-12 rounded-2xl flex-shrink-0 flex items-center justify-center border ${
              isDanger
                ? "bg-red-500/10 border-red-500/20 text-[#d70015] dark:text-[#ff453a]"
                : "bg-[#0071e3]/10 border-[#0071e3]/20 text-[#0071e3] dark:text-[#2997ff]"
            }`}
          >
            {isDanger ? (
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.9}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            ) : (
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.9}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            )}
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-bold text-[#1d1d1f] dark:text-white tracking-tight">
              {title}
            </h3>
            <p className="text-sm text-[#6e6e73] dark:text-slate-400 leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2.5 rounded-full bg-black/[0.06] hover:bg-black/[0.1] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-[#1d1d1f] dark:text-slate-200 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-5 py-2.5 rounded-full text-white text-xs font-semibold transition-all active:scale-95 disabled:opacity-65 flex items-center gap-2 ${
              isDanger
                ? "bg-[#d70015] hover:bg-[#b80012] dark:bg-[#ff453a] dark:hover:bg-[#ff5a50]"
                : "bg-[#0071e3] hover:bg-[#0077ed]"
            }`}
          >
            {loading ? (
              <>
                <AppleSpinner size={14} className="text-white" />
                <span>Processing…</span>
              </>
            ) : (
              <span>{confirmText}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
