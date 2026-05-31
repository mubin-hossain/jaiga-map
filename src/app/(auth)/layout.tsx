export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-medium tracking-tight text-gray-900">
            Jai<span className="text-teal-600">ga</span>
          </h1>
          <p className="mt-2 text-sm text-gray-500">Community safety platform</p>
        </div>
        {children}
      </div>
    </div>
  )
}
