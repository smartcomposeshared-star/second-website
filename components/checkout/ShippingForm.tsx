type ShippingAddress = { name: string; address: string; city: string; phone: string }

export default function ShippingForm({
  value,
  onChange,
}: {
  value: ShippingAddress
  onChange: (v: ShippingAddress) => void
}) {
  const fields: { key: keyof ShippingAddress; label: string; placeholder: string }[] = [
    { key: 'name', label: 'Full Name', placeholder: 'John Doe' },
    { key: 'address', label: 'Street Address', placeholder: '123 Main St' },
    { key: 'city', label: 'City', placeholder: 'New York' },
    { key: 'phone', label: 'Phone Number', placeholder: '+1 555 000 0000' },
  ]

  return (
    <div className="space-y-4">
      {fields.map(({ key, label, placeholder }) => (
        <div key={key}>
          <label className="block text-sm font-semibold text-gray-700 mb-1">{label}</label>
          <input
            className="input"
            placeholder={placeholder}
            value={value[key]}
            onChange={e => onChange({ ...value, [key]: e.target.value })}
            required
          />
        </div>
      ))}
    </div>
  )
}
