import { useState, useEffect } from 'react'
import { Search, ExternalLink, Clock, User } from 'lucide-react'
import { format } from 'date-fns'

interface LiteratureArticle {
  id: number
  pmid: string | null
  title: string
  authors: string | null
  journal: string | null
  published_at: string | null
  doi: string | null
  abstract: string | null
  created_at: string
}

function LiteraturePage() {
  const [articles, setArticles] = useState<LiteratureArticle[]>([])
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
      const res = await fetch(`/api/literature?${params}`)
      const data = await res.json()
      if (page === 0) {
        setArticles(data)
      } else {
        setArticles((prev) => [...prev, ...data])
      }
      setHasMore(data.length === 20)
    } catch (err) {
      console.error('Failed to fetch literature:', err)
    } finally {
      setLoading(false)
    }
  }

  const journalColors: Record<string, string> = {
    Cell: 'bg-red-100 text-red-800',
    Nature: 'bg-blue-100 text-blue-800',
    Science: 'bg-green-100 text-green-800',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">科学文献</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setPage(0)
            fetchArticles()
          }}
          className="flex items-center space-x-2"
        >
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索文献..."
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
                <div className="flex items-center space-x-2 mb-2 flex-wrap">
                  {article.journal && (
                    <span className={`badge ${journalColors[article.journal] || 'badge-purple'}`}>
                      {article.journal}
                    </span>
                  )}
                  {article.pmid && (
                    <span className="badge-blue">PMID: {article.pmid}</span>
                  )}
                  {article.published_at && (
                    <span className="flex items-center text-xs text-gray-500">
                      <Clock className="w-3 h-3 mr-1" />
                      {format(new Date(article.published_at), 'yyyy-MM')}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  <a
                    href={article.doi ? `https://doi.org/${article.doi}` : '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary-600"
                  >
                    {article.title}
                  </a>
                </h3>
                {article.authors && (
                  <p className="text-sm text-gray-600 mb-2 flex items-center">
                    <User className="w-4 h-4 mr-1" />
                    {article.authors.length > 200
                      ? article.authors.substring(0, 200) + '...'
                      : article.authors}
                  </p>
                )}
                {article.abstract && (
                  <p className="text-sm text-gray-500 line-clamp-3">{article.abstract}</p>
                )}
              </div>
              {article.doi && (
                <a
                  href={`https://doi.org/${article.doi}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-4 p-2 text-gray-400 hover:text-primary-600"
                >
                  <ExternalLink className="w-5 h-5" />
                </a>
              )}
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
            <p>暂无文献</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default LiteraturePage