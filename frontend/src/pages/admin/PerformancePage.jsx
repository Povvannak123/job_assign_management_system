import { useState, useEffect, useCallback, useRef } from 'react'
import * as XLSX from 'xlsx'
import toast from 'react-hot-toast'
import Avatar from '../../components/ui/Avatar'
import { getPerformance } from '../../api/dashboardApi'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

const rateText = (rate) => (rate >= 80 ? 'text-green-700' : rate >= 60 ? 'text-amber-700' : 'text-red-600')

const sum = (rows, key) => rows.reduce((total, row) => total + (row[key] || 0), 0)

const toYMD = (date) => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const fieldCls = 'px-3 py-2 text-sm border border-gray-200 rounded-lg text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-gray-300'

const parseYMD = (ymd) => {
  const [y, m, d] = String(ymd || '').split('-').map(Number)
  return new Date(y || 2026, (m || 1) - 1, d || 1)
}

const PeriodControls = ({ range, date, year, month, onRange, onDate, onMonth, onYear }) => {
  const [open, setOpen] = useState(null)
  const rootRef = useRef(null)
  const selected = parseYMD(date)
  const now = new Date()
  const years = []
  for (let y = now.getFullYear() + 1; y >= now.getFullYear() - 6; y--) years.push(y)

  useEffect(() => {
    const close = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(null)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(null)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const show = (id) => {
    onRange(id)
    setOpen(id)
  }

  const label = range === 'day'
    ? selected.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : range === 'month'
      ? `${MONTHS[month - 1]} ${year}`
      : String(year)

  return (
    <div ref={rootRef} className="relative flex items-center gap-2 flex-wrap">
      <div className="flex bg-gray-100 rounded-lg p-1">
        {[
          { id: 'day', label: 'Day' },
          { id: 'month', label: 'Month' },
          { id: 'year', label: 'Year' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => show(item.id)}
            className={`px-3 py-1.5 text-sm rounded-md ${range === item.id ? 'bg-white text-gray-900 shadow-sm font-medium' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setOpen(open === range ? null : range)}
        className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-gray-200 rounded-lg text-gray-700 bg-white hover:bg-gray-50"
      >
        {label}
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </button>

      {open === 'day' && (
        <DayPicker
          date={date}
          onPick={(ymd) => {
            const picked = parseYMD(ymd)
            onDate(ymd)
            onMonth(picked.getMonth() + 1)
            onYear(picked.getFullYear())
            onRange('day')
            setOpen(null)
          }}
        />
      )}
      {open === 'month' && (
        <MonthPicker
          year={year}
          month={month}
          onYear={onYear}
          onPick={(value) => {
            onMonth(value)
            onRange('month')
            setOpen(null)
          }}
        />
      )}
      {open === 'year' && (
        <YearPicker
          year={year}
          years={years}
          onPick={(value) => {
            onYear(value)
            onRange('year')
            setOpen(null)
          }}
        />
      )}
    </div>
  )
}

const pickerCls = 'absolute left-0 top-full z-30 mt-2 rounded-xl border border-gray-200 bg-white p-3 shadow-lg'

const DayPicker = ({ date, onPick }) => {
  const selected = parseYMD(date)
  const [cursor, setCursor] = useState(new Date(selected.getFullYear(), selected.getMonth(), 1))
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const start = new Date(year, month, 1).getDay()
  const count = new Date(year, month + 1, 0).getDate()
  const today = new Date()

  return (
    <div className={`${pickerCls} w-[280px]`}>
      <div className="flex items-center justify-between mb-3">
        <button type="button" onClick={() => setCursor(new Date(year, month - 1, 1))} className="h-8 w-8 rounded-lg text-gray-500 hover:bg-gray-100" aria-label="Previous month">‹</button>
        <p className="text-sm font-medium text-gray-900">{MONTHS[month]} {year}</p>
        <button type="button" onClick={() => setCursor(new Date(year, month + 1, 1))} className="h-8 w-8 rounded-lg text-gray-500 hover:bg-gray-100" aria-label="Next month">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((name) => (
          <span key={name} className="text-[11px] font-medium text-gray-400 py-1">{name}</span>
        ))}
        {Array.from({ length: start }, (_, i) => <span key={`blank-${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const day = i + 1
          const active = selected.getFullYear() === year && selected.getMonth() === month && selected.getDate() === day
          const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day
          return (
            <button
              key={day}
              type="button"
              onClick={() => onPick(toYMD(new Date(year, month, day)))}
              className={`h-8 rounded-lg text-sm ${active ? 'bg-gray-900 text-white' : isToday ? 'bg-gray-100 text-gray-900 font-medium' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const MonthPicker = ({ year, month, onYear, onPick }) => (
  <div className={`${pickerCls} w-[280px]`}>
    <div className="flex items-center justify-between mb-3">
      <button type="button" onClick={() => onYear(year - 1)} className="h-8 w-8 rounded-lg text-gray-500 hover:bg-gray-100" aria-label="Previous year">‹</button>
      <p className="text-sm font-medium text-gray-900">{year}</p>
      <button type="button" onClick={() => onYear(year + 1)} className="h-8 w-8 rounded-lg text-gray-500 hover:bg-gray-100" aria-label="Next year">›</button>
    </div>
    <div className="grid grid-cols-3 gap-2">
      {MONTHS.map((name, index) => {
        const value = index + 1
        const active = value === month
        return (
          <button
            key={name}
            type="button"
            onClick={() => onPick(value)}
            className={`px-2 py-2 rounded-lg text-sm ${active ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
          >
            {name.slice(0, 3)}
          </button>
        )
      })}
    </div>
  </div>
)

const YearPicker = ({ year, years, onPick }) => (
  <div className={`${pickerCls} w-[220px]`}>
    <p className="text-sm font-medium text-gray-900 mb-3">Choose a year</p>
    <div className="grid grid-cols-3 gap-2">
      {years.map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onPick(value)}
          className={`px-2 py-2 rounded-lg text-sm ${value === year ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
        >
          {value}
        </button>
      ))}
    </div>
  </div>
)

const Loading = () => (
  <div className="flex items-center justify-center py-20 text-sm text-gray-400">
    <svg className="w-5 h-5 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
    Loading performance…
  </div>
)

const EmptyState = ({ period, search }) => (
  <div className="py-16 text-center">
    <p className="text-sm font-medium text-gray-600">
      {search ? `No staff matching “${search}”` : `No tasks in ${period}`}
    </p>
    <p className="text-xs text-gray-400 mt-1">
      {search ? 'Try another name.' : 'Assign tasks to staff to see performance here.'}
    </p>
  </div>
)

const resultTone = (result) => {
  if (result === 'Overdue') return 'bg-red-50 text-red-600'
  if (result === 'On time' || result === 'Completed') return 'bg-green-50 text-green-700'
  if (result === 'Late') return 'bg-amber-50 text-amber-700'
  if (result === 'In progress') return 'bg-blue-50 text-blue-700'
  return 'bg-gray-100 text-gray-500'
}

const cleanTitle = (title) => String(title || '')
  .replace(/^\[(Daily|Weekly|Monthly|Quarterly)\]\s*/i, '')
  .replace(/^\d+\.\s*/, '')
  .trim() || 'Task'

const pendingCount = (row) => {
  if (typeof row.pending === 'number') return row.pending
  return (row.tasks || []).filter((task) => task.result === 'Not started' || task.result === 'In progress').length
}

const StaffDetail = ({ row, period, onExport, onClose }) => {
  const tasks = row.tasks || []
  const onTime = tasks.filter((task) => task.result === 'On time').length
  const onTimeRate = row.total > 0 ? Math.round((onTime / row.total) * 100) : 0
  const monthCounts = Array(12).fill(0)
  tasks.forEach((task) => {
    const month = Number(String(task.due_date || '').slice(5, 7)) - 1
    if (month >= 0 && month < 12) monthCounts[month] += 1
  })
  const maxMonth = Math.max(1, ...monthCounts)
  const overdueTitles = {}
  tasks.filter((task) => task.result === 'Overdue').forEach((task) => {
    const title = cleanTitle(task.title)
    overdueTitles[title] = (overdueTitles[title] || 0) + 1
  })
  const topOverdue = Object.entries(overdueTitles).sort((a, b) => b[1] - a[1]).slice(0, 3)
  const recent = [...tasks].sort((a, b) => String(a.due_date || '').localeCompare(String(b.due_date || '')) || String(a.title || '').localeCompare(String(b.title || '')))
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-gray-900">Staff Performance Detail — {row.name}</p>
        <button type="button" onClick={onClose} className="px-3 py-1.5 text-sm font-medium rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50">Back</button>
      </div>
      <div className="p-5 space-y-5">
        <div className="flex items-center gap-3">
          <Avatar name={row.name} src={row.avatar_url} size="lg" />
          <div className="min-w-0">
            <p className="font-semibold text-gray-900">{row.name}</p>
            <p className="text-xs text-gray-500 truncate">{row.position || 'No position'}</p>
            <p className="text-xs text-gray-400">Active period: {period || '—'}</p>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-gray-500">Performance summary</p>
            <p className="text-xs text-gray-400">On-time completion</p>
          </div>
          <p className={`text-right text-lg font-semibold tabular-nums ${rateText(onTimeRate)}`}>{onTimeRate}%</p>
          <div className="grid grid-cols-4 gap-2 mt-3">
            {[
              { label: 'Completed', value: row.completed, className: 'text-green-700' },
              { label: 'Late', value: row.late, className: 'text-amber-600' },
              { label: 'Overdue', value: row.overdue, className: 'text-red-600' },
              { label: 'Pending', value: pendingCount(row), className: 'text-gray-700' },
            ].map((item) => (
              <div key={item.label} className="text-center">
                <p className={`text-lg font-semibold tabular-nums ${item.className}`}>{item.value}</p>
                <p className="text-[11px] text-gray-400">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-end gap-1 h-16">
            {monthCounts.map((count, index) => (
              <div key={months[index]} className="flex-1 flex flex-col items-center justify-end h-full">
                <div className="w-full rounded-sm bg-indigo-500" style={{ height: `${Math.max(count ? 8 : 0, (count / maxMonth) * 100)}%` }} />
              </div>
            ))}
          </div>
          <div className="flex gap-1 mt-1">
            {months.map((label) => (
              <span key={label} className="flex-1 text-center text-[9px] text-gray-400">{label}</span>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-800 mb-2">Top overdue tasks</p>
          {topOverdue.length === 0 ? (
            <p className="text-xs text-gray-400">No overdue tasks in this period.</p>
          ) : (
            <div className="space-y-2">
              {topOverdue.map(([title, count]) => (
                <div key={title} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-gray-600 truncate">{title}</span>
                  <span className="text-gray-900 font-medium tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-800 mb-2">Tasks ({recent.length})</p>
          <div className="space-y-2">
            {recent.length === 0 && <p className="text-xs text-gray-400">No tasks in this period.</p>}
            {recent.map((task, index) => (
              <div key={`${task.due_date}-${task.title}-${index}`} className="flex items-center justify-between gap-3">
                <span className="text-sm text-gray-700">{cleanTitle(task.title)}</span>
                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${resultTone(task.result)}`}>{task.result}</span>
              </div>
            ))}
          </div>
        </div>

        <button type="button" onClick={onExport} className="w-full px-2 py-2 text-xs font-medium rounded-lg bg-gray-900 text-white hover:bg-gray-800">Export Report</button>
      </div>
    </div>
  )
}

const ScorecardsTab = ({ data, period, search, loading, onSelect }) => {
  if (loading) return <Loading />
  const rows = data.filter((row) => row.total > 0)
  if (!rows.length) return <EmptyState period={period} search={search} />

  return (
    <div>
      <div className="flex items-center justify-between gap-3 px-5 py-4 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">Staff</h2>
          <p className="text-xs text-gray-400 mt-0.5">Click a name to see performance · {period}</p>
        </div>
        <span className="text-xs text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">{rows.length} staff</span>
      </div>
      <div className="divide-y divide-gray-50 border-t border-gray-100">
        {rows.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => onSelect(row.id)}
            className="w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-gray-50"
          >
            <Avatar name={row.name} src={row.avatar_url} size="sm" />
            <span className="font-medium text-gray-900">{row.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

const PerformancePage = () => {
  const now = new Date()
  const [range, setRange] = useState('month')
  const [date, setDate] = useState(toYMD(now))
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [search, setSearch] = useState('')
  const [positionQuery, setPositionQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [scorecards, setScorecards] = useState([])
  const [period, setPeriod] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getPerformance({ period: range, date, year, month })
      .then((res) => {
        const data = res.data.data
        setScorecards(data.scorecards || [])
        setPeriod(data.period || '')
      })
      .catch(() => toast.error('Failed to load performance data.'))
      .finally(() => setLoading(false))
  }, [range, date, year, month])

  useEffect(() => { load() }, [load])

  const query = search.trim().toLowerCase()
  const matchesName = (row) => {
    const position = positionQuery.trim().toLowerCase()
    if (position && !String(row.position || '').toLowerCase().includes(position)) return false
    if (!query) return true
    return [row.name, row.position, row.store_name].some((value) => String(value || '').toLowerCase().includes(query))
  }
  const visibleCards = scorecards.filter(matchesName)
  const active = visibleCards.filter((row) => row.total > 0)
  const taskTotal = sum(active, 'total')
  const completedTotal = sum(active, 'completed')
  const lateTotal = sum(active, 'late')
  const overdueTotal = sum(active, 'overdue')
  const completionRate = taskTotal > 0 ? Math.round((completedTotal / taskTotal) * 100) : 0
  const ranked = [...active].sort((a, b) => a.name.localeCompare(b.name))
  const selected = ranked.find((row) => row.id === selectedId) || null
  const exportExcel = () => {
    const summary = [{
      Period: period || `${MONTHS[month - 1]} ${year}`,
      Tasks: taskTotal,
      Completed: completedTotal,
      Late: lateTotal,
      Overdue: overdueTotal,
      'Completion rate': `${completionRate}%`,
    }]

    const scoreRows = ranked.map((row) => ({
      Staff: row.name,
      Position: row.position || '',
      Tasks: row.total,
      Completed: row.completed,
      Late: row.late,
      Overdue: row.overdue,
      Completion: `${row.rate}%`,
      Trend: row.trend ? `${row.trend > 0 ? '+' : ''}${row.trend}%` : '0%',
    }))

    const workbook = XLSX.utils.book_new()
    const usedNames = new Set()
    const addSheet = (rows, name, widths) => {
      const sheet = XLSX.utils.aoa_to_sheet(rows)
      sheet['!cols'] = widths
      let base = String(name || 'Sheet').replace(/[\\/?*[\]:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 31) || 'Sheet'
      let candidate = base
      let n = 2
      while (usedNames.has(candidate.toLowerCase())) {
        const suffix = ` ${n}`
        candidate = `${base.slice(0, 31 - suffix.length)}${suffix}`
        n += 1
      }
      usedNames.add(candidate.toLowerCase())
      XLSX.utils.book_append_sheet(workbook, sheet, candidate)
    }

    addSheet(
      [['Period', 'Tasks', 'Completed', 'Late', 'Overdue', 'Completion rate'], ...summary.map((row) => [row.Period, row.Tasks, row.Completed, row.Late, row.Overdue, row['Completion rate']])],
      'Summary',
      [{ wch: 22 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 18 }],
    )
    addSheet(
      [['Staff', 'Position', 'Tasks', 'Completed', 'Late', 'Overdue', 'Completion', 'Trend'], ...scoreRows.map((row) => [row.Staff, row.Position, row.Tasks, row.Completed, row.Late, row.Overdue, row.Completion, row.Trend])],
      'Scorecards',
      [{ wch: 24 }, { wch: 28 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 14 }, { wch: 10 }],
    )

    ranked.forEach((row) => {
      const tasks = row.tasks || []
      addSheet([
        ['Staff', row.name],
        ['Position', row.position || ''],
        ['Period', period || ''],
        ['Tasks', row.total],
        ['Completed', row.completed],
        ['Late', row.late],
        ['Overdue', row.overdue],
        ['Completion', `${row.rate}%`],
        [],
        ['Task', 'Status', 'Priority', 'Due date', 'Completed at', 'Result'],
        ...tasks.map((task) => [
          task.title || '',
          task.status || '',
          task.priority || '',
          task.due_date || '',
          task.completed_at || '',
          task.result || '',
        ]),
      ], row.name, [{ wch: 48 }, { wch: 16 }, { wch: 12 }, { wch: 14 }, { wch: 18 }, { wch: 14 }])
    })

    const slug = (period || 'performance').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'performance'
    XLSX.writeFile(workbook, `performance_${slug}.xlsx`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Performance</h1>
          <p className="text-sm text-gray-500 mt-1">{period || `${MONTHS[month - 1]} ${year}`}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <PeriodControls
            range={range}
            date={date}
            year={year}
            month={month}
            onRange={setRange}
            onDate={setDate}
            onMonth={setMonth}
            onYear={setYear}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff"
            className={`${fieldCls} w-48`}
          />
          <input
            type="search"
            value={positionQuery}
            onChange={(e) => setPositionQuery(e.target.value)}
            placeholder="Search by position"
            className={`${fieldCls} w-48`}
          />
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={exportExcel}
            disabled={loading || active.length === 0}
            className="px-3 py-2 text-sm font-medium rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-40"
          >
            Export Excel
          </button>
        </div>
      </div>

      {selected ? (
        <StaffDetail
          row={selected}
          period={period}
          onClose={() => setSelectedId(null)}
          onExport={() => {
            const workbook = XLSX.utils.book_new()
            const sheet = XLSX.utils.aoa_to_sheet([
              ['Staff', selected.name],
              ['Position', selected.position || ''],
              ['Period', period || ''],
              ['Tasks', selected.total],
              ['Completed', selected.completed],
              ['Late', selected.late],
              ['Overdue', selected.overdue],
              ['Pending', pendingCount(selected)],
              ['Completion', `${selected.rate}%`],
              [],
              ['Task', 'Status', 'Priority', 'Due date', 'Completed at', 'Result'],
              ...(selected.tasks || []).map((task) => [task.title || '', task.status || '', task.priority || '', task.due_date || '', task.completed_at || '', task.result || '']),
            ])
            sheet['!cols'] = [{ wch: 48 }, { wch: 16 }, { wch: 12 }, { wch: 14 }, { wch: 18 }, { wch: 14 }]
            const name = String(selected.name || 'Staff').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31)
            XLSX.utils.book_append_sheet(workbook, sheet, name || 'Staff')
            XLSX.writeFile(workbook, `performance_${name.replace(/\s+/g, '-')}.xlsx`)
          }}
        />
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <ScorecardsTab data={ranked} period={period} search={query} loading={loading} onSelect={setSelectedId} />
        </div>
      )}
    </div>
  )
}

export default PerformancePage
