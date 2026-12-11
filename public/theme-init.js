// Sets the colour theme before the page paints, to avoid a flash.
// Uses the visitor's saved choice, otherwise their device setting.
(function () {
  var theme
  try {
    theme = localStorage.getItem('theme')
  } catch (e) {}
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  document.documentElement.setAttribute('data-theme', theme)
})()
