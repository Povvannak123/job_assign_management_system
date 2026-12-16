import Avatar from '../ui/Avatar'

const getRateColor = (rate) => {
  if (rate >= 70) return { bar: 'bg-green-500', text: 'text-green-700' }
  if (rate >= 40) return { bar: 'bg-amber-400', text: 'text-amber-700' }
  return { bar: 'bg-red-500', text: 'text-red-600' }
}

const StaffPerformanceTable = ({ data = [] }) => {
  const rows = [...data]
    .filter((staff) => staff.total > 0)
    .sort((a, b) => b.overdue - a.overdue || b.total - a.total || a.name.localeCompare(b.name))

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-800">Staff Performance</h3>
          <p className="text-xs text-gray-400 mt-0.5">Tasks due on the selected day</p>
        </div>
        <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
          {rows.length} staff
        </span>
      </div>

      <div className="overflow-auto max-h-[520px]">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="bg-gray-50 border-b border-gray-100 text-left">
              <th className="px-6 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Staff</th>
              <th className="px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider text-center">Total</th>
              <th className="px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider text-center">Done</th>
              <th className="px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider text-center">Active</th>
              <th className="px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider text-center">Overdue</th>
              <th className="px-6 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider text-center">Performance</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-2 text-gray-400">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-sm">No staff data available</span>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((staff) => {
                const rateStyle = getRateColor(staff.performance_rate)
                return (
                  <tr key={staff.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={staff.name} size="sm" />
                        <p className="font-medium text-gray-800 leading-tight">{staff.name}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center tabular-nums font-medium text-gray-700">{staff.total}</td>
                    <td className="px-4 py-3.5 text-center tabular-nums text-green-700">{staff.completed}</td>
                    <td className="px-4 py-3.5 text-center tabular-nums text-blue-700">{staff.in_progress}</td>
                    <td className={`px-4 py-3.5 text-center tabular-nums font-semibold ${staff.overdue > 0 ? 'text-red-600' : 'text-gray-300'}`}>
                      {staff.overdue}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center justify-end gap-3">
                        <div className="w-20 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${rateStyle.bar}`}
                            style={{ width: `${staff.performance_rate}%` }}
                          />
                        </div>
                        <span className={`w-9 text-right text-xs font-semibold tabular-nums ${rateStyle.text}`}>
                          {staff.performance_rate}%
                        </span>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default StaffPerformanceTable
