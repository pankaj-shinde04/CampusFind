import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ItemReportForm from '../components/ItemReportForm'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/useAuth'
import { fetchMyItemById } from '../services/itemService'

export default function EditItemPage() {
  const { id } = useParams()
  const { token } = useAuth()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    fetchMyItemById(id, token)
      .then((data) => {
        if (active) setItem(data.item)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, token])

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
        <Navbar />
        <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12 text-base text-gray-600">
          Loading item details...
        </main>
      </div>
    )
  }

  if (error || !item) {
    return (
      <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
        <Navbar />
        <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12">
          <div className="rounded-lg border border-red-200 bg-white p-6">
            <p className="text-base text-red-700">{error || 'Item report not found.'}</p>
            <Link
              to="/dashboard"
              className="mt-4 inline-block text-base font-medium text-blue-900 hover:underline"
            >
              &larr; Back to Dashboard
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return <ItemReportForm mode={item.reportType} initialItem={item} />
}
