import { useState, useEffect } from 'react'
import { Search, FlaskConical, Atom, ExternalLink } from 'lucide-react'

interface ChemicalCompound {
  id: number
  cid: string | null
  name: string
  smiles: string | null
  molecular_formula: string | null
  molecular_weight: number | null
  synonyms: string | null
  created_at: string
}

function CompoundsPage() {
  const [compounds, setCompounds] = useState<ChemicalCompound[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [searchName, setSearchName] = useState('')
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    fetchCompounds()
  }, [keyword])

  const fetchCompounds = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ limit: '50', ...(keyword && { keyword }) })
      const res = await fetch(`/api/compounds?${params}`)
      const data = await res.json()
      setCompounds(data)
    } catch (err) {
      console.error('Failed to fetch compounds:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchName.trim()) return

    setSearching(true)
    try {
      const res = await fetch(`/api/compounds/search?name=${encodeURIComponent(searchName)}`)
      const data = await res.json()
      if (data.found) {
        setCompounds((prev) => [data.data, ...prev.filter((c) => c.cid !== data.data.cid)])
      }
    } catch (err) {
      console.error('Failed to search compound:', err)
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">化合物数据库</h1>
        <form onSubmit={handleSearch} className="flex items-center space-x-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="搜索新化合物..."
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 w-64"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {searching ? '搜索中...' : '查询'}
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {compounds.map((compound) => (
          <div key={compound.id} className="card">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center space-x-2">
                <FlaskConical className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold text-gray-900">{compound.name}</h3>
              </div>
              {compound.cid && (
                <a
                  href={`https://pubchem.ncbi.nlm.nih.gov/compound/${compound.cid}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-primary-600"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>

            <div className="space-y-2 text-sm">
              {compound.cid && (
                <div className="flex items-center">
                  <Atom className="w-4 h-4 text-gray-400 mr-2" />
                  <span className="text-gray-500">CID:</span>
                  <span className="ml-1 font-mono">{compound.cid}</span>
                </div>
              )}
              {compound.molecular_formula && (
                <div className="flex items-center">
                  <span className="text-gray-500 w-20">分子式:</span>
                  <span className="font-mono">{compound.molecular_formula}</span>
                </div>
              )}
              {compound.molecular_weight && (
                <div className="flex items-center">
                  <span className="text-gray-500 w-20">分子量:</span>
                  <span className="font-mono">{compound.molecular_weight.toFixed(2)}</span>
                </div>
              )}
              {compound.smiles && (
                <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                  <span className="text-gray-500">SMILES:</span>
                  <code className="block mt-1 font-mono text-gray-700 break-all">
                    {compound.smiles}
                  </code>
                </div>
              )}
              {compound.synonyms && (
                <div className="mt-2">
                  <span className="text-gray-500 text-xs">同义词:</span>
                  <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                    {compound.synonyms.split(',').slice(0, 5).join(', ')}
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {loading && (
        <div className="text-center py-8 text-gray-500">加载中...</div>
      )}

      {!loading && compounds.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <p>暂无化合物数据</p>
          <p className="text-sm mt-2">在上方搜索框输入化合物名称进行查询</p>
        </div>
      )}
    </div>
  )
}

export default CompoundsPage