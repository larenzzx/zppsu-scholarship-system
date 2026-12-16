import { toast } from "sonner";
import { useState } from 'react';
import { Button, buttonVariants } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CheckCircle, XCircle, Flag, Undo } from "lucide-react";

interface ApplicationReviewActionsProps {
  currentStatus: string;
  onStatusChange: (status: string, remarks?: string) => void;
  isActionDisabled?: boolean;
}

export function ApplicationReviewActions({ currentStatus, onStatusChange, isActionDisabled }: ApplicationReviewActionsProps) {
  const [remarks, setRemarks] = useState('');
  
  const handleDisabledApproveClick = () => {
    toast.error("Action not allowed", {
      description: "Please verify all submitted documents before approving the application."
    });
  };

  const isPending = currentStatus === 'Pending';

  return (
    <div className="flex flex-wrap gap-3">
      {/* Approve Action */}
      {isPending && (
        isActionDisabled ? (
          <Button 
            variant="default" 
            size="sm" 
            className="gap-1.5 opacity-50 cursor-not-allowed"
            onClick={handleDisabledApproveClick}
          >
            <CheckCircle className="w-4 h-4" />
            Approve
          </Button>
        ) : (
          <AlertDialog>
            <AlertDialogTrigger 
              className={buttonVariants({ variant: "default", size: "sm", className: "gap-1.5" })}
            >
              <CheckCircle className="w-4 h-4" />
              Approve
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Approve Application?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will mark the application as Eligible (verified and qualified, not yet a scholar). Scholarships are awarded separately per program. Ensure all documents and information have been verified.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={() => onStatusChange('Approved')}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  Confirm Approval
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )
      )}

      {/* Reject Action */}
      {isPending && (
        <AlertDialog>
          <AlertDialogTrigger 
            className={buttonVariants({ variant: "destructive", className: "gap-2" })}
          >
            <XCircle className="w-4 h-4" />
            Reject
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reject Application?</AlertDialogTitle>
              <AlertDialogDescription>
                Please provide a reason for rejecting this application. The applicant sees it when checking their status and is emailed this reason.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-4">
              <Label htmlFor="reject-reason">Rejection Reason</Label>
              <div className="relative">
                <Textarea 
                  id="reject-reason" 
                  placeholder="e.g. Incomplete grades document" 
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  maxLength={250}
                  className="mt-2 min-h-[100px] max-h-[200px] pb-6"
                />
                <span className="absolute bottom-2 right-2 text-xs text-muted-foreground">
                  {remarks.length}/250
                </span>
              </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setRemarks('')}>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={() => {
                  onStatusChange('Rejected', remarks);
                  setRemarks('');
                }}
                disabled={!remarks.trim()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Confirm Rejection
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Flag Action */}
      {isPending && (
        <AlertDialog>
          <AlertDialogTrigger 
            className={buttonVariants({ variant: "outline", className: "gap-2 text-destructive hover:bg-destructive/10 border-destructive/30" })}
          >
            <Flag className="w-4 h-4" />
            Flag for Review
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Flag Application</AlertDialogTitle>
              <AlertDialogDescription>
                Flagging an application means it needs further review or has discrepancies. Please note the issue.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-4">
              <Label htmlFor="flag-reason">Issue Description</Label>
              <div className="relative">
                <Textarea 
                  id="flag-reason" 
                  placeholder="e.g. Discrepancy in declared income" 
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  maxLength={250}
                  className="mt-2 min-h-[100px] max-h-[200px] pb-6"
                />
                <span className="absolute bottom-2 right-2 text-xs text-muted-foreground">
                  {remarks.length}/250
                </span>
              </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setRemarks('')}>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={() => {
                  onStatusChange('Flagged', remarks);
                  setRemarks('');
                }}
                disabled={!remarks.trim()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Flag Application
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Revert Action */}
      {!isPending && (
        <AlertDialog>
          <AlertDialogTrigger 
            className={buttonVariants({ variant: "outline", className: "gap-2" })}
          >
            <Undo className="w-4 h-4" />
            Revert to Pending
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Revert Application to Pending?</AlertDialogTitle>
              <AlertDialogDescription>
                This will move the application back to "Pending Review". Please provide a reason for reverting this application.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-4">
              <Label htmlFor="revert-reason">Reason for Reverting</Label>
              <div className="relative">
                <Textarea 
                  id="revert-reason" 
                  placeholder="e.g. Mistakenly approved, missing documents found" 
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  maxLength={250}
                  className="mt-2 min-h-[100px] max-h-[200px] pb-6"
                />
                <span className="absolute bottom-2 right-2 text-xs text-muted-foreground">
                  {remarks.length}/250
                </span>
              </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setRemarks('')}>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={() => {
                  onStatusChange('Pending', remarks);
                  setRemarks('');
                }}
                disabled={!remarks.trim()}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Confirm Revert
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
