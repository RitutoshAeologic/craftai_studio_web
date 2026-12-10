import React from "react";

interface IconProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

/** CraftAI 3-sparkle brand mark from the designer UI */
export function CraftSparkleIcon({ size = 18, className, style }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 23.2722 28.0007"
      fill="none"
      className={className}
      style={style}
    >
      <path
        d="M8.92975 5.43625L9.73275 7.66625C10.6248 10.1413 12.5737 12.0903 15.0487 12.9823L17.2787 13.7852C17.4797 13.8582 17.4797 14.1433 17.2787 14.2153L15.0487 15.0182C12.5737 15.9102 10.6248 17.8592 9.73275 20.3342L8.92975 22.5642C8.85675 22.7652 8.57175 22.7652 8.49975 22.5642L7.69675 20.3342C6.80475 17.8592 4.85575 15.9102 2.38075 15.0182L0.15075 14.2153C-0.05025 14.1423 -0.05025 13.8572 0.15075 13.7852L2.38075 12.9823C4.85575 12.0903 6.80475 10.1413 7.69675 7.66625L8.49975 5.43625C8.57175 5.23425 8.85675 5.23425 8.92975 5.43625Z"
        fill="currentColor"
      />
      <path
        d="M18.9678 0.07725L19.3748 1.20625C19.8268 2.45925 20.8137 3.44625 22.0667 3.89825L23.1957 4.30525C23.2977 4.34225 23.2977 4.48625 23.1957 4.52325L22.0667 4.93025C20.8137 5.38225 19.8268 6.36925 19.3748 7.62225L18.9678 8.75125C18.9308 8.85325 18.7868 8.85325 18.7498 8.75125L18.3428 7.62225C17.8908 6.36925 16.9037 5.38225 15.6507 4.93025L14.5217 4.52325C14.4197 4.48625 14.4197 4.34225 14.5217 4.30525L15.6507 3.89825C16.9037 3.44625 17.8908 2.45925 18.3428 1.20625L18.7498 0.07725C18.7868 -0.02575 18.9318 -0.02575 18.9678 0.07725Z"
        fill="currentColor"
      />
      <path
        d="M18.9678 19.2502L19.3748 20.3792C19.8268 21.6322 20.8137 22.6192 22.0667 23.0712L23.1957 23.4783C23.2977 23.5153 23.2977 23.6592 23.1957 23.6962L22.0667 24.1033C20.8137 24.5553 19.8268 25.5422 19.3748 26.7952L18.9678 27.9242C18.9308 28.0262 18.7868 28.0262 18.7498 27.9242L18.3428 26.7952C17.8908 25.5422 16.9037 24.5553 15.6507 24.1033L14.5217 23.6962C14.4197 23.6592 14.4197 23.5153 14.5217 23.4783L15.6507 23.0712C16.9037 22.6192 17.8908 21.6322 18.3428 20.3792L18.7498 19.2502C18.7868 19.1482 18.9318 19.1482 18.9678 19.2502Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function NavPlusIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} style={style}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function NavTrendingIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} style={style}>
      <path d="M12 3c1 5 7 6 6 12a6 6 0 01-12 0c0-3 2-4 3-6 0 2 1 3 2 3 1-3 1-6 1-9z" />
    </svg>
  );
}

export function NavExploreIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style}>
      <path d="M16.19 2H12.75V8V8.75V13.75H22V8.75V8V7.81C22 4.17 19.83 2 16.19 2Z" fill="currentColor" />
      <path d="M2 10.25V15.25V15.75V16.19C2 19.83 4.17 22 7.81 22H11.25V15.75V15.25V10.25H2Z" fill="currentColor" />
      <path d="M11.25 2V8.75H2V7.81C2 4.17 4.17 2 7.81 2H11.25Z" fill="currentColor" />
      <path d="M22 15.25V16.19C22 19.83 19.83 22 16.19 22H12.75V15.25H22Z" fill="currentColor" />
    </svg>
  );
}

export function NavLibraryIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style}>
      <path
        d="M22 11V17C22 21 21 22 17 22H7C3 22 2 21 2 17V7C2 3 3 2 7 2H8.5C10 2 10.33 2.44 10.9 3.2L12.4 5.2C12.78 5.7 13 6 14 6H17C21 6 22 7 22 11Z"
        strokeWidth="1.5"
        strokeMiterlimit="10"
        stroke="currentColor"
      />
    </svg>
  );
}

export function NavSavedIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} style={style}>
      <path d="M6 3h12v18l-6-4-6 4z" />
    </svg>
  );
}

export function NavToolsIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} style={style}>
      <path d="M4 7h16M4 17h16M9 4v6M15 14v6" />
    </svg>
  );
}

export function NavWalletIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} style={style}>
      <circle cx="9" cy="9" r="6" />
      <circle cx="15" cy="15" r="6" />
    </svg>
  );
}

export function NavRemixIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} style={style}>
      <path d="M4 20L16 8M15 3v3M20 9h-3M19 4l-2 2" />
    </svg>
  );
}

export function NavBellIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} style={style}>
      <path d="M6 17V10a6 6 0 0112 0v7M4 17h16M10 21h4" />
    </svg>
  );
}

export function NavHomeIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} style={style}>
      <path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z" />
    </svg>
  );
}

export function NavHeartIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} style={style}>
      <path d="M12 20C-4 10 5-1 12 7c7-8 16 3 0 13z" />
    </svg>
  );
}

export function NavHistoryIcon({ size = 20, className, style }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} style={style}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
