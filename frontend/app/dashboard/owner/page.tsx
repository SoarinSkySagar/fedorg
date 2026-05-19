import Link from "next/link";
import s from "./page.module.css";

export default function OwnerDashboardPage() {
  return (
    <div className={s.wrap}>
      {/* Header */}
      <div className={s.ownerHead}>
        <h1 className={s.ownerH1}>
          Owner overview <b>· Heritage IT</b>
        </h1>
        <div className={s.ctrls}>
          <Link href="/dashboard/owner/models/new" className={s.btnPill}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            New model
          </Link>
          <button className={s.btnIcon} aria-label="Notifications">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>
          </button>
          <Link href="/dashboard/owner/models" className={`${s.btnPill} ${s.btnPillPrimary}`}>
            Start a round
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 4 14 8-14 8z"/></svg>
          </Link>
        </div>
      </div>

      {/* KPI strip */}
      <section className={s.kpis}>
        {[
          { k: "Models owned", v: "04", sub: "3 active · 1 archived" },
          { k: "Hospitals trained on", v: "07", sub: "+2 / 30d · 4 countries", delta: true },
          { k: "Rounds run · 30d", v: "122", sub: "+18 vs last 30d", delta: true },
          { k: "ETH distributed · 30d", v: "9.4K", sub: "+820 / 7d", delta: true },
        ].map((kpi) => (
          <div key={kpi.k} className={s.kpi}>
            <div className={s.kpiK}>
              <span className={s.kpiDot} />{kpi.k}
            </div>
            <div className={s.kpiV}>{kpi.v}</div>
            <div className={s.kpiSub}>
              {kpi.delta ? <span className={s.delta}>{kpi.sub}</span> : kpi.sub}
            </div>
          </div>
        ))}
      </section>

      {/* Start-round hero */}
      <section className={s.startCard}>
        <div>
          <div className={s.startLbl}>
            <span className={s.startDot} />
            5 hospitals ready · all stakes posted
          </div>
          <h3 className={s.startH3}>Round 242 on ChexNet is ready to open.</h3>
          <p className={s.startP}>
            All five enrolled hospitals are connected and have posted their stake.
            Opening the round broadcasts the current global model and starts the 6-hour training window.
            You can also schedule the next round to open automatically when the previous one settles.
          </p>
        </div>
        <div className={s.startActions}>
          <button className={s.btnSecondary}>Schedule…</button>
          <Link href="/dashboard/rounds" className={s.btnPrimary}>
            Open round 242
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: 14, height: 14 }}><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>
          </Link>
        </div>
      </section>

      {/* Models grid */}
      <h3 className={s.modelsLbl}>Your models</h3>

      <svg style={{ position: "absolute", width: 0, height: 0 }}>
        <defs>
          <linearGradient id="ownerSparkGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#4FD8E4"/>
            <stop offset="50%" stopColor="#2BD49C"/>
            <stop offset="100%" stopColor="#8B7CFF"/>
          </linearGradient>
          <linearGradient id="ownerAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2BD49C" stopOpacity="0.25"/>
            <stop offset="100%" stopColor="#2BD49C" stopOpacity="0"/>
          </linearGradient>
        </defs>
      </svg>

      <section className={s.modelsGrid}>
        {/* ChexNet */}
        <div className={s.mcard}>
          <div className={s.mcardHead}>
            <div>
              <div className={s.mcardName}>ChexNet <b>· 0x12fa·c507·8b3e</b></div>
              <div className={s.mcardDesc}>Chest X-ray pneumonia detector · trimmed-mean</div>
            </div>
            <span className={s.mcardMenu}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>
            </span>
          </div>
          <div className={s.chartRow}>
            <svg viewBox="0 0 280 56" preserveAspectRatio="none" className={s.sparkline}>
              <path d="M0 48 C 40 44 60 40 90 36 C 120 32 150 28 180 24 C 210 20 240 16 280 8" fill="none" stroke="url(#ownerSparkGrad)" strokeWidth="1.8"/>
              <path d="M0 48 C 40 44 60 40 90 36 C 120 32 150 28 180 24 C 210 20 240 16 280 8 L 280 56 L 0 56 Z" fill="url(#ownerAreaGrad)"/>
            </svg>
            <div className={s.accStack}>
              <span className={s.accLab}>accuracy</span>
              <span className={s.accVal}>0.892</span>
              <span className={s.accDelta}>▲ +0.041 / 30d</span>
            </div>
          </div>
          <div className={s.metaRow}>
            <div className={s.metaItem}><div className={s.metaK}>Hospitals</div><div className={s.metaV}>5 / 5</div></div>
            <div className={s.metaItem}><div className={s.metaK}>Round</div><div className={s.metaV}>241 / 320</div></div>
            <div className={s.metaItem}><div className={s.metaK}>Status</div><div className={s.metaV} style={{ color: "var(--fl-g-cyan)" }}>committing</div></div>
          </div>
          <div className={s.actionsRow}>
            <Link href="/dashboard/owner/models" className={`${s.actionLink} ${s.actionLinkPrimary}`}>Open model →</Link>
            <Link href="/dashboard/rounds" className={s.actionLink}>Round monitor</Link>
            <a href="#" className={s.actionLink}>Download v0.41</a>
          </div>
        </div>

        {/* MammAI */}
        <div className={s.mcard}>
          <div className={s.mcardHead}>
            <div>
              <div className={s.mcardName}>MammAI <b>· 0x44e1·3b9c·02d8</b></div>
              <div className={s.mcardDesc}>Mammographic mass classifier · fedprox</div>
            </div>
            <span className={s.mcardMenu}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>
            </span>
          </div>
          <div className={s.chartRow}>
            <svg viewBox="0 0 280 56" preserveAspectRatio="none" className={s.sparkline}>
              <path d="M0 50 C 40 46 60 44 90 38 C 120 32 150 30 180 28 C 210 25 240 22 280 18" fill="none" stroke="url(#ownerSparkGrad)" strokeWidth="1.8"/>
              <path d="M0 50 C 40 46 60 44 90 38 C 120 32 150 30 180 28 C 210 25 240 22 280 18 L 280 56 L 0 56 Z" fill="url(#ownerAreaGrad)"/>
            </svg>
            <div className={s.accStack}>
              <span className={s.accLab}>accuracy</span>
              <span className={s.accVal}>0.847</span>
              <span className={s.accDelta}>▲ +0.022 / 30d</span>
            </div>
          </div>
          <div className={s.metaRow}>
            <div className={s.metaItem}><div className={s.metaK}>Hospitals</div><div className={s.metaV}>7 / 8</div></div>
            <div className={s.metaItem}><div className={s.metaK}>Round</div><div className={s.metaV}>87 / 150</div></div>
            <div className={s.metaItem}><div className={s.metaK}>Status</div><div className={s.metaV} style={{ color: "var(--fl-ok)" }}>idle · ok</div></div>
          </div>
          <div className={s.actionsRow}>
            <Link href="/dashboard/owner/models" className={`${s.actionLink} ${s.actionLinkPrimary}`}>Open model →</Link>
            <Link href="/dashboard/rounds" className={s.actionLink}>Start round</Link>
            <a href="#" className={s.actionLink}>Download v0.11</a>
          </div>
        </div>

        {/* DR-Grade */}
        <div className={s.mcard}>
          <div className={s.mcardHead}>
            <div>
              <div className={s.mcardName}>DR-Grade <b>· 0xab39·1f02·9c84</b></div>
              <div className={s.mcardDesc}>Diabetic retinopathy grading · fedavg</div>
            </div>
            <span className={s.mcardMenu}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>
            </span>
          </div>
          <div className={s.chartRow}>
            <svg viewBox="0 0 280 56" preserveAspectRatio="none" className={s.sparkline}>
              <path d="M0 50 C 60 48 100 46 140 38 C 180 30 220 26 280 22" fill="none" stroke="url(#ownerSparkGrad)" strokeWidth="1.8"/>
              <path d="M0 50 C 60 48 100 46 140 38 C 180 30 220 26 280 22 L 280 56 L 0 56 Z" fill="url(#ownerAreaGrad)"/>
            </svg>
            <div className={s.accStack}>
              <span className={s.accLab}>accuracy</span>
              <span className={s.accVal}>0.781</span>
              <span className={s.accDelta}>▲ +0.058 / 30d</span>
            </div>
          </div>
          <div className={s.metaRow}>
            <div className={s.metaItem}><div className={s.metaK}>Hospitals</div><div className={s.metaV}>3 / 6</div></div>
            <div className={s.metaItem}><div className={s.metaK}>Round</div><div className={s.metaV}>14 / 80</div></div>
            <div className={s.metaItem}><div className={s.metaK}>Status</div><div className={s.metaV} style={{ color: "var(--fl-warn)" }}>recruiting</div></div>
          </div>
          <div className={s.actionsRow}>
            <Link href="/dashboard/owner/models" className={`${s.actionLink} ${s.actionLinkPrimary}`}>Open model →</Link>
            <a href="#" className={s.actionLink}>Invite hospitals</a>
            <a href="#" className={s.actionLink}>Eligibility</a>
          </div>
        </div>

        {/* New model placeholder */}
        <div className={`${s.mcard} ${s.mcardNew}`}>
          <div className={s.mcardHead}>
            <div>
              <div className={`${s.mcardName} ${s.mcardNameFaint}`}>Register a new model</div>
              <div className={s.mcardDesc}>Set a clinical task, an architecture, an aggregation policy, and an eligibility list. Takes about twenty minutes.</div>
            </div>
          </div>
          <div className={s.mcardNewIcon}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--fl-fg-3)" strokeWidth="1.5" strokeLinecap="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
          </div>
          <div className={s.actionsRow}>
            <Link href="/dashboard/owner/models/new" className={`${s.actionLink} ${s.actionLinkPrimary}`}>Start the wizard →</Link>
            <Link href="/docs#owner-register" className={s.actionLink}>Read the guide</Link>
          </div>
        </div>
      </section>

      {/* Download section */}
      <section className={s.download}>
        <div className={s.downloadHead}>
          <div>
            <h3 className={s.downloadH3}>Download ChexNet · v0.41 weights</h3>
            <div className={s.downloadDesc}>
              Streaming the global model from IPFS along with the round metadata and reproducibility manifest.
              Ships as a verifiable bundle — the checksum on the metadata file matches the CID on chain for round 241.
            </div>
          </div>
          <div className={s.dlVersions}>
            {["v0.41 · round 241", "v0.40 · round 240", "v0.39 · round 239", "earlier ↓"].map((v, i) => (
              <span key={v} className={`${s.dlVersion} ${i === 0 ? s.dlVersionOn : ""}`}>{v}</span>
            ))}
          </div>
        </div>

        <div className={s.dlProgress}>
          <div className={s.dlProgressTop}>
            <div className={s.dlFile}>
              chexnet-v0.41.tar <span className={s.dlCid}>CID Qm…aB7</span>
            </div>
            <div className={s.dlStats}>
              <span><b>17.5</b> / 27.4 MB</span>
              <span><b>2.1</b> MB/s</span>
              <span>ETA · <b>4s</b></span>
              <span>peers · <b>4</b></span>
            </div>
          </div>
          <div className={s.dlBar}><div className={s.dlBarFill} /></div>
          <div className={s.dlTs}>
            <span>started · 14:34:21 IST</span>
            <span>verifying CID · ok</span>
          </div>
        </div>

        <div className={s.dlContents}>
          {[
            { done: true, name: "weights.bin", sub: "pytorch state_dict · 27.0 MB", sz: "done" },
            { done: true, name: "manifest.json", sub: "round id, CID chain, accuracy · 4 KB", sz: "done" },
            { pend: false, name: "audit-trail.csv", sub: "all on-chain events for r 1–241 · 412 KB", sz: "streaming · 64%" },
            { pend: true, name: "signatures.txt", sub: "PoT signatures by hospital · 18 KB", sz: "queued" },
          ].map((item) => (
            <div key={item.name} className={s.dlItem}>
              <span className={item.done ? s.dlIcoDone : item.pend ? s.dlIcoPend : s.dlIcoClock}>
                {item.done ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                ) : item.pend ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="9"/></svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
                )}
              </span>
              <div className={s.dlItemNm}>
                {item.name}
                <div className={s.dlItemSub}>{item.sub}</div>
              </div>
              <span className={s.dlItemSz}>{item.sz}</span>
            </div>
          ))}
        </div>

        <div className={s.downloadFooter}>
          <div className={s.downloadNote}>
            Once complete, the bundle hashes will be verified against basescan. If any hash fails, the download is rejected.
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className={s.btnSecondary} style={{ height: 36, fontSize: 13 }}>Pause</button>
            <button className={s.btnSecondary} style={{ height: 36, fontSize: 13 }}>Verify checksums</button>
          </div>
        </div>
      </section>
    </div>
  );
}
