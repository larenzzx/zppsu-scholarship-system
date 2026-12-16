import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import LandingPage from './features/landing/LandingPage';
import ApplicationWizard from './features/application/ApplicationWizard';
import LoginPage from './features/auth/LoginPage';
import AdminLayout from './features/admin/layouts/AdminLayout';
import DashboardPage from './features/admin/pages/DashboardPage';
import ApplicationsPage from './features/admin/pages/ApplicationsPage';
import ApplicationReviewPage from './features/admin/pages/ApplicationReviewPage';
import DecisionSupportPage from './features/admin/pages/DecisionSupportPage';
import GeneratedListsPage from './features/admin/pages/GeneratedListsPage';
import GeneratedListDetailPage from './features/admin/pages/GeneratedListDetailPage';
import AuditLogsPage from './features/admin/pages/AuditLogsPage';
import StaffManagementPage from './features/admin/pages/StaffManagementPage';
import { PriorityGroupDetailsPage } from "./features/shared/pages/PriorityGroupDetailsPage";

import { ProtectedRoute } from './components/ProtectedRoute';

function App() {
  return (
    <TooltipProvider>
      <Router>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/apply" element={<ApplicationWizard />} />
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute allowedRoles={['admin', 'staff']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />
            <Route path="applications" element={<ApplicationsPage />} />
            {/* Admin only; staff (office assistants) are sent back to the Overview */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} fallbackPath="/admin" />}>
              <Route path="decision-support" element={<DecisionSupportPage />} />
              <Route path="generated-lists" element={<GeneratedListsPage />} />
              <Route path="generated-lists/:id" element={<GeneratedListDetailPage />} />
              <Route path="reports" element={<Navigate to="/admin/decision-support" replace />} />
              <Route path="audit-logs" element={<AuditLogsPage />} />
              <Route path="staff-management" element={<StaffManagementPage />} />
            </Route>
          </Route>
          <Route path="/admin/applications/:id" element={<ApplicationReviewPage />} />
          <Route path="/admin/priority-groups/:id" element={<PriorityGroupDetailsPage />} />
          </Route>
        </Routes>
      </Router>
      <Toaster position="top-right" />
    </TooltipProvider>
  );
}

export default App;
