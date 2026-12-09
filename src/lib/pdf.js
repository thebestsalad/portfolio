// PDF helpers for the Desk. pdf.js is big, so it's only loaded when one of these is called.

export async function loadPdfjs() {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  return pdfjs
}

// Page 1 of the PDF at `url` as a JPEG, `width` px wide: a cover image for a case file.
export async function pdfFirstPage(url, width = 1400) {
  const pdfjs = await loadPdfjs()
  const page = await (await pdfjs.getDocument({ url, isEvalSupported: false }).promise).getPage(1)
  const vp = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width })
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(vp.width), height: Math.round(vp.height) })
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise
  return new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.86))
}
