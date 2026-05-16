import { NextRequest, NextResponse } from 'next/server'
import { uploadImage } from '@/lib/cloudinary/upload'
import { getSession } from '@/lib/auth/session'

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const formData = await req.formData()
  const file = formData.get('file') as File
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  const buffer = Buffer.from(await file.arrayBuffer())
  const url = await uploadImage(buffer, `product-${Date.now()}`)

  return NextResponse.json({ url })
}
