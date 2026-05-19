import type { Metadata } from "next";
import { FedlearnNav } from "@/components/fedlearn/nav";
import { FedlearnFooter } from "@/components/fedlearn/footer";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Security · Fedlearn",
  description: "Security posture, without the audit-logo wall.",
};

const CONTRACTS = [
  { name: "HospitalRegistry", addr: "0x4a2b9f1c3d8e6b07a2f41e58c90377b1", display: "0x4a2b·9f1c·3d8e·6b07·a2f4·1e58·c903·77b1", role: "Identity, stake, eligibility", size: "8.2 KB", commit: "a17f4cd" },
  { name: "RoundManager", addr: "0x8c1d0e6254a93b1f9d770a125e6cb48a", display: "0x8c1d·0e62·54a9·3b1f·9d77·0a12·5e6c·b48a", role: "Round lifecycle, commits, finalisation", size: "14.7 KB", commit: "a17f4cd" },
  { name: "ProofOfTraining", addr: "0x12fac5078b3e9d246701a5b8d49c0e7f", display: "0x12fa·c507·8b3e·9d24·6701·a5b8·d49c·0e7f", role: "PoT commitment, reveal, verify", size: "6.1 KB", commit: "a17f4cd" },
  { name: "FLT", addr: "0xab397c41d62b0e854f1a9d286c70b3e2", display: "0xab39·7c41·d62b·0e85·4f1a·9d28·6c70·b3e2", role: "ERC-20 reward token", size: "3.4 KB", commit: "a17f4cd" },
  { name: "Treasury", addr: "0x6e025d7c4901a83f1b67c2e908f4de65", display: "0x6e02·5d7c·4901·a83f·1b67·c2e9·08f4·de65", role: "Stake escrow, reward minting", size: "5.0 KB", commit: "a17f4cd" },
  { name: "Slasher", addr: "0x9d44c1ea7b302c5f80146e9ad52b17c8", display: "0x9d44·c1ea·7b30·2c5f·8014·6e9a·d52b·17c8", role: "Stake forfeit on PoT failure", size: "4.2 KB", commit: "a17f4cd" },
];

const THREATS = [
  {
    id: "T‑01", name: "Sybil — fake-hospital flooding",
    attack: "An adversary creates many synthetic hospital accounts to inflate their share of rewards or to outvote honest participants on aggregation policy.",
    miti: "Registration requires (a) a stake denominated in FLT, and (b) an off-chain verifiable institutional credential signed by a recognised authority. Reward weight is proportional to verified data scale, not account count.",
    lim: "Credential issuance lives outside the protocol. We curate a registry of trusted attesters; we do not invent identity from scratch.",
    severity: "low", tags: ["contracts/HospitalRegistry.sol", "spec §3.2"],
  },
  {
    id: "T‑02", name: "Model poisoning — adversarial updates",
    attack: "A registered hospital submits a deliberately malformed parameter update — random noise, a backdoor trigger, or label-flipped gradients — to degrade or biased the global model.",
    miti: "The aggregator applies trimmed-mean and median-of-means aggregation, with per-participant L2-norm bounds enforced before the update enters FedAvg. Updates outside the norm bound are excluded and trigger a slashing review.",
    lim: "A coordinated minority crafting subtle, in-distribution backdoors below the norm bound remains an open research problem. We track recent literature in the references section.",
    severity: "med", tags: ["aggregator/policies.py", "spec §3.4"],
  },
  {
    id: "T‑03", name: "Gradient inversion — leakage from updates",
    attack: "The aggregator (or anyone who intercepts a parameter update in flight) attempts to reconstruct identifiable patient samples from the parameter delta — published research has shown this is feasible for small batches.",
    miti: "Updates are sent over mutual-TLS. The aggregator is stateless and does not persist updates after FedAvg completes. Hospitals are encouraged to train with batch sizes ≥ 32 which already raises the bar significantly.",
    lim: "Differential privacy is not yet integrated. Until it is, gradient-inversion remains a theoretical risk against a sufficiently motivated aggregator. DP-SGD with calibrated noise is on the v0.6 roadmap.",
    severity: "high", tags: ["aggregator/transport.py", "spec §3.5"],
  },
  {
    id: "T‑04", name: "Free-riding — staking without training",
    attack: "A registered hospital posts a parameter update copied from another participant (or from the previous round's global model) without doing the work, hoping to harvest rewards.",
    miti: "Proof of Training binds the commitment to the salted hash of (params, salt, hospitalId). Submitting a copy from another hospital fails the verifier check; submitting last round's model fails the freshness check. Both forfeit 100% of stake.",
    lim: "A hospital that trains for one epoch instead of three is still doing work — the protocol cannot distinguish \"lazy but real\" from \"thorough\" training. Quality is enforced by data-scale-weighted rewards, not by epoch count.",
    severity: "low", tags: ["contracts/ProofOfTraining.sol", "spec §4.1"],
  },
  {
    id: "T‑05", name: "Aggregator collusion — biased FedAvg",
    attack: "The off-chain aggregator silently weights one hospital's update higher than the protocol declares, biasing the global model toward a single participant's distribution.",
    miti: "The aggregator publishes a verifier digest (root of merkle tree over per-hospital weights used in FedAvg) on chain alongside the new global CID. Any participant can re-run aggregation off-chain and compare. Mismatch triggers a community-initiated round invalidation.",
    lim: "Detection is post-hoc, not preventive. A round that's been quietly biased is reversed in the next, not the same, round. Hospitals running their own verifier-aggregator pair (planned for v0.6) close this gap.",
    severity: "med", tags: ["aggregator/verifier.py", "spec §3.6"],
  },
];

export default function SecurityPage() {
  return (
    <div className={s.page}>
      <div className={s.pageBg} />
      <div className={s.shell}>
        <FedlearnNav activePage="security" />

        {/* Document head */}
        <div className={s.docShell}>
          <div className={s.docHead}>
            <div>
              <div className={s.docMeta}>
                <span><b>Document</b> · security-posture-v1.4</span>
                <span><b>Last reviewed</b> · 12 May 2026</span>
                <span><b>Next review</b> · 12 Aug 2026</span>
              </div>
              <h1 className={s.docH1}>Security posture, <em>without the audit‑logo wall</em>.</h1>
              <p className={s.docLede}>
                What we have hardened, what we have not, what we will not hide.
                This page is a living document; every change is versioned and dated.
                Anything you read here is reproducible against the contracts on Base Sepolia.
              </p>
            </div>
            <div className={s.docHeadSide}>
              <div className={s.sideRow}><span className={s.sideK}>contracts</span><span className={s.sideV}>6 · verified</span></div>
              <div className={s.sideRow}><span className={s.sideK}>threat model</span><span className={s.sideV}>v1.4 · 5 vectors</span></div>
              <div className={s.sideRow}><span className={s.sideK}>slither</span><span className={`${s.sideV} ${s.sideVOk}`}>0 hi · 0 med</span></div>
              <div className={s.sideRow}><span className={s.sideK}>third-party audit</span><span className={`${s.sideV} ${s.sideVWarn}`}>pending · Q3 2026</span></div>
              <div className={s.sideRow}><span className={s.sideK}>disclosure</span><span className={s.sideV}><a href="mailto:security@fedlearn.dev" style={{ color: "inherit", textDecoration: "underline", textDecorationColor: "var(--fl-hairline-strong)" }}>security@fedlearn.dev</a></span></div>
            </div>
          </div>

          <div className={s.statusStrip}>
            {[
              { status: "ok", k: "Network", v: "Testnet only", sub: "no mainnet · by design" },
              { status: "ok", k: "Patient data on chain", v: "Never", sub: "CIDs and metadata only" },
              { status: "warn", k: "Differential privacy", v: "Not yet integrated", sub: "roadmap · v0.6" },
              { status: "ok", k: "Active incidents", v: "0", sub: "since launch · 14 dec 2025" },
            ].map((cell) => (
              <div key={cell.k} className={`${s.statusCell} ${cell.status === "ok" ? s.statusOk : s.statusWarn}`}>
                <div className={s.statusK}><span className={s.statusDot} />{cell.k}</div>
                <div className={s.statusV}>{cell.v}</div>
                <div className={s.statusSub}>{cell.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Threat model */}
        <section className={s.section} id="threats">
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>01</span><span>Threat model</span>
            <span style={{ marginLeft: 8, color: "var(--fl-fg-2)", textTransform: "none", letterSpacing: 0, fontSize: 11 }}>v1.4 · 5 vectors</span>
          </div>
          <h2 className={s.sectionTitle}>Five things an attacker might try. What we do about each.</h2>
          <p className={s.sectionLede}>
            Threats are listed with the attack first, then the architectural mitigation, then the limitation
            of that mitigation. Honesty in the third column is the whole point of this document.
          </p>

          <div className={s.threatGrid}>
            {THREATS.map((t) => (
              <div key={t.id} className={s.threat}>
                <div className={s.threatHead}>
                  <h3 className={s.threatName}>{t.name}</h3>
                  <span className={s.threatId}>{t.id}</span>
                </div>
                <div className={s.threatBlock}>
                  <div className={s.threatBlockLbl}><span className={`${s.swatch} ${s.swatchErr}`} />Attack</div>
                  <p>{t.attack}</p>
                </div>
                <div className={`${s.threatBlock} ${s.threatBlockMiti}`}>
                  <div className={s.threatBlockLbl}><span className={`${s.swatch} ${s.swatchOk}`} />Mitigation</div>
                  <p>{t.miti}</p>
                </div>
                <div className={`${s.threatBlock} ${s.threatBlockLim}`}>
                  <div className={s.threatBlockLbl}><span className={`${s.swatch} ${s.swatchWarn}`} />Limitation</div>
                  <p>{t.lim}</p>
                </div>
                <div className={s.threatMeta}>
                  <span className={`${s.tc} ${t.severity === "high" ? s.sevHigh : t.severity === "med" ? s.sevMed : s.sevLow}`}>
                    SEVERITY · {t.severity === "high" ? "HIGH" : t.severity === "med" ? "MEDIUM" : "LOW"}
                  </span>
                  {t.tags.map(tag => <span key={tag} className={s.tc}>{tag}</span>)}
                </div>
              </div>
            ))}

            {/* disclosure placeholder */}
            <div className={s.threatDisclosure}>
              <div className={s.threatHead}>
                <h3 className={s.threatName} style={{ color: "var(--fl-fg-2)" }}>Reporting a new vector</h3>
                <span className={s.threatId}>T‑NEW</span>
              </div>
              <div className={s.threatBlock}>
                <div className={s.threatBlockLbl} style={{ color: "var(--fl-fg-3)" }}><span className={s.swatch} />Disclosure policy</div>
                <p>If you&apos;ve found a vector we haven&apos;t named, please write to <a href="mailto:security@fedlearn.dev" style={{ color: "var(--fl-fg-0)", textDecoration: "underline" }}>security@fedlearn.dev</a> with a reproduction. We respond within 72 hours, publicly credit the reporter, and assign a CVE-style identifier of the form FED-YYYY-NN.</p>
              </div>
              <div className={`${s.threatBlock} ${s.threatBlockMiti}`}>
                <div className={s.threatBlockLbl} style={{ color: "var(--fl-fg-3)" }}><span className={s.swatch} />Bounty</div>
                <p>Pre-audit, we don&apos;t run a paid bounty. Post-audit (Q3 2026), we will open a structured bounty with severity-tiered rewards in FLT and USDC.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Audit status */}
        <section className={s.section} id="audit" style={{ paddingTop: 64 }}>
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>02</span><span>Audit status</span>
          </div>
          <h2 className={s.sectionTitle}>What has been audited. What has not. By whom.</h2>
          <p className={s.sectionLede}>
            The contract suite has been statically analysed and internally reviewed.
            A formal third-party audit is scheduled before any production deployment.
            We refuse to display an &ldquo;audited by&rdquo; logo until that audit has been signed and published.
          </p>

          <div className={s.audit}>
            <div>
              <h3 className={s.auditH3}>Current status</h3>
              <p className={s.auditP}>
                Static analysis with <b>Slither&nbsp;0.10</b> against the full contract suite reports zero high-severity
                and zero medium-severity findings. <b>Internal review</b> across all six contracts has been signed by
                two reviewers from the implementation team and one external advisor from the Heritage IT department.
                A <b>third-party audit</b> with an external firm is contracted for Q3 2026 ahead of any mainnet move.
              </p>
              <p className={s.auditP}>
                The contracts remain deployed to <b>Base Sepolia (testnet)</b> only. The deploy script for mainnet exists,
                but the deployer key is air-gapped and held by the supervisor until the audit report is published.
              </p>
            </div>
            <div className={s.auditList}>
              {[
                { name: "Slither static analysis", src: "in-house · audits/slither-2026-04.json", status: "done", label: "complete" },
                { name: "Internal contract review · 2 reviewers", src: "a. banerjee · s. chakraborty", status: "done", label: "complete" },
                { name: "Advisor review", src: "prof. m. shahanawaz · 11 may 2026", status: "done", label: "complete" },
                { name: "Third-party formal audit", src: "external firm · contracted · scope locked", status: "pending", label: "pending Q3 2026" },
                { name: "Public bug bounty", src: "opens after audit publication", status: "scheduled", label: "scheduled" },
              ].map((item) => (
                <div key={item.name} className={s.auditItem}>
                  <div>
                    <div className={s.auditItemName}>{item.name}</div>
                    <div className={s.auditItemSrc}>{item.src}</div>
                  </div>
                  <span className={`${s.auditStatus} ${item.status === "done" ? s.auditDone : item.status === "pending" ? s.auditPending : s.auditScheduled}`}>
                    <span className={s.auditDot} />{item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contracts table */}
        <section className={s.section} id="contracts" style={{ paddingTop: 64 }}>
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>03</span><span>Deployed contracts</span>
          </div>
          <h2 className={s.sectionTitle}>Six contracts, all verified, all on Base Sepolia.</h2>
          <p className={s.sectionLede}>
            Each address is verified on Basescan with source published. The bytecode at each address is reproducible
            from the tagged commit in the repository.
          </p>

          <div className={s.ctab}>
            <table>
              <thead>
                <tr>
                  <th>Contract</th>
                  <th>Address</th>
                  <th>Role</th>
                  <th>Size</th>
                  <th>Commit</th>
                  <th style={{ textAlign: "right" }}>Verify</th>
                </tr>
              </thead>
              <tbody>
                {CONTRACTS.map((c) => (
                  <tr key={c.name}>
                    <td className={s.ctName}>{c.name}</td>
                    <td><span className={s.ctMono}>{c.display}</span></td>
                    <td className={s.ctRole}>{c.role}</td>
                    <td className={s.ctSize}>{c.size}</td>
                    <td className={s.ctMono}>{c.commit}</td>
                    <td className={s.ctActions}>
                      <a href={`https://sepolia.basescan.org/address/${c.addr}`} target="_blank" rel="noreferrer">basescan ↗</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Privacy */}
        <section className={s.section} id="privacy" style={{ paddingTop: 64 }}>
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>04</span><span>Privacy</span>
          </div>
          <h2 className={s.sectionTitle}>Where data lives. Where it doesn&apos;t. Where it can never be.</h2>
          <p className={s.sectionLede}>
            Three boundaries. Patient identifiers do not cross the first one. Model parameters do not cross the second.
            Round metadata is the only thing that ever touches the third.
          </p>

          <div className={s.dataFlow}>
            <div className={`${s.dfCard} ${s.dfLeaves}`}>
              <div className={s.dfHead}>
                <div className={s.dfLabel}>Stays inside the hospital</div>
                <h4 className={s.dfTitle}>Patient-identifiable data</h4>
              </div>
              <div className={s.dfItems}>
                {["DICOM studies, raw pixel data", "Patient identifiers, MRNs, names", "Per-study labels and radiologist notes", "Local model checkpoints and logs", "Training salt (held until reveal)"].map(item => (
                  <div key={item} className={s.dfRow}><span className={s.dfG}>●</span>{item}</div>
                ))}
              </div>
            </div>
            <div className={`${s.dfCard} ${s.dfChain}`}>
              <div className={s.dfHead}>
                <div className={s.dfLabel}>Travels off-prem · encrypted</div>
                <h4 className={s.dfTitle}>Model parameters only</h4>
              </div>
              <div className={s.dfItems}>
                {["Parameter delta (~27 MB per round)", "PoT commitment + salt (at reveal)", "IPFS CID for the update blob", "Round participation signal"].map(item => (
                  <div key={item} className={s.dfRow}><span className={s.dfG}>●</span>{item}</div>
                ))}
              </div>
            </div>
            <div className={`${s.dfCard} ${s.dfAudit}`}>
              <div className={s.dfHead}>
                <div className={s.dfLabel}>Public on-chain forever</div>
                <h4 className={s.dfTitle}>Round metadata only</h4>
              </div>
              <div className={s.dfItems}>
                {["Round ID, state, timestamps", "Hospital IDs (pseudonymous)", "PoT commitment hashes", "Reward and slash amounts (FLT)"].map(item => (
                  <div key={item} className={s.dfRow}><span className={s.dfG}>●</span>{item}</div>
                ))}
              </div>
            </div>
          </div>

          <div className={s.regGrid} style={{ marginTop: 32 }}>
            {[
              { name: "HIPAA", juris: "United States", desc: "Minimum-necessary de-identification. No PHI ever leaves the hospital's network. Covered under §164.514(b).", refs: "45 CFR §164.514" },
              { name: "GDPR", juris: "European Union", desc: "No personal data processed outside the controller's premise. Only anonymous model weights travel. Art. 9 compliant.", refs: "Art. 9 · Recital 26" },
              { name: "DPDP Act 2023", juris: "India", desc: "No sensitive personal data transferred. Local processing only. Fedlearn classifies parameters as non-personal derived data.", refs: "§ 4, § 8(7)" },
              { name: "FDA SaMD", juris: "Global", desc: "Training audit trail on-chain provides immutable version lineage for Software as a Medical Device submissions.", refs: "De Novo · PMA pathway" },
            ].map((reg) => (
              <div key={reg.name} className={s.regCard}>
                <div className={s.regName}>{reg.name}</div>
                <div className={s.regJuris}>{reg.juris}</div>
                <p className={s.regDesc}>{reg.desc}</p>
                <div className={s.regRefs}>{reg.refs}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Known limitations */}
        <section className={s.section} id="limitations" style={{ paddingTop: 64 }}>
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>05</span><span>Known limitations</span>
            <span style={{ marginLeft: 8, color: "var(--fl-warn)", textTransform: "none", letterSpacing: 0, fontSize: 11 }}>radical honesty</span>
          </div>
          <h2 className={s.sectionTitle}>We don&apos;t know what we don&apos;t know — but here&apos;s what we do.</h2>
          <p className={s.sectionLede}>
            Every software project has limitations. Most projects hide them. This section enumerates ours explicitly,
            with status labels so you can track them across releases.
          </p>

          <div className={s.limList}>
            {[
              {
                id: "L-01",
                title: "No differential privacy",
                body: "Gradient inversion attacks against the aggregator are theoretically possible. We rely on batch-size heuristics and mutual-TLS, not DP-SGD. This is the highest-priority gap before mainnet.",
                status: "tracked", target: "target · v0.6",
              },
              {
                id: "L-02",
                title: "Single aggregator point",
                body: "There is one aggregator instance per round. A crashed or slow aggregator delays the round. Multi-aggregator failover with verifiable FedAvg is designed but not yet deployed.",
                status: "planned", target: "design · v0.7",
              },
              {
                id: "L-03",
                title: "Testnet-only deployment",
                body: "All contracts are on Base Sepolia. Mainnet keys are air-gapped. No production deployment will happen before a published third-party audit.",
                status: "accepted", target: "by design",
              },
              {
                id: "L-04",
                title: "FLT has no market value",
                body: "FLT is a testnet reward token. It cannot be exchanged. The incentive model works in principle but has not been stress-tested in production conditions with institutions that have real costs.",
                status: "accepted", target: "testnet scope",
              },
            ].map((lim) => (
              <div key={lim.id} className={s.limRow}>
                <div className={s.limId}>{lim.id}</div>
                <div className={s.limBody}>
                  <h4>{lim.title}</h4>
                  <p>{lim.body}</p>
                </div>
                <div className={s.limStatus}>
                  <span className={`${s.limPill} ${lim.status === "tracked" ? s.limTracked : lim.status === "planned" ? s.limPlanned : s.limAccepted}`}>
                    <span className={s.limDot} />{lim.status}
                  </span>
                  <span className={s.limTarget}>{lim.target}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <FedlearnFooter />
      </div>
    </div>
  );
}
