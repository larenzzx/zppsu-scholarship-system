import { FileText, Mail, SearchCheck, ShieldCheck, UserCheck } from 'lucide-react';

const STEPS = [
  { icon: FileText, title: 'Apply online', text: 'Fill in the 11-part application form and attach your documents from your phone or computer. You get a reference number right away.' },
  { icon: UserCheck, title: 'Office review', text: 'The scholarship office checks your information and verifies each document you uploaded.' },
  { icon: SearchCheck, title: 'Fair screening', text: 'Applications are cross-checked against official CHED and TES scholar lists, and ranked on grades, income and priority sector.' },
  { icon: Mail, title: 'Get your result', text: 'Check your status any time with your reference number and date of birth. Results are also sent to your email.' },
];

export default function AboutSection() {
  return (
    <section id="about" className="scroll-mt-16 border-y border-border bg-muted/30 py-24">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:items-start">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-primary">About the portal</p>
            <h2 className="mb-4 font-serif text-3xl font-bold">One place for every ZPPSU scholarship application</h2>
            <p className="mb-4 leading-relaxed text-muted-foreground">
              The ZPPSU Scholarship Portal is the university's Web-based Scholarship Profiling and Reporting System with
              Integrated Decision Support. Students apply online instead of on paper, and the scholarship office reviews,
              verifies and reports on every application from a single system.
            </p>
            <p className="leading-relaxed text-muted-foreground">
              The system supports the office's decisions but never makes them: every award is reviewed and approved by
              scholarship personnel.
            </p>
            <div className="mt-8 flex items-start gap-3 rounded-lg border border-border bg-card p-4">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <p className="text-sm leading-relaxed text-muted-foreground">
                Your personal information and documents are visible only to authorized scholarship office staff, in line
                with the Data Privacy Act of 2012 (RA 10173).
              </p>
            </div>
          </div>

          <ol className="grid gap-4 sm:grid-cols-2">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rounded-lg border border-border bg-card p-6">
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">Step {i + 1}</span>
                </div>
                <h3 className="mb-2 font-serif text-lg font-bold">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
