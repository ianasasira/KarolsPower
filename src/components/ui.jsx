// Small shared UI primitives so styling stays consistent across pages.

export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm ${className}`}>
      {children}
    </div>
  )
}

const buttonVariants = {
  primary: 'bg-green-700 text-white hover:bg-green-800 disabled:bg-green-300',
  secondary: 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 disabled:text-gray-300',
  danger: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300',
}

export function Button({ variant = 'primary', className = '', ...props }) {
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${buttonVariants[variant]} ${className}`}
      {...props}
    />
  )
}

export function Input({ className = '', ...props }) {
  return (
    <input
      className={`min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-base outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 ${className}`}
      {...props}
    />
  )
}

export function Select({ className = '', children, ...props }) {
  return (
    <select
      className={`min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 ${className}`}
      {...props}
    >
      {children}
    </select>
  )
}

export function Textarea({ className = '', ...props }) {
  return (
    <textarea
      className={`w-full rounded-lg border border-gray-300 px-3 py-2 text-base outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 ${className}`}
      {...props}
    />
  )
}

export function Label({ children }) {
  return <label className="mb-1 block text-sm font-medium text-gray-700">{children}</label>
}

export function Field({ label, children }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
    </div>
  )
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-gray-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-green-700" />
      {label}
    </div>
  )
}

export function ErrorMessage({ children }) {
  if (!children) return null
  return (
    <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{children}</p>
  )
}

export function SuccessMessage({ children }) {
  if (!children) return null
  return (
    <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{children}</p>
  )
}
