import { AlertTriangle } from 'lucide-react'

export default function ConfirmModal({
  isOpen, title, message, onConfirm,
  onCancel, confirmLabel = 'Delete', confirmColor = 'red'
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 z-10">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${
          confirmColor === 'red' ? 'bg-red-100' : 'bg-amber-100'
        }`}>
          <AlertTriangle className={`w-6 h-6 ${
            confirmColor === 'red' ? 'text-red-500' : 'text-amber-500'
          }`} />
        </div>

        <h3 className="text-lg font-semibold text-slate-800 text-center mb-2">
          {title || 'Are you sure?'}
        </h3>
        <p className="text-sm text-slate-500 text-center mb-6">
          {message || 'This action cannot be undone.'}
        </p>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 px-4 py-2.5 text-white rounded-lg text-sm font-medium transition-colors ${
              confirmColor === 'red'
                ? 'bg-red-500 hover:bg-red-600'
                : 'bg-amber-500 hover:bg-amber-600'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}