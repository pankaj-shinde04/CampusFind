import { Link } from 'react-router-dom'

export default function HeroSection() {
  return (
    <section className="border-b border-gray-200 bg-white">
      <div className="mx-auto grid max-w-[1380px] gap-10 px-6 py-16 sm:px-10 sm:py-24 lg:grid-cols-12 lg:items-center lg:gap-16 lg:px-14">
        <div className="lg:col-span-7">
          <p className="inline-block rounded-md border border-gray-200 bg-gray-100 px-3.5 py-1 text-sm font-semibold uppercase tracking-wide text-gray-700">
            Campus Lost &amp; Found
          </p>

          <h1 className="mt-5 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
            Lost something on campus? Find it fast.
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-gray-600 sm:text-xl">
            Report lost or found items on campus. Match by photo or text, chat for 2 hours,
            and confirm return with a QR code.
          </p>

          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <Link
              to="/report-lost"
              className="inline-flex items-center justify-center rounded-md bg-blue-900 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-blue-800"
            >
              Report Lost
            </Link>
            <Link
              to="/report-found"
              className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-6 py-3 text-base font-semibold text-gray-800 transition-colors hover:bg-gray-50"
            >
              Report Found
            </Link>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-lg font-semibold text-gray-900">Lost an Item</span>
              <span className="rounded bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                Photo Optional
              </span>
            </div>
            <p className="mt-2.5 text-base leading-relaxed text-gray-600">
              No photo? Just add item name, color, place, and time.
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-lg font-semibold text-gray-900">Found an Item</span>
              <span className="rounded bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                Photo Required
              </span>
            </div>
            <p className="mt-2.5 text-base leading-relaxed text-gray-600">
              Snap a quick photo and location so the owner can find it.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
