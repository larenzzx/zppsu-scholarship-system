/** Saves a blob response as a file (moved from CriteriaListBuilderTab so list exports can reuse it). */
export const triggerBlobDownload = (blobPart: BlobPart, fileName: string) => {
  const url = window.URL.createObjectURL(new Blob([blobPart]))
  const link = document.createElement("a")
  link.href = url
  link.setAttribute("download", fileName)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000)
}
