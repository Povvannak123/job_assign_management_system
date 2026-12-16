import { useEffect, useState } from 'react'
import { getDashboard } from '../../api/dashboardApi'
import StatsCard from '../../components/dashboard/StatsCard'
import StaffPerformanceTable from '../../components/dashboard/StaffPerformanceTable'
import TaskSummaryChart from '../../components/dashboard/TaskSummaryChart'
import TaskStatusBadge from '../../components/tasks/TaskStatusBadge'
import TaskPriorityBadge from '../../components/tasks/TaskPriorityBadge'
import Spinner from '../../components/ui/Spinner'
import { formatDate } from '../../utils/formatDate'

const toYMD = (date) => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const formatLong = (ymd) => new Date(`${ymd}T00:00:00`).toLocaleDateString('en-US', {
  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
})

const AdminDashboard = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [date, setDate] = useState(() => toYMD(new Date()))

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    getDashboard({ date })
      .then((res) => { if (!cancelled) setData(res.data.data) })
      .catch(() => { if (!cancelled) setError('Failed to load dashboard data.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [date])

  const shiftDate = (days) => {
    const next = new Date(`${date}T00:00:00`)
    next.setDate(next.getDate() + days)
    setDate(toYMD(next))
  }

  if (!data && loading) return <Spinner centered />
  if (error && !data) return (
    <div className="flex items-center justify-center min-h-[300px]">
      <div className="bg-red-50 border border-red-100 rounded-2xl px-6 py-5 text-center max-w-sm">
        <svg className="w-8 h-8 text-red-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-red-600 font-medium text-sm">{error}</p>
      </div>
    </div>
  )

  const dateStr = formatLong(data?.date || date)
  const isToday = (data?.date || date) === toYMD(new Date())
  const todayCount = data?.today_tasks?.length ?? 0

  const completionRate = data?.total_tasks > 0
    ? Math.round((data.completed / data.total_tasks) * 100)
    : 0

  return (
    <div className="space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">{dateStr}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => shiftDate(-1)} className="px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">Prev</button>
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-300"
          />
          <button type="button" onClick={() => shiftDate(1)} className="px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">Next</button>
          {!isToday && (
            <button type="button" onClick={() => setDate(toYMD(new Date()))} className="px-3 py-2 text-sm rounded-lg bg-gray-900 text-white hover:bg-gray-800">Today</button>
          )}
        </div>
        <div className="sm:w-64">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs font-medium text-gray-500">Completion</p>
            <p className="text-sm font-semibold text-gray-900 tabular-nums">{completionRate}%</p>
          </div>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-gray-900 rounded-full" style={{ width: `${completionRate}%` }} />
          </div>
          <p className="text-xs text-gray-400 mt-1.5 tabular-nums">
            {(data?.completed ?? 0).toLocaleString()} of {(data?.total_tasks ?? 0).toLocaleString()} due this day
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard
          title="Total Tasks"
          value={(data?.total_tasks ?? 0).toLocaleString()}
          color="blue"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          }
        />
        <StatsCard
          title="Completed"
          value={(data?.completed ?? 0).toLocaleString()}
          color="green"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatsCard
          title="In Progress"
          value={(data?.in_progress ?? 0).toLocaleString()}
          color="yellow"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatsCard
          title="Overdue"
          value={(data?.overdue ?? 0).toLocaleString()}
          color="red"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          }
        />
      </div>

      {/* Performance & Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <StaffPerformanceTable data={data?.staff_summary} />
        </div>
        <div>
          <TaskSummaryChart data={data} />
        </div>
      </div>

      {/* Today's Tasks */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-gray-800">{isToday ? "Today's tasks" : 'Tasks this day'}</h3>
            <p className="text-xs text-gray-400 mt-0.5">Due {dateStr}</p>
          </div>
          {todayCount > 0 && (
            <span className="text-xs font-semibold bg-red-100 text-red-600 px-2.5 py-1 rounded-full">
              {todayCount} task{todayCount !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        {todayCount === 0 ? (
          <div className="px-6 py-12 text-center">
            <svg className="w-10 h-10 mx-auto text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-gray-400 text-sm">No tasks due on this day</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50 max-h-[480px] overflow-y-auto">
            {data?.today_tasks?.map((task) => (
              <div key={task.id} className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-gray-50/50 transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-800 text-sm truncate">{task.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Assigned to: <span className="font-medium text-gray-600">{task.assigned_user?.name || 'Unassigned'}</span>
                    {' '}· Due {formatDate(task.due_date)}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <TaskPriorityBadge priority={task.priority} />
                  <TaskStatusBadge status={task.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard
