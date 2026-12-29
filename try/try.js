(() => {
  const $ = id => document.getElementById(id)
  const copy = $('review-copy') ? JSON.parse($('review-copy').textContent) : {
    marked: '{n} marked', selection: '{n} marked · {k} to keep',
    keepPhoto: 'Keep · {photo}', selected: 'Marked', back: 'Back',
    keptAll: 'You kept all ten.', markAll: 'You marked all ten.', kept: 'You kept {k} of 10.',
    saveOne: 'You saved 1 photo in Final Check.', saveMany: 'You saved {n} photos in Final Check.',
    markOne: '1 photo was marked for removal.', markMany: '{n} photos were marked for removal.',
    nice: 'Every photo can be a keeper.'
  }
  const format = (key, n, k = 0) => copy[key].replace('{n}', n).replace('{k}', k)
  const gestures = { next: $('next').textContent.trim(), mark: $('mark').textContent.trim(), back: copy.back }
  const descriptions = copy.descriptions || [
    'White Ferris wheel under a clear blue sky', 'Closer crop of the Ferris wheel',
    'Golden Gate Bridge at sunset', 'A cup of coffee and a newspaper',
    'Fresh raspberries in a white bowl', 'A resting tiger with a paw outstretched',
    'A mountain reflected in a still blue lake', 'Another crop of the lake and mountains',
    'Hikers climbing a sand dune', 'Waves meeting a sandy beach'
  ]
  const all = descriptions.map((_, i) => i)
  const folder = $('current').getAttribute('src').replace(/1\.webp$/, '')
  const src = n => folder + (n + 1) + '.webp'
  const player = $('player')
  const photo = $('photo')
  const current = $('current')
  let queue, index, marks, view, drag
  let retained = new Set()

  function show(next, focusId) {
    for (const name of ['review', 'confirm', 'summary']) $(name).hidden = name !== next
    view = next
    if (focusId) $(focusId).focus({ preventScroll: true })
  }

  function reset(focus) {
    queue = [...all]
    index = 0
    marks = []
    retained.clear()
    $('grid').replaceChildren()
    $('kept').replaceChildren()
    render(focus)
  }

  function render(focus = false) {
    if (!queue.length) return check()
    const id = queue[index]
    $('position').textContent = (index + marks.length + 1) + ' / ' + all.length
    $('back').disabled = index === 0
    $('undo').disabled = marks.length === 0
    $('check').disabled = marks.length === 0
    $('check').textContent = (marks.length ? $('check-title').textContent + ' · ' : '') + format('marked', marks.length)
    $('film').replaceChildren(...all.map(n => {
      const line = document.createElement('i')
      line.className = n === id ? 'active' : marks.some(m => m.id === n) ? 'marked' : n < id ? 'seen' : ''
      return line
    }))
    current.src = src(id)
    current.alt = descriptions[id]
    current.hidden = false
    $('hint').hidden = true
    if (index < queue.length - 1) {
      const ahead = new Image()
      ahead.src = src(queue[index + 1])
    }
    show('review', focus ? 'player' : null)
  }

  function keep() {
    if (index + 1 === queue.length) return check()
    index++
    render()
  }

  function back() {
    if (index > 0) {
      index--
      render()
    }
  }

  function mark() {
    const [id] = queue.splice(index, 1)
    marks.push({ id, index })
    if (index === queue.length) {
      index = Math.max(0, index - 1)
      return check()
    }
    render()
  }

  function undo() {
    const last = marks.pop()
    if (!last) return
    retained.delete(last.id)
    index = Math.min(last.index, queue.length)
    queue.splice(index, 0, last.id)
    render()
  }

  function makePhoto(id) {
    const img = document.createElement('img')
    img.src = src(id)
    img.alt = descriptions[id]
    img.width = 860
    img.height = 920
    return img
  }

  function updateSelection() {
    const count = marks.length - retained.size
    $('selection').textContent = format('selection', count, all.length - count)
  }

  function check() {
    if (!marks.length) return finish()
    $('grid').replaceChildren(...marks.map(({ id }) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.setAttribute('aria-label', copy.keepPhoto.replace('{photo}', descriptions[id]))
      const tag = document.createElement('span')
      function update() {
        b.setAttribute('aria-pressed', String(retained.has(id)))
        tag.textContent = retained.has(id) ? '✓ ' + gestures.next : copy.selected
      }
      update()
      b.append(makePhoto(id), tag)
      b.addEventListener('click', () => {
        if (retained.has(id)) retained.delete(id)
        else retained.add(id)
        update()
        updateSelection()
      })
      return b
    }))
    $('grid').classList.toggle('few', marks.length < 5)
    $('return').hidden = queue.length === 0
    updateSelection()
    show('confirm', 'check-title')
  }

  function finish() {
    const removed = new Set(marks.filter(m => !retained.has(m.id)).map(m => m.id))
    const kept = all.filter(id => !removed.has(id))
    $('kept').replaceChildren(...kept.slice(0, 3).map(makePhoto))
    $('kept').hidden = !kept.length
    $('result').textContent = kept.length === all.length ? copy.keptAll : kept.length === 0 ? copy.markAll : format('kept', 0, kept.length)
    $('outcome').textContent = retained.size
      ? format(retained.size === 1 ? 'saveOne' : 'saveMany', retained.size)
      : removed.size ? format(removed.size === 1 ? 'markOne' : 'markMany', removed.size) : copy.nice
    show('summary', 'result')
  }

  const buttons = {next: keep, back, mark, undo, check, finish, return: () => render(true)}
  for (const [name, action] of Object.entries(buttons)) $(name).addEventListener('click', action)
  for (const button of document.querySelectorAll('.reset')) button.addEventListener('click', () => reset(true))

  document.addEventListener('keydown', event => {
    if (view !== 'review' || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.repeat || drag) return
    if (document.activeElement !== document.body && !player.contains(document.activeElement)) return
    const action = {ArrowLeft: keep, ArrowUp: mark, ArrowRight: back, z: undo, Z: undo}[event.key]
    if (typeof action === 'function') {
      event.preventDefault()
      action()
    }
  })

  function settle() {
    drag = null
    current.style.transform = ''
    $('hint').hidden = true
    photo.classList.remove('dragging')
  }

  function intent(dx, dy) {
    if (dy < -48 && -dy > Math.abs(dx)) return 'mark'
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) return 'next'
      if (index > 0) return 'back'
    }
  }

  photo.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || drag || view !== 'review') return
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
    photo.setPointerCapture(e.pointerId)
    photo.classList.add('dragging')
    player.focus({ preventScroll: true })
  })
  photo.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    const action = intent(dx,dy)
    $('hint').hidden = !action
    if (action) $('hint').textContent = gestures[action]
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      current.style.transform = 'translate(' + dx * .53 + 'px,' + Math.min(15,dy * .55) + 'px)'
    }
  })
  photo.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return
    const action = intent(e.clientX - drag.x, e.clientY - drag.y)
    settle()
    if (action) buttons[action]()
  })
  photo.addEventListener('lostpointercapture', settle)
  photo.addEventListener('pointercancel', settle)
  function checkOffer() {
    const now = Date.now()
    $('offer').hidden = now < Date.parse('2026-12-29T06:05:00Z') || now >= Date.parse('2026-12-30T04:45:00Z')
  }
  checkOffer()
  window.addEventListener('pageshow', checkOffer)
  document.addEventListener('visibilitychange', checkOffer)
  reset(false)
})()
