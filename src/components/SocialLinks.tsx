import type { ReactNode } from "react";

type SocialName = "Facebook" | "Instagram" | "Twitter" | "LinkedIn" | "YouTube";

const marks: Record<SocialName, ReactNode> = {
  Facebook: (
    <path d="M13.45 21v-8.2h2.76l.42-3.2h-3.18V7.56c0-.93.26-1.56 1.6-1.56h1.7V3.14c-.3-.04-1.34-.14-2.55-.14-2.53 0-4.26 1.54-4.26 4.37V9.6H7.08v3.2h2.86V21h3.51Z" />
  ),
  Instagram: (
    <>
      <path
        d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2.5A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5V7A2.5 2.5 0 0 0 17 4.5H7Z"
        fillRule="evenodd"
      />
      <path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM17.5 5.7a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z" />
    </>
  ),
  Twitter: (
    <path d="M22.46 6.01c-.77.34-1.6.57-2.47.67a4.3 4.3 0 0 0 1.89-2.38 8.6 8.6 0 0 1-2.73 1.04 4.29 4.29 0 0 0-7.3 3.91 12.18 12.18 0 0 1-8.84-4.48 4.28 4.28 0 0 0 1.33 5.72 4.25 4.25 0 0 1-1.94-.54v.06a4.3 4.3 0 0 0 3.44 4.2c-.63.17-1.3.2-1.95.08a4.3 4.3 0 0 0 4.01 2.98A8.6 8.6 0 0 1 1.55 19.04a12.13 12.13 0 0 0 6.58 1.93c7.9 0 12.22-6.54 12.22-12.21l-.01-.56a8.72 8.72 0 0 0 2.12-2.22Z" />
  ),
  LinkedIn: (
    <>
      <path d="M5.2 3.25a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2ZM3.4 9h3.6v11H3.4V9Zm5.8 0h3.45v1.5h.05a3.78 3.78 0 0 1 3.4-1.87c3.63 0 4.3 2.39 4.3 5.5V20h-3.6v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75V20H9.2V9Z" />
    </>
  ),
  YouTube: (
    <>
      <path d="M23.5 6.2a3 3 0 0 0-2.11-2.12C19.53 3.57 12 3.57 12 3.57s-7.53 0-9.39.5A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.11 2.12c1.86.5 9.39.5 9.39.5s7.53 0 9.39-.5a3 3 0 0 0 2.11-2.12A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8Z" />
      <path d="m9.6 15.7 6.25-3.7L9.6 8.3v7.4Z" fill="#21140f" />
    </>
  ),
};

const socialItems: { name: SocialName; href: string }[] = [
  { name: "Facebook", href: "#facebook" },
  { name: "Instagram", href: "#instagram" },
  { name: "Twitter", href: "#twitter" },
  { name: "LinkedIn", href: "#linkedin" },
  { name: "YouTube", href: "#youtube" },
];

export function SocialIcon({ name }: { name: SocialName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
    >
      {marks[name]}
    </svg>
  );
}

export function SocialLinks() {
  return (
    <div className="social-links">
      {socialItems.map(({ name, href }) => (
        <a href={href} aria-label={name} key={name}>
          <SocialIcon name={name} />
        </a>
      ))}
    </div>
  );
}
