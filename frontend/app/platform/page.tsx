import Link from "next/link";
import type { Metadata } from "next";
import { FedlearnNav } from "@/components/fedlearn/nav";
import { FedlearnFooter } from "@/components/fedlearn/footer";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Platform · Fedlearn",
  description: "Three layers, one contract surface, no central trust.",
};

export default function PlatformPage() {
  return (
    <div className={s.page}>
      <div className={s.pageBg} />
      <div className={s.shell}>
        <FedlearnNav activePage="platform" />

        {/* Page hero */}
        <section className={s.pageHero}>
          <div className={s.eyebrow}>
            <span className={s.eyebrowSq} />
            Platform · architecture
          </div>
          <h1 className={s.heroH1}>
            Three layers, one contract surface, <em>no central trust</em>.
          </h1>
          <p className={s.heroLede}>
            Fedlearn separates concerns along the only line that matters in a regulated deployment:{" "}
            <b>code that handles patient data</b> runs inside the hospital,{" "}
            <b>code that arbitrates</b> runs on a public chain, and{" "}
            <b>code that does the math</b> runs on a verifiable off-chain worker.
            Each layer can be swapped without touching the others.
          </p>

          <div className={s.heroToc}>
            <a href="#arch" className={s.heroTocActive}><span className={s.num}>01</span> Architecture</a>
            <a href="#layer-onchain"><span className={s.num}>02</span> On-chain</a>
            <a href="#layer-aggregator"><span className={s.num}>03</span> Aggregator</a>
            <a href="#layer-client"><span className={s.num}>04</span> Hospital client</a>
            <a href="#pot"><span className={s.num}>05</span> Proof of Training</a>
          </div>
        </section>

        {/* Architecture */}
        <section className={s.section} id="arch" style={{ borderTop: "none", paddingTop: 24 }}>
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>01</span><span>Architecture</span>
          </div>
          <h2 className={s.sectionTitle}>A round walks down through the three layers and back up.</h2>
          <p className={s.sectionLede}>
            Every round of training touches each layer in a fixed order. The data shapes that cross each boundary are bounded,
            documented, and verifiable on Basescan.
          </p>

          <div className={s.stack}>
            <div className={s.stackHead}>
              <span>fig. p1 · round 241 · vertical data flow</span>
              <span className={s.legend}>
                <span><i className={`${s.legendI} ${s.legendIn}`} />parameters in</span>
                <span><i className={`${s.legendI} ${s.legendUp}`} />parameters out</span>
                <span><i className={`${s.legendI} ${s.legendOut}`} />chain reads</span>
                <span><i className={`${s.legendI} ${s.legendPf}`} />proof</span>
              </span>
            </div>

            <div className={s.layers}>
              {/* L0 — on-chain */}
              <div className={`${s.layer} ${s.layerOnchain}`} id="layer-onchain">
                <div className={s.layerMeta}>
                  <div>
                    <div className={s.layerMetaLabel}>Layer 0</div>
                    <div className={s.layerMetaName}>On-chain coordination</div>
                  </div>
                  <div className={s.layerMetaIndex}>runs on · <b>Base Sepolia L2</b></div>
                </div>
                <div className={s.layerBody}>
                  <p>
                    A registry of hospitals and models, a round-state machine, a slashing module, and an ERC-20 reward token.
                    Every state change is a transaction; every transaction is auditable. The chain is the only thing all
                    participants trust simultaneously — so it is the only thing the protocol uses to arbitrate.
                  </p>
                  <div className={s.chips}>
                    {["Solidity 0.8.24","OpenZeppelin v5","Foundry","Ponder indexer","6 contracts"].map(c => <span key={c} className={s.c}>{c}</span>)}
                  </div>
                </div>
                <div className={s.layerData}>
                  <div className={s.layerDataH}>data on this layer</div>
                  <div className={s.dataRow}>
                    <span className={`${s.dataGlyph} ${s.dataGlyphOut}`}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"/><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/></svg></span>
                    <span>Round metadata, status, PoT commitments</span>
                    <span className={s.dataSz}>on-chain</span>
                  </div>
                  <div className={s.dataRow}>
                    <span className={`${s.dataGlyph} ${s.dataGlyphIn}`}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h10"/></svg></span>
                    <span>IPFS CIDs (model + parameter blobs)</span>
                    <span className={s.dataSz}>~46 B</span>
                  </div>
                  <div className={s.dataRow}>
                    <span className={`${s.dataGlyph} ${s.dataGlyphUp}`}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>
                    <span>Stake balances, reward distribution</span>
                    <span className={s.dataSz}>FLT</span>
                  </div>
                  <div className={s.dataRow}>
                    <span className={s.dataGlyph}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ stroke: "var(--fl-err)" }}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></span>
                    <span style={{ color: "var(--fl-fg-3)" }}>No model parameters, no PHI, no gradients</span>
                    <span className={s.dataSz} style={{ color: "var(--fl-err)" }}>never</span>
                  </div>
                </div>
              </div>

              <div className={s.layerConn}>
                <span className={s.connBadge}>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14"/><path d="m6 13 6 6 6-6"/></svg>
                  commit / verify · 1 tx
                </span>
              </div>

              {/* L1 — aggregator */}
              <div className={`${s.layer} ${s.layerAgg}`} id="layer-aggregator">
                <div className={s.layerMeta}>
                  <div>
                    <div className={s.layerMetaLabel}>Layer 1</div>
                    <div className={s.layerMetaName}>Off-chain aggregator</div>
                  </div>
                  <div className={s.layerMetaIndex}>runs on · <b>any cloud / on-prem</b></div>
                </div>
                <div className={s.layerBody}>
                  <p>
                    A stateless FastAPI worker that receives encrypted parameter updates, runs FedAvg (or another aggregation
                    policy declared by the model owner), and publishes the new global model to IPFS. The aggregator{" "}
                    <b>never sees raw data</b>, <b>cannot finalise a round on its own</b>, and is replaceable mid-deployment
                    without losing the model lineage on chain.
                  </p>
                  <div className={s.chips}>
                    {["FastAPI","PyTorch 2.3","Flower 1.10","FedAvg / FedProx","IPFS · Pinata"].map(c => <span key={c} className={s.c}>{c}</span>)}
                  </div>
                </div>
                <div className={s.layerData}>
                  <div className={s.layerDataH}>data on this layer</div>
                  <div className={s.dataRow}>
                    <span className={`${s.dataGlyph} ${s.dataGlyphIn}`}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m17 8 4 4-4 4"/><path d="M3 12h18"/></svg></span>
                    <span>Hospital parameter updates · ephemeral</span>
                    <span className={s.dataSz}>~27 MB</span>
                  </div>
                  <div className={s.dataRow}>
                    <span className={`${s.dataGlyph} ${s.dataGlyphUp}`}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m7 16 4-4-4-4"/><path d="M3 12h18"/></svg></span>
                    <span>Aggregated global model → IPFS</span>
                    <span className={s.dataSz}>~27 MB</span>
                  </div>
                  <div className={s.dataRow}>
                    <span className={`${s.dataGlyph} ${s.dataGlyphPf}`}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 12 11 14 15 10"/><circle cx="12" cy="12" r="9"/></svg></span>
                    <span>Round-level metadata to chain</span>
                    <span className={s.dataSz}>CID</span>
                  </div>
                  <div className={s.dataRow}>
                    <span className={s.dataGlyph}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ stroke: "var(--fl-err)" }}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></span>
                    <span style={{ color: "var(--fl-fg-3)" }}>No persistent state between rounds</span>
                    <span className={s.dataSz} style={{ color: "var(--fl-err)" }}>stateless</span>
                  </div>
                </div>
              </div>

              <div className={s.layerConn}>
                <span className={s.connBadge}>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14"/><path d="m6 13 6 6 6-6"/></svg>
                  parameters · TLS / mutual-auth
                </span>
              </div>

              {/* L2 — hospital client */}
              <div className={`${s.layer} ${s.layerClient}`} id="layer-client">
                <div className={s.layerMeta}>
                  <div>
                    <div className={s.layerMetaLabel}>Layer 2</div>
                    <div className={s.layerMetaName}>Hospital client</div>
                  </div>
                  <div className={s.layerMetaIndex}>runs on · <b>hospital infrastructure</b></div>
                </div>
                <div className={s.layerBody}>
                  <p>
                    A Python daemon that mounts the hospital&apos;s de-identified study cache, pulls the current global model from
                    storage, runs a fixed number of training epochs against the local data, and submits the resulting parameter
                    update along with a Proof of Training. <b>Patient records never leave this process</b> — only the
                    parameter delta does, and only after the PoT is signed.
                  </p>
                  <div className={s.chips}>
                    {["Python 3.12","PyTorch 2.3","DICOM ingest","Smart Wallet · passkey","CUDA 12 / CPU"].map(c => <span key={c} className={s.c}>{c}</span>)}
                  </div>
                </div>
                <div className={s.layerData}>
                  <div className={s.layerDataH}>data on this layer</div>
                  <div className={s.dataRow}>
                    <span className={s.dataGlyph}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9h6v6H9z"/></svg></span>
                    <span style={{ color: "var(--fl-fg-0)" }}>Local DICOM studies + labels</span>
                    <span className={s.dataSz}>∞ GB</span>
                  </div>
                  <div className={s.dataRow}>
                    <span className={`${s.dataGlyph} ${s.dataGlyphUp}`}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></svg></span>
                    <span>Parameter update to aggregator</span>
                    <span className={s.dataSz}>~27 MB</span>
                  </div>
                  <div className={s.dataRow}>
                    <span className={`${s.dataGlyph} ${s.dataGlyphPf}`}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2 4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6Z"/></svg></span>
                    <span>PoT commitment + signed reveal</span>
                    <span className={s.dataSz}>~96 B</span>
                  </div>
                  <div className={s.dataRow}>
                    <span className={s.dataGlyph}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ stroke: "var(--fl-err)" }}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></span>
                    <span style={{ color: "var(--fl-fg-3)" }}>Nothing patient-identifiable ever leaves</span>
                    <span className={s.dataSz} style={{ color: "var(--fl-err)" }}>never</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Code snippets */}
          <div className={s.codeGrid}>
            <div className={s.codeBlock}>
              <div className={s.codeHead}>
                <span><b>RoundManager.sol</b> · commitUpdate</span>
                <span>solidity</span>
              </div>
              <pre className={s.codePre}><span className={s.cmt}>{"/// Each hospital commits the keccak256 of (params, salt, hospitalId).\n/// The salt is revealed at the end of the round, before slashing.\n"}</span><span className={s.kw}>{"function"}</span>{" "}<span className={s.fn}>{"commitUpdate"}</span>{"(\n    "}<span className={s.typ}>{"uint256"}</span>{" roundId,\n    "}<span className={s.typ}>{"bytes32"}</span>{" commitment,\n    "}<span className={s.typ}>{"string"}</span>{" calldata paramsCID\n) "}<span className={s.kw}>{"external"}</span>{" onlyRegistered {\n    "}<span className={s.typ}>{"Round"}</span>{" storage r = rounds[roundId];\n    "}<span className={s.kw}>{"require"}</span>{"(r.state == "}<span className={s.typ}>{"RoundState"}</span>{"."}<span className={s.num}>{"COMMITTING"}</span>{", "}<span className={s.str}>{'"phase"'}</span>{");\n    "}<span className={s.kw}>{"require"}</span>{"(stake[msg.sender] >= r.minStake, "}<span className={s.str}>{'"stake"'}</span>{");\n    r.commits[msg.sender] = "}<span className={s.typ}>{"Commit"}</span>{"({\n        digest:   commitment,\n        paramCID: paramsCID,\n        ts:       "}<span className={s.typ}>{"uint64"}</span>{"(block.timestamp)\n    });\n    "}<span className={s.kw}>{"emit"}</span>{" "}<span className={s.fn}>{"UpdateCommitted"}</span>{"(roundId, msg.sender, commitment);\n}"}</pre>
            </div>
            <div className={s.codeBlock}>
              <div className={s.codeHead}>
                <span><b>client/round.py</b> · run_round</span>
                <span>python</span>
              </div>
              <pre className={s.codePre}><span className={s.kw}>{"async def"}</span>{" "}<span className={s.fn}>{"run_round"}</span>{"(round_id: "}<span className={s.typ}>{"int"}</span>{", ctx: "}<span className={s.typ}>{"Context"}</span>{") -> "}<span className={s.typ}>{"RoundResult"}</span>{":\n    "}<span className={s.cmt}>{"# 1. pull global model from IPFS (read-only)\n    "}</span>{"model = "}<span className={s.kw}>{"await"}</span>{" ipfs."}<span className={s.fn}>{"fetch_model"}</span>{"(ctx.global_cid)\n\n    "}<span className={s.cmt}>{"# 2. train on local data — patient records never leave this fn\n    "}</span>{"update, metrics = "}<span className={s.kw}>{"await"}</span>{" trainer."}<span className={s.fn}>{"fit"}</span>{"(\n        model, ctx.local_loader, epochs="}<span className={s.num}>{"3"}</span>{"\n    )\n\n    "}<span className={s.cmt}>{"# 3. publish encrypted params + commit PoT digest on-chain\n    "}</span>{"cid    = "}<span className={s.kw}>{"await"}</span>{" ipfs."}<span className={s.fn}>{"put_params"}</span>{"(update, key=ctx.round_key)\n    digest = pot."}<span className={s.fn}>{"commit"}</span>{"(update, salt=ctx.salt, hosp=ctx.id)\n    tx     = "}<span className={s.kw}>{"await"}</span>{" chain."}<span className={s.fn}>{"commit_update"}</span>{"(round_id, digest, cid)\n\n    "}<span className={s.kw}>{"return"}</span>{" "}<span className={s.typ}>{"RoundResult"}</span>{"(cid=cid, tx=tx, metrics=metrics)"}</pre>
            </div>
          </div>
        </section>

        {/* Proof of Training */}
        <section className={s.section} id="pot" style={{ paddingTop: 48 }}>
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>02</span><span>Proof of Training</span>
          </div>
          <h2 className={s.sectionTitle}>The four-step protocol that lets the chain detect a fake update.</h2>
          <p className={s.sectionLede}>
            PoT is the only piece of the system that has to be cryptographic. Everything else is bookkeeping.
            The protocol is commit-reveal with a verifier check — small enough to fit on one screen, strong enough
            to make a free-rider attack unprofitable.
          </p>

          <div className={s.pot}>
            <div className={s.potHead}>
              <h3>Protocol · commit → train → reveal → verify-or-slash</h3>
              <div className={s.potHeadMeta}>spec v1.2 · contracts/ProofOfTraining.sol · 248 LOC</div>
            </div>

            <div className={s.potGrid}>
              <div className={s.potColHead}><span className={s.swatch} />Step</div>
              <div className={`${s.potColHead}`}><span className={`${s.swatch} ${s.swatchClient}`} />Hospital client</div>
              <div className={s.potColHead}><span className={`${s.swatch} ${s.swatchChain}`} />On-chain</div>
              <div className={s.potColHead}><span className={`${s.swatch} ${s.swatchAgg}`} />Aggregator</div>

              <div className={s.potRow}>
                <div className={s.potStep}>
                  <span className={s.potStepNum}>STEP 01</span>
                  <span className={s.potStepName}>Commit</span>
                  <span className={s.potStepWhen}>t + 0 min</span>
                </div>
                <div className={`${s.potCell} ${s.potCellActive}`}>
                  Compute <strong>H = keccak(params ‖ salt ‖ id)</strong>. Salt is held privately.
                  <span className={s.potPip}><span className={s.potPipDot} />salt → kept local</span>
                </div>
                <div className={s.potCell}>
                  <strong>commitUpdate(roundId, H, paramsCID)</strong> stores the commitment.
                  <span className={s.potTx}>tx · 47k gas</span>
                </div>
                <div className={s.potCell} style={{ color: "var(--fl-fg-3)" }}>
                  Waits for the COMMITTING phase to close.
                </div>
              </div>

              <div className={s.potRow}>
                <div className={s.potStep}>
                  <span className={s.potStepNum}>STEP 02</span>
                  <span className={s.potStepName}>Train</span>
                  <span className={s.potStepWhen}>t + 0–6h</span>
                </div>
                <div className={`${s.potCell} ${s.potCellActive}`}>
                  Trains for <strong>K epochs</strong> on local data. Logs gradient L2 norms locally to detect malformed updates.
                  <span className={s.potPip}><span className={s.potPipDot} />epochs · 3 · 6 · 9</span>
                </div>
                <div className={s.potCell} style={{ color: "var(--fl-fg-3)" }}>
                  Idle. Round state remains <strong style={{ color: "var(--fl-fg-1)" }}>COMMITTING</strong>.
                </div>
                <div className={s.potCell} style={{ color: "var(--fl-fg-3)" }}>Idle.</div>
              </div>

              <div className={s.potRow}>
                <div className={s.potStep}>
                  <span className={s.potStepNum}>STEP 03</span>
                  <span className={s.potStepName}>Reveal</span>
                  <span className={s.potStepWhen}>t + 6h 05</span>
                </div>
                <div className={`${s.potCell} ${s.potCellActive}`}>
                  Publishes <strong>salt</strong> and the parameter CID. Anyone can now re-compute H and verify.
                  <span className={s.potPip}><span className={`${s.potPipDot} ${s.potPipDotOk}`} />params posted to IPFS</span>
                </div>
                <div className={s.potCell}>
                  <strong>revealUpdate(roundId, salt)</strong> moves the round to <strong>VERIFYING</strong>.
                  <span className={s.potTx}>tx · 38k gas</span>
                </div>
                <div className={`${s.potCell} ${s.potCellActive}`}>
                  Reads the new CID list. Fetches each parameter blob from IPFS for the FedAvg step.
                  <span className={s.potPip}><span className={s.potPipDot} />FedAvg / FedProx</span>
                </div>
              </div>

              <div className={s.potRow}>
                <div className={s.potStep}>
                  <span className={s.potStepNum}>STEP 04</span>
                  <span className={s.potStepName}>Verify or slash</span>
                  <span className={s.potStepWhen}>t + 6h 12</span>
                </div>
                <div className={s.potCell} style={{ color: "var(--fl-fg-3)" }}>
                  Receives reward (honest) or loses stake (mismatch).
                </div>
                <div className={`${s.potCell} ${s.potCellActive}`}>
                  <strong>finalizeRound(roundId, accepted[], slashed[])</strong>. Refunds deposits, mints FLT, distributes by data scale.
                  <span className={s.potTx}>tx · ~120k gas</span>
                </div>
                <div className={`${s.potCell} ${s.potCellActive}`}>
                  Publishes the new global CID. Posts back the verifier digest to the chain.
                  <span className={s.potPip}><span className={`${s.potPipDot} ${s.potPipDotOk}`} />global model + 1 round</span>
                </div>
              </div>
            </div>

            <div className={s.outcomePills}>
              {[
                { color: "var(--fl-ok)", text: "honest → stake refunded · FLT minted", bg: "rgba(52,211,153,0.05)" },
                { color: "var(--fl-warn)", text: "no-show → stake refunded · no FLT", bg: "rgba(245,176,66,0.05)" },
                { color: "var(--fl-err)", text: "commit ≠ reveal → stake slashed · 100%", bg: "rgba(248,113,113,0.05)" },
                { color: "var(--fl-err)", text: "params reject training shape → stake slashed", bg: "rgba(248,113,113,0.05)" },
              ].map((p) => (
                <span key={p.text} className={s.outcomePill} style={{ background: p.bg }}>
                  <span className={s.outcomeD} style={{ background: p.color }} />
                  {p.text}
                </span>
              ))}
            </div>
          </div>

          <div className={s.callout}>
            <div>
              <h4>Threat model and known limitations</h4>
              <p>
                PoT defends against free-riding and naïve model poisoning. It does <b>not</b> currently defend against
                gradient-inversion attacks on the aggregator side — differential-privacy noise injection is on the roadmap
                and tracked openly on the security page.
              </p>
            </div>
            <Link className={s.calloutLink} href="/security">
              Security posture
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" /><path d="m13 6 6 6-6 6" />
              </svg>
            </Link>
          </div>
        </section>

        <FedlearnFooter />
      </div>
    </div>
  );
}
