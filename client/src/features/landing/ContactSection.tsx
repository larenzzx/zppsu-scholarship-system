import { Clock, Globe, Mail, MapPin, Phone } from 'lucide-react';

// shortcut: placeholder office details, replace with the real scholarship office email, phone, hours and page before the final defense
const OFFICE = {
  email: 'scholarship.office@example.com',
  phone: '(062) 000-0000',
  hours: 'Monday to Friday, 8:00 AM – 5:00 PM',
  website: 'https://www.zppsu.edu.ph',
};

const ADDRESS = 'R.T. Lim Boulevard, Baliwasan, Zamboanga City';
const MAP_URL = 'https://www.google.com/maps/search/?api=1&query=Zamboanga+Peninsula+Polytechnic+State+University';

const linkClass = 'font-medium text-foreground underline-offset-4 hover:text-primary hover:underline';

export default function ContactSection() {
  const items = [
    { icon: MapPin, label: 'Visit the Scholarship Office', body: <a href={MAP_URL} target="_blank" rel="noreferrer" className={linkClass}>{ADDRESS}</a>, note: 'Opens in Google Maps' },
    { icon: Mail, label: 'Email', body: <a href={`mailto:${OFFICE.email}`} className={linkClass}>{OFFICE.email}</a>, note: 'Include your reference number if you have one' },
    { icon: Phone, label: 'Phone', body: <a href={`tel:${OFFICE.phone.replace(/[^\d+]/g, '')}`} className={linkClass}>{OFFICE.phone}</a>, note: 'During office hours' },
    { icon: Clock, label: 'Office hours', body: <span className="font-medium text-foreground">{OFFICE.hours}</span>, note: 'Closed on weekends and holidays' },
    { icon: Globe, label: 'University website', body: <a href={OFFICE.website} target="_blank" rel="noreferrer" className={linkClass}>{OFFICE.website.replace(/^https?:\/\//, '')}</a>, note: 'Announcements and the academic calendar' },
  ];

  return (
    <section id="contact" className="scroll-mt-16 py-24">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 max-w-xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-primary">Contact</p>
          <h2 className="mb-4 font-serif text-3xl font-bold">Questions about your application?</h2>
          <p className="leading-relaxed text-muted-foreground">
            Zamboanga Peninsula Polytechnic State University Scholarship Office. Check your status online first; for
            anything else, reach the office here.
          </p>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ icon: Icon, label, body, note }) => (
            <li key={label} className="flex gap-4 rounded-lg border border-border bg-card p-6">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1 break-words text-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
                {body}
                <p className="text-xs text-muted-foreground">{note}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
