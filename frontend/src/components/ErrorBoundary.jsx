import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 px-6 py-12 text-gray-900">
          <div className="w-full max-w-md rounded-lg border border-red-200 bg-white p-8 text-center">
            <h1 className="text-2xl font-bold text-gray-900">Something went wrong</h1>
            <p className="mt-2 text-base text-gray-600">{this.state.message}</p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-md bg-blue-900 px-5 py-2.5 text-base font-semibold text-white hover:bg-blue-800"
              >
                Reload Page
              </button>
              <a
                href="/"
                className="rounded-md border border-gray-300 px-5 py-2.5 text-base font-medium text-gray-800 hover:bg-gray-50"
              >
                Go Home
              </a>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
