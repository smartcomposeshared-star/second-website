import { formatPrice } from '@/lib/utils'

export default function ProductTable({
  products,
  onEdit,
  onDelete,
}: {
  products: any[]
  onEdit: (p: any) => void
  onDelete: (id: string) => void
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 text-left">
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Product</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Brand</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Price</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map(p => (
            <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
              <td className="py-3 font-semibold">{p.name}</td>
              <td className="py-3 text-gray-500">{p.brand ?? '—'}</td>
              <td className="py-3 font-bold">{formatPrice(p.price)}</td>
              <td className="py-3 flex gap-2">
                <button onClick={() => onEdit(p)} className="text-purple-600 font-semibold hover:underline text-xs">Edit</button>
                <button onClick={() => onDelete(p.id)} className="text-red-500 font-semibold hover:underline text-xs">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
