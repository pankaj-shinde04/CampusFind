const FEATURES = [
  {
    title: 'No Lost Photo Needed',
    description: 'Report lost items with text alone. We match your words with finder photos.',
  },
  {
    title: 'Photo & Detail Match',
    description: 'Compare item photos, color, type, campus spot, and date.',
  },
  {
    title: '2-Hour Private Chat',
    description: 'No phone numbers shared. Chat unlocks on mutual accept and clears in 2 hours.',
  },
  {
    title: 'Safe QR Return',
    description: 'One-time QR scan and confirmation from both students ends the return.',
  },
]

export default function FeaturesSection() {
  return (
    <section id="features" className="border-b border-gray-200 bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-[1380px] px-6 sm:px-10 lg:px-14">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Why CampusFind
          </h2>
          <p className="mt-2 text-base text-gray-600 sm:text-lg">
            Simple, private, and built for students.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-lg border border-gray-200 bg-gray-50 p-6"
            >
              <h3 className="text-xl font-semibold text-gray-900">{feature.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-gray-600">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
