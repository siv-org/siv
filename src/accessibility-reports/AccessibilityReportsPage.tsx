/* Regenerate HTML/PDF + reports-meta.json via: bash src/accessibility-reports/generate-reports.sh */

import { CheckCircle2, ExternalLink, FileDown, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { Head } from 'src/Head'
import { h26fonts } from 'src/homepage2026/fonts'
import { Footer } from 'src/homepage2026/Footer'
import { Nav } from 'src/homepage2026/Nav'
import { TailwindPreflight } from 'src/TailwindPreflight'

import meta from './reports-meta.json'

type Report = {
  description: string
  id: keyof typeof meta.scores
  note?: string
  title: string
  url: string
  urlLabel: string
}

const SECTIONS: { reports: Report[]; title: string }[] = [
  {
    reports: [
      {
        description: 'Public landing page and product overview.',
        id: 'homepage' as const,
        title: 'Homepage',
        url: '/',
        urlLabel: 'siv.org',
      },
      {
        description: 'Interactive end-to-end demo container covering invite, vote, and verification.',
        id: 'demo' as const,
        title: 'Interactive Demo',
        url: '/demo',
        urlLabel: 'siv.org/demo',
      },
    ],
    title: 'Public pages',
  },
  {
    reports: [
      {
        description: 'Ballot marking screen (plurality demo election).',
        id: 'vote' as const,
        title: 'Voter Ballot',
        url: '/election/demo-shared-v4-plurality/vote?auth=preview',
        urlLabel: 'siv.org/election/.../vote',
      },
      {
        description: 'Post-submit confirmation screen (verification #, encryption receipt).',
        id: 'vote-submitted' as const,
        note: 'Remaining gaps are de-emphasized secondary controls.',
        title: 'Vote Submitted',
        url: '/election/demo-shared-v4-plurality/vote?auth=preview-submission',
        urlLabel: 'siv.org/election/.../vote?auth=preview-submission',
      },
    ],
    title: 'Voter experience',
  },
]

export function AccessibilityReportsPage() {
  return (
    <div className={`overflow-x-hidden min-h-screen antialiased bg-h26-bg text-h26-text ${h26fonts}`}>
      <Head
        description="Automated WCAG 2.1 AA accessibility audit reports for SIV's public and voter-facing pages."
        title="Accessibility Reports"
      />

      <Nav />

      {/* Header */}
      <section className="px-7 pt-[120px] pb-10 text-center md:pt-[150px] md:pb-14 mx-auto max-w-[900px]">
        <p className="font-mono26 mb-4 flex items-center justify-center gap-2 text-xs uppercase tracking-[0.15em] text-h26-muted mt-5">
          <ShieldCheck size={16} />
          Accessibility
        </p>
        <h1 className="font-serif26 text-[clamp(2rem,5vw,3.2rem)] font-normal leading-[1.25] tracking-tight mt-6 mb-6">
          Accessibility Reports
        </h1>
        <p className="mx-auto max-w-[600px] text-[0.92rem] leading-[1.7] text-h26-textSecondary">
          Automated WCAG 2.1 AA accessibility checks run via Google Lighthouse (powered by axe-core) against live
          production pages.
        </p>
      </section>

      {/* Reports */}
      <main className="px-7 pb-20 md:pb-28 mx-auto max-w-[900px]">
        <div className="grid gap-10">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="font-mono26 mb-3 text-xs uppercase tracking-[0.15em] text-h26-muted">{section.title}</h2>
              <div className="grid gap-4">
                {section.reports.map((r) => (
                  <article
                    className="rounded-2xl bg-white p-6 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                    key={r.id}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-serif26 text-[1.2rem] font-normal tracking-tight text-h26-text m-0">
                          {r.title}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-h26-green/10 px-2.5 py-0.5 font-mono26 text-[0.72rem] font-medium text-h26-green">
                          <CheckCircle2 size={13} />
                          {meta.scores[r.id]} / 100
                        </span>
                      </div>
                      <p className="mt-1.5 text-[0.86rem] leading-relaxed text-h26-textSecondary">{r.description}</p>
                      {r.note && (
                        <p className="mt-1.5 text-[0.82rem] leading-relaxed text-h26-textSecondary">{r.note}</p>
                      )}
                      <p className="mt-2 font-mono26 text-[0.72rem] text-h26-muted">
                        <Link className="underline text-inherit hover:text-h26-text" href={r.url}>
                          {r.urlLabel}
                        </Link>{' '}
                        · Last audited: {meta.date}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <a
                        className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 bg-h26-bg px-3.5 py-2 text-[0.82rem] font-medium text-h26-text no-underline transition-colors hover:border-black/25"
                        href={`/accessibility-reports/${r.id}.html`}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <ExternalLink size={14} />
                        View Report
                      </a>
                      <a
                        className="inline-flex items-center gap-1.5 rounded-lg bg-h26-green px-3.5 py-2 text-[0.82rem] font-medium text-white no-underline transition-colors hover:bg-h26-greenHover"
                        download
                        href={`/accessibility-reports/${r.id}.pdf`}
                      >
                        <FileDown size={14} />
                        PDF
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Dates note */}
        <p className="mt-8 text-[0.82rem] leading-[1.7] text-h26-textSecondary">
          Automated accessibility checks are run regularly. Linked reports are updated when scores or findings change.
        </p>

        {/* Scope note */}
        <p className="mt-5 text-[0.82rem] leading-[1.7] text-h26-textSecondary">
          <strong className="font-medium text-h26-text">Scope note:</strong> Automated tools check programmatic WCAG 2.1
          AA criteria (contrast, semantic structure, labels, ARIA, viewport scaling). Manual keyboard / screen-reader
          testing and further voter-facing surfaces are ongoing.
        </p>
      </main>

      <Footer />
      <TailwindPreflight />
    </div>
  )
}
