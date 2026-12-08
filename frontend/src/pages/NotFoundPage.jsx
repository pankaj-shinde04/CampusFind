import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/useAuth'

export default function NotFoundPage() {
  const { user } = useAuth()

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <Navbar />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <div className="w-full rounded-lg border border-gray-200 bg-white p-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-900">404</p>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">Page not found</h1>
          <p className="mt-2 text-base text-gray-600">
            The page you are looking for does not exist.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to={user ? '/dashboard' : '/'}
              className="rounded-md bg-blue-900 px-5 py-2.5 text-base font-semibold text-white hover:bg-blue-800"
            >
              {user ? 'Go to Dashboard' : 'Back to Home'}
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
