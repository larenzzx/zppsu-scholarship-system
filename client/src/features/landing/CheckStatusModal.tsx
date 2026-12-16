import React, { useState } from 'react';
import { X, Search, CheckCircle2, Clock, AlertCircle, XCircle } from 'lucide-react';
import { apiClient } from '@/lib/axios';
import { ELIGIBLE_TOOLTIP, getStatusLabel } from '@/components/StatusBadge';
import TrackPrintForm from './TrackPrintForm';

const isPrintableStatus = (status?: string | null): boolean => {
  const normalized = String(status || '').trim().toLowerCase();
  return (
    normalized === 'pending' ||
    normalized === 'pending review' ||
    normalized === 'flagged' ||
    normalized === 'approved' ||
    normalized === 'accepted'
  );
};

interface CheckStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CheckStatusModal({ isOpen, onClose }: CheckStatusModalProps) {
  const [reference, setReference] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'found' | 'not-found'>('idle');

  // Application status response
  const [mockStatus, setMockStatus] = useState<any>(null);

  if (!isOpen) return null;

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reference || !birthdate) return;
    
    // Dismiss mobile keyboard so user can see the result
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    
    setStatus('loading');
    setErrorMessage(null);
    
    try {
      const cleanReference = reference.trim().toUpperCase();
      // The date of birth must match too, so nobody can look up a status by guessing reference numbers
      const res: any = await apiClient.post('/applications/status', { referenceNumber: cleanReference, birthdate });
      if (res.success && res.application) {
        setMockStatus({
          ref: res.application.referenceNumber,
          status: res.application.status,
          dateSubmitted: new Date(res.application.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
          step: res.application.status === 'Pending' ? 'Document Verification' : res.application.status,
          remarks: res.application.remarks
        });
        setStatus('found');
      } else {
        setStatus('not-found');
      }
    } catch (error) {
      // 404 is the normal "no match"; anything else (e.g. too many attempts) shows the server's message
      const response = (error as { response?: { status?: number; data?: { message?: string } } }).response;
      setErrorMessage(response?.status === 404 ? null : response?.data?.message ?? 'Could not check the status. Please try again.');
      setStatus('not-found');
    }
  };

  const handleClose = () => {
    setStatus('idle');
    setReference('');
    setBirthdate('');
    setErrorMessage(null);
    setMockStatus(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-md rounded-xl shadow-lg border border-border relative flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="font-serif text-xl font-bold">Track Application</h2>
          <button 
            onClick={handleClose}
            className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-full hover:bg-secondary/50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {status === 'idle' || status === 'loading' ? (
            <form onSubmit={handleCheck} className="space-y-4">
              <p className="text-sm text-muted-foreground mb-2">
                Enter your application reference number and the date of birth on your application to check its current status.
              </p>
              <div className="space-y-2">
                <label htmlFor="track-reference" className="text-sm font-medium">Reference Number</label>
                <div className="relative">
                  <input
                    id="track-reference"
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="e.g., APP-2026-3948"
                    className="flex h-11 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring uppercase"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="track-birthdate" className="text-sm font-medium">Date of Birth</label>
                <input
                  id="track-birthdate"
                  type="date"
                  value={birthdate}
                  onChange={(e) => setBirthdate(e.target.value)}
                  className="flex h-11 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={status === 'loading'}
                className="w-full inline-flex items-center justify-center rounded-sm text-sm font-medium transition-colors bg-primary text-primary-foreground h-11 px-8 disabled:opacity-50 mt-2"
              >
                {status === 'loading' ? 'Searching...' : (
                  <>
                    <Search size={16} className="mr-2" />
                    Check Status
                  </>
                )}
              </button>
            </form>
          ) : status === 'found' && mockStatus ? (
            <div className="space-y-6">
              <div className="bg-secondary/30 p-4 rounded-lg border border-border text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Reference Number</p>
                <p className="font-mono text-xl font-bold text-foreground">{mockStatus.ref}</p>
              </div>

              <div className="relative pl-2">
                {/* Timeline vertical line */}
                <div className="absolute left-[19px] top-6 bottom-10 w-[2px] bg-border/40"></div>

                {/* Current Status Node */}
                <div className="relative z-10 flex items-start gap-4 pb-8">
                  <div className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-background ring-4 ring-background ${
                    mockStatus.status === 'Rejected' ? 'text-destructive' :
                    mockStatus.status === 'Approved' ? 'text-primary' :
                    'text-secondary-foreground'
                  }`}>
                    {mockStatus.status === 'Rejected' ? <XCircle size={20} className="fill-destructive/10 text-destructive" /> :
                     mockStatus.status === 'Approved' ? <CheckCircle2 size={20} className="fill-primary/10 text-primary" /> :
                     <Clock size={20} className="fill-secondary text-secondary-foreground" />}
                  </div>
                  
                  <div className="flex-1 pt-1">
                    <h4 className="font-medium text-foreground text-base tracking-tight">
                      {mockStatus.status === 'Pending' || mockStatus.status === 'Flagged' 
                        ? 'Under Review' 
                        : getStatusLabel(mockStatus.status)}
                    </h4>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {mockStatus.status === 'Pending' || mockStatus.status === 'Flagged' 
                        ? 'Your application is currently being evaluated by our team.' : 
                       mockStatus.status === 'Approved' 
                        ? `Your documents are verified and you qualify for scholarship consideration. ${ELIGIBLE_TOOLTIP}` :
                       'Unfortunately, your application was not approved. Please see the reason below.'}
                    </p>
                    
                    {/* Only ever show remarks to the applicant if they are explicitly Rejected */}
                    {mockStatus.remarks && mockStatus.status === 'Rejected' && (
                      <div className="mt-3 p-3.5 bg-destructive/10 dark:bg-destructive/20 rounded-lg border border-destructive/20 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wider text-destructive mb-1">Reason for Rejection</p>
                        <p className="text-sm text-foreground/90 leading-relaxed">{mockStatus.remarks}</p>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Submitted Node */}
                <div className="relative z-10 flex items-start gap-4">
                  <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-background ring-4 ring-background text-foreground/70">
                    <CheckCircle2 size={20} className="text-foreground/70" />
                  </div>
                  <div className="flex-1 pt-1">
                    <h4 className="font-medium text-foreground text-base tracking-tight opacity-70">Application Submitted</h4>
                    <p className="text-sm text-muted-foreground mt-0.5">Received on {mockStatus.dateSubmitted}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {isPrintableStatus(mockStatus.status) && <TrackPrintForm referenceNumber={mockStatus.ref} birthdate={birthdate} />}

                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  className="w-full inline-flex items-center justify-center rounded-sm text-sm font-medium transition-colors border border-border bg-background hover:bg-secondary/50 text-foreground h-11 px-8"
                >
                  Check Another
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 space-y-4">
              <div className="mx-auto w-12 h-12 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-2">
                <AlertCircle size={24} />
              </div>
              <div>
                <h3 className="font-medium text-lg text-foreground">{errorMessage ? 'Please Try Again Later' : 'Record Not Found'}</h3>
                <p role="alert" className="text-sm text-muted-foreground mt-1">
                  {errorMessage ?? <>No application matches reference number <span className="font-mono font-medium text-foreground">{reference.toUpperCase()}</span> and that date of birth. Please check both and try again.</>}
                </p>
              </div>
              <button
                onClick={() => setStatus('idle')}
                className="w-full inline-flex items-center justify-center rounded-sm text-sm font-medium transition-colors border border-border bg-background hover:bg-secondary/50 text-foreground h-11 px-8 mt-4"
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
