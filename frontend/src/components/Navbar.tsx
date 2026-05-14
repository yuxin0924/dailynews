import { Link, useLocation } from 'react-router-dom'
import { FileText, Book, FlaskConical, LayoutDashboard, Bell } from 'lucide-react'

const navItems = [
  { path: '/', label: '总览', icon: LayoutDashboard },
  { path: '/news', label: '新闻', icon: FileText },
  { path: '/literature', label: '文献', icon: Book },
  { path: '/compounds', label: '化合物', icon: FlaskConical },
]

function Navbar() {
  const location = useLocation()

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-2">
              <FlaskConical className="w-6 h-6 text-primary-600" />
              <span className="font-semibold text-gray-900">医药情报系统</span>
            </Link>
            <div className="flex space-x-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    location.pathname === item.path
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
          <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md">
            <Bell className="w-5 h-5" />
          </button>
        </div>
      </div>
    </nav>
  )
}

export default Navbar