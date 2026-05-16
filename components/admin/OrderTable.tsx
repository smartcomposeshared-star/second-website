import { formatPrice } from '@/lib/utils'

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered']

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
}

export default function OrderTable({
  orders,
  onStatusChange,
}: {
  orders: any[]
  onStatusChange: (id: string, status: string) => void
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 text-left">
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Order</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Date</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Total</th>
            <th className="pb-3 font-bold text-gray-500 uppercase tracking-wider text-xs">Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(order => (
            <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
              <td className="py-3 font-mono font-bold text-xs">#{order.id.slice(0, 8).toUpperCase()}</td>
              <td className="py-3 text-gray-500">{new Date(order.createdAt).toLocaleDateString()}</td>
              <td className="py-3 font-bold">{formatPrice(order.total)}</td>
              <td className="py-3">
                <select
                  value={order.status}
                  onChange={e => onStatusChange(order.id, e.target.value)}
                  className={`rounded-full px-2 py-1 text-xs font-bold border-0 cursor-pointer ${STATUS_COLORS[order.status] ?? 'bg-gray-100'}`}
                >
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
