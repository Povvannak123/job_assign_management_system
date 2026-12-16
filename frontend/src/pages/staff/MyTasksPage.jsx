import { useEffect, useState, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getMyTasks, updateMyTaskStatus, completeMyTask } from '../../api/taskApi'
import TaskCommentBox from '../../components/tasks/TaskCommentBox'
import Modal from '../../components/ui/Modal'
import Spinner from '../../components/ui/Spinner'
import { formatDate, isOverdue } from '../../utils/formatDate'
import toast from 'react-hot-toast'

const BACKEND_URL = (import.meta.env.VITE_API_URL || '').replace(/\/api\/v1\/?$/, '')
const resolvePhotoUrl = (url) => {
  if (!url) return null
  const full = url.startsWith('http://') || url.startsWith('https://')
    ? url
    : `${BACKEND_URL}${url.startsWith('/') ? '' : '/'}${url}`
  try {
    const parsed = new URL(full)
    parsed.pathname = parsed.pathname.split('/').map(s => encodeURIComponent(decodeURIComponent(s))).join('/')
    return parsed.toString()
  } catch { return full }
}

const SOP_TABS = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'quarterly', label: 'Quarterly' },
]

const statusOf = (task) => task.status?.value ?? task.status ?? 'not_started'
const categoryOf = (task) => {
  const source = `${task.title || ''} ${task.description || ''}`
  const match = source.match(/\[(Daily|Weekly|Monthly|Quarterly)\]/i)
  return match ? match[1].toLowerCase() : null
}
const displayTitle = (task) => String(task.title || '')
  .replace(/^\[[A-Za-z]+\]\s*/, '')
  .replace(/^\d+\.\s*/, '')
  .trim()
const sortKey = (task) => {
  const match = String(task.title || '').match(/(\d+)\./)
  return match ? Number(match[1]) : 9999
}
const noteOf = (task) => {
  const raw = String(task.description || '').replace(/^\[(Daily|Weekly|Monthly|Quarterly)\]\s*/i, '').trim()
  if (!raw || /sop$/i.test(raw)) return ''
  return raw
}

const STATUS_LABEL = { not_started: 'Not started', in_progress: 'In progress', completed: 'Completed' }

const toYMD = (value) => {
  const d = new Date(value)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const dueOf = (task) => String(task.due_date || '').slice(0, 10)
const formatLong = (ymd) => new Date(`${ymd}T00:00:00`).toLocaleDateString('en-US', {
  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
})

const TaskRow = ({ task, onStatusUpdate, onComplete, updatingId, onSuccess, highlighted }) => {
  const status = statusOf(task)
  const overdue = isOverdue(task.due_date, task.status)
  const isUpdating = updatingId === task.id
  const priority = task.priority?.value ?? task.priority
  const note = noteOf(task)
  const latest = task.comments?.[task.comments.length - 1]

  return (
    <div id={`task-${task.id}`} className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 ${highlighted ? 'bg-gray-50 ring-2 ring-inset ring-gray-900' : ''}`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <p className="font-medium text-gray-900 text-sm truncate">{displayTitle(task)}</p>
          {priority === 'high' && (
            <span className="shrink-0 text-[10px] font-medium uppercase tracking-wide text-red-600">High</span>
          )}
        </div>
        <p className={`text-xs mt-0.5 ${overdue ? 'text-red-600' : 'text-gray-400'}`}>
          {STATUS_LABEL[status] || status}
          {task.due_date ? ` · ${formatDate(task.due_date)}` : ''}
          {overdue ? ' · Overdue' : ''}
        </p>
        {note && <p className="text-xs text-gray-500 mt-1 line-clamp-1">{note}</p>}
        {latest && (
          <p className="text-xs text-gray-500 mt-1 line-clamp-1">
            <span className="text-gray-400">{latest.user?.name}: </span>
            {latest.comment}
            {latest.photo_proof && (
              <a href={resolvePhotoUrl(latest.photo_proof)} target="_blank" rel="noreferrer" className="ml-1 text-gray-700 underline">Photo</a>
            )}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {status === 'not_started' && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => onStatusUpdate(task.id, 'in_progress')}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {isUpdating ? 'Starting…' : 'Start'}
          </button>
        )}
        {status !== 'completed' && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => onComplete(task)}
            className="px-2.5 py-1.5 text-xs rounded-lg bg-gray-900 text-white hover:bg-gray-800 disabled:opacity-50"
          >
            Complete
          </button>
        )}
        {status === 'completed' && (
          <span className="text-xs font-medium text-green-700">Done</span>
        )}
        <TaskCommentBox taskId={task.id} onSuccess={onSuccess} compact />
      </div>
    </div>
  )
}

const Empty = ({ message }) => (
  <p className="px-4 py-10 text-center text-sm text-gray-400">{message}</p>
)

const MyTasksPage = () => {
  const [searchParams] = useSearchParams()
  const focusId = Number(searchParams.get('task')) || null
  const focusDate = searchParams.get('date')
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusTab, setStatusTab] = useState('')
  const [sopTab, setSopTab] = useState('daily')
  const [date, setDate] = useState(() => toYMD(new Date()))
  const [showOverdue, setShowOverdue] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)
  const [completeTarget, setCompleteTarget] = useState(null)
  const [proofComment, setProofComment] = useState('')
  const [proofPhoto, setProofPhoto] = useState(null)
  const [proofPreview, setProofPreview] = useState(null)
  const [proofError, setProofError] = useState('')
  const [completing, setCompleting] = useState(false)

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getMyTasks()
      setTasks(res.data.data || [])
    } catch {
      toast.error('Failed to load tasks.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  useEffect(() => {
    if (!focusDate) return
    setDate(focusDate)
    setShowOverdue(false)
    setStatusTab('')
  }, [focusDate])

  useEffect(() => {
    if (!focusId || loading) return
    const task = tasks.find((item) => item.id === focusId)
    if (!task) return
    const category = categoryOf(task)
    if (category) setSopTab(category)
    if (!focusDate) setDate(dueOf(task))
    const timer = setTimeout(() => {
      document.getElementById(`task-${focusId}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }, 80)
    return () => clearTimeout(timer)
  }, [focusId, focusDate, loading, tasks])

  const handleStatusUpdate = async (taskId, status) => {
    setUpdatingId(taskId)
    try {
      await updateMyTaskStatus(taskId, status)
      toast.success('Task started.')
      fetchTasks()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update.')
    } finally {
      setUpdatingId(null)
    }
  }

  const openComplete = (task) => {
    setCompleteTarget(task)
    setProofComment('')
    setProofPhoto(null)
    setProofPreview(null)
    setProofError('')
  }

  const handleProofFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setProofError('Photo must be smaller than 5MB.')
      return
    }
    setProofPhoto(file)
    setProofPreview(URL.createObjectURL(file))
    setProofError('')
  }

  const handleComplete = async (e) => {
    e.preventDefault()
    if (!proofComment.trim() && !proofPhoto) {
      setProofError('Add a comment or a photo.')
      return
    }
    setCompleting(true)
    setProofError('')
    try {
      const form = new FormData()
      if (proofComment.trim()) form.append('comment', proofComment.trim())
      if (proofPhoto) form.append('photo_proof', proofPhoto)
      await completeMyTask(completeTarget.id, form)
      toast.success('Task completed. The admin has been notified.')
      setCompleteTarget(null)
      fetchTasks()
    } catch (err) {
      setProofError(err.response?.data?.message || 'Failed to complete the task.')
    } finally {
      setCompleting(false)
    }
  }

  const sharedProps = { onStatusUpdate: handleStatusUpdate, onComplete: openComplete, updatingId, onSuccess: fetchTasks }
  const today = toYMD(new Date())
  const overdueTasks = tasks.filter((task) => {
    const due = dueOf(task)
    return due && due < today && statusOf(task) !== 'completed'
  })
  const scoped = showOverdue ? overdueTasks : tasks.filter((task) => dueOf(task) === date)
  const visible = statusTab ? scoped.filter((task) => statusOf(task) === statusTab) : scoped
  const assignedTasks = visible
    .filter((task) => !categoryOf(task))
    .sort((a, b) => displayTitle(a).localeCompare(displayTitle(b)))
  const sopTasks = visible.filter((task) => categoryOf(task))
  const sopFiltered = sopTasks
    .filter((task) => categoryOf(task) === sopTab)
    .sort((a, b) => (
      showOverdue
        ? dueOf(a).localeCompare(dueOf(b)) || sortKey(a) - sortKey(b)
        : sortKey(a) - sortKey(b) || displayTitle(a).localeCompare(displayTitle(b))
    ))

  const done = scoped.filter((task) => statusOf(task) === 'completed').length
  const rate = scoped.length ? Math.round((done / scoped.length) * 100) : 0
  const counts = {
    '': scoped.length,
    not_started: scoped.filter((task) => statusOf(task) === 'not_started').length,
    in_progress: scoped.filter((task) => statusOf(task) === 'in_progress').length,
    completed: done,
  }
  const shiftDate = (days) => {
    const next = new Date(`${date}T00:00:00`)
    next.setDate(next.getDate() + days)
    setDate(toYMD(next))
    setShowOverdue(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">My Tasks</h1>
          <p className="text-sm text-gray-500 mt-1">
            {showOverdue ? 'Still open from earlier days' : formatLong(date)}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" onClick={() => shiftDate(-1)} className="px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">Prev</button>
          <input
            type="date"
            value={date}
            onChange={(e) => { if (e.target.value) { setDate(e.target.value); setShowOverdue(false) } }}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-300"
          />
          <button type="button" onClick={() => shiftDate(1)} className="px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">Next</button>
          {date !== today && !showOverdue && (
            <button type="button" onClick={() => { setDate(today); setShowOverdue(false) }} className="px-3 py-2 text-sm rounded-lg bg-gray-900 text-white hover:bg-gray-800">Today</button>
          )}
          {overdueTasks.length > 0 && (
            <button
              type="button"
              onClick={() => setShowOverdue((open) => !open)}
              className={`px-3 py-2 text-sm rounded-lg border ${showOverdue ? 'bg-red-50 border-red-200 text-red-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              Overdue {overdueTasks.length}
            </button>
          )}
        </div>
        <div className="lg:w-64">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs font-medium text-gray-500">Completion</p>
            <p className="text-sm font-semibold text-gray-900 tabular-nums">{rate}%</p>
          </div>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-gray-900 rounded-full" style={{ width: `${rate}%` }} />
          </div>
          <p className="text-xs text-gray-400 mt-1.5 tabular-nums">
            {done} of {scoped.length} {showOverdue ? 'overdue' : 'due this day'}
          </p>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto">
        {[
          { label: 'All', value: '' },
          { label: 'Not started', value: 'not_started' },
          { label: 'In progress', value: 'in_progress' },
          { label: 'Completed', value: 'completed' },
        ].map((tab) => (
          <button
            key={tab.label}
            type="button"
            onClick={() => setStatusTab(tab.value)}
            className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap ${
              statusTab === tab.value ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {tab.label}
            <span className={`ml-1.5 tabular-nums ${statusTab === tab.value ? 'text-white/70' : 'text-gray-400'}`}>{counts[tab.value]}</span>
          </button>
        ))}
      </div>

      {loading ? <Spinner centered /> : (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5 items-start">
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-4 pt-3 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">Routine</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Daily, weekly, monthly, and quarterly work</p>
                </div>
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full tabular-nums">{sopFiltered.length}</span>
              </div>
              <div className="flex gap-4 mt-3 overflow-x-auto">
                {SOP_TABS.map((tab) => {
                  const count = sopTasks.filter((task) => categoryOf(task) === tab.key).length
                  const active = sopTab === tab.key
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setSopTab(tab.key)}
                      className={`pb-2.5 text-sm whitespace-nowrap border-b-2 ${
                        active ? 'border-gray-900 text-gray-900 font-medium' : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      {tab.label}
                      <span className="ml-1.5 text-xs text-gray-400 tabular-nums">{count}</span>
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="divide-y divide-gray-50 max-h-[70vh] overflow-y-auto">
              {sopFiltered.length === 0
                ? <Empty message={`No ${sopTab} tasks`} />
                : sopFiltered.map((task) => <TaskRow key={task.id} task={task} highlighted={task.id === focusId} {...sharedProps} />)}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">Assigned</h2>
                <p className="text-xs text-gray-400 mt-0.5">Given to you directly</p>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full tabular-nums">{assignedTasks.length}</span>
            </div>
            <div className="divide-y divide-gray-50 max-h-[70vh] overflow-y-auto">
              {assignedTasks.length === 0
                ? <Empty message="No assigned tasks" />
                : assignedTasks.map((task) => <TaskRow key={task.id} task={task} highlighted={task.id === focusId} {...sharedProps} />)}
            </div>
          </section>
        </div>
      )}

      <Modal
        isOpen={!!completeTarget}
        onClose={() => !completing && setCompleteTarget(null)}
        title="Complete task"
        size="md"
      >
        <form onSubmit={handleComplete} className="space-y-4">
          <p className="text-sm text-gray-800">{completeTarget ? displayTitle(completeTarget) : ''}</p>
          <p className="text-xs text-gray-400">Add a comment or a photo. The admin is notified with what you send.</p>
          {proofError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{proofError}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Comment</label>
            <textarea
              value={proofComment}
              onChange={(e) => setProofComment(e.target.value)}
              rows={3}
              placeholder="What did you finish?"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-300 resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Photo</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/jpg"
              capture="environment"
              onChange={handleProofFile}
              className="w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-gray-100 file:text-gray-700"
            />
            {proofPreview && (
              <img src={proofPreview} alt="Proof preview" className="mt-3 w-full max-h-48 object-contain rounded-lg border border-gray-200 bg-gray-50" />
            )}
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={completing}
              onClick={() => setCompleteTarget(null)}
              className="px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={completing}
              className="px-3 py-2 text-sm rounded-lg bg-gray-900 text-white hover:bg-gray-800 disabled:opacity-60"
            >
              {completing ? 'Sending…' : 'Complete and notify'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default MyTasksPage
