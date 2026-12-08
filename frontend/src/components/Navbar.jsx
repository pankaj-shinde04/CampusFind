import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import NotificationBell from './NotificationBell'

export default function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const isLanding = location.pathname === '/'

  async function handleLogout() {
    setMenuOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between px-6 py-4 sm:px-10 lg:px-14">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-gray-900"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-900 text-sm font-bold text-white">
            CF
          </span>
          <span>CampusFind</span>
        </Link>

        <nav className="hidden items-center gap-8 text-base font-medium text-gray-600 md:flex">
          {isLanding ? (
            <>
              <a href="/#how-it-works" className="transition-colors hover:text-gray-900">
                How It Works
              </a>
              <a href="/#features" className="transition-colors hover:text-gray-900">
                Features
              </a>
            </>
          ) : (
            user && (
              <>
                <Link to="/dashboard" className="transition-colors hover:text-gray-900">
                  Dashboard
                </Link>
                <Link to="/report-lost" className="transition-colors hover:text-gray-900">
                  Report Lost
                </Link>
                <Link to="/report-found" className="transition-colors hover:text-gray-900">
                  Report Found
                </Link>
              </>
            )
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user && <NotificationBell />}

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                {isLanding && (
                  <Link
                    to="/dashboard"
                    className="rounded-md bg-blue-900 px-4 py-2 text-base font-medium text-white transition-colors hover:bg-blue-800"
                  >
                    Dashboard
                  </Link>
                )}
                <span className="text-sm font-medium text-gray-700">{user.name}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-md border border-gray-300 px-4 py-2 text-base font-medium text-gray-700 transition-colors hover:bg-gray-100"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-md px-4 py-2 text-base font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-blue-900 px-4 py-2 text-base font-medium text-white transition-colors hover:bg-blue-800"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex items-center justify-center rounded-md p-2 text-gray-700 hover:bg-gray-100 md:hidden"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.75"
              stroke="currentColor"
              aria-hidden="true"
            >
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-gray-200 bg-white px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-3 text-base font-medium text-gray-700">
            {isLanding ? (
              <>
                <a
                  href="/#how-it-works"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md px-2 py-1.5 hover:bg-gray-100"
                >
                  How It Works
                </a>
                <a
                  href="/#features"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md px-2 py-1.5 hover:bg-gray-100"
                >
                  Features
                </a>
              </>
            ) : (
              user && (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-md px-2 py-1.5 hover:bg-gray-100"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/report-lost"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-md px-2 py-1.5 hover:bg-gray-100"
                  >
                    Report Lost
                  </Link>
                  <Link
                    to="/report-found"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-md px-2 py-1.5 hover:bg-gray-100"
                  >
                    Report Found
                  </Link>
                </>
              )
            )}
            <div className="mt-2 flex flex-col gap-2 border-t border-gray-200 pt-3">
              {user ? (
                <>
                  {isLanding && (
                    <Link
                      to="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-md bg-blue-900 px-4 py-2.5 text-center text-white hover:bg-blue-800"
                    >
                      Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-md border border-gray-300 px-4 py-2.5 text-center text-gray-800 hover:bg-gray-50"
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-md border border-gray-300 px-4 py-2.5 text-center text-gray-800 hover:bg-gray-50"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-md bg-blue-900 px-4 py-2.5 text-center text-white hover:bg-blue-800"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
