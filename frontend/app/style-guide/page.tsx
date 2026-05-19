import type { Metadata } from "next";
import { FedlearnNav } from "@/components/fedlearn/nav";
import { FedlearnFooter } from "@/components/fedlearn/footer";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Style guide · Fedlearn",
  description: "Design tokens, type scale, and component catalogue for the Fedlearn web presence.",
};

export default function StyleGuidePage() {
  return (
    <div className={s.page}>
      <div className={s.pageBg} />
      <div className={s.shell}>
        <FedlearnNav />

        <div className={s.sgShell}>

          {/* Header */}
          <header className={s.sgHead}>
            <div>
              <div className={s.eyebrow}>
                <span className={s.sq} />
                design system · v0.4.2
              </div>
              <h1 className={s.h1}>
                The pieces, named. <em>One paragraph, three columns, ten components.</em>
              </h1>
              <p className={s.lede}>
                This is the smallest possible style guide for the Fedlearn web presence. It exists so that every contributor reaches for the same tokens and so that every screenshot in a paper or pull request reads as one product.
              </p>
            </div>
            <div className={s.sgSide}>
              {[
                { k: "tokens", v: "globals.css" },
                { k: "colors", v: "14 named + grad" },
                { k: "type", v: "Geist · Geist Mono" },
                { k: "last touched", v: "14 may 2026" },
              ].map((row) => (
                <div key={row.k} className={s.sgSideRow}>
                  <span className={s.sgSideK}>{row.k}</span>
                  <span className={s.sgSideV}>{row.v}</span>
                </div>
              ))}
            </div>
          </header>

          {/* 01 · Colors */}
          <section className={s.sgSection}>
            <div className={s.eyebrow}><span className={s.sq} /><span>01 · colors</span></div>
            <h2 className={s.h2}>Three near-blacks. Three text tones. Three accents. Done.</h2>
            <p className={s.desc}>
              The palette is deliberately small. Dark mode is the only mode that ships before the audit; a light-mode variant is on the roadmap and will mirror these tokens exactly.
            </p>

            <div className={s.swatchLabel}>Surfaces</div>
            <div className={s.swatchGrid}>
              {[
                { bg: "#08090C", name: "Page", v: "--fl-bg-0", hex: "#08090C" },
                { bg: "#0B0D12", name: "Surface 1", v: "--fl-bg-1", hex: "#0B0D12" },
                { bg: "#0F1218", name: "Surface 2", v: "--fl-bg-2", hex: "#0F1218" },
                { bg: "#141822", name: "Surface 3", v: "--fl-bg-3", hex: "#141822" },
              ].map((sw) => (
                <div key={sw.v} className={s.swatch}>
                  <div className={s.swatchChip} style={{ background: sw.bg }} />
                  <div className={s.swatchBody}>
                    <div className={s.swatchName}>{sw.name}</div>
                    <div className={s.swatchVar}>{sw.v}</div>
                    <div className={s.swatchHex}>{sw.hex}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className={s.swatchLabel} style={{ marginTop: 32 }}>Text</div>
            <div className={s.swatchGrid}>
              {[
                { bg: "#F4F5F7", name: "Primary", v: "--fl-fg-0", hex: "#F4F5F7" },
                { bg: "#C7CAD1", name: "Secondary", v: "--fl-fg-1", hex: "#C7CAD1" },
                { bg: "#8B8F9A", name: "Tertiary", v: "--fl-fg-2", hex: "#8B8F9A" },
                { bg: "#5C606B", name: "Quaternary", v: "--fl-fg-3", hex: "#5C606B" },
              ].map((sw) => (
                <div key={sw.v} className={s.swatch}>
                  <div className={s.swatchChip} style={{ background: sw.bg }} />
                  <div className={s.swatchBody}>
                    <div className={s.swatchName}>{sw.name}</div>
                    <div className={s.swatchVar}>{sw.v}</div>
                    <div className={s.swatchHex}>{sw.hex}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className={s.swatchLabel} style={{ marginTop: 32 }}>Status</div>
            <div className={s.swatchGrid}>
              {[
                { bg: "#34D399", name: "OK / success", v: "--fl-ok", hex: "#34D399" },
                { bg: "#F5B042", name: "Warn", v: "--fl-warn", hex: "#F5B042" },
                { bg: "#F87171", name: "Error / slash", v: "--fl-err", hex: "#F87171" },
                { bg: "rgba(255,255,255,0.06)", name: "Hairline", v: "--fl-hairline", hex: "rgba(255,255,255,.06)", border: true },
              ].map((sw) => (
                <div key={sw.v} className={s.swatch}>
                  <div className={s.swatchChip} style={{ background: sw.bg, border: sw.border ? "1px solid rgba(255,255,255,0.18)" : undefined }} />
                  <div className={s.swatchBody}>
                    <div className={s.swatchName}>{sw.name}</div>
                    <div className={s.swatchVar}>{sw.v}</div>
                    <div className={s.swatchHex}>{sw.hex}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 02 · Gradient */}
          <section className={s.sgSection}>
            <div className={s.eyebrow}><span className={s.sq} /><span>02 · the gradient</span></div>
            <h2 className={s.h2}>Cyan → emerald → violet. Used once per screen, with intent.</h2>
            <p className={s.desc}>
              The accent gradient signals: medical (cyan), trust (emerald), blockchain coordination (violet) — without being literal about any of them. Reserved for: one hero element, the primary CTA, animated diagram strokes, and the logo mark. <b>Never</b> for body text or card backgrounds.
            </p>

            <div className={s.gradCard}>
              <div className={s.gradBar} />
              <div className={s.gradStops}>
                {[
                  { lbl: "Stop 0 · 0%", v: "#4FD8E4", sub: "--fl-g-cyan · medical" },
                  { lbl: "Stop 1 · 48%", v: "#2BD49C", sub: "--fl-g-emerald · trust" },
                  { lbl: "Stop 2 · 100%", v: "#8B7CFF", sub: "--fl-g-violet · coordination" },
                ].map((stop) => (
                  <div key={stop.v} className={s.gradStop}>
                    <span className={s.gradStopLbl}>{stop.lbl}</span>
                    <span className={s.gradStopV}>{stop.v}</span>
                    <span className={s.gradStopSub}>{stop.sub}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={s.doDont}>
              <div className={`${s.dd} ${s.ddDo}`}>
                <div className={s.ddLbl}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M20 6 9 17l-5-5"/></svg>
                  do
                </div>
                <p>Use the gradient on the primary CTA, the logo mark, the hero diagram&apos;s data-flow strokes, the section-eyebrow square, and the top-rail accent of important cards. Always 96° angle, always the three stops.</p>
              </div>
              <div className={`${s.dd} ${s.ddDont}`}>
                <div className={s.ddLbl}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                  don&apos;t
                </div>
                <p>Don&apos;t paint card backgrounds with it. Don&apos;t use it on body or paragraph text. Don&apos;t recolor it — if a design needs a different gradient, the design is wrong. Don&apos;t animate the gradient itself, only animate strokes that use it.</p>
              </div>
            </div>
          </section>

          {/* 03 · Type */}
          <section className={s.sgSection}>
            <div className={s.eyebrow}><span className={s.sq} /><span>03 · type</span></div>
            <h2 className={s.h2}>Geist for everything. Mono for anything you&apos;d copy-paste.</h2>
            <p className={s.desc}>
              Geist handles all reading type. Geist Mono handles addresses, hashes, code, numbers, contract identifiers, timestamps, accuracy values, and gas units. The rule: if a user would ever select-and-copy it, it goes in mono.
            </p>

            <div className={s.typeGrid}>
              {[
                { name: "Display 1", sampleStyle: { fontSize: 64, fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1 }, sample: "Train medical AI", specs: "Geist 600 · 64–104px · −3.5% tracking · line 1.0" },
                { name: "Display 2", sampleStyle: { fontSize: 42, fontWeight: 600, letterSpacing: "-0.025em", lineHeight: 1.05 }, sample: "Section headline", specs: "Geist 600 · 36–52px · −2.5% tracking · line 1.05" },
                { name: "Title", sampleStyle: { fontSize: 24, fontWeight: 600, letterSpacing: "-0.015em" }, sample: "Card title", specs: "Geist 600 · 22–28px · −1.5% tracking" },
                { name: "Subtitle", sampleStyle: { fontSize: 17, fontWeight: 500, color: "var(--fl-fg-1)" }, sample: "Subtle section subtitle", specs: "Geist 500 · 16–17px · fg-1" },
                { name: "Body", sampleStyle: { fontSize: 15, color: "var(--fl-fg-1)", lineHeight: 1.55 }, sample: "Default paragraph type. Generous line height for medical/technical reading flow.", specs: "Geist 400 · 14–15px · line 1.55 · fg-1" },
                { name: "Caption", sampleStyle: { fontSize: 12.5, color: "var(--fl-fg-2)" }, sample: "Caption text · metadata · timestamps inline", specs: "Geist 400 · 12–13px · fg-2" },
                { name: "Eyebrow", sampleStyle: { fontFamily: "var(--font-geist-mono)", fontSize: 11.5, color: "var(--fl-fg-3)", letterSpacing: "0.06em", textTransform: "uppercase" as const }, sample: "SECTION EYEBROW · 01", specs: "Geist Mono 400 · 11–12px · +6% tracking · uppercase · fg-3" },
                { name: "Mono data", sampleStyle: { fontFamily: "var(--font-geist-mono)", fontSize: 28, color: "var(--fl-fg-0)", letterSpacing: "-0.02em" }, sample: "0.892 · 27.4 MB · 18,427,061", specs: "Geist Mono 500 · numbers and hashes · −2% tracking" },
                { name: "Mono address", sampleStyle: { fontFamily: "var(--font-geist-mono)", fontSize: 13, color: "var(--fl-fg-1)" }, sample: "0x4a2b·9f1c·3d8e·6b07·a2f4·1e58·c903·77b1", specs: "Geist Mono 400 · · separators every 4 bytes · never sans-serif" },
              ].map((row) => (
                <div key={row.name} className={s.typeRow}>
                  <span className={s.typeName}>{row.name}</span>
                  <span className={s.typeSample} style={row.sampleStyle}>{row.sample}</span>
                  <span className={s.typeSpecs}>{row.specs}</span>
                </div>
              ))}
            </div>
          </section>

          {/* 04 · Spacing & Radii */}
          <section className={s.sgSection}>
            <div className={s.eyebrow}><span className={s.sq} /><span>04 · spacing &amp; radii</span></div>
            <h2 className={s.h2}>Multiples of 4. Radii that match the corner story.</h2>
            <p className={s.desc}>
              Spacing is a power-of-2 scale starting at 4. Radii are content-aware: pills use 999, buttons use 8–10, cards use 12–16, hero shells use 20–24.
            </p>

            <div className={s.spaceGrid}>
              <div className={s.spaceCard}>
                <h4 className={s.spaceH4}>Spacing scale (px)</h4>
                <div className={s.spaceScale}>
                  {[
                    { lbl: "x1", px: 4 }, { lbl: "x2", px: 8 }, { lbl: "x3", px: 12 },
                    { lbl: "x4", px: 16 }, { lbl: "x5", px: 24 }, { lbl: "x6", px: 32 },
                    { lbl: "x7", px: 48 }, { lbl: "x8", px: 64 }, { lbl: "x9", px: 96 },
                  ].map((sp) => (
                    <div key={sp.lbl} className={s.spaceItem}>
                      <span className={s.spaceItemLbl}>{sp.lbl}</span>
                      <div className={s.spaceBar} style={{ width: sp.px }} />
                      <span className={s.spaceItemVal}>{sp.px}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className={s.spaceCard}>
                <h4 className={s.spaceH4}>Radii</h4>
                <div className={s.radiusRow}>
                  {[
                    { r: 6, lbl: "r-1", val: "6px" }, { r: 10, lbl: "r-2", val: "10px" },
                    { r: 14, lbl: "r-3", val: "14px" }, { r: 20, lbl: "r-4", val: "20px" },
                    { r: 999, lbl: "pill", val: "999px" },
                  ].map((rad) => (
                    <div key={rad.lbl} className={s.radiusSquare} style={{ borderRadius: rad.r }}>
                      {rad.lbl}<b>{rad.val}</b>
                    </div>
                  ))}
                </div>
                <h4 className={s.spaceH4} style={{ marginTop: 18 }}>Hairlines</h4>
                <div className={s.hairlineList}>
                  {[
                    { name: "--fl-hairline", val: "rgba(255,255,255,.06)", border: "rgba(255,255,255,0.06)" },
                    { name: "--fl-hairline-strong", val: "rgba(255,255,255,.10)", border: "rgba(255,255,255,0.10)" },
                    { name: "--fl-hairline-bright", val: "rgba(255,255,255,.18)", border: "rgba(255,255,255,0.18)" },
                  ].map((hl) => (
                    <div key={hl.name} className={s.hairlineRow} style={{ borderColor: hl.border }}>
                      <span>{hl.name}</span><span>{hl.val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 05 · Components */}
          <section className={s.sgSection}>
            <div className={s.eyebrow}><span className={s.sq} /><span>05 · components</span></div>
            <h2 className={s.h2}>The ten shapes everything on the site is built from.</h2>
            <p className={s.desc}>
              Every screen is a recomposition of the components below. Don&apos;t build new ones without first checking why the existing ones don&apos;t fit.
            </p>

            {/* Buttons */}
            <div className={s.compSection}>
              <h3 className={s.compH3}>Buttons <span className={s.compId}>.btn-primary · .btn-secondary · .btn · .icon-btn</span></h3>
              <div className={s.compFrame}>
                <a className={s.btnPrimary} href="#">
                  Start a model
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>
                </a>
                <a className={s.btnSecondary} href="#">Join as a hospital</a>
                <a className={s.btn} href="#">Sign in</a>
                <button className={s.iconBtn} aria-label="Toggle theme">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                </button>
                <button className={s.iconBtn} aria-label="Notifications">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>
                </button>
              </div>
            </div>

            {/* Status pills */}
            <div className={s.compSection}>
              <h3 className={s.compH3}>Status pills <span className={s.compId}>.pill · .pill-status · semantic colors</span></h3>
              <div className={s.compFrame}>
                <span className={s.pill}><span className={s.pillDot} />Live on Base Sepolia</span>
                <span className={`${s.pillStatus} ${s.pillOk}`}><span className={s.statusDot} />ok · complete</span>
                <span className={`${s.pillStatus} ${s.pillCyan}`}><span className={s.statusDot} />training</span>
                <span className={`${s.pillStatus} ${s.pillViolet}`}><span className={s.statusDot} />aggregating</span>
                <span className={`${s.pillStatus} ${s.pillWarn}`}><span className={s.statusDot} />pending audit</span>
                <span className={`${s.pillStatus} ${s.pillErr}`}><span className={s.statusDot} />slashed</span>
                <span className={`${s.pillStatus} ${s.pillDefault}`}><span className={s.statusDot} />idle · default</span>
              </div>
            </div>

            {/* Form fields */}
            <div className={s.compSection}>
              <h3 className={s.compH3}>Form fields <span className={s.compId}>.input · select · textarea · radio cards · file drop</span></h3>
              <div className={s.compFrame}>
                <input className={s.fieldInput} placeholder="Institution name" />
                <select className={s.fieldInput}>
                  <option>United States</option>
                  <option>India</option>
                  <option>Germany</option>
                </select>
                <span className={`${s.pillStatus} ${s.pillViolet}`}><span className={s.statusDot} />1 of 4 selected</span>
              </div>
            </div>

            {/* Cards */}
            <div className={s.compSection}>
              <h3 className={s.compH3}>Cards <span className={s.compId}>.card · .stat-card · .mini-card</span></h3>
              <div className={`${s.compFrame} ${s.compFrameDark}`}>
                {[
                  { k: "Rounds completed", v: "241", sub: "+14 in the last 7 days" },
                  { k: "ETH distributed", v: "184.9K", sub: "0 slashed" },
                  { k: "Global accuracy", v: "0.892", sub: "▲ +0.004 last round", ok: true },
                ].map((card) => (
                  <div key={card.k} className={s.miniCard}>
                    <div className={s.miniCardK}>{card.k}</div>
                    <div className={s.miniCardV}>{card.v}</div>
                    <div className={s.miniCardSub} style={card.ok ? { color: "var(--fl-ok)" } : {}}>{card.sub}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Charts */}
            <div className={s.compSection}>
              <h3 className={s.compH3}>Charts <span className={s.compId}>line · area · bar · sparkline</span></h3>
              <div className={`${s.compFrame} ${s.compFrameDark}`} style={{ padding: 24 }}>
                <svg style={{ display: "none" }}>
                  <defs>
                    <linearGradient id="sgSparkGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#4FD8E4"/>
                      <stop offset="50%" stopColor="#2BD49C"/>
                      <stop offset="100%" stopColor="#8B7CFF"/>
                    </linearGradient>
                  </defs>
                </svg>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div className={s.chartLabel}>line · accuracy</div>
                  <svg viewBox="0 0 280 80" preserveAspectRatio="none" style={{ width: "100%", height: 80 }}>
                    <path d="M0 70 C 40 60 60 50 90 42 C 120 34 150 28 180 22 C 210 16 240 12 280 6" fill="none" stroke="url(#sgSparkGrad)" strokeWidth="1.8"/>
                  </svg>
                </div>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div className={s.chartLabel}>bar · gas per round</div>
                  <svg viewBox="0 0 280 80" preserveAspectRatio="none" style={{ width: "100%", height: 80 }}>
                    <g fill="#2BD49C">
                      <rect x="10" y="32" width="14" height="48" rx="2"/><rect x="32" y="40" width="14" height="40" rx="2" fillOpacity="0.85"/>
                      <rect x="54" y="28" width="14" height="52" rx="2"/><rect x="76" y="36" width="14" height="44" rx="2" fillOpacity="0.85"/>
                      <rect x="98" y="24" width="14" height="56" rx="2"/><rect x="120" y="32" width="14" height="48" rx="2"/>
                      <rect x="142" y="14" width="14" height="66" rx="2" fill="#F5B042"/><rect x="164" y="34" width="14" height="46" rx="2"/>
                      <rect x="186" y="28" width="14" height="52" rx="2"/><rect x="208" y="36" width="14" height="44" rx="2" fillOpacity="0.85"/>
                      <rect x="230" y="30" width="14" height="50" rx="2"/><rect x="252" y="26" width="14" height="54" rx="2"/>
                    </g>
                  </svg>
                </div>
              </div>
            </div>

            {/* Iconography */}
            <div className={s.compSection}>
              <h3 className={s.compH3}>Iconography <span className={s.compId}>lucide-react · 1.5 stroke · 16/18px</span></h3>
              <div className={s.iconRow}>
                {[
                  { nm: "hospital", d: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 22V8.5L12 3l9 5.5V22"/><path d="M3 22h18"/><path d="M9 22V12h6v10"/></svg> },
                  { nm: "round", d: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg> },
                  { nm: "security", d: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2 4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6Z"/></svg> },
                  { nm: "passkey", d: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="8" cy="15" r="4"/><path d="m10.85 12.15 7.65-7.65"/><path d="m18 5 2 2"/><path d="m15 8 2 2"/></svg> },
                  { nm: "account", d: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg> },
                  { nm: "reward", d: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/></svg> },
                  { nm: "data", d: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9h6v6H9z"/></svg> },
                  { nm: "document", d: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3 5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M16 3v5h5"/></svg> },
                ].map((ic) => (
                  <div key={ic.nm} className={s.iconCell}>
                    {ic.d}
                    <span className={s.iconNm}>{ic.nm}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 06 · Voice */}
          <section className={s.sgSection}>
            <div className={s.eyebrow}><span className={s.sq} /><span>06 · voice</span></div>
            <h2 className={s.h2}>Regulated infrastructure software. Not consumer crypto.</h2>
            <p className={s.desc}>
              Copy tone is the strongest design decision in this project. Get it wrong and the whole site reads as another web3 launch post; get it right and the same page reads as institutional infrastructure.
            </p>
            <div className={s.doDont}>
              <div className={`${s.dd} ${s.ddDo}`}>
                <div className={s.ddLbl}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M20 6 9 17l-5-5"/></svg>
                  say this
                </div>
                <p style={{ fontFamily: "var(--font-geist-mono)", fontSize: 13, lineHeight: 1.6 }}>
                  deposit · account · confirmation · participate · institution · refundable · slashed · audit trail · regulator · jurisdiction
                </p>
              </div>
              <div className={`${s.dd} ${s.ddDont}`}>
                <div className={s.ddLbl}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                  never this
                </div>
                <p style={{ fontFamily: "var(--font-geist-mono)", fontSize: 13, lineHeight: 1.6 }}>
                  wallet · gas · tx · web3 · web 3.0 · revolutionary · disrupting · next-gen · decentralized future · seed phrase · crypto · token (in marketing)
                </p>
              </div>
            </div>
          </section>

        </div>

        <FedlearnFooter />
      </div>
    </div>
  );
}
