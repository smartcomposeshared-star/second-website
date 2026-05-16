'use client'

import { useState } from 'react'

type SizeEntry = { size: string; stock: number }

export default function ProductForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: any
  onSave: (data: any, imageFile?: File) => Promise<void>
  onCancel: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [price, setPrice] = useState(initial?.price ?? '')
  const [brand, setBrand] = useState(initial?.brand ?? '')
  const [category, setCategory] = useState(initial?.category ?? '')
  const [sizes, setSizes] = useState<SizeEntry[]>(initial?.sizes ?? [{ size: '', stock: 0 }])
  const [imageFile, setImageFile] = useState<File | undefined>()
  const [saving, setSaving] = useState(false)

  function updateSize(i: number, field: keyof SizeEntry, value: string | number) {
    setSizes(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    await onSave({ name, description, price, brand, category, sizes: sizes.filter(s => s.size) }, imageFile)
    setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white rounded-2xl border border-gray-200 p-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold mb-1">Name *</label>
          <input className="input" value={name} onChange={e => setName(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Price *</label>
          <input className="input" type="number" step="0.01" value={price} onChange={e => setPrice(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Brand</label>
          <input className="input" value={brand} onChange={e => setBrand(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Category</label>
          <select className="input" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">Select...</option>
            {['sneakers', 'high-tops', 'slides', 'boots'].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-semibold mb-1">Description</label>
        <textarea className="input" rows={3} value={description} onChange={e => setDescription(e.target.value)} />
      </div>
      <div>
        <label className="block text-sm font-semibold mb-2">Sizes & Stock</label>
        {sizes.map((s, i) => (
          <div key={i} className="flex gap-2 mb-2">
            <input className="input" placeholder="Size (e.g. 42)" value={s.size} onChange={e => updateSize(i, 'size', e.target.value)} />
            <input className="input" type="number" placeholder="Stock" value={s.stock} onChange={e => updateSize(i, 'stock', Number(e.target.value))} />
            <button type="button" onClick={() => setSizes(prev => prev.filter((_, idx) => idx !== i))} className="text-red-400 px-2">✕</button>
          </div>
        ))}
        <button type="button" onClick={() => setSizes(prev => [...prev, { size: '', stock: 0 }])} className="text-purple-600 text-sm font-semibold">+ Add size</button>
      </div>
      <div>
        <label className="block text-sm font-semibold mb-1">Product Image</label>
        <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files?.[0])} className="text-sm" />
      </div>
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Product'}</button>
        <button type="button" onClick={onCancel} className="btn-outline">Cancel</button>
      </div>
    </form>
  )
}
