// For a phone that's too old to run the game, or a signal too weak to load it: say so, instead of showing nothing.
// It's written the old-fashioned way on purpose, because it has to work on the phones the rest of it can't.
(function () {
  var lost = false
  window.addEventListener('error', function (e) { if (e.target && e.target.tagName === 'SCRIPT') lost = true }, true)
  function say() {
    var app = document.getElementById('app')
    if (!app || app.firstChild) return
    var h = document.createElement('h1'), p = document.createElement('p'), b = document.createElement('button')
    document.body.style.cssText = 'margin:0;padding:24px;background:#9fdcc8;color:#1b1426;font:20px/1.4 sans-serif'
    h.appendChild(document.createTextNode(lost ? 'It didn\u2019t load.' : 'This phone\u2019s browser is too old to run the game.'))
    p.appendChild(document.createTextNode(lost ? 'Check your connection and try again.' : 'Try updating Chrome or Safari. You can also play on a friend\u2019s phone: once the game\u2019s started, they tap the three dots and then \u201cSomeone\u2019s phone died.\u201d'))
    b.appendChild(document.createTextNode('Try again')); b.style.cssText = 'font:bold 20px sans-serif;padding:14px 22px;background:#1b1426;color:#fff;border:0;border-radius:12px'
    b.onclick = function () { location.reload() }
    app.appendChild(h); app.appendChild(p); app.appendChild(b)
  }
  window.addEventListener('load', function () { setTimeout(say, 1200) })
})()
