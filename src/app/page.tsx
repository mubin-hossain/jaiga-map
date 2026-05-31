export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white">
      <div className="text-center">
        <h1 className="text-4xl font-medium tracking-tight text-gray-900">
          Jai<span className="text-teal-600">ga</span>
        </h1>
        <p className="mt-3 text-gray-500 text-sm">Community safety platform — setting up</p>
        <div className="mt-6 flex items-center justify-center gap-2">
          <div className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
          <span className="text-xs text-gray-400">Phase 3 setup in progress</span>
        </div>
      </div>
    </main>
  )
}
