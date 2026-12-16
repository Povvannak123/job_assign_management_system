import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import NotificationBell from '../ui/NotificationBell'

const AdminLayout = () => {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar role="admin" />
      <div className="flex-1 min-w-0 ml-56 min-h-screen flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-gray-100 px-6 py-2.5 flex items-center justify-end">
          <NotificationBell />
        </header>
        <main className="flex-1 p-6 relative">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
