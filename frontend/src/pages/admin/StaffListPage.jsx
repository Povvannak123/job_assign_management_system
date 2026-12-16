import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { getUsers, deleteUser } from '../../api/userApi'
import { useAuth } from '../../context/AuthContext'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import Badge from '../../components/ui/Badge'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import toast from 'react-hot-toast'

const StaffListPage = () => {
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const filteredUsers = users.filter((u) =>
    u.name?.toLowerCase().includes(searchQuery.toLowerCase())
  )
  const adminCount = users.filter((u) => u.role === 'admin').length

  const deleteBlockedReason = (user) => {
    if (currentUser?.id === user.id) return 'You cannot delete your own account.'
    if (user.role === 'admin' && adminCount <= 1) return 'Cannot delete the last admin account.'
    return ''
  }

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getUsers()
      setUsers(res.data.data)
    } catch {
      toast.error('Failed to load staff.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const exportExcel = () => {
    const rows = filteredUsers.map((user) => ({
      'Staff ID': user.staff_id ? String(user.staff_id).padStart(5, '0') : '',
      Name: user.name || '',
      Phone: user.phone_number || '',
      Position: user.position || '',
      'Location / Row': user.location_row || '',
      'Day Off': user.day_off || '',
      Store: user.store_name || '',
      Shift: user.shift || '',
      Status: user.is_active ? 'Active' : 'Absent',
    }))
    const sheet = XLSX.utils.json_to_sheet(rows)
    sheet['!cols'] = [
      { wch: 12 }, { wch: 24 }, { wch: 16 }, { wch: 28 },
      { wch: 16 }, { wch: 14 }, { wch: 20 }, { wch: 20 }, { wch: 12 },
    ]
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, sheet, 'Staff')
    XLSX.writeFile(workbook, 'staff.xlsx')
  }

  const handleDelete = async () => {
    const removed = deleteTarget
    setDeleteLoading(true)
    try {
      await deleteUser(removed.id)
      setUsers((prev) => prev.filter((u) => u.id !== removed.id))
      toast.success(`${removed.name} has been removed.`)
      setDeleteTarget(null)
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete staff member.')
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Staff Management</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {searchQuery ? `${filteredUsers.length} result${filteredUsers.length !== 1 ? 's' : ''} found` : `${users.length} staff members`}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Search */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 0 5 11a6 6 0 0 0 12 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search by name…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-56 bg-white shadow-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          <Button variant="success" onClick={exportExcel} disabled={loading || filteredUsers.length === 0}>
            Export Excel
          </Button>
          <Button onClick={() => navigate('/admin/staff/create')}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Staff
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <Spinner centered />
        ) : filteredUsers.length === 0 ? (
          <div className="px-5 py-16 text-center text-gray-400">
            {searchQuery ? `No staff found matching "${searchQuery}"` : 'No staff accounts found'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left border-b border-gray-100">
                  <th className="px-4 py-3 font-medium text-gray-500 whitespace-nowrap">Staff ID</th>
                  <th className="px-4 py-3 font-medium text-gray-500 whitespace-nowrap">Name</th>
                  <th className="px-4 py-3 font-medium text-gray-500 whitespace-nowrap">Phone</th>
                  <th className="px-4 py-3 font-medium text-gray-500 whitespace-nowrap">Position</th>
                  <th className="px-4 py-3 font-medium text-gray-500 whitespace-nowrap">Location / Row</th>
                  <th className="px-4 py-3 font-medium text-gray-500 whitespace-nowrap">Day Off</th>
                  <th className="px-4 py-3 font-medium text-gray-500 whitespace-nowrap">Store</th>
                  <th className="px-4 py-3 font-medium text-gray-500 whitespace-nowrap">Shift</th>
                  <th className="px-4 py-3 font-medium text-gray-500 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 font-medium text-gray-500 whitespace-nowrap text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500 whitespace-nowrap">
                      {user.staff_id
                        ? String(user.staff_id).padStart(5, '0')
                        : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        {user.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt={user.name}
                            className="w-8 h-8 rounded-full object-cover flex-shrink-0 border border-gray-100"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 text-gray-400 text-xs font-semibold border border-gray-100">
                            {user.name?.charAt(0)?.toUpperCase() ?? '?'}
                          </div>
                        )}
                        <span>{user.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {user.phone_number || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {user.position || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {user.location_row || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {user.day_off || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {user.store_name || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {user.shift ? (
                        <Badge variant={user.shift === 'Morning/Afternoon' ? 'yellow' : 'blue'}>
                          {user.shift}
                        </Badge>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge variant={user.is_active ? 'green' : 'red'}>
                        {user.is_active ? 'Active' : 'Absent'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/admin/staff/${user.id}/edit`)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(user)}
                          disabled={!!deleteBlockedReason(user)}
                          title={deleteBlockedReason(user) || undefined}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-red-50"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Staff Member"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This will permanently remove their account and cannot be undone.`}
        loading={deleteLoading}
      />
    </div>
  )
}

export default StaffListPage
