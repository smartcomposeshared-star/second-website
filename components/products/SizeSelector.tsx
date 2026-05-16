'use client'

type SizeOption = { size: string; stock: number }

export default function SizeSelector({
  sizes,
  selected,
  onChange,
}: {
  sizes: SizeOption[]
  selected: string | null
  onChange: (size: string) => void
}) {
  return (
    <div>
      <p className="font-bold text-sm uppercase tracking-wider text-gray-500 mb-3">Select Size</p>
      <div className="flex flex-wrap gap-2">
        {sizes.map(({ size, stock }) => (
          <button
            key={size}
            disabled={stock === 0}
            onClick={() => onChange(size)}
            className={`w-14 h-14 rounded-xl font-bold text-sm border-2 transition-all ${
              stock === 0
                ? 'border-gray-200 text-gray-300 cursor-not-allowed line-through'
                : selected === size
                ? 'border-purple-600 bg-purple-600 text-white'
                : 'border-gray-300 hover:border-purple-400'
            }`}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  )
}
