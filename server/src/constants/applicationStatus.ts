// The only status values an Application may hold. "Approved" is shown in the UI as "Eligible"
// (verified and qualified, not yet a scholar); awarding happens per scholarship list.
export const APPLICATION_STATUSES = ['Pending', 'Flagged', 'Approved', 'Rejected'] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const isApplicationStatus = (value: unknown): value is ApplicationStatus =>
  typeof value === 'string' && (APPLICATION_STATUSES as ReadonlyArray<string>).includes(value);
