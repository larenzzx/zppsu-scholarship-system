/** Prints only the PrintableApplication sheet; same body-class isolation as the QR poster (index.css). */
export const printApplication = () => {
  const cleanup = () => {
    document.body.classList.remove("printing-application")
    window.removeEventListener("afterprint", cleanup)
  }
  window.addEventListener("afterprint", cleanup)
  document.body.classList.add("printing-application")
  // One frame so the print styles apply before the print preview snapshots the page
  requestAnimationFrame(() => window.print())
}
