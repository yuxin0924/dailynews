import { useState, useEffect } from 'react'
import { FileText, Book, FlaskConical, TrendingUp, Clock, RefreshCw } from 'lucide-react'
import { format } from 'date-fns'

interface Stats {
  news: number
  literature: number
  compounds: number
}

interface RecentJob {
  id: number
  job_type: string
  status: string
  completed_at: string | null
  items_found: number
}

function Dashboard() {
  const [stats, setStats] = useState<Stats>({ news: 0, literature: 0, compounds: 0 })
  const [loading, setLoading] = useState(true)
  const [triggering, setTriggering] = useState(false)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const [newsRes, litRes, compRes] = await Promise.all([
        fetch('/api/news/count'),
        fetch('/api/literature/count'),
        fetch('/api/compounds/count'),
      ])
      const [news, lit, comp] = await Promise.all([
        newsRes.json(),
        litRes.json(),
        compRes.json(),
      ])
      setStats({
        news: news.count || 0,
        literature: lit.count || 0,
        compounds: comp.count || 0,
      })
    } catch (err) {
      console.error('Failed to fetch stats:', err)
    } finally {
      setLoading(false)
    }
  }

  const triggerScrape = async () => {
    setTriggering(true)
    try {
      await fetch('/api/scrape/trigger', { method: 'POST' })
      setTimeout(fetchStats, 3000)
    } catch (err) {
      console.error('Failed to trigger scrape:', err)
    } finally {
      setTriggering(false)
    }
  }

  const statCards = [
    {
      title: '新闻文章',
      value: stats.news,
      icon: FileText,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      change: '+12%',
    },
    {
      title: '科学文献',
      value: stats.literature,
      icon: Book,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      change: '+8%',
    },
    {
      title: '化合物数据',
      value: stats.compounds,
      icon: FlaskConical,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      change: '+5%',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">数据总览</h1>
          <p className="text-gray-500 mt-1">医药情报自动抓取系统</p>
        </div>
        <button
          onClick={triggerScrape}
          disabled={triggering}
          className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${triggering ? 'animate-spin' : ''}`} />
          <span>{triggering ? '抓取中...' : '手动抓取'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map((card) => (
          <div key={card.title} className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">{card.title}</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {loading ? '-' : card.value.toLocaleString()}
                </p>
              </div>
              <div className={`${card.bgColor} p-3 rounded-lg`}>
                <card.icon className={`w-6 h-6 ${card.color}`} />
              </div>
            </div>
            <div className="flex items-center mt-4 text-sm">
              <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
              <span className="text-green-600 font-medium">{card.change}</span>
              <span className="text-gray-500 ml-1">较上周</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">系统状态</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <Clock className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="font-medium text-gray-700">定时任务</p>
                  <p className="text-sm text-gray-500">每天 08:00 / 09:00 / 10:00</p>
                </div>
              </div>
              <span className="badge-green">运行中</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <FileText className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="font-medium text-gray-700">新闻抓取</p>
                  <p className="text-sm text-gray-500">MNC药企 + 行业媒体</p>
                </div>
              </div>
              <span className="badge-blue">9个数据源</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <Book className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="font-medium text-gray-700">文献抓取</p>
                  <p className="text-sm text-gray-500">PubMed + 期刊RSS</p>
                </div>
              </div>
              <span className="badge-purple">5个搜索词</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <FlaskConical className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="font-medium text-gray-700">化合物数据</p>
                  <p className="text-sm text-gray-500">PubChem 数据库</p>
                </div>
              </div>
              <span className="badge-orange">7个关注分子</span>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">最近抓取记录</h2>
          <RecentJobs />
        </div>
      </div>
    </div>
  )
}

function RecentJobs() {
  const [jobs, setJobs] = useState<RecentJob[]>([])

  useEffect(() => {
    fetch('/api/jobs?limit=5')
      .then((res) => res.json())
      .then(setJobs)
      .catch(console.error)
  }, [])

  if (jobs.length === 0) {
    return <p className="text-gray-500 text-sm">暂无抓取记录</p>
  }

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      news: '新闻',
      literature: '文献',
      compounds: '化合物',
    }
    return labels[type] || type
  }

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      completed: 'badge-green',
      failed: 'badge-red',
      running: 'badge-blue',
    }
    return badges[status] || 'badge-gray'
  }

  return (
    <div className="space-y-3">
      {jobs.map((job) => (
        <div key={job.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div>
            <p className="font-medium text-gray-700">{getTypeLabel(job.job_type)}</p>
            <p className="text-xs text-gray-500">
              {job.completed_at
                ? format(new Date(job.completed_at), 'MM-dd HH:mm')
                : '进行中'}
            </p>
          </div>
          <div className="text-right">
            <span className={getStatusBadge(job.status)}>{job.status}</span>
            <p className="text-xs text-gray-500 mt-1">{job.items_found} 条</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export default Dashboard