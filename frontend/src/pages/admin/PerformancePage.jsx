import { useState, useEffect, useCallback } from 'react'
import * as XLSX from 'xlsx'
import toast from 'react-hot-toast'
import Avatar from '../../components/ui/Avatar'
import StatsCard from '../../components/dashboard/StatsCard'
import { getPerformance } from '../../api/dashboardApi'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

const rateBar = (rate) => (rate >= 80 ? 'bg-green-600' : rate >= 60 ? 'bg-amber-500' : 'bg-red-500')
const rateText = (rate) => (rate >= 80 ? 'text-green-700' : rate >= 60 ? 'text-amber-700' : 'text-red-600')

const sum = (rows, key) => rows.reduce((total, row) => total + (row[key] || 0), 0)

const Trend = ({ value }) => {
  if (value === null || value === undefined || value === 0) {
    return <span className="text-xs text-gray-300 tabular-nums">0%</span>
  }
  const up = value > 0
  return (
    <span className={`text-xs font-medium tabular-nums ${up ? 'text-green-700' : 'text-red-600'}`}>
      {up ? '+' : ''}{value}%
    </span>
  )
}

const toYMD = (date) => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const fieldCls = 'px-3 py-2 text-sm border border-gray-200 rounded-lg text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-gray-300'

const PeriodControls = ({ range, date, year, month, onRange, onDate, onMonth, onYear }) => {
  const now = new Date()
  const years = []
  for (let y = now.getFullYear(); y >= now.getFullYear() - 4; y--) years.push(y)

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex bg-gray-100 rounded-lg p-1">
        {[
          { id: 'day', label: 'Day' },
          { id: 'month', label: 'Month' },
          { id: 'year', label: 'Year' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onRange(item.id)}
            className={`px-3 py-1.5 text-sm rounded-md ${range === item.id ? 'bg-white text-gray-900 shadow-sm font-medium' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {range === 'day' && (
        <input type="date" value={date} onChange={(e) => e.target.value && onDate(e.target.value)} className={fieldCls} />
      )}
      {range === 'month' && (
        <>
          <select value={month} onChange={(e) => onMonth(Number(e.target.value))} className={fieldCls}>
            {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>
          <select value={year} onChange={(e) => onYear(Number(e.target.value))} className={fieldCls}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </>
      )}
      {range === 'year' && (
        <select value={year} onChange={(e) => onYear(Number(e.target.value))} className={fieldCls}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      )}
    </div>
  )
}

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

const ScorecardsTab = ({ data, period, search, loading }) => {
  if (loading) return <Loading />
  const rows = data.filter((row) => row.total > 0)
  if (!rows.length) return <EmptyState period={period} search={search} />

  return (
    <div>
      <div className="flex items-center justify-between px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">Staff scorecards</h2>
          <p className="text-xs text-gray-400 mt-0.5">Highest overdue first · {period}</p>
        </div>
        <span className="text-xs text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">{rows.length} staff</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 border-y border-gray-100">
              <th className="px-5 py-3 font-medium">Staff</th>
              <th className="px-4 py-3 font-medium">Position</th>
              <th className="px-4 py-3 font-medium text-right">Tasks</th>
              <th className="px-4 py-3 font-medium text-right">Completed</th>
              <th className="px-4 py-3 font-medium text-right">Late</th>
              <th className="px-4 py-3 font-medium text-right">Overdue</th>
              <th className="px-4 py-3 font-medium">Completion</th>
              <th className="px-5 py-3 font-medium text-right">Trend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-gray-50/70">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={row.name} src={row.avatar_url} size="sm" />
                    <span className="font-medium text-gray-900 whitespace-nowrap">{row.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{row.position || '—'}</td>
                <td className="px-4 py-3 text-right tabular-nums text-gray-800">{row.total}</td>
                <td className={`px-4 py-3 text-right tabular-nums ${row.completed > 0 ? 'text-green-700 font-medium' : 'text-gray-400'}`}>
                  {row.completed}
                </td>
                <td className={`px-4 py-3 text-right tabular-nums ${row.late > 0 ? 'text-red-600 font-medium' : 'text-gray-400'}`}>
                  {row.late}
                </td>
                <td className={`px-4 py-3 text-right tabular-nums ${row.overdue > 0 ? 'text-red-600 font-semibold' : 'text-gray-400'}`}>
                  {row.overdue}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3 min-w-[140px]">
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${rateBar(row.rate)}`} style={{ width: `${row.rate}%` }} />
                    </div>
                    <span className={`w-10 text-right text-xs font-semibold tabular-nums ${rateText(row.rate)}`}>{row.rate}%</span>
                  </div>
                </td>
                <td className="px-5 py-3 text-right">
                  <Trend value={row.trend} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const MonthlyTrendsTab = ({ trends, staffList, title, subtitle, search, loading }) => {
  if (loading) return <Loading />

  const activeStaff = staffList.filter((staff) => trends.some((month) => month.staff[staff.id]?.total > 0))
  if (!trends.length || !activeStaff.length) {
    return <div className="p-5"><EmptyState period={subtitle} search={search} /></div>
  }

  return (
    <div>
      <div className="px-5 py-4">
        <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
        <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 border-y border-gray-100">
              <th className="px-5 py-3 font-medium">Staff</th>
              {trends.map((month) => (
                <th key={month.label} className="px-4 py-3 font-medium text-right whitespace-nowrap">{month.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {activeStaff.map((staff) => (
              <tr key={staff.id} className="hover:bg-gray-50/70">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={staff.name} src={staff.avatar_url} size="sm" />
                    <span className="font-medium text-gray-900 whitespace-nowrap">{staff.name}</span>
                  </div>
                </td>
                {trends.map((month) => {
                  const rate = month.staff[staff.id]?.rate ?? null
                  return (
                    <td key={month.label} className="px-4 py-3 text-right tabular-nums">
                      {rate === null ? (
                        <span className="text-gray-300">—</span>
                      ) : (
                        <span className={`text-sm font-medium ${rateText(rate)}`}>{rate}%</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const TopPerformersTab = ({ data, period, search, loading }) => {
  if (loading) return <Loading />

  const ranked = data
    .filter((row) => row.total > 0)
    .sort((a, b) => b.rate - a.rate || a.overdue - b.overdue || a.name.localeCompare(b.name))

  if (!ranked.length) return <EmptyState period={period} search={search} />

  const average = Math.round(sum(ranked, 'rate') / ranked.length)

  return (
    <div className="p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">Ranking</h2>
          <p className="text-xs text-gray-400 mt-0.5">By completion rate · {period}</p>
        </div>
      </div>
      <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
        {ranked.map((row, index) => (
          <div key={row.id} className="flex items-center gap-4 px-4 py-3 bg-white">
            <span className="w-6 text-sm font-semibold text-gray-400 tabular-nums">{index + 1}</span>
            <Avatar name={row.name} src={row.avatar_url} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 truncate">{row.name}</p>
              <p className="text-xs text-gray-400 truncate">{row.position || 'No position'}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className={`text-base font-semibold tabular-nums ${rateText(row.rate)}`}>{row.rate}%</p>
              <p className="text-xs text-gray-400 tabular-nums">
                {row.completed} of {row.total}
                {row.overdue > 0 ? ` · ${row.overdue} overdue` : ''}
              </p>
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3 mt-4">
        {[
          { label: 'Average completion', value: `${average}%` },
          { label: 'Highest rate', value: `${ranked[0].rate}%` },
          { label: 'Staff ranked', value: ranked.length },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-gray-100 bg-gray-50 px-3 py-3 text-center">
            <p className="text-lg font-semibold text-gray-900 tabular-nums">{stat.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

const TABS = [
  { id: 'scorecards', label: 'Scorecards' },
  { id: 'trends', label: 'Trends' },
  { id: 'ranking', label: 'Ranking' },
]

const TREND_COPY = {
  day: ['Daily completion', 'Completion rate for each of the last 7 days'],
  month: ['Monthly completion', 'Completion rate for each of the last 6 months'],
  year: ['Yearly completion', 'Completion rate for each of the last 4 years'],
}

const PerformancePage = () => {
  const now = new Date()
  const [activeTab, setActiveTab] = useState('scorecards')
  const [range, setRange] = useState('month')
  const [date, setDate] = useState(toYMD(now))
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [scorecards, setScorecards] = useState([])
  const [monthlyTrends, setMonthlyTrends] = useState([])
  const [staffList, setStaffList] = useState([])
  const [period, setPeriod] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getPerformance({ period: range, date, year, month })
      .then((res) => {
        const data = res.data.data
        setScorecards(data.scorecards || [])
        setMonthlyTrends(data.monthly_trends || [])
        setStaffList(data.staff_list || [])
        setPeriod(data.period || '')
      })
      .catch(() => toast.error('Failed to load performance data.'))
      .finally(() => setLoading(false))
  }, [range, date, year, month])

  useEffect(() => { load() }, [load])

  const query = search.trim().toLowerCase()
  const matchesName = (name) => !query || String(name || '').toLowerCase().includes(query)
  const visibleCards = scorecards.filter((row) => matchesName(row.name))
  const visibleStaff = staffList.filter((staff) => matchesName(staff.name))
  const active = visibleCards.filter((row) => row.total > 0)
  const taskTotal = sum(active, 'total')
  const completedTotal = sum(active, 'completed')
  const lateTotal = sum(active, 'late')
  const overdueTotal = sum(active, 'overdue')
  const completionRate = taskTotal > 0 ? Math.round((completedTotal / taskTotal) * 100) : 0
  const ranked = [...active].sort((a, b) => b.overdue - a.overdue || a.name.localeCompare(b.name))
  const scope = range === 'day' ? 'this day' : range === 'year' ? 'this year' : 'this month'
  const [trendTitle, trendSubtitle] = TREND_COPY[range]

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
            placeholder="Search staff…"
            className={`${fieldCls} w-44`}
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
        <div className="lg:w-64">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs font-medium text-gray-500">Completion</p>
            <p className="text-sm font-semibold text-gray-900 tabular-nums">{completionRate}%</p>
          </div>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-gray-900 rounded-full" style={{ width: `${completionRate}%` }} />
          </div>
          <p className="text-xs text-gray-400 mt-1.5 tabular-nums">
            {completedTotal.toLocaleString()} of {taskTotal.toLocaleString()} tasks {scope}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard title="Tasks" value={taskTotal.toLocaleString()} color="blue" icon={
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        } />
        <StatsCard title="Completed" value={completedTotal.toLocaleString()} color="green" icon={
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        } />
        <StatsCard title="Late" value={lateTotal.toLocaleString()} color="yellow" icon={
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        } />
        <StatsCard title="Overdue" value={overdueTotal.toLocaleString()} color="red" icon={
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
        } />
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'text-gray-900 border-gray-900'
                  : 'text-gray-500 border-transparent hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'scorecards' && <ScorecardsTab data={ranked} period={period} search={query} loading={loading} />}
        {activeTab === 'trends' && (
          <MonthlyTrendsTab
            trends={monthlyTrends}
            staffList={visibleStaff}
            title={trendTitle}
            subtitle={trendSubtitle}
            search={query}
            loading={loading}
          />
        )}
        {activeTab === 'ranking' && <TopPerformersTab data={visibleCards} period={period} search={query} loading={loading} />}
      </div>
    </div>
  )
}

export default PerformancePage
