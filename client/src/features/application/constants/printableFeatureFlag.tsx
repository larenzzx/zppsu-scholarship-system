import { CalendarClock, X } from 'lucide-react';
import { toast } from 'sonner';

const PRINTABLE_UNAVAILABLE_TOAST_ID = 'printable-form-coming-soon';
export const PRINTABLE_UNAVAILABLE_TITLE = 'Printable Form — Coming Soon';
export const PRINTABLE_UNAVAILABLE_DESCRIPTION =
  'Printing and downloading the official scholarship application form is currently under maintenance and scheduled for a future release. Please keep your reference number for Scholarship Office tracking.';

export const showPrintableFormComingSoonToast = () => {
  toast.custom(
    (toastId) => (
      <div
        role="status"
        aria-live="polite"
        className="w-[384px] max-w-[calc(100vw-2rem)] rounded-xl border border-primary/15 bg-card p-4 text-card-foreground shadow-[0_18px_38px_-14px_rgba(38,4,12,0.38)]"
      >
        <div className="flex items-start gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary ring-1 ring-primary/10">
            <CalendarClock className="size-5" strokeWidth={1.75} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-serif text-[15px] font-semibold leading-snug tracking-[-0.015em] text-foreground">
                {PRINTABLE_UNAVAILABLE_TITLE}
              </h3>
              <button
                type="button"
                onClick={() => toast.dismiss(toastId)}
                aria-label="Dismiss notification"
                className="-mr-1 -mt-1 rounded-md p-1 text-muted-foreground/75 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="text-[13px] leading-relaxed text-muted-foreground">
              {PRINTABLE_UNAVAILABLE_DESCRIPTION}
            </p>

            <div className="mt-1 flex items-center justify-between gap-3 border-t border-border/70 pt-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary/85">
                <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                Under maintenance · Coming soon
              </span>
              <button
                type="button"
                onClick={() => toast.dismiss(toastId)}
                className="rounded-md px-2 py-0.5 text-xs font-semibold text-primary transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      id: PRINTABLE_UNAVAILABLE_TOAST_ID,
      duration: 7000,
    }
  );
};
