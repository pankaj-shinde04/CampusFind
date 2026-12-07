const STEPS = [
  {
    step: '01',
    title: 'Report Item',
    description: 'Post a lost item with text or photo, or a found item with a photo.',
  },
  {
    step: '02',
    title: 'Get Matched',
    description: 'We match photos, item details, campus spot, and time.',
  },
  {
    step: '03',
    title: 'Accept & Chat',
    description: 'Both students accept to open a private 2-hour chat.',
  },
  {
    step: '04',
    title: 'QR Handover',
    description: 'Meet on campus, scan the one-time QR code, and confirm return.',
  },
]

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-b border-gray-200 bg-gray-50 py-16 sm:py-20">
      <div className="mx-auto max-w-[1380px] px-6 sm:px-10 lg:px-14">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            How It Works
          </h2>
          <p className="mt-2 text-base text-gray-600 sm:text-lg">
            Four simple steps between students—no admin desk needed.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="flex flex-col rounded-lg border border-gray-200 bg-white p-6"
            >
              <span className="text-sm font-bold tracking-wider text-blue-900">
                STEP {item.step}
              </span>
              <h3 className="mt-2.5 text-xl font-semibold text-gray-900">{item.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-gray-600">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
