import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Loader2, Printer } from 'lucide-react';
import { apiClient } from '@/lib/axios';
import PrintableApplication from '@/features/shared/components/PrintableApplication';
import { mapApplicationRecord, type MappedApplication } from '@/features/shared/utils/mapApplicationRecord';
import { printApplication } from '@/features/shared/utils/printApplication';

const primaryButton =
  'w-full inline-flex items-center justify-center gap-2 rounded-sm text-sm font-medium transition-colors bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-60 h-11 px-6';

/**
 * Track Application print: the full form is personal data, so the server releases it only when the
 * reference number AND date of birth match (POST /applications/printable). Check Status already asked for both.
 */
export default function TrackPrintForm({ referenceNumber, birthdate }: { referenceNumber: string; birthdate: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [printable, setPrintable] = useState<MappedApplication | null>(null);

  const handlePrint = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await apiClient.post('/applications/printable', { referenceNumber, birthdate })) as unknown as {
        application: Parameters<typeof mapApplicationRecord>[0];
      };
      // Render the sheet before the print dialog snapshots the page
      flushSync(() => setPrintable(mapApplicationRecord(res.application)));
      printApplication();
    } catch (err) {
      const message = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
      setError(message ?? 'Could not load your application. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <button type="button" onClick={handlePrint} disabled={loading} className={primaryButton}>
        {loading ? <Loader2 size={16} className="animate-spin" /> : <Printer size={16} />}
        Print / Download Application Form
      </button>
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
      {printable && <PrintableApplication app={printable} />}
    </div>
  );
}
