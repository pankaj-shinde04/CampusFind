import { Link } from 'react-router-dom'

export default function AuthLayout({ title, subtitle, error, success, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-6 py-12 text-gray-900 sm:px-10">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-gray-900"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-900 text-sm font-bold text-white">
            CF
          </span>
          <span>CampusFind</span>
        </Link>

        <div className="rounded-lg border border-gray-200 bg-white p-7 sm:p-9">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">{title}</h1>
          <p className="mt-2 text-base text-gray-600">{subtitle}</p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              {success}
            </div>
          )}

          <div className="mt-6">{children}</div>

          {footer && (
            <div className="mt-6 border-t border-gray-200 pt-5 text-center text-base text-gray-600">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
