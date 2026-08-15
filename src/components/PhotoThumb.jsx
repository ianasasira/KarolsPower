import { useState } from 'react'

// Small thumbnail that opens the full-size image in a lightbox modal.
export default function PhotoThumb({ url, alt = 'Photo' }) {
  const [open, setOpen] = useState(false)

  if (!url) return <span className="text-sm text-gray-400">—</span>

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block cursor-zoom-in"
        aria-label={`View ${alt}`}
      >
        <img
          src={url}
          alt={alt}
          loading="lazy"
          className="h-12 w-12 rounded-lg border border-gray-200 object-cover"
        />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/20 text-2xl text-white"
            aria-label="Close"
          >
            ×
          </button>
          <img
            src={url}
            alt={alt}
            className="max-h-full max-w-full rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  )
}
