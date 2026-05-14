import { useState, useEffect } from 'react'
import { Search, ExternalLink, Clock, Filter } from 'lucide-react'
import { format } from 'date-fns'

interface NewsArticle {
  id: number
  title: string
  summary: string | null
  source_url: string
  source_name: string
  published_at: string | null
  created_at: string
}

function NewsPage() {
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(true)

  useEffect(() => {
    fetchArticles()
  }, [page, keyword])

  const fetchArticles = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        skip: String(page * 20),
        limit: '20',
        ...(keyword && { keyword }),
      })
      const res = await fetch(`/api/news?${params}`)
      const data = await res.json()
      if (page === 0) {
        setArticles(data)
      } else {
        setArticles((prev) => [...prev, ...data])
      }
      setHasMore(data.length === 20)
    } catch (err) {
      console.error('Failed to fetch news:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(0)
    fetchArticles()
  }

  const sourceColors: Record<string, string> = {
    Pfizer: 'bg-blue-100 text-blue-800',
    Novartis: 'bg-red-100 text-red-800',
    Roche: 'bg-blue-100 text-blue-800',
    AstraZeneca: 'bg-cyan-100 text-cyan-800',
    Lilly: 'bg-green-100 text-green-800',
    MSD: 'bg-purple-100 text-purple-800',
    FiercePharma: 'bg-orange-100 text-orange-800',
    'Endpoints News': 'bg-pink-100 text-pink-800',
    'BioPharma Dive': 'bg-indigo-100 text-indigo-800',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">医药新闻</h1>
        <form onSubmit={handleSearch} className="flex items-center space-x-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索新闻..."
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 w-64"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            搜索
          </button>
        </form>
      </div>

      <div className="space-y-4">
        {articles.map((article) => (
          <div key={article.id} className="card">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <span className={`badge ${sourceColors[article.source_name] || 'badge-gray'}`}>
                    {article.source_name}
                  </span>
                  {article.published_at && (
                    <span className="flex items-center text-xs text-gray-500">
                      <Clock className="w-3 h-3 mr-1" />
                      {format(new Date(article.published_at), 'MM-dd')}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-1">
                  <a
                    href={article.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary-600"
                  >
                    {article.title}
                  </a>
                </h3>
                {article.summary && (
                  <p className="text-sm text-gray-600 line-clamp-2">{article.summary}</p>
                )}
              </div>
              <a
                href={article.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-4 p-2 text-gray-400 hover:text-primary-600"
              >
                <ExternalLink className="w-5 h-5" />
              </a>
            </div>
          </div>
        ))}

        {loading && (
          <div className="text-center py-8 text-gray-500">加载中...</div>
        )}

        {!loading && hasMore && (
          <div className="text-center">
            <button
              onClick={() => setPage((p) => p + 1)}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              加载更多
            </button>
          </div>
        )}

        {!loading && articles.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p>暂无新闻文章</p>
            <p className="text-sm mt-2">点击"手动抓取"开始获取最新内容</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default NewsPage