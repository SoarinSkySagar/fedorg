import Link from "next/link";
import styles from "./nav.module.css";

interface NavProps {
  activePage?: "platform" | "security" | "docs" | "about" | "dashboard" | "style-guide";
}

export function FedlearnNav({ activePage }: NavProps) {
  return (
    <nav className={styles.nav} aria-label="Primary">
      <div className={styles.navInner}>
        <Link className={styles.brand} href="/">
          <span className={styles.brandMark} aria-hidden="true" />
          <span className={styles.brandWord}>
            <b>Fedlearn</b>
          </span>
        </Link>

        <div className={styles.navLinks}>
          <Link
            className={`${styles.navLink} ${activePage === "platform" ? styles.navLinkActive : ""}`}
            href="/platform"
          >
            Platform
          </Link>
          <Link
            className={`${styles.navLink} ${activePage === "security" ? styles.navLinkActive : ""}`}
            href="/security"
          >
            Security
          </Link>
          <Link
            className={`${styles.navLink} ${activePage === "docs" ? styles.navLinkActive : ""}`}
            href="/docs"
          >
            Docs
          </Link>
          <Link
            className={`${styles.navLink} ${activePage === "about" ? styles.navLinkActive : ""}`}
            href="/about"
          >
            About
          </Link>
          <Link
            className={`${styles.navLink} ${activePage === "dashboard" ? styles.navLinkActive : ""}`}
            href="/dashboard"
          >
            Dashboard
          </Link>
        </div>

        <div className={styles.navRight}>
          <span className={styles.pill} title="Live deployment on Base Sepolia testnet">
            <span className={styles.dot} aria-hidden="true" />
            Live on Base Sepolia
            <span className={styles.sep} aria-hidden="true" />
            <span className={styles.mono}>v0.4.2</span>
          </span>
          <button className={styles.iconBtn} aria-label="Toggle theme" title="Light mode (coming)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
          <Link className={styles.btn} href="/onboarding/connect?next=/dashboard">
            Sign in
          </Link>
        </div>
      </div>
    </nav>
  );
}
