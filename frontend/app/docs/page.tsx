import Link from "next/link";
import type { Metadata } from "next";
import { FedlearnNav } from "@/components/fedlearn/nav";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Docs · Fedlearn",
  description: "Quickstart guide for the Fedlearn protocol.",
};

export default function DocsPage() {
  return (
    <div className={s.page}>
      <div className={s.pageBg} />
      <div className={s.shell}>
        <FedlearnNav activePage="docs" />

        <div className={s.docsLayout}>
          {/* Left sidebar */}
          <aside className={s.sideNav}>
            <div className={s.search}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: 14, height: 14 }}>
                <circle cx="11" cy="11" r="7" /><path d="m20 20-3-3" />
              </svg>
              <span>Search docs…</span>
              <span className={s.kbd}>⌘ K</span>
            </div>

            {[
              {
                head: "Get started",
                links: [
                  { href: "#quickstart", label: "Quickstart", active: true },
                  { href: "#install", label: "Install" },
                  { href: "#architecture", label: "Architecture overview" },
                  { href: "#glossary", label: "Glossary" },
                ],
              },
              {
                head: "For hospital admins",
                links: [
                  { href: "#hospital-onboard", label: "Onboarding" },
                  { href: "#hospital-daemon", label: "Run the client daemon" },
                  { href: "#hospital-data", label: "Connecting to DICOM" },
                  { href: "#hospital-stake", label: "Deposit and stake" },
                  { href: "#hospital-monitor", label: "Monitoring rounds" },
                ],
              },
              {
                head: "For model owners",
                links: [
                  { href: "#owner-register", label: "Registering a model" },
                  { href: "#owner-eligibility", label: "Hospital eligibility" },
                  { href: "#owner-policy", label: "Aggregation policies" },
                  { href: "#owner-download", label: "Downloading a trained model" },
                ],
              },
              {
                head: "Reference",
                badge: "v0.4",
                links: [
                  { href: "#contracts-ref", label: "Smart contracts" },
                  { href: "#api-server", label: "Server API" },
                  { href: "#api-indexer", label: "Indexer (Ponder)" },
                  { href: "#cli", label: "CLI", badge: "new" },
                  { href: "#sdks", label: "SDKs" },
                ],
              },
              {
                head: "Operations",
                links: [
                  { href: "#deploy-aggregator", label: "Run your own aggregator" },
                  { href: "#deploy-indexer", label: "Self-host the indexer" },
                  { href: "#observability", label: "Observability" },
                  { href: "#changelog", label: "Changelog" },
                ],
              },
            ].map((group) => (
              <div key={group.head} className={s.sideNavGroup}>
                <div className={s.sideNavGh}>
                  {group.head}
                  {group.badge && <span className={s.sideNavBadge}>{group.badge}</span>}
                </div>
                {group.links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className={`${s.sideNavLink} ${"active" in link && link.active ? s.sideNavLinkActive : ""}`}
                  >
                    {link.label}
                    {"badge" in link && link.badge && <span className={s.sideNavNew}>{link.badge}</span>}
                  </a>
                ))}
              </div>
            ))}
          </aside>

          {/* Main content */}
          <main className={s.docBody} id="quickstart">
            <div className={s.docCrumbs}>
              <Link href="/docs">Docs</Link>
              <span className={s.crumbSep}>/</span>
              <a href="#getstarted">Get started</a>
              <span className={s.crumbSep}>/</span>
              <span style={{ color: "var(--fl-fg-1)" }}>Quickstart</span>
            </div>

            <h1 className={s.docH1}>Quickstart</h1>
            <p className={s.docLede}>
              Get a hospital client connected to the testnet and submit your first parameter update in under fifteen minutes.
              This walkthrough assumes one workstation with a recent Python and a GPU (or CPU — the quickstart model is small).
            </p>

            <div className={s.docMetaStrip}>
              <span><b>Time</b> · ~15 min</span>
              <span><b>Difficulty</b> · beginner</span>
              <span><b>Audience</b> · IT director, data engineer</span>
              <span><b>Last updated</b> · 14 May 2026</span>
              <span><b>Source</b> · docs/quickstart.mdx</span>
            </div>

            <div className={s.docNote}>
              <span className={s.docNoteIcon}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" /><path d="M12 8v5" /><path d="M12 17h.01" />
                </svg>
              </span>
              <div>
                <b>This is the testnet quickstart.</b> No real patient data, no real money, no risk. Mainnet quickstart will live at{" "}
                <code>/docs/mainnet</code> after the audit completes.
              </div>
            </div>

            <h2 className={s.docH2} id="prerequisites">Prerequisites</h2>
            <p className={s.docP}>Before you start, confirm the following on the machine that will run the client:</p>
            <ul className={s.docUl}>
              <li><code>python &gt;= 3.11</code>, ideally with a virtual environment manager you trust.</li>
              <li><code>torch &gt;= 2.3</code> matching your CUDA version, or CPU-only for the quickstart model.</li>
              <li>~6 GB free disk for the sample CheXpert subset that ships with the demo.</li>
              <li>Outbound HTTPS to <code>api.fedlearn.dev</code> and to your chosen IPFS gateway.</li>
              <li>A Coinbase Smart Wallet — you&apos;ll be prompted to create one in step 2 with a passkey, no seed phrase to handle.</li>
            </ul>

            <h2 className={s.docH2} id="install">1. Install the client</h2>
            <p className={s.docP}>The client is distributed as a Python package. Install it from PyPI:</p>

            <div className={s.docCode}>
              <div className={s.docCodeHead}><span>shell</span><button className={s.copyBtn}>copy</button></div>
              <pre className={s.docPre}><span className={s.dcPr}>$</span>{" pip install "}<span className={s.dcS}>fedlearn-client</span>{"\n"}<span className={s.dcC}># Resolved: fedlearn-client-0.4.2 fedlearn-protocol-0.4.2 torch-2.3.1 ...</span></pre>
            </div>

            <p className={s.docP}>Confirm the install resolved against the protocol version deployed on the testnet:</p>
            <div className={s.docCode}>
              <div className={s.docCodeHead}><span>shell</span><button className={s.copyBtn}>copy</button></div>
              <pre className={s.docPre}><span className={s.dcPr}>$</span>{" fedlearn version\n"}<span className={s.dcOk}>{"client    0.4.2\nprotocol  0.4.2  (Base Sepolia · chain 84532)\ncontracts 6 verified · last block 18,427,061"}</span></pre>
            </div>

            <h2 className={s.docH2} id="account">2. Create your hospital account</h2>
            <p className={s.docP}>
              The CLI walks you through creating a Coinbase Smart Wallet for your institution.
              The passkey is bound to your operator device — anyone who later needs to operate must register their own device against the institutional account.
            </p>
            <div className={s.docCode}>
              <div className={s.docCodeHead}><span>shell</span><button className={s.copyBtn}>copy</button></div>
              <pre className={s.docPre}><span className={s.dcPr}>$</span>{" fedlearn account create --institution "}<span className={s.dcS}>{'"Mercy General"'}</span>{"\n\n"}<span className={s.dcC}>{"→ A browser will open to register your passkey.\n→ When prompted, choose \"Hospital\" as the role.\n\n"}</span><span className={s.dcOk}>{"Account ready · 0x4a2b·9f1c·…·77b1\nProfile saved to ~/.fedlearn/profile.toml"}</span></pre>
            </div>

            <div className={`${s.docNote} ${s.docNoteWarn}`}>
              <span className={s.docNoteIcon}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.3 3.86a2 2 0 0 1 3.4 0l7.7 13.34A2 2 0 0 1 19.7 20H4.3a2 2 0 0 1-1.7-2.8z" />
                  <path d="M12 9v5" /><path d="M12 17.5h.01" />
                </svg>
              </span>
              <div>
                <b>The passkey is the only credential.</b> There is no password to forget and no seed phrase to lose, but if every operator device loses its passkey at once, the institution must re-attest through the registry. Keep at least two devices enrolled in production.
              </div>
            </div>

            <h2 className={s.docH2} id="deposit">3. Deposit testnet funds</h2>
            <p className={s.docP}>Participation requires a refundable deposit denominated in FLT. On testnet the deposit is sourced from the faucet:</p>
            <div className={s.docCode}>
              <div className={s.docCodeHead}><span>shell</span><button className={s.copyBtn}>copy</button></div>
              <pre className={s.docPre}><span className={s.dcPr}>$</span>{" fedlearn faucet --amount "}<span className={s.dcN}>500</span>{"\n"}<span className={s.dcOk}>{"→ 500 FLT credited · tx 0xa3f1·…·c842\n\n"}</span><span className={s.dcPr}>$</span>{" fedlearn stake deposit --amount "}<span className={s.dcN}>200</span>{"\n"}<span className={s.dcOk}>→ Deposit confirmed · stake balance 200 FLT</span></pre>
            </div>

            <h2 className={s.docH2} id="run">4. Run a training round</h2>
            <p className={s.docP}>
              The quickstart bundles a 1,400-image subset of CheXpert under a research licence. Tell the client to join the public quickstart model and start one round:
            </p>
            <div className={s.docCode}>
              <div className={s.docCodeHead}><span>shell</span><button className={s.copyBtn}>copy</button></div>
              <pre className={s.docPre}><span className={s.dcPr}>$</span>{" fedlearn join --model "}<span className={s.dcS}>chexnet-qs</span>{"\n"}<span className={s.dcOk}>{"→ Joined chexnet-qs · round 241 starts in 14 min\n\n"}</span><span className={s.dcPr}>$</span>{" fedlearn run --data "}<span className={s.dcS}>~/.fedlearn/data/chexpert-qs</span>{"\n"}<span className={s.dcOk}>{"[01/03] pulled global model · 27.4 MB · CID Qm...\n[02/03] training · epoch 1/3 · loss 0.612\n[02/03] training · epoch 2/3 · loss 0.481\n[02/03] training · epoch 3/3 · loss 0.394\n[03/03] PoT committed · 0x12fa·…·0e7f\n[03/03] update posted · 27.4 MB · CID Qm...\n\nRound 241 complete · +12.4 FLT earned"}</span></pre>
            </div>

            <h2 className={s.docH2} id="next">Where to next</h2>
            <p className={s.docP}>You&apos;re connected. From here, pick the path that matches your role:</p>

            <div className={s.docCards}>
              {[
                { href: "#hospital-data", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>, t: "Connect real DICOM", desc: "Mount your hospital's de-identified study cache and replace the quickstart data with production volumes." },
                { href: "#owner-register", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>, t: "Register a model", desc: "If you're the model owner rather than a hospital, walk through registering a new architecture and inviting institutions." },
                { href: "#deploy-aggregator", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="6" rx="1"/><rect x="3" y="14" width="18" height="6" rx="1"/><path d="M7 7h.01"/><path d="M7 17h.01"/></svg>, t: "Run your own aggregator", desc: "For high-availability deployments, hospitals can run a verifier-aggregator pair instead of relying on the public worker." },
                { href: "/security", t: "Security posture", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2 4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6Z"/></svg>, desc: "Threat model, audit status, contract addresses, and the radically honest known-limitations list." },
              ].map((card) => (
                <Link key={card.t} href={card.href} className={s.docCard}>
                  <div className={s.docCardHead}>
                    <span className={s.docCardIcon}>{card.icon}</span>
                    <span className={s.docCardT}>{card.t}</span>
                  </div>
                  <div className={s.docCardDesc}>{card.desc}</div>
                </Link>
              ))}
            </div>
          </main>

          {/* Right TOC */}
          <aside className={s.docToc}>
            <div className={s.tocLabel}>On this page</div>
            <a href="#prerequisites" className={s.tocActive}>Prerequisites</a>
            <a href="#install">1. Install the client</a>
            <a href="#account">2. Create your account</a>
            <a href="#deposit">3. Deposit testnet funds</a>
            <a href="#run">4. Run a training round</a>
            <a href="#next">Where to next</a>

            <div className={s.tocFeedback}>
              <p>Was this page useful?</p>
              <div className={s.tocFbRow}>
                <button className={s.tocFbBtn}>Yes</button>
                <button className={s.tocFbBtn}>No</button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
