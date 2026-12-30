import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyToClipboard } from "../utils/clipboard";

export default function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  variant = "secondary",
  size = "sm",
  onError,
  className = "",
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const result = await copyToClipboard(text);
    if (result.ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } else if (onError) {
      onError(result.error);
    }
  }

  const sizeClasses =
    size === "xs"
      ? "px-2 py-1 text-xs gap-1"
      : "px-3 py-1.5 text-xs font-medium gap-1.5";

  const variantClasses =
    variant === "primary"
      ? "bg-[#2563EB] text-white hover:bg-blue-700 border border-[#2563EB]"
      : "bg-white text-[#1E293B] hover:bg-slate-50 border border-[#E2E8F0]";

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 ${sizeClasses} ${variantClasses} ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#0F766E]" />
          <span>{copiedLabel}</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-[#64748B]" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
