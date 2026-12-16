import { useEffect, useMemo, useState } from 'react'
import { getDashboard } from '../../api/dashboardApi'
import StatsCard from '../../components/dashboard/StatsCard'
import StaffPerformanceTable from '../../components/dashboard/StaffPerformanceTable'
import TaskSummaryChart from '../../components/dashboard/TaskSummaryChart'
import TaskStatusBadge from '../../components/tasks/TaskStatusBadge'
import TaskPriorityBadge from '../../components/tasks/TaskPriorityBadge'
import Modal from '../../components/ui/Modal'
import Spinner from '../../components/ui/Spinner'
import { formatDate, formatDateTime } from '../../utils/formatDate'

const toYMD = (date) => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const formatLong = (ymd) => new Date(`${ymd}T00:00:00`).toLocaleDateString('en-US', {
  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
})

const DETAIL_TITLES = {
  all: 'Total tasks',
  in_progress: 'In progress',
  completed: 'Completed',
  overdue: 'Overdue',
}

const DetailField = ({ label, children }) => (
  <div>
    <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{label}</p>
    <div className="text-sm text-gray-800 mt-1">{children}</div>
  </div>
)

const AdminDashboard = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [date, setDate] = useState(() => toYMD(new Date()))
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailQuery, setDetailQuery] = useState('')
  const [detailStatus, setDetailStatus] = useState('all')
  const [openTaskId, setOpenTaskId] = useState(null)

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

  const today = toYMD(new Date())

  useEffect(() => {
    if (date > today) setDate(today)
  }, [date, today])

  const shiftDate = (days) => {
    const next = new Date(`${date}T00:00:00`)
    next.setDate(next.getDate() + days)
    const ymd = toYMD(next)
    if (ymd > today) return
    setDate(ymd)
  }

  const detailTasks = useMemo(() => {
    const tasks = detailStatus === 'overdue'
      ? (data?.overdue_tasks ?? [])
      : (data?.today_tasks ?? [])
    const query = detailQuery.trim().toLowerCase()
    return tasks.filter((task) => {
      if (detailStatus !== 'all' && detailStatus !== 'overdue' && task.status !== detailStatus) return false
      if (!query) return true
      const assignee = task.assigned_user?.name || ''
      return [task.title, task.description, assignee].some((value) =>
        String(value || '').toLowerCase().includes(query)
      )
    })
  }, [data, detailQuery, detailStatus])

  const openDetail = (status) => {
    setDetailQuery('')
    setDetailStatus(status)
    setOpenTaskId(null)
    setDetailOpen(true)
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
  const isToday = (data?.date || date) === today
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
            value={date > today ? today : date}
            max={today}
            onChange={(e) => e.target.value && e.target.value <= today && setDate(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-300"
          />
          <button type="button" onClick={() => shiftDate(1)} disabled={date >= today} className="px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40">Next</button>
          {!isToday && (
            <button type="button" onClick={() => setDate(today)} className="px-3 py-2 text-sm rounded-lg bg-gray-900 text-white hover:bg-gray-800">Today</button>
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
          onClick={() => openDetail('all')}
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
          onClick={() => openDetail('completed')}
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
          onClick={() => openDetail('in_progress')}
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
          onClick={() => openDetail('overdue')}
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

      <Modal
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={`${DETAIL_TITLES[detailStatus] || 'Tasks'} · ${dateStr}`}
        size="xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <svg className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z" />
            </svg>
            <input
              type="search"
              value={detailQuery}
              onChange={(e) => setDetailQuery(e.target.value)}
              placeholder="Search title, description, or staff"
              className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-gray-200 focus:bg-white"
            />
          </div>

          <p className="text-xs text-gray-400">
            {detailTasks.length.toLocaleString()} task{detailTasks.length === 1 ? '' : 's'}
          </p>

          {detailTasks.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-gray-700">No matching tasks</p>
              <p className="text-xs text-gray-400 mt-1">Try a different search.</p>
            </div>
          ) : (
            <div className="border border-gray-100 rounded-xl max-h-[58vh] overflow-y-auto">
              {detailTasks.map((task) => {
                const expanded = openTaskId === task.id
                return (
                  <div key={task.id} className={`border-b border-gray-100 last:border-b-0 ${expanded ? 'bg-gray-50' : 'bg-white'}`}>
                    <button
                      type="button"
                      onClick={() => setOpenTaskId(expanded ? null : task.id)}
                      className="w-full text-left px-4 py-3.5 flex items-center gap-3 hover:bg-gray-50 focus:outline-none"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900 text-sm truncate">{task.title}</p>
                        <p className="text-xs text-gray-500 mt-1 truncate">
                          {task.assigned_user?.name || 'Unassigned'} · Due {formatDate(task.due_date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <TaskPriorityBadge priority={task.priority} />
                        <TaskStatusBadge status={task.status} />
                        <svg className={`w-4 h-4 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </button>
                    {expanded && (
                      <div className="px-4 pb-4">
                        <div className="rounded-xl bg-white border border-gray-100 px-4 py-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="sm:col-span-2">
                            <DetailField label="Description">
                              <p className="whitespace-pre-wrap">{task.description || 'No description'}</p>
                            </DetailField>
                          </div>
                          <DetailField label="Assigned to">{task.assigned_user?.name || 'Unassigned'}</DetailField>
                          <DetailField label="Created by">{task.creator?.name || '—'}</DetailField>
                          <DetailField label="Due date">{formatDate(task.due_date)}</DetailField>
                          <DetailField label="Completed">{task.completed_at ? formatDateTime(task.completed_at) : 'Not completed'}</DetailField>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}

export default AdminDashboard
