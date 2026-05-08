import { Outlet } from 'react-router-dom'
import { useState } from 'react'
import { AdminHeader } from '../components/AdminHeader'
import { AdminSidebar } from '../components/AdminSidebar'

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="admin-shell">
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="admin-main">
        <AdminHeader onToggleSidebar={() => setSidebarOpen((value) => !value)} />
        <main className="admin-page-wrap">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
