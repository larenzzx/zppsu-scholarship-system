export const MIN_PASSWORD_LENGTH = 8;

/** Why a signed-in user's new password is refused, or null when it is acceptable. */
export const newPasswordError = (currentPassword: unknown, newPassword: unknown): string | null => {
  if (typeof currentPassword !== 'string' || !currentPassword) return 'Current password is required';
  if (typeof newPassword !== 'string' || newPassword.trim().length < MIN_PASSWORD_LENGTH) {
    return `New password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (newPassword === currentPassword) return 'New password must be different from the current password';
  return null;
};
