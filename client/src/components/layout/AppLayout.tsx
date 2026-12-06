import { lazy, Suspense, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { ToastContainer } from '@/components/common/ToastContainer'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { useWorkspaceStore } from '@/store/workspaceStore'

const WorkflowPanel = lazy(() =>
  import('@/modules/workflow/WorkflowPanel').then((module) => ({
    default: module.WorkflowPanel,
  })),
)

export function AppLayout() {
  const initializePreferences = useWorkspaceStore(
    (state) => state.initializePreferences,
  )

  useEffect(() => {
    void initializePreferences()
  }, [initializePreferences])

  return (
    <div className="flex min-h-screen w-full bg-[#F8FAFC] text-[#111827]">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">
            <Suspense fallback={<LoadingSpinner variant="page" label="Loading page..." />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
      <Suspense fallback={null}>
        <WorkflowPanel />
      </Suspense>
      <ToastContainer />
    </div>
  )
}
