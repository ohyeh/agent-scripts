(() => {
  if (location.hash !== '#bot-watch-background' || !document.hidden) return
  // Muse gates startup on page presence. Keep Chrome's tab inactive and give only this
  // document the page-side signals and frame callbacks it needs to initialize.
  const visible = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState').get.bind(document)
  Object.defineProperties(document, {
    hidden: { configurable: true, get: () => false },
    visibilityState: { configurable: true, get: () => 'visible' },
    hasFocus: { configurable: true, value: () => true },
  })
  const requestFrame = window.requestAnimationFrame.bind(window)
  const cancelFrame = window.cancelAnimationFrame.bind(window)
  const timers = new Map()
  let next = -1
  window.requestAnimationFrame = (callback) => {
    if (visible() === 'visible') return requestFrame(callback)
    const id = next--
    timers.set(id, setTimeout(() => {
      timers.delete(id)
      callback(performance.now())
    }, 16))
    return id
  }
  window.cancelAnimationFrame = (id) => {
    if (id >= 0) return cancelFrame(id)
    clearTimeout(timers.get(id))
    timers.delete(id)
  }
})()
