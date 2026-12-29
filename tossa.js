(() => {
  const showAnswer = () => {
    if (location.hash !== '#best') return
    const answer = document.querySelector('details#best')
    if (answer) answer.open = true
  }
  showAnswer()
  window.addEventListener('hashchange', showAnswer)

  const offer = document.querySelector('[data-offer]')
  if (offer) {
    const displayOffer = () => {
      const now = Date.now()
      offer.hidden = now < Date.parse('2026-12-29T06:05:00Z') || now >= Date.parse('2026-12-30T04:45:00Z')
    }
    displayOffer()
    window.addEventListener('pageshow', displayOffer)
    document.addEventListener('visibilitychange', displayOffer)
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
