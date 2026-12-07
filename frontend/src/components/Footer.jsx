import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="bg-gray-50">
      <div className="mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-4 px-6 py-8 text-base text-gray-600 sm:flex-row sm:items-center sm:px-10 lg:px-14">
        <div>
          <span className="font-semibold text-gray-900">CampusFind</span>
          <span className="mx-2 text-gray-300">|</span>
          <span>Campus Lost &amp; Found</span>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <a href="/#how-it-works" className="hover:text-gray-900">
            How It Works
          </a>
          <a href="/#features" className="hover:text-gray-900">
            Features
          </a>
          <Link to="/login" className="hover:text-gray-900">
            Log In
          </Link>
          <Link to="/register" className="font-medium text-blue-900 hover:underline">
            Sign Up
          </Link>
        </div>
      </div>
    </footer>
  )
}
