import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../context/useAuth'
import { registerStudent } from '../services/authService'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { user, loading, setAuthSession } = useAuth()

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />
  }

  function updateField(field) {
    return (event) => {
      setForm((prev) => ({ ...prev, [field]: event.target.value }))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const name = form.name.trim()
    const email = form.email.trim()

    if (!name || !email || !form.password) {
      setError('Please fill in all fields.')
      return
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const data = await registerStudent({
        name,
        email,
        password: form.password,
      })
      setAuthSession(data)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Sign Up"
      subtitle="Create your account using your name and email."
      error={error}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-blue-900 hover:underline">
            Log In
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reg-name" className="block text-base font-medium text-gray-800">
            Full Name
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            value={form.name}
            onChange={updateField('name')}
            placeholder="Your full name"
            className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-base font-medium text-gray-800">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={updateField('email')}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="reg-password" className="block text-base font-medium text-gray-800">
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-sm font-medium text-blue-900 hover:underline"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <input
            id="reg-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={form.password}
            onChange={updateField('password')}
            placeholder="At least 6 characters"
            className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="reg-confirm-password"
            className="block text-base font-medium text-gray-800"
          >
            Confirm Password
          </label>
          <input
            id="reg-confirm-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={updateField('confirmPassword')}
            placeholder="Re-enter password"
            className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 w-full rounded-md bg-blue-900 px-4 py-3 text-base font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Creating account...' : 'Create Account'}
        </button>
      </form>
    </AuthLayout>
  )
}
