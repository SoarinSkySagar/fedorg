import Link from "next/link";
import type { Metadata } from "next";
import { FedlearnNav } from "@/components/fedlearn/nav";
import { FedlearnFooter } from "@/components/fedlearn/footer";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Fedlearn — Train medical AI across hospitals",
  description: "Hospitals train a shared model on their own infrastructure. Cryptographic proofs and on-chain coordination — no patient record ever moves.",
};

export default function LandingPage() {
  return (
    <div className={s.page}>
      <div className={s.pageBg} />
      <div className={s.gridBg} />

      {/* Shared SVG defs */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <linearGradient id="sparkGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#4FD8E4" />
            <stop offset="50%" stopColor="#2BD49C" />
            <stop offset="100%" stopColor="#8B7CFF" />
          </linearGradient>
        </defs>
      </svg>

      <div className={s.shell}>
        <FedlearnNav />

        {/* Hero */}
        <section className={s.hero}>
          <div className={s.heroLeft}>
            <div className={s.eyebrow}>
              <span className={s.eyebrowSq} />
              Federated learning · On-chain coordination
            </div>
            <h1 className={s.heroH1}>
              Train medical AI across hospitals.{" "}
              <span className={s.accent}>Patient data never leaves.</span>
            </h1>
            <p className={s.sub}>
              Hospitals train a shared model on their own infrastructure. Cryptographic proofs of training and on-chain coordination
              replace the central aggregator <b>nobody trusts</b> — no patient record ever moves.
            </p>
            <div className={s.ctaRow}>
              <Link className={s.btnPrimary} href="/onboarding">
                Start a model
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 16, height: 16 }}>
                  <path d="M5 12h14" /><path d="m13 6 6 6-6 6" />
                </svg>
              </Link>
              <Link className={s.btnSecondary} href="/onboarding">
                Join as a hospital
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: 16, height: 16 }}>
                  <path d="M3 9.5 12 3l9 6.5" /><path d="M5 9v11h14V9" />
                  <path d="M12 13v5" /><path d="M9.5 15.5h5" />
                </svg>
              </Link>
            </div>
            <div className={s.trustRow}>
              <span>Aligned with</span>
              <b>HIPAA</b>
              <span className={s.tDivider} />
              <b>GDPR</b>
              <span className={s.tDivider} />
              <b>DPDP&nbsp;Act</b>
              <span className={s.tDivider} />
              <b>FDA&nbsp;SaMD</b>
            </div>
          </div>

          {/* Animated diagram */}
          <div
            className={s.diagramWrap}
            aria-label="Architectural diagram: four hospitals coordinating through a protocol layer while patient data stays inside each hospital."
          >
            <div className={s.diagramCard} />
            <div className={s.diagramLabel}>
              <span className={s.diagramLabelSq} />
              fig.01 · network topology
            </div>
            <div className={s.diagramMeta}>
              round&nbsp;<span style={{ color: "var(--fl-fg-0)" }}>#241</span>
            </div>

            <svg className={s.diagramSvg} viewBox="0 0 560 560" aria-hidden="true">
              <defs>
                <linearGradient id="grad-stroke" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#4FD8E4" />
                  <stop offset="50%" stopColor="#2BD49C" />
                  <stop offset="100%" stopColor="#8B7CFF" />
                </linearGradient>
                <radialGradient id="center-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#2BD49C" stopOpacity="0.18" />
                  <stop offset="60%" stopColor="#2BD49C" stopOpacity="0.04" />
                  <stop offset="100%" stopColor="#2BD49C" stopOpacity="0" />
                </radialGradient>
                <filter id="soft-glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
              </defs>

              <circle cx="280" cy="280" r="190" fill="url(#center-glow)" />
              <circle cx="280" cy="280" r="200" fill="none" stroke="rgba(255,255,255,0.04)" />
              <circle cx="280" cy="280" r="160" fill="none" stroke="rgba(255,255,255,0.05)" />
              <circle cx="280" cy="280" r="120" fill="none" stroke="rgba(255,255,255,0.06)" />

              {/* Flow paths */}
              <path d="M 130 130 Q 200 200 280 280" fill="none" stroke="url(#grad-stroke)" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="3 6">
                <animate attributeName="stroke-dashoffset" from="0" to="-90" dur="6s" repeatCount="indefinite" />
              </path>
              <path d="M 430 130 Q 360 200 280 280" fill="none" stroke="url(#grad-stroke)" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="3 6">
                <animate attributeName="stroke-dashoffset" from="0" to="-90" dur="6s" begin="-1.5s" repeatCount="indefinite" />
              </path>
              <path d="M 130 430 Q 200 360 280 280" fill="none" stroke="url(#grad-stroke)" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="3 6">
                <animate attributeName="stroke-dashoffset" from="0" to="-90" dur="6s" begin="-3s" repeatCount="indefinite" />
              </path>
              <path d="M 430 430 Q 360 360 280 280" fill="none" stroke="url(#grad-stroke)" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="3 6">
                <animate attributeName="stroke-dashoffset" from="0" to="-90" dur="6s" begin="-4.5s" repeatCount="indefinite" />
              </path>

              {/* Return strokes */}
              <path d="M 280 280 Q 200 200 130 130" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              <path d="M 280 280 Q 360 200 430 130" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              <path d="M 280 280 Q 200 360 130 430" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              <path d="M 280 280 Q 360 360 430 430" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />

              {/* Protocol layer center */}
              <rect x="190" y="226" width="180" height="108" rx="14" fill="#08090C" />
              <rect x="196" y="232" width="168" height="96" rx="12" fill="#0B0D12" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
              <rect x="196" y="232" width="168" height="2" rx="1" fill="url(#grad-stroke)" opacity="0.95" />
              <text x="206" y="250" fill="var(--fl-fg-3)" fontSize="9" fontFamily="var(--font-geist-mono)" letterSpacing="0.08em" style={{ textTransform: "uppercase" }}>Protocol</text>
              <text x="354" y="250" textAnchor="end" fill="var(--fl-fg-3)" fontSize="9" fontFamily="var(--font-geist-mono)">layer 0–2</text>
              <rect x="204" y="258" width="152" height="18" rx="4" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.06)" />
              <circle cx="214" cy="267" r="2.4" fill="#4FD8E4" />
              <text x="224" y="270" fill="var(--fl-fg-1)" fontSize="9.5" fontFamily="var(--font-geist-mono)">on-chain</text>
              <text x="352" y="270" textAnchor="end" fill="var(--fl-fg-3)" fontSize="9" fontFamily="var(--font-geist-mono)">base sepolia</text>
              <rect x="204" y="280" width="152" height="18" rx="4" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.06)" />
              <circle cx="214" cy="289" r="2.4" fill="#2BD49C" />
              <text x="224" y="292" fill="var(--fl-fg-1)" fontSize="9.5" fontFamily="var(--font-geist-mono)">aggregator</text>
              <text x="352" y="292" textAnchor="end" fill="var(--fl-fg-3)" fontSize="9" fontFamily="var(--font-geist-mono)">pytorch</text>
              <rect x="204" y="302" width="152" height="18" rx="4" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.06)" />
              <circle cx="214" cy="311" r="2.4" fill="#8B7CFF" />
              <text x="224" y="314" fill="var(--fl-fg-1)" fontSize="9.5" fontFamily="var(--font-geist-mono)">storage</text>
              <text x="352" y="314" textAnchor="end" fill="var(--fl-fg-3)" fontSize="9" fontFamily="var(--font-geist-mono)">ipfs / filecoin</text>

              {/* Hospital nodes — NW */}
              <g transform="translate(56,56)">
                <rect width="148" height="92" rx="10" fill="rgba(11,13,18,0.85)" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
                <rect width="148" height="2" rx="1" fill="url(#grad-stroke)" stroke="none" opacity="0.85" />
                <text x="14" y="22" fontFamily="var(--font-geist-mono)" fontSize="10.5" fill="var(--fl-fg-2)" letterSpacing="0.04em">MERCY · GENERAL</text>
                <text x="14" y="36" fontFamily="var(--font-geist-mono)" fontSize="9.5" fill="var(--fl-fg-3)" letterSpacing="0.02em">us · 38,420 studies</text>
                <g transform="translate(14,46)">
                  {[0,9,18,27,36].map(x => [0,9,18].map(y => <rect key={`nw-${x}-${y}`} x={x} y={y} width="6" height="6" rx="1" fill="rgba(255,255,255,0.06)" />))}
                </g>
                <g stroke="var(--fl-fg-3)" fill="none" strokeWidth="1" transform="translate(118,52)">
                  <rect x="0" y="6" width="16" height="12" rx="2" />
                  <path d="M3 6V4a5 5 0 0 1 10 0v2" />
                </g>
              </g>

              {/* NE */}
              <g transform="translate(356,56)">
                <rect width="148" height="92" rx="10" fill="rgba(11,13,18,0.85)" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
                <rect width="148" height="2" rx="1" fill="url(#grad-stroke)" stroke="none" opacity="0.85" />
                <text x="14" y="22" fontFamily="var(--font-geist-mono)" fontSize="10.5" fill="var(--fl-fg-2)" letterSpacing="0.04em">BETH ISRAEL · DEACONESS</text>
                <text x="14" y="36" fontFamily="var(--font-geist-mono)" fontSize="9.5" fill="var(--fl-fg-3)" letterSpacing="0.02em">us · 52,108 studies</text>
                <g transform="translate(14,46)">
                  {[0,9,18,27,36].map(x => [0,9,18].map(y => <rect key={`ne-${x}-${y}`} x={x} y={y} width="6" height="6" rx="1" fill="rgba(255,255,255,0.06)" />))}
                </g>
                <g stroke="var(--fl-fg-3)" fill="none" strokeWidth="1" transform="translate(118,52)">
                  <rect x="0" y="6" width="16" height="12" rx="2" />
                  <path d="M3 6V4a5 5 0 0 1 10 0v2" />
                </g>
              </g>

              {/* SW */}
              <g transform="translate(56,412)">
                <rect width="148" height="92" rx="10" fill="rgba(11,13,18,0.85)" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
                <rect width="148" height="2" rx="1" fill="url(#grad-stroke)" stroke="none" opacity="0.85" />
                <text x="14" y="22" fontFamily="var(--font-geist-mono)" fontSize="10.5" fill="var(--fl-fg-2)" letterSpacing="0.04em">CMC · VELLORE</text>
                <text x="14" y="36" fontFamily="var(--font-geist-mono)" fontSize="9.5" fill="var(--fl-fg-3)" letterSpacing="0.02em">in · 29,774 studies</text>
                <g transform="translate(14,46)">
                  {[0,9,18,27,36].map(x => [0,9,18].map(y => <rect key={`sw-${x}-${y}`} x={x} y={y} width="6" height="6" rx="1" fill="rgba(255,255,255,0.06)" />))}
                </g>
                <g stroke="var(--fl-fg-3)" fill="none" strokeWidth="1" transform="translate(118,52)">
                  <rect x="0" y="6" width="16" height="12" rx="2" />
                  <path d="M3 6V4a5 5 0 0 1 10 0v2" />
                </g>
              </g>

              {/* SE */}
              <g transform="translate(356,412)">
                <rect width="148" height="92" rx="10" fill="rgba(11,13,18,0.85)" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
                <rect width="148" height="2" rx="1" fill="url(#grad-stroke)" stroke="none" opacity="0.85" />
                <text x="14" y="22" fontFamily="var(--font-geist-mono)" fontSize="10.5" fill="var(--fl-fg-2)" letterSpacing="0.04em">AIIMS · NEW DELHI</text>
                <text x="14" y="36" fontFamily="var(--font-geist-mono)" fontSize="9.5" fill="var(--fl-fg-3)" letterSpacing="0.02em">in · 64,933 studies</text>
                <g transform="translate(14,46)">
                  {[0,9,18,27,36].map(x => [0,9,18].map(y => <rect key={`se-${x}-${y}`} x={x} y={y} width="6" height="6" rx="1" fill="rgba(255,255,255,0.06)" />))}
                </g>
                <g stroke="var(--fl-fg-3)" fill="none" strokeWidth="1" transform="translate(118,52)">
                  <rect x="0" y="6" width="16" height="12" rx="2" />
                  <path d="M3 6V4a5 5 0 0 1 10 0v2" />
                </g>
              </g>

              {/* Animated dots */}
              <g filter="url(#soft-glow)">
                <circle r="3" fill="#2BD49C">
                  <animateMotion dur="6s" repeatCount="indefinite" path="M 130 130 Q 200 200 280 280" />
                  <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="6s" repeatCount="indefinite" />
                </circle>
                <circle r="3" fill="#4FD8E4">
                  <animateMotion dur="6s" begin="-1.5s" repeatCount="indefinite" path="M 430 130 Q 360 200 280 280" />
                  <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="6s" begin="-1.5s" repeatCount="indefinite" />
                </circle>
                <circle r="3" fill="#8B7CFF">
                  <animateMotion dur="6s" begin="-3s" repeatCount="indefinite" path="M 130 430 Q 200 360 280 280" />
                  <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="6s" begin="-3s" repeatCount="indefinite" />
                </circle>
                <circle r="3" fill="#2BD49C">
                  <animateMotion dur="6s" begin="-4.5s" repeatCount="indefinite" path="M 430 430 Q 360 360 280 280" />
                  <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="6s" begin="-4.5s" repeatCount="indefinite" />
                </circle>
              </g>
            </svg>
          </div>
        </section>

        {/* The problem */}
        <section className={s.section} id="problem">
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>01</span><span>The problem</span>
          </div>
          <h2 className={s.sectionTitle}>Three coupled failures keep medical AI from getting better.</h2>
          <p className={s.sectionLede}>
            Modern clinical models stall at the same wall. Not because the techniques are immature —
            because the institutional plumbing for sharing training signal across hospitals doesn&apos;t exist yet.
          </p>

          {[
            {
              num: "01",
              title: <>Patient data <em>cannot</em> be centralised — and shouldn&apos;t be.</>,
              prose: "HIPAA, GDPR and India's DPDP Act make pooling raw studies across institutions legally untenable and ethically indefensible. Every diagnostic model trained at a single hospital therefore inherits that hospital's case mix, scanner, demographics, and labelling habits — and fails on everyone else's.",
              label: "Patient-record breach",
              big: "$10.93", unit: "M",
              src: "Average cost · IBM/Ponemon 2023",
            },
            {
              num: "02",
              title: <>Federated learning works — but its <em>coordinator</em> doesn&apos;t.</>,
              prose: "Federated learning solves the data-movement problem, but every reference implementation routes intermediate gradients through a single trusted aggregator. No CIO has ever agreed to be that aggregator, and no one trusts anyone else to be. The pilot dies in the procurement meeting.",
              label: "FL pilots that reach production",
              big: "<9", unit: "%",
              src: "Owkin internal review · 2024",
            },
            {
              num: "03",
              title: <>Training has a real cost. <em>Goodwill</em> doesn&apos;t cover it.</>,
              prose: "Each round of local training burns GPU hours, staff attention, and bandwidth. Without a mechanism to reward honest participation and penalise the lazy and the malicious, hospitals quietly drop out after the first month. Volunteer-grade collaborations don't survive a real release cycle.",
              label: "Compute per hospital · round",
              big: "~4.2", unit: "h A100",
              src: "Estimated · CheXNet-class model",
            },
          ].map((row) => (
            <div key={row.num} className={s.problemRow}>
              <div className={s.problemNum}>{row.num}</div>
              <div>
                <h3 className={s.problemTitle}>{row.title}</h3>
                <p className={s.problemProse}>{row.prose}</p>
              </div>
              <div className={s.problemStat}>
                <div className={s.statLabel}>{row.label}</div>
                <div className={s.statBig}>{row.big}<small>{row.unit}</small></div>
                <div className={s.statSrc}>{row.src}</div>
              </div>
            </div>
          ))}
        </section>

        {/* How it works */}
        <section className={s.section} id="how">
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>02</span><span>How it works</span>
          </div>
          <h2 className={s.sectionTitle}>Five steps. Cryptographic at the boundaries, classical in the middle.</h2>
          <p className={s.sectionLede}>
            The protocol orchestrates a round. The math happens on the hospital&apos;s hardware.
            Nothing about a single patient ever leaves the building.
          </p>

          <div className={s.steps}>
            {[
              { n: "01", title: "Register", prose: "A hospital signs in once with a passkey-based account. No seed phrases, no wallets — just verified institutional identity.", loc: "off-chain", time: "~30s", pip: s.pip1 },
              { n: "02", title: "Deposit", prose: "A small refundable deposit anchors participation. Honest rounds return it in full; demonstrably lazy or malicious rounds forfeit it.", loc: "on-chain", time: "1 tx", pip: s.pip2 },
              { n: "03", title: "Train locally", prose: "The hospital's daemon pulls the current global model from storage, trains on local studies for a fixed number of epochs, and produces a parameter update.", loc: "on-prem", time: "2–6h GPU", pip: s.pip3 },
              { n: "04", title: "Commit on-chain", prose: "The hospital publishes a Proof of Training — a commitment to the update and its provenance — and submits parameters to the aggregator. Mismatches are slashable.", loc: "on-chain", time: "1 tx", pip: s.pip4 },
              { n: "05", title: "Settle", prose: "The aggregator publishes the new global model. Honest contributors receive their deposit back plus ETH rewards proportional to data scale and update quality.", loc: "on-chain", time: "1 tx", pip: s.pip5 },
            ].map((step, i) => (
              <div key={step.n} className={s.step}>
                <div className={s.stepNum}><span className={step.pip} />{`Step ${step.n}`}</div>
                <h4 className={s.stepTitle}>{step.title}</h4>
                <p className={s.stepProse}>{step.prose}</p>
                <div className={s.stepMeta}><span>{step.loc}</span><b>{step.time}</b></div>
                {i < 4 && (
                  <div className={s.stepArrow}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <path d="M5 12h14" /><path d="m13 6 6 6-6 6" />
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Comparison table */}
        <section className={s.section} id="compare">
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>03</span><span>What makes it different</span>
          </div>
          <h2 className={s.sectionTitle}>There are other federated-learning frameworks. None of them solve the trust problem.</h2>
          <p className={s.sectionLede}>
            A capability comparison against the systems most commonly cited in hospital FL pilots.
            Methodology and citations are in <Link href="/about#references" style={{ color: "var(--fl-fg-1)", textDecoration: "underline", textDecorationColor: "var(--fl-hairline-bright)" }}>References</Link>.
          </p>

          <div className={s.compare}>
            <div className={`${s.compareRow} ${s.compareHead}`}>
              <div className={s.compareCell}>Capability</div>
              <div className={`${s.compareCell} ${s.ours}`}>Fedlearn</div>
              <div className={s.compareCell}>TF Federated</div>
              <div className={s.compareCell}>Owkin</div>
              <div className={s.compareCell}>FedML</div>
              <div className={s.compareCell}>FLChain</div>
            </div>

            {[
              {
                cap: "Open source", sub: "apache · mit",
                vals: [
                  { cls: s.mkYes, glyph: "check", text: "Apache 2.0" },
                  { cls: s.mkYes, glyph: "check", text: "Apache 2.0" },
                  { cls: s.mkNo, glyph: "x", text: "Proprietary" },
                  { cls: s.mkYes, glyph: "check", text: "Apache 2.0" },
                  { cls: s.mkPartial, glyph: "dash", text: "Research only" },
                ],
              },
              {
                cap: "Trustless coordination", sub: "public chain",
                vals: [
                  { cls: s.mkYes, glyph: "check", text: "Base L2" },
                  { cls: s.mkNo, glyph: "x", text: "Central server" },
                  { cls: s.mkNo, glyph: "x", text: "Owkin-hosted" },
                  { cls: s.mkNo, glyph: "x", text: "Central server" },
                  { cls: s.mkYes, glyph: "check", text: "Permissioned" },
                ],
              },
              {
                cap: "Incentive layer", sub: "slashing · rewards",
                vals: [
                  { cls: s.mkYes, glyph: "check", text: "ETH + stake" },
                  { cls: s.mkNo, glyph: "x", text: "None" },
                  { cls: s.mkPartial, glyph: "dash", text: "Bilateral" },
                  { cls: s.mkNo, glyph: "x", text: "None" },
                  { cls: s.mkYes, glyph: "check", text: "Token rewards" },
                ],
              },
              {
                cap: "Healthcare-ready", sub: "DICOM · audit",
                vals: [
                  { cls: s.mkYes, glyph: "check", text: "Yes" },
                  { cls: s.mkPartial, glyph: "dash", text: "BYO adapter" },
                  { cls: s.mkYes, glyph: "check", text: "Yes" },
                  { cls: s.mkNo, glyph: "x", text: "Generic ML" },
                  { cls: s.mkNo, glyph: "x", text: "Generic ML" },
                ],
              },
              {
                cap: "Proof of Training", sub: "commit · reveal",
                vals: [
                  { cls: s.mkYes, glyph: "check", text: "4-step PoT" },
                  { cls: s.mkNo, glyph: "x", text: "None" },
                  { cls: s.mkNo, glyph: "x", text: "None" },
                  { cls: s.mkNo, glyph: "x", text: "None" },
                  { cls: s.mkNo, glyph: "x", text: "None" },
                ],
              },
            ].map((row) => (
              <div key={row.cap} className={s.compareRow}>
                <div className={s.compareCell}>
                  {row.cap}<span className={s.axisSub}>{row.sub}</span>
                </div>
                {row.vals.map((v, vi) => (
                  <div key={vi} className={`${s.compareCell} ${vi === 0 ? s.ours : ""}`}>
                    <span className={`${s.mk} ${v.cls}`}>
                      <span className={s.glyph}>
                        {v.glyph === "check" && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>}
                        {v.glyph === "x" && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>}
                        {v.glyph === "dash" && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14" /></svg>}
                      </span>
                      {v.text}
                    </span>
                  </div>
                ))}
              </div>
            ))}

            <div className={s.compareFoot}>
              <span>Last reviewed · 14&nbsp;May&nbsp;2026</span>
              <span>5 capabilities × 5 systems</span>
            </div>
          </div>
        </section>

        {/* Live numbers */}
        <section className={s.section} id="live">
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>04</span><span>Live numbers</span>
            <span style={{ marginLeft: 8, display: "inline-flex", alignItems: "center", gap: 6, color: "var(--fl-ok)" }}>
              <span style={{ width: 6, height: 6, background: "var(--fl-ok)", borderRadius: "50%", boxShadow: "0 0 8px var(--fl-ok)", display: "inline-block" }} />
              <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, textTransform: "none", letterSpacing: 0 }}>streaming · base sepolia</span>
            </span>
          </div>
          <h2 className={s.sectionTitle}>No marketing numbers. The chain doesn&apos;t have any.</h2>
          <p className={s.sectionLede}>
            Every figure below is read from the live deployment on Base Sepolia. Click through to verify any of them on Basescan.
          </p>

          <div className={s.stats}>
            <div className={s.statCard}>
              <div className={s.statCardLabel}><span className={s.dotg} />Contracts deployed</div>
              <div className={s.statCardBig}>06</div>
              <div className={`${s.delta} ${s.flat}`}><span>verified</span><span>· basescan</span></div>
              <div className={s.statCardSub}>Registry · Round · PoT · Treasury · Slasher</div>
              <svg className={s.spark} viewBox="0 0 110 36" preserveAspectRatio="none">
                <path d="M0 30 L18 30 L36 22 L54 22 L72 14 L90 14 L110 6" fill="none" stroke="url(#sparkGrad)" strokeWidth="1.5" />
              </svg>
            </div>
            <div className={s.statCard}>
              <div className={s.statCardLabel}><span className={s.dotg} />Rounds completed</div>
              <div className={s.statCardBig}>241</div>
              <div className={s.delta}><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 15 6-6 6 6" /></svg>+&nbsp;14 / 7d</div>
              <div className={s.statCardSub}>Across 3 active models since launch</div>
              <svg className={s.spark} viewBox="0 0 110 36" preserveAspectRatio="none">
                <path d="M0 32 C 18 30 22 26 38 24 C 54 22 60 18 76 14 C 88 11 96 8 110 4" fill="none" stroke="url(#sparkGrad)" strokeWidth="1.5" />
              </svg>
            </div>
            <div className={s.statCard}>
              <div className={s.statCardLabel}><span className={s.dotg} />Hospitals onboarded</div>
              <div className={s.statCardBig}>07</div>
              <div className={s.delta}><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 15 6-6 6 6" /></svg>+&nbsp;2 / 30d</div>
              <div className={s.statCardSub}>US · IN · DE · SG · in active rounds</div>
              <svg className={s.spark} viewBox="0 0 110 36" preserveAspectRatio="none">
                <path d="M0 32 L20 32 L20 26 L40 26 L40 20 L60 20 L60 14 L80 14 L80 8 L110 8" fill="none" stroke="url(#sparkGrad)" strokeWidth="1.5" />
              </svg>
            </div>
            <div className={s.statCard}>
              <div className={s.statCardLabel}><span className={s.dotg} />ETH distributed</div>
              <div className={s.statCardBig}>184.9<span style={{ fontSize: "0.55em", color: "var(--fl-fg-2)" }}>K</span></div>
              <div className={s.delta}><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 15 6-6 6 6" /></svg>+&nbsp;8.4K / 7d</div>
              <div className={s.statCardSub}>Earned by hospitals · 0 slashed</div>
              <svg className={s.spark} viewBox="0 0 110 36" preserveAspectRatio="none">
                <path d="M0 32 C 14 28 18 26 30 22 C 44 18 54 16 64 12 C 76 9 88 6 110 2" fill="none" stroke="url(#sparkGrad)" strokeWidth="1.5" />
              </svg>
            </div>
          </div>
        </section>

        {/* Built by */}
        <section className={s.section} id="builtby">
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>05</span><span>Built by</span>
          </div>

          <div className={s.builtby}>
            <div>
              <h2 className={s.sectionTitle} style={{ fontSize: "clamp(30px, 2.8vw, 40px)", marginBottom: 12 }}>
                A final-year thesis from the ECE department at Heritage Institute of Technology, Kolkata.
              </h2>
              <p className={s.sectionLede} style={{ marginBottom: 24 }}>
                The protocol, the contracts, the off-chain aggregator and the client daemon were all designed,
                implemented, and deployed by Group 28 between July 2025 and May 2026 under the supervision of Prof.&nbsp;Md.&nbsp;Shahanawaz.
              </p>

              <div className={s.inst}>
                <div className={s.instCrest}>HIT</div>
                <div>
                  <div className={s.instName}>Heritage Institute of Technology, Kolkata</div>
                  <div className={s.instSub}>Department of Electronics &amp; Communication Engineering</div>
                </div>
              </div>

              <div className={s.metaGrid}>
                {[
                  { k: "Program", v: "B.Tech · ECE · 2022–2026" },
                  { k: "Project code", v: "EC-PROJ-28 / 2025–26", mono: true },
                  { k: "Duration", v: "10 months" },
                  { k: "Defense", v: "May 2026" },
                ].map((m) => (
                  <div key={m.k} className={s.metaCell}>
                    <div className={s.metaK}>{m.k}</div>
                    <div className={s.metaV} style={m.mono ? { fontFamily: "var(--font-geist-mono)" } : {}}>{m.v}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className={s.roster}>
              <div className={`${s.rosterRow} ${s.rosterSup}`}>
                <div className={s.rosterNum}>SUP</div>
                <div>
                  <div className={s.rosterName}>Prof. Md. Shahanawaz</div>
                  <div className={s.rosterRole}>Supervisor · Asst. Professor, ECE</div>
                </div>
                <div className={s.rosterId}>advisor</div>
              </div>
              {[
                { n: "01", name: "Arijit Banerjee", role: "Protocol & smart contracts", id: "1923074" },
                { n: "02", name: "Sneha Chakraborty", role: "Aggregator & PyTorch pipeline", id: "1923081" },
                { n: "03", name: "Rajdeep Das", role: "Client daemon & DICOM ingest", id: "1923089" },
                { n: "04", name: "Priyanka Sengupta", role: "Frontend & design system", id: "1923103" },
              ].map((r) => (
                <div key={r.n} className={s.rosterRow}>
                  <div className={s.rosterNum}>{r.n}</div>
                  <div>
                    <div className={s.rosterName}>{r.name}</div>
                    <div className={s.rosterRole}>{r.role}</div>
                  </div>
                  <div className={s.rosterId}>{r.id}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Backed by research */}
        <section className={s.section} id="research">
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>06</span><span>Backed by research</span>
          </div>
          <h2 className={s.sectionTitle}>The artifacts that should outlive the launch post.</h2>
          <p className={s.sectionLede}>
            A thesis, 64 references, working contracts on a public testnet, and a third-party audit on the way.
          </p>

          <div className={s.papers}>
            <a className={s.paperCard} href="/papers/fedlearn-thesis.pdf">
              <span className={s.paperKind}>Thesis · 142 pp · pdf</span>
              <h3>Onchain Federated Learning for Privacy-Preserving Medical AI</h3>
              <p>The full design document — threat model, contract architecture, Proof-of-Training protocol, benchmark results on CheXpert, and the deployment write-up.</p>
              <span className={s.arrowOut}>
                Read the thesis
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17 17 7" /><path d="M7 7h10v10" />
                </svg>
              </span>
            </a>
            <Link className={s.paperCard} href="/about#references">
              <span className={s.paperKind}>References · 64 entries</span>
              <h3>Annotated bibliography</h3>
              <p>Every paper, standard, and prior implementation cited in the thesis — McMahan&nbsp;2017, Bonawitz&nbsp;2019, Kairouz&nbsp;2021, the HIPAA Privacy Rule, GDPR Art.&nbsp;9, India DPDP 2023, FDA SaMD 2022.</p>
              <span className={s.arrowOut}>
                Browse references
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17 17 7" /><path d="M7 7h10v10" />
                </svg>
              </span>
            </Link>
            <Link className={`${s.paperCard} ${s.paperPending}`} href="/security#audit">
              <span className={s.paperKind}>Audit · pending · target Q3 2026</span>
              <h3>Third-party security review</h3>
              <p>Slither static analysis completed in-house. A formal contract review is scheduled with an external firm before mainnet. Until then, the contracts remain in testnet-only mode by design.</p>
              <span className={s.arrowOut}>
                Current security posture
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17 17 7" /><path d="M7 7h10v10" />
                </svg>
              </span>
            </Link>
          </div>
        </section>

        <FedlearnFooter />
      </div>
    </div>
  );
}
