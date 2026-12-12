import { memo } from "react";

/**
 * Apple HIG inline form validation message (replaces native browser tooltips).
 */
const AppleFieldError = memo(function AppleFieldError({ message, id }) {
  if (!message) return null;

  return (
    <p
      id={id}
      role="alert"
      className="apple-error-enter mt-1.5 px-1 flex items-center gap-1.5 text-[12px] font-medium text-[#d70015] dark:text-[#ff453a] leading-snug"
    >
      <svg
        className="w-3.5 h-3.5 flex-shrink-0"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-4a.9.9 0 00-.9.9v3.6a.9.9 0 001.8 0V6.9A.9.9 0 0010 6zm0 8.2a1.1 1.1 0 100-2.2 1.1 1.1 0 000 2.2z"
          clipRule="evenodd"
        />
      </svg>
      <span>{message}</span>
    </p>
  );
});

export default AppleFieldError;
