import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';

interface ProtectedRouteProps {
  allowedRoles?: string[];
  /** Signed-in users without the role go here instead of being signed out (e.g. staff on an admin-only page). */
  fallbackPath?: string;
}

export const ProtectedRoute = ({ allowedRoles, fallbackPath }: ProtectedRouteProps) => {
  // For now, we check localStorage flags backed by HttpOnly cookie auth on API requests.
  const isAuthenticated = localStorage.getItem('isLoggedIn') === 'true';
  const userRole = localStorage.getItem('userRole')?.toLowerCase() ?? '';
  const isRoleBlocked =
    isAuthenticated &&
    Boolean(allowedRoles) &&
    !allowedRoles!.map((role) => role.toLowerCase()).includes(userRole);

  useEffect(() => {
    if (isRoleBlocked && !fallbackPath) {
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('userRole');
      localStorage.removeItem('userName');
      localStorage.removeItem('user');
    }
  }, [isRoleBlocked, fallbackPath]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (isRoleBlocked) {
    return <Navigate to={fallbackPath ?? '/login'} replace />;
  }

  return <Outlet />;
};
