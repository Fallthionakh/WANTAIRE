// Les photos sont compressées dans le navigateur puis stockées dans Firestore :
// pas besoin de Cloud Storage (payant sur Firebase depuis 2024).
export async function compressImage(source: Blob | string, maxSide: number, quality = 0.75, maxBytes = 700_000): Promise<string> {
  const blob = typeof source === 'string' ? await (await fetch(source)).blob() : source
  const bitmap = await createImageBitmap(blob)
  let side = maxSide
  let q = quality
  for (let attempt = 0; attempt < 6; attempt++) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const url = canvas.toDataURL('image/jpeg', q)
    if (url.length <= maxBytes) return url
    side = Math.round(side * 0.8)
    q = Math.max(0.5, q - 0.08)
  }
  throw new Error("Image trop lourde, essayez-en une autre.")
}
