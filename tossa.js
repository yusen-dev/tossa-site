(() => {
  const showAnswer = () => {
    if (location.hash !== '#best') return
    const answer = document.querySelector('details#best')
    if (answer) answer.open = true
  }
  showAnswer()
  window.addEventListener('hashchange', showAnswer)

  const offer = document.querySelector('[data-offer], #offer')
  if (offer) {
    const open = Date.parse('2026-12-29T06:05:00Z')
    const close = Date.parse('2026-12-30T04:45:00Z')
    let timer
    const displayOffer = () => {
      const now = Date.now()
      offer.hidden = now < open || now >= close
      const delay = (now < open ? open : close) - now
      if (timer) window.clearTimeout(timer)
      if (delay > 0 && delay < 2147483647 && window.setTimeout) timer = window.setTimeout(displayOffer, delay)
    }
    displayOffer()
    window.addEventListener('pageshow', displayOffer)
    document.addEventListener('visibilitychange', displayOffer)
  }

  const store = document.querySelector('.top .nav-get')
  if (store && document.currentScript?.src && typeof HTMLDialogElement !== 'undefined') {
    const labels = {
      en: ['Scan QR code', 'Scan with your iPhone camera to open Tossa in the App Store.', 'Close'],
      de: ['QR-Code scannen', 'Scanne den Code mit der iPhone-Kamera, um Tossa im App Store zu öffnen.', 'Schließen'],
      fr: ['Scanner le QR code', 'Scannez ce code avec l’appareil photo de votre iPhone pour ouvrir Tossa dans l’App Store.', 'Fermer'],
      es: ['Escanear QR', 'Escanea el código con la cámara de tu iPhone para abrir Tossa en el App Store.', 'Cerrar'],
      it: ['Scansiona QR', 'Inquadra il codice con la fotocamera del tuo iPhone per aprire Tossa sull’App Store.', 'Chiudi'],
      zh: ['扫码下载', '用 iPhone 相机扫描二维码，在 App Store 中查看 Tossa。', '关闭']
    }
    const [label, hint, close] = labels[document.documentElement.lang.split('-')[0]] || labels.en
    const source = new URL('assets/get-tossa.png', document.currentScript.src)
    const scan = document.createElement('button')
    scan.className = 'show-qr'
    scan.type = 'button'
    scan.setAttribute('aria-haspopup', 'dialog')
    scan.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M1 1h6v6H1zM11 1h6v6h-6zM1 11h6v6H1zM11 10v3h3v4h3M17 10v3M10 17h1"/></svg>'
    scan.append(label)
    const popup = document.createElement('dialog')
    popup.className = 'store-qr'
    popup.setAttribute('aria-labelledby', 'scan-title')
    popup.setAttribute('aria-describedby', 'scan-hint')
    popup.innerHTML = '<div><strong id="scan-title">Tossa · iOS 26+</strong><button type="button">×</button></div><img width="225" height="225" alt=""><p id="scan-hint"></p>'
    const dismiss = popup.querySelector('button')
    dismiss.setAttribute('aria-label', close)
    dismiss.addEventListener('click', () => popup.close())
    popup.querySelector('p').textContent = hint
    scan.addEventListener('click', () => {
      popup.querySelector('img').src = source.href
      popup.showModal()
    })
    store.before(scan)
    document.body.append(popup)
  }

  const video = document.querySelector('#demo video')
  if (video && typeof HTMLDialogElement !== 'undefined') {
    const modal = document.querySelector('#demo')
    document.querySelector('#watch').addEventListener('click', event => {
      event.preventDefault()
      modal.showModal()
      video.currentTime = 0
      video.play().catch(() => {})
    })
    modal.querySelector('button').addEventListener('click', () => modal.close())
    modal.addEventListener('close', () => video.pause())
  }

  const screen = document.querySelector('#screen')
  if (!screen) return
  const wide = window.matchMedia('(min-width: 741px)')
  const items = [...document.querySelectorAll('.features > div')]
  const updateTour = () => {
    for (const [index, item] of items.entries()) {
      const heading = item.querySelector('h3')
      if (!wide.matches) {
        if (heading.querySelector('button')) heading.textContent = heading.textContent
        continue
      }
      if (heading.querySelector('button')) continue
      const button = document.createElement('button')
      button.textContent = heading.textContent
      button.type = 'button'
      button.setAttribute('aria-pressed', String(index === 0))
      button.setAttribute('aria-controls', 'screen')
      button.addEventListener('click', () => {
        for (const other of items) {
          other.querySelector('button').setAttribute('aria-pressed', String(other === item))
        }
        screen.src = 'assets/' + item.dataset.image + '.webp'
        screen.alt = item.dataset.alt
      })
      heading.replaceChildren(button)
    }
    if (wide.matches) items[0].querySelector('button').click()
  }
  updateTour()
  wide.addEventListener('change', updateTour)
})()
