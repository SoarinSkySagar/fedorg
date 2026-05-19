import Link from "next/link";
import styles from "./footer.module.css";

const CONTRACTS = [
  { name: "HospitalRegistry", addr: "0x4a2b9f1c3d8e6b07a2f41e58c90377b1", display: "0x4a2b·9f1c·3d8e·6b07·a2f4·1e58·c903·77b1" },
  { name: "RoundManager", addr: "0x8c1d0e6254a93b1f9d770a125e6cb48a", display: "0x8c1d·0e62·54a9·3b1f·9d77·0a12·5e6c·b48a" },
  { name: "ProofOfTraining", addr: "0x12fac5078b3e9d246701a5b8d49c0e7f", display: "0x12fa·c507·8b3e·9d24·6701·a5b8·d49c·0e7f" },
  { name: "FLT (token)", addr: "0xab397c41d62b0e854f1a9d286c70b3e2", display: "0xab39·7c41·d62b·0e85·4f1a·9d28·6c70·b3e2" },
  { name: "Treasury", addr: "0x6e025d7c4901a83f1b67c2e908f4de65", display: "0x6e02·5d7c·4901·a83f·1b67·c2e9·08f4·de65" },
  { name: "Slasher", addr: "0x9d44c1ea7b302c5f80146e9ad52b17c8", display: "0x9d44·c1ea·7b30·2c5f·8014·6e9a·d52b·17c8" },
];

export function FedlearnFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.contractsCard}>
          <div className={styles.contractsTitle}>
            <span>Deployed contracts · Base Sepolia · chain&nbsp;id 84532</span>
            <span className={styles.pillMini}>VERIFIED</span>
          </div>
          {CONTRACTS.map((c) => (
            <div key={c.name} className={styles.contractRow}>
              <span className={styles.contractName}>{c.name}</span>
              <span className={styles.contractAddr}>{c.display}</span>
              <a
                className={styles.contractScan}
                href={`https://sepolia.basescan.org/address/${c.addr}`}
                target="_blank"
                rel="noreferrer"
              >
                basescan ↗
              </a>
            </div>
          ))}
        </div>

        <div className={styles.footerTop}>
          <div className={`${styles.footerCol} ${styles.footerBrand}`}>
            <Link className={styles.brand} href="/landing">
              <span className={styles.brandMark} aria-hidden="true" />
              <span className={styles.brandWord}><b>Fedlearn</b></span>
            </Link>
            <p className={styles.blurb}>
              Train medical AI across hospitals without moving a single patient record.
              A B.Tech thesis from Heritage Institute of Technology, deployed on Base.
            </p>
          </div>
          <div className={styles.footerCol}>
            <h4>Platform</h4>
            <Link href="/platform">Architecture</Link>
            <Link href="/platform#pot">Proof of Training</Link>
            <Link href="/security">Security posture</Link>
            <Link href="/security#audit">Audit status</Link>
          </div>
          <div className={styles.footerCol}>
            <h4>Developers</h4>
            <Link href="/docs">Documentation</Link>
            <Link href="/docs">Quickstart</Link>
            <Link href="/docs">API reference</Link>
            <a href="https://github.com/fedlearn-protocol" target="_blank" rel="noreferrer">GitHub ↗</a>
          </div>
          <div className={styles.footerCol}>
            <h4>Project</h4>
            <Link href="/about">About</Link>
            <a href="/papers/fedlearn-thesis.pdf">Thesis (PDF)</a>
            <Link href="/about#references">References</Link>
            <a href="mailto:group28.ece@heritageit.edu.in">Contact</a>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <div className={styles.cite}>
            <b>Heritage Institute of Technology</b> · Department of Electronics &amp; Communication Engineering ·{" "}
            <b>Group 28 · 2025–26</b> · Supervisor: Prof.&nbsp;Md.&nbsp;Shahanawaz · Apache 2.0
          </div>
          <div>
            <span style={{ fontFamily: "var(--font-geist-mono)" }}>v0.4.2</span>
            {" · "}
            <span style={{ fontFamily: "var(--font-geist-mono)", color: "var(--fl-ok)" }}>testnet</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
