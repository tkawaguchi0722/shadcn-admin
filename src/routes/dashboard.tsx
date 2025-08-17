import { createFileRoute } from '@tanstack/react-router'
import { Main } from '@/components/layout/main'
import Dashboard from '@/features/dashboard'

function PublicDashboard() {
  return (
    <div className="min-h-screen bg-background">
      <Main>
        <Dashboard hideSendButton={true} publicMode={true} />
      </Main>
    </div>
  )
}

export const Route = createFileRoute('/dashboard')({
  component: PublicDashboard,
})