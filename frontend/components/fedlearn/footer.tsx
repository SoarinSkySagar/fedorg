import Link from "next/link";
import styles from "./footer.module.css";

const CONTRACTS = [
  { name: "ModelRegistry", addr: "0xe2c62F7e41cf0e9EfD2c6536c0a1D49fE26BAB7c", display: "0xe2c6·2F7e·41cf·0e9E·fD2c·6536·E26B·AB7c" },
  { name: "StakingPool", addr: "0x37041F257Bf8f1E201497Dc0BCDa1ae0d8317992", display: "0x3704·1F25·7Bf8·f1E2·0149·7Dc0·d831·7992" },
  { name: "VerificationOracle", addr: "0x1d550b555B3a2e124ef611b55965848d6be233a2", display: "0x1d55·0b55·5B3a·2e12·4ef6·11b5·be23·3a2" },
  { name: "RewardDistributor", addr: "0xaB5a52C30D769A7Eae1474857A6180E71765CBAF", display: "0xaB5a·52C3·0D76·9A7E·ae14·7485·765C·BAF" },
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
