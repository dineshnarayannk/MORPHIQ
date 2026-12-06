import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { AppLayout } from '@/components/layout/AppLayout'

const OverviewPage = lazy(() =>
  import('@/pages/OverviewPage').then((module) => ({
    default: module.OverviewPage,
  })),
)
const WorkspacesPage = lazy(() =>
  import('@/pages/WorkspacesPage').then((module) => ({
    default: module.WorkspacesPage,
  })),
)
const AnalyticsPage = lazy(() =>
  import('@/pages/AnalyticsPage').then((module) => ({
    default: module.AnalyticsPage,
  })),
)
const CustomersPage = lazy(() =>
  import('@/pages/CustomersPage').then((module) => ({
    default: module.CustomersPage,
  })),
)
const TransactionsPage = lazy(() =>
  import('@/pages/TransactionsPage').then((module) => ({
    default: module.TransactionsPage,
  })),
)
const EmployeesPage = lazy(() =>
  import('@/pages/EmployeesPage').then((module) => ({
    default: module.EmployeesPage,
  })),
)
const ReportsPage = lazy(() =>
  import('@/pages/ReportsPage').then((module) => ({
    default: module.ReportsPage,
  })),
)
const HistoryPage = lazy(() =>
  import('@/pages/HistoryPage').then((module) => ({
    default: module.HistoryPage,
  })),
)
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((module) => ({
    default: module.SettingsPage,
  })),
)

function App() {
  return (
    <Suspense
      fallback={
        <LoadingSpinner variant="fullscreen" label="Loading MORPHIQ..." />
      }
    >
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/workspaces" element={<WorkspacesPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default App
