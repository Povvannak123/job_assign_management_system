import { Fragment, useState, useEffect } from 'react'
import * as XLSX from 'xlsx'
import { getReport } from '../../api/dashboardApi'
import Avatar from '../../components/ui/Avatar'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import toast from 'react-hot-toast'

const RESULT_STYLE = {
  'On time': 'text-green-700 bg-green-50',
  Late: 'text-red-700 bg-red-50',
  Overdue: 'text-red-700 bg-red-50',
  'In progress': 'text-blue-700 bg-blue-50',
  'Not started': 'text-gray-600 bg-gray-100',
}

const TaskResults = ({ staff }) => {
  if (!staff) return null
  const tasks = staff.tasks || []

  return (
    <div className="px-5 py-4 bg-gray-50/70">
      {tasks.length === 0 ? (
        <p className="text-sm text-gray-400 py-2">No tasks in this period.</p>
      ) : (
        <div className="max-h-80 overflow-auto border border-gray-100 rounded-lg">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-gray-50">
              <tr className="text-left text-xs text-gray-500">
                <th className="px-3 py-2 font-medium">Task</th>
                <th className="px-3 py-2 font-medium">Due date</th>
                <th className="px-3 py-2 font-medium">Completed</th>
                <th className="px-3 py-2 font-medium">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {tasks.map((task) => (
                <tr key={task.id}>
                  <td className="px-3 py-2 text-gray-800">{task.title}</td>
                  <td className="px-3 py-2 text-gray-500 whitespace-nowrap">{task.due_date || '—'}</td>
                  <td className="px-3 py-2 text-gray-500 whitespace-nowrap">{task.completed_at || '—'}</td>
                  <td className="px-3 py-2">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${RESULT_STYLE[task.result] || 'text-gray-600 bg-gray-100'}`}>
                      {task.result}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const ReportPage = () => {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [openId, setOpenId] = useState(null)

  const fetchReport = async (from = dateFrom, to = dateTo) => {
    setLoading(true)
    try {
      const params = {}
      if (from) params.date_from = from
      if (to) params.date_to = to
      const res = await getReport(params)
      setData(res.data.data || [])
      setOpenId(null)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load report.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchReport() }, [])

  const exportExcel = () => {
    const summary = data.map((row) => ({
      Staff: row.name,
      Position: row.position || '',
      Assigned: row.assigned,
      'Not started': row.not_started,
      'In progress': row.in_progress,
      Completed: row.completed,
      'On time': row.on_time,
      Late: row.late,
      Overdue: row.overdue,
      'Completion rate': `${row.rate}%`,
    }))
    const taskRows = data.flatMap((row) => (row.tasks || []).map((task) => ({
      Staff: row.name,
      Position: row.position || '',
      Task: task.title,
      Status: task.status,
      Priority: task.priority,
      'Due date': task.due_date || '',
      'Completed at': task.completed_at || '',
      Result: task.result,
    })))

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(summary), 'By staff')
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(taskRows.length ? taskRows : [{ Staff: '', Task: '', Result: '' }]),
      'Task results',
    )

    const from = dateFrom || 'all'
    const to = dateTo || 'all'
    XLSX.writeFile(workbook, `staff-task-report_${from}_to_${to}.xlsx`)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Performance Report</h1>
          <p className="text-gray-500 text-sm mt-0.5">Task results for each staff member</p>
        </div>
        <Button variant="success" onClick={exportExcel} disabled={loading || data.length === 0}>
          Export Excel
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">From Date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <Button onClick={() => fetchReport()} disabled={loading}>
            {loading ? 'Loading...' : 'Apply Filter'}
          </Button>
          {(dateFrom || dateTo) && (
            <Button
              variant="secondary"
              onClick={() => { setDateFrom(''); setDateTo(''); fetchReport('', '') }}
            >
              Clear
            </Button>
          )}
        </div>
        <p className="text-xs text-gray-400 mt-3">Dates filter tasks by due date. Open a staff member to see each task result.</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <Spinner centered />
        ) : data.length === 0 ? (
          <div className="px-5 py-16 text-center text-gray-400">No data available</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-5 py-3 font-medium text-gray-500">Staff Member</th>
                  <th className="px-4 py-3 font-medium text-gray-500 text-center">Assigned</th>
                  <th className="px-4 py-3 font-medium text-gray-500 text-center">Not started</th>
                  <th className="px-4 py-3 font-medium text-gray-500 text-center">In progress</th>
                  <th className="px-4 py-3 font-medium text-gray-500 text-center">Completed</th>
                  <th className="px-4 py-3 font-medium text-gray-500 text-center">On Time</th>
                  <th className="px-4 py-3 font-medium text-gray-500 text-center">Late</th>
                  <th className="px-4 py-3 font-medium text-gray-500 text-center">Overdue</th>
                  <th className="px-4 py-3 font-medium text-gray-500 text-center">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data.map((row) => {
                  const isGood = row.rate >= 70
                  const isMid = row.rate >= 40 && row.rate < 70
                  const open = openId === row.id

                  return (
                    <Fragment key={row.id}>
                      <tr
                        className={`transition-colors cursor-pointer ${isGood ? 'bg-green-50/30 hover:bg-green-50/50' : isMid ? 'bg-yellow-50/30 hover:bg-yellow-50/50' : 'bg-red-50/30 hover:bg-red-50/50'}`}
                        onClick={() => setOpenId(open ? null : row.id)}
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <svg className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform ${open ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                            <Avatar name={row.name} size="sm" />
                            <div>
                              <p className="font-medium text-gray-800">{row.name}</p>
                              {row.position && <p className="text-xs text-gray-400">{row.position}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center text-gray-600">{row.assigned}</td>
                        <td className="px-4 py-3 text-center text-gray-500">{row.not_started}</td>
                        <td className="px-4 py-3 text-center text-blue-600">{row.in_progress}</td>
                        <td className="px-4 py-3 text-center text-green-600 font-medium">{row.completed}</td>
                        <td className="px-4 py-3 text-center text-green-700">{row.on_time}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={row.late > 0 ? 'text-red-600 font-semibold' : 'text-gray-400'}>{row.late}</span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={row.overdue > 0 ? 'text-red-600 font-semibold' : 'text-gray-400'}>{row.overdue}</span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${isGood ? 'bg-green-500' : isMid ? 'bg-yellow-400' : 'bg-red-500'}`}
                                style={{ width: `${row.rate}%` }}
                              />
                            </div>
                            <span className={`text-xs font-bold ${isGood ? 'text-green-600' : isMid ? 'text-yellow-600' : 'text-red-600'}`}>
                              {row.rate}%
                            </span>
                          </div>
                        </td>
                      </tr>
                      {open && (
                        <tr>
                          <td colSpan={9} className="p-0 border-b border-gray-100">
                            <TaskResults staff={row} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400 text-center">
        On time means completed on or before the due date. Late means completed after it. Overdue means still open after the due date. Rate = (Completed ÷ Assigned) × 100.
      </p>
    </div>
  )
}

export default ReportPage
