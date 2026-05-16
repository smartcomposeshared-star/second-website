'use client'

import { useState, useEffect } from 'react'
import ProductForm from '@/components/admin/ProductForm'
import ProductTable from '@/components/admin/ProductTable'

export default function AdminProductsPage() {
  const [productList, setProductList] = useState<any[]>([])
  const [editing, setEditing] = useState<any | null>(null)
  const [adding, setAdding] = useState(false)

  async function loadProducts() {
    const res = await fetch('/api/products')
    if (res.ok) setProductList(await res.json())
  }

  useEffect(() => { loadProducts() }, [])

  async function handleSave(data: any, imageFile?: File) {
    let images = editing?.images ?? []

    if (imageFile) {
      const fd = new FormData()
      fd.append('file', imageFile)
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: fd })
      if (uploadRes.ok) {
        const { url } = await uploadRes.json()
        images = [url, ...images]
      }
    }

    const payload = { ...data, images }

    if (editing) {
      await fetch(`/api/products/${editing.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    } else {
      await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    }

    setEditing(null)
    setAdding(false)
    loadProducts()
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this product?')) return
    await fetch(`/api/products/${id}`, { method: 'DELETE' })
    loadProducts()
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-black">Products</h1>
        <button onClick={() => { setAdding(true); setEditing(null) }} className="btn-primary">+ Add Product</button>
      </div>

      {(adding || editing) && (
        <div className="mb-8">
          <h2 className="text-xl font-black mb-4">{editing ? 'Edit Product' : 'New Product'}</h2>
          <ProductForm
            initial={editing}
            onSave={handleSave}
            onCancel={() => { setAdding(false); setEditing(null) }}
          />
        </div>
      )}

      <div className="card p-6">
        <ProductTable
          products={productList}
          onEdit={p => { setEditing(p); setAdding(false) }}
          onDelete={handleDelete}
        />
      </div>
    </div>
  )
}
