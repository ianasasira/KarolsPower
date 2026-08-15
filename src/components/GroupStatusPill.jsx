const STYLES = {
  active: 'bg-green-100 text-green-800',
  waiting: 'bg-yellow-100 text-yellow-800',
  done: 'bg-gray-100 text-gray-600',
}

export default function GroupStatusPill({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${STYLES[status] ?? STYLES.waiting}`}
    >
      {status}
    </span>
  )
}
