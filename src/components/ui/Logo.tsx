import Link from "next/link";
import { CraftSparkleIcon } from "./DesignerIcons";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  href?: string;
}

const sizes = {
  sm: { icon: "w-7 h-7 text-sm", text: "text-lg" },
  md: { icon: "w-9 h-9 text-base", text: "text-xl" },
  lg: { icon: "w-12 h-12 text-xl", text: "text-2xl" },
};

function LogoMark({ size = "md" }: { size?: LogoProps["size"] }) {
  const s = sizes[size ?? "md"];
  return (
    <div className="flex items-center gap-2.5">
      {/* Icon */}
      <div
        className={`${s.icon} rounded-xl flex items-center justify-center font-black text-black flex-shrink-0`}
        style={{
          background: "linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)",
          boxShadow: "0 0 16px rgba(232,125,179,0.35), 0 2px 8px rgba(0,0,0,0.4)",
        }}
      >
        <CraftSparkleIcon size={size === "sm" ? 14 : size === "lg" ? 22 : 18} />
      </div>
      {/* Wordmark */}
      <span
        className={`font-black tracking-tight ${s.text}`}
        style={{
          color: "var(--text-primary, #ffffff)",
          fontFamily: "var(--font-outfit, Outfit, sans-serif)",
        }}
      >
        Craft<span style={{ color: "#E87DB3" }}>AI</span>{" "}
        <span
          className="font-light"
          style={{ color: "var(--text-muted, #aaaaaa)" }}
        >
          Studio
        </span>
      </span>
    </div>
  );
}

export default function Logo({ size = "md", href = "/" }: LogoProps) {
  if (href) {
    return (
      <Link href={href} className="inline-flex items-center" aria-label="CraftAI Studio Home">
        <LogoMark size={size} />
      </Link>
    );
  }
  return <LogoMark size={size} />;
}
