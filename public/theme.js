// Runs before the page draws so there's no flash: a saved choice wins, otherwise the device setting.
try {
  var t = localStorage.getItem('theme')
  if (t === 'light' || (!t && matchMedia('(prefers-color-scheme: light)').matches)) document.documentElement.classList.add('light')
} catch (e) {}
