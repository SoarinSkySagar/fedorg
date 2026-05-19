import type { Metadata } from "next";
import { FedlearnNav } from "@/components/fedlearn/nav";
import { FedlearnFooter } from "@/components/fedlearn/footer";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "About · Fedlearn",
  description: "A B.Tech thesis from Heritage Institute of Technology, Kolkata.",
};

export default function AboutPage() {
  return (
    <div className={s.page}>
      <div className={s.pageBg} />
      <div className={s.shell}>
        <FedlearnNav activePage="about" />

        {/* Hero */}
        <div className={s.aboutHero}>
          <div className={s.eyebrow}>
            <span className={s.eyebrowSq} />
            Heritage Institute of Technology · Group 28 · 2025–26
          </div>
          <h1 className={s.heroH1}>
            An academic protocol for <em>privacy-preserving</em> medical AI.
          </h1>
          <p className={s.heroLede}>
            Fedlearn is a B.Tech thesis from the Department of Electronics &amp; Communication Engineering at Heritage Institute of Technology, Kolkata.
            It explores whether on-chain coordination can replace the <b>trusted central aggregator</b> that keeps hospital federated learning stuck in pilot hell.
          </p>

          <div className={s.instPanel}>
            <div className={s.instLeft}>
              <div className={s.instCrest}>
                <div className={s.instShield}>HIT</div>
                <div>
                  <div className={s.instName}>Heritage Institute of Technology, Kolkata</div>
                  <div className={s.instSub}>Department of Electronics &amp; Communication Engineering</div>
                </div>
              </div>

              <div className={s.instMeta}>
                {[
                  { k: "Program", v: "B.Tech · ECE · 2022–2026" },
                  { k: "Project code", v: "EC-PROJ-28 / 2025–26", mono: true },
                  { k: "Duration", v: "July 2025 – May 2026" },
                  { k: "Defense", v: "May 2026" },
                  { k: "Supervisor", v: "Prof. Md. Shahanawaz" },
                ].map((m) => (
                  <div key={m.k} className={s.metaCell} style={m.k === "Program" ? { borderLeft: 0, paddingLeft: 0 } : {}}>
                    <div className={s.metaK}>{m.k}</div>
                    <div className={s.metaV} style={m.mono ? { fontFamily: "var(--font-geist-mono)" } : {}}>{m.v}</div>
                  </div>
                ))}
              </div>

              <p className={s.instP}>
                The protocol, smart contracts, off-chain aggregator, client daemon, and this frontend were all designed, implemented, and deployed
                by Group 28 between July 2025 and May 2026 under the supervision of Prof.&nbsp;Md.&nbsp;Shahanawaz.
                The thesis is available as a PDF at <a href="/papers/fedlearn-thesis.pdf" style={{ color: "var(--fl-fg-0)", textDecoration: "underline" }}>fedlearn.dev/thesis</a>.
              </p>
            </div>

            <div className={s.instRight}>
              <div className={s.instRightLbl}>Supervisor</div>
              <div className={s.supCard}>
                <div className={s.supAvatar}><span>MS</span></div>
                <div>
                  <div className={s.supRole}>SUPERVISOR</div>
                  <div className={s.supName}>Prof. Md. Shahanawaz</div>
                  <div className={s.supDept}>Asst. Professor, ECE · Heritage IT</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Team */}
        <section className={s.section} id="team">
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>01</span><span>The team</span>
          </div>
          <h2 className={s.sectionTitle}>Four students. Ten months. One deployed protocol.</h2>
          <p className={s.sectionLede}>
            Each member owned a vertical — from chain to client — and the thesis required all four verticals to interlock correctly.
            The division of responsibility below reflects actual ownership during development.
          </p>

          <div className={s.teamGrid}>
            {[
              { n: "01", id: "1923074", name: "Arijit Banerjee", vertical: "Protocol & smart contracts", detail: "Designed the commit-reveal PoT protocol, wrote and tested the six Solidity contracts (Foundry), authored the slashing and reward distribution logic, and led the Base Sepolia deployment.", chips: ["Solidity","Foundry","OpenZeppelin","ERC-20"] },
              { n: "02", id: "1923081", name: "Sneha Chakraborty", vertical: "Aggregator & PyTorch pipeline", detail: "Built the FastAPI aggregator service, implemented FedAvg and FedProx aggregation policies with trimmed-mean anomaly filtering, and integrated the IPFS publish workflow via Pinata.", chips: ["FastAPI","PyTorch","FedAvg","IPFS"] },
              { n: "03", id: "1923089", name: "Rajdeep Das", vertical: "Client daemon & DICOM ingest", detail: "Wrote the Python hospital client daemon, DICOM study loader and de-identification pipeline, local training loop with PoT signing, and the CLI tool distributed on PyPI.", chips: ["Python","DICOM","PyTorch","CLI"] },
              { n: "04", id: "1923103", name: "Priyanka Sengupta", vertical: "Frontend & design system", detail: "Designed the Fedlearn design system (tokens, components), built the Next.js frontend including all public-facing pages, the hospital dashboard, and the owner dashboard.", chips: ["Next.js","TypeScript","Design system"] },
            ].map((m) => (
              <div key={m.n} className={s.memberCard}>
                <div className={s.memberHead}>
                  <div className={s.memberNum}>{m.n}</div>
                  <div className={s.memberId}>{m.id}</div>
                </div>
                <div className={s.memberName}>{m.name}</div>
                <div className={s.memberVertical}>{m.vertical}</div>
                <p className={s.memberDetail}>{m.detail}</p>
                <div className={s.memberChips}>
                  {m.chips.map(c => <span key={c} className={s.chip}>{c}</span>)}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Timeline */}
        <section className={s.section} id="timeline">
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>02</span><span>Thesis timeline</span>
          </div>
          <h2 className={s.sectionTitle}>Ten months from blank page to deployed contracts.</h2>

          <div className={s.timeline}>
            {[
              { date: "Jul 2025", label: "P1 — Protocol design", desc: "Threat model drafted. PoT commit-reveal scheme specified. Reward and slash mechanics formalised. Base Sepolia chosen over Ethereum mainnet on cost grounds." },
              { date: "Aug 2025", label: "P2 — Smart contracts", desc: "Six Solidity contracts written and unit-tested with Foundry. Slither static analysis clean. Internal review by two team members." },
              { date: "Sep 2025", label: "P3 — Server & indexer", desc: "FastAPI aggregator skeleton. Ponder indexer for chain events. REST API defined. Docker Compose stack for local integration tests." },
              { date: "Oct 2025", label: "P4 — Client daemon", desc: "Python package structure. DICOM loader. Local training loop integrated. PoT signing. CLI entry point. Published to TestPyPI." },
              { date: "Nov 2025", label: "P5 — Integration", desc: "Full stack running end-to-end in local Docker. First successful round submitted on a private Hardhat fork. Performance benchmarks on CheXpert-192 subset." },
              { date: "Dec 2025", label: "P6 — Deployment", desc: "Contracts deployed to Base Sepolia. Aggregator on cloud VM. Client daemon tested with sample data. First live round 001 executed." },
              { date: "Jan–Apr 2026", label: "P7 — Frontend & hardening", desc: "Next.js frontend. Ponder indexer in production. Dashboard, model detail, round monitor, owner dashboard. 241 rounds completed by May 2026." },
              { date: "May 2026", label: "Defense", desc: "Thesis submitted. Presentation to panel. Public site live at fedlearn.dev. Third-party audit contracted for Q3 2026 prior to mainnet." },
            ].map((t) => (
              <div key={t.date} className={s.timelineRow}>
                <div className={s.timelineDate}>{t.date}</div>
                <div className={s.timelineDot} />
                <div className={s.timelineContent}>
                  <div className={s.timelineLabel}>{t.label}</div>
                  <p className={s.timelineDesc}>{t.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* References */}
        <section className={s.section} id="references">
          <div className={s.sectionEyebrow}>
            <span className={s.sq} /><span className={s.idx}>03</span><span>References</span>
          </div>
          <h2 className={s.sectionTitle}>Key papers, standards, and prior work.</h2>
          <p className={s.sectionLede}>
            The full annotated bibliography (64 entries) is in the thesis PDF. Below are the most directly cited works.
          </p>

          <div className={s.refList}>
            {[
              { key: "[1]", authors: "McMahan et al.", year: "2017", title: "Communication-Efficient Learning of Deep Networks from Decentralized Data", venue: "AISTATS", note: "Original FedAvg algorithm" },
              { key: "[2]", authors: "Bonawitz et al.", year: "2019", title: "Towards Federated Learning at Scale: A System Design", venue: "SysML", note: "Production FL system design" },
              { key: "[3]", authors: "Kairouz et al.", year: "2021", title: "Advances and Open Problems in Federated Learning", venue: "Foundations and Trends® in ML", note: "Comprehensive survey" },
              { key: "[4]", authors: "DHHS", year: "2023", title: "HIPAA Privacy Rule · 45 CFR §164.514", venue: "Federal Register", note: "De-identification standard" },
              { key: "[5]", authors: "European Parliament", year: "2018", title: "General Data Protection Regulation · Art. 9", venue: "Official Journal EU", note: "Special categories of data" },
              { key: "[6]", authors: "Ministry of Electronics, India", year: "2023", title: "Digital Personal Data Protection Act 2023", venue: "Gazette of India", note: "§4, §8(7) on sensitive data" },
              { key: "[7]", authors: "FDA", year: "2022", title: "Artificial Intelligence / Machine Learning-Based Software as a Medical Device", venue: "FDA Guidance", note: "SaMD regulatory framework" },
              { key: "[8]", authors: "Rajput et al.", year: "2019", title: "DETOX: A Redundancy-Based Framework for Faster and More Robust Gradient Aggregation", venue: "NeurIPS", note: "Trimmed-mean aggregation" },
            ].map((ref) => (
              <div key={ref.key} className={s.refRow}>
                <div className={s.refKey}>{ref.key}</div>
                <div>
                  <div className={s.refTitle}>{ref.title}</div>
                  <div className={s.refMeta}>{ref.authors} · {ref.year} · <i>{ref.venue}</i></div>
                  <div className={s.refNote}>{ref.note}</div>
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
