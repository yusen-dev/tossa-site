(() => {
  'use strict'

  const $ = id => document.getElementById(id)
  const language = document.documentElement.lang || 'en'
  const text = $('year-copy') ? JSON.parse($('year-copy').textContent) : {
    "cover": "A year in photos",
    "credit": "Made with Tossa",
    "loading": "Opening photos…",
    "full": "All months filled",
    "more": "Add photos",
    "count": "{n} of 12 · Tap a photo to reframe, move or replace it",
    "prompt": "Tap any month to add a picture",
    "filled": "{y} collage with {n} of 12 months filled",
    "sample": "Example layout for twelve monthly photos",
    "edit": "Edit",
    "add": "Add",
    "editMonth": "Edit photo for {m}",
    "addMonth": "Add photo for {m}",
    "jpegFail": "Couldn’t prepare the JPEG. Try smaller pictures or free some device memory.",
    "readFail": "Couldn’t open {n}. Try a JPEG or PNG under 40 MB.",
    "extra": "All months filled. Skipped {n} extra.",
    "horizontal": "Reframe left to right",
    "vertical": "Reframe top to bottom",
    "shareFail": "Sharing isn’t available here. Use Save JPEG instead."
  }
  const chooseLabel = $('choose').querySelector('span').textContent
  const exampleLabel = $('caption').textContent
  const months = Array.from({ length: 12 }, (_, i) => new Date(2020, i, 1))
  const monthText = length => {
    const formatter = new Intl.DateTimeFormat(language, { month: length })
    return months.map(date => formatter.format(date))
  }
  const names = monthText('long')
  const short = monthText('short').map(name => name.replace(/\.$/, '').toLocaleUpperCase(language))
  const shots = Array(12).fill(null)
  const count = () => shots.filter(Boolean).length
  const picker = $('picker')
  const poster = $('poster')
  const sample = new Image()
  const palettes = [
    ['#fdfbf5', '#1c292e', '#e7e6df'],
    ['#171b25', '#f4f1e8', '#2c3342'],
    ['#143fc2', '#ffffff', '#3159cf'],
    ['#ffdedc', '#612423', '#f4c9c8']
  ]
  const colors = [...document.querySelectorAll('.colors button')]
  const download = $('download')
  const share = $('share')
  const editor = $('editor')
  const monthButtons = []
  let palette = 0
  let picking = null
  let editing = null
  let busy = false
  let output = null
  let revision = 0
  let exportTimer
  const year = new Date().getFullYear()
  const tell = (message, problem = false) => {
    $('notice').textContent = message
    $('notice').classList.toggle('problem', problem)
  }

  for (let y = year; y >= 1900; y--) $('year').add(new Option(String(y), String(y)))
  names.forEach((name, index) => {
    $('destination').add(new Option(name, String(index)))
    const button = document.createElement('button')
    button.type = 'button'
    button.addEventListener('click', () => shots[index] ? edit(index) : pick(index))
    $('months').append(button)
    monthButtons.push(button)
  })

  function updateControls() {
    const total = count()
    $('choose').disabled = busy || total === 12
    $('choose').querySelector('span').textContent = busy ? text.loading : total === 12 ? text.full : total ? text.more : chooseLabel
    $('reset').hidden = total === 0
    $('reset').disabled = busy
    $('caption').textContent = total
      ? text.count.replace('{n}', total)
      : sample.naturalWidth ? exampleLabel : text.prompt
    poster.setAttribute('aria-label', total ? text.filled.replace('{y}', $('year').value).replace('{n}', total) : text.sample)
    monthButtons.forEach((button, i) => {
      const action = shots[i] ? text.edit : text.add
      button.disabled = busy
      button.dataset.action = action
      button.setAttribute('aria-label', (shots[i] ? text.editMonth : text.addMonth).replace('{m}', names[i]))
    })
  }

  // Keep a reduced raster per month. Only the long dimension ever needs cropping.
  function place(ctx, shot, x, y, focus = shot.focus) {
    const image = shot.image
    const width = Math.min(image.width, image.height * 1.2)
    const height = width / 1.2
    ctx.drawImage(image, Math.max(0, image.width - width) * focus,
      Math.max(0, image.height - height) * focus, width, height, x, y, 648, 540)
  }

  // One layout for the half-size screen preview and the full-size JPEG.
  function draw(target) {
    const ctx = target.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('No drawing context')
    const scale = target.width / 2160
    const [paper, ink, empty] = palettes[palette]
    const showSample = count() === 0 && sample.naturalWidth > 0
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.imageSmoothingQuality = 'high'
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, 2160, 2700)
    ctx.fillStyle = ink
    ctx.textAlign = 'left'
    ctx.font = '700 216px "DM Sans", Arial, sans-serif'
    ctx.fillText($('year').value, 73, 230)
    ctx.textAlign = 'right'
    ctx.font = 'italic 92px Georgia, "Times New Roman", serif'
    ctx.fillText(text.cover, 2076, 219, 1340)

    for (let i = 0; i < 12; i++) {
      const col = i % 3
      const row = Math.floor(i / 3)
      const x = 84 + col * 672
      const y = 298 + row * 564
      const image = shots[i]
      if (image) place(ctx, image, x, y)
      else if (showSample) ctx.drawImage(sample, col * 648, row * 540, 648, 540, x, y, 648, 540)
      else {
        ctx.fillStyle = empty
        ctx.fillRect(x, y, 648, 540)
        if (target === poster) {
          ctx.fillStyle = ink
          ctx.textAlign = 'center'
          ctx.font = '80px Arial, sans-serif'
          ctx.fillText('+', x + 324, y + 290)
        }
      }
      if (!$('labels').checked) continue
      if (image || showSample) {
        const shade = ctx.createLinearGradient(0, y + 363, 0, y + 540)
        shade.addColorStop(0, 'rgba(0,0,0,0)')
        shade.addColorStop(1, 'rgba(0,0,0,0.52)')
        ctx.fillStyle = shade
        ctx.fillRect(x, y + 363, 648, 177)
      }
      ctx.textAlign = 'left'
      ctx.fillStyle = image || showSample ? '#fff' : ink
      ctx.font = '700 47px "DM Sans", Arial, sans-serif'
      ctx.fillText(short[i], x + 29, y + 503)
    }
    ctx.fillStyle = ink
    ctx.textAlign = 'left'
    ctx.font = '700 42px "DM Sans", Arial, sans-serif'
    const range = short[0] + '   —   ' + short[11]
    ctx.fillText(range, 84, 2629)
    const start = 124 + ctx.measureText(range).width
    ctx.font = '700 44px "DM Sans", Arial, sans-serif'
    const credit = $('credit').checked
    const end = credit ? 2036 - ctx.measureText(text.credit).width : 2076
    ctx.fillRect(start, 2612, end - start, 3)
    if (credit) {
      ctx.textAlign = 'right'
      ctx.fillText(text.credit, 2076, 2629)
    }
  }

  function resetOutput() {
    revision++
    clearTimeout(exportTimer)
    if (output) URL.revokeObjectURL(output.url)
    output = null
    download.setAttribute('aria-disabled', 'true')
    download.removeAttribute('href')
    download.removeAttribute('download')
    share.hidden = true
  }

  function refresh() {
    resetOutput()
    updateControls()
    draw(poster)
    if (!count() || busy) return
    const current = revision
    exportTimer = setTimeout(() => makeJPEG(current), 150)
  }

  function makeJPEG(current) {
    const page = document.createElement('canvas')
    const failed = () => {
      if (current === revision) tell(text.jpegFail, true)
    }
    try {
      page.width = 2160
      page.height = 2700
      draw(page)
      page.toBlob(blob => {
        page.width = page.height = 1
        if (current !== revision) return
        if (!blob || blob.type !== 'image/jpeg') return failed()
        const filename = 'year-in-photos-' + $('year').value + '.jpg'
        output = { url: URL.createObjectURL(blob) }
        download.href = output.url
        download.download = filename
        download.removeAttribute('aria-disabled')
        if (navigator.canShare && navigator.share && typeof File === 'function') {
          const file = new File([blob], filename, { type: blob.type })
          if (navigator.canShare({ files: [file] })) {
            output.file = file
            share.hidden = false
          }
        }
      }, 'image/jpeg', 0.94)
    } catch {
      page.width = page.height = 1
      failed()
    }
  }

  function pick(index = null) {
    if (busy) return
    picking = index
    picker.multiple = index === null
    picker.value = ''
    picker.click()
  }

  async function readPicture(file) {
    const raster = /^image\/(jpeg|png|webp|avif|heic|heif)$/i
    if (!raster.test(file.type) && !(file.type === '' && /\.(jpe?g|png|webp|avif|heic|heif)$/i.test(file.name))) throw new Error('format')
    if (!file.size || file.size >= 40 * 1024 * 1024) throw new Error('size')
    const url = URL.createObjectURL(file)
    const original = new Image()
    try {
      original.src = url
      await original.decode()
      const w = original.naturalWidth
      const h = original.naturalHeight
      if (!w || !h) throw new Error('pixels')
      // Downscale before retaining, even for high-resolution camera originals.
      const ratio = Math.min(1, 1500 / Math.max(w, h), Math.max(648 / w, 540 / h))
      const image = document.createElement('canvas')
      image.width = Math.max(1, Math.round(w * ratio))
      image.height = Math.max(1, Math.round(h * ratio))
      const ctx = image.getContext('2d', { alpha: false })
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, image.width, image.height)
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(original, 0, 0, image.width, image.height)
      return { image, focus: 0.5 }
    } finally {
      original.removeAttribute('src')
      URL.revokeObjectURL(url)
    }
  }

  function discard(index) {
    const shot = shots[index]
    if (shot) shot.image.width = shot.image.height = 1
    shots[index] = null
  }

  $('choose').addEventListener('click', () => pick())
  picker.addEventListener('change', async () => {
    const files = [...picker.files]
    picker.value = ''
    if (busy || !files.length) return
    busy = true
    resetOutput()
    updateControls()
    tell('')
    let errors = 0
    let extra = 0
    try {
      for (const file of files) {
        const index = picking === null ? shots.indexOf(null) : picking
        if (index === -1) { extra++; continue }
        try {
          const next = await readPicture(file)
          discard(index)
          shots[index] = next
        } catch {
          errors++
        }
        if (picking !== null) break
      }
    } finally {
      busy = false
      picking = null
      const warnings = []
      if (errors) warnings.push(text.readFail.replace('{n}', errors))
      if (extra) warnings.push(text.extra.replace('{n}', extra))
      tell(warnings.join(' '), warnings.length > 0)
      refresh()
    }
  })

  function cropPreview() {
    const ctx = $('crop').getContext('2d')
    place(ctx, shots[editing], 0, 0, Number($('pan').value) / 100)
  }

  function edit(index) {
    if (busy || !shots[index]) return
    editing = index
    const shot = shots[index]
    $('editor-title').textContent = names[index]
    $('destination').value = String(index)
    $('pan').value = String(shot.focus * 100)
    $('frame').hidden = Math.abs(shot.image.width / shot.image.height - 1.2) < 0.003
    $('pan').setAttribute('aria-label', shot.image.width / shot.image.height > 1.2 ? text.horizontal : text.vertical)
    cropPreview()
    editor.showModal()
  }
  $('pan').addEventListener('input', cropPreview)
  $('apply').addEventListener('click', () => {
    const to = Number($('destination').value)
    const photo = shots[editing]
    photo.focus = Number($('pan').value) / 100
    shots[editing] = shots[to]
    shots[to] = photo
    editor.close()
    tell('')
    refresh()
    monthButtons[to].focus({ preventScroll: true })
  })
  $('replace').addEventListener('click', () => {
    const index = editing
    editor.close()
    pick(index)
  })
  $('remove').addEventListener('click', () => {
    discard(editing)
    editor.close()
    tell('')
    refresh()
  })
  editor.addEventListener('close', () => $('crop').getContext('2d').clearRect(0, 0, 648, 540))
  $('reset').addEventListener('click', () => $('clearing').showModal())
  $('clear').addEventListener('click', () => {
    shots.forEach((_, i) => discard(i))
    $('clearing').close()
    tell('')
    refresh()
  })
  document.querySelectorAll('[data-cancel]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()))
  colors.forEach((button, i) => button.addEventListener('click', () => {
    palette = i
    colors.forEach((item, n) => item.setAttribute('aria-pressed', String(n === i)))
    refresh()
  }))
  for (const id of ['year', 'labels', 'credit']) $(id).addEventListener('change', refresh)
  share.addEventListener('click', async () => {
    if (!output?.file) return
    try {
      await navigator.share({ files: [output.file] })
    } catch (error) {
      if (error.name !== 'AbortError') tell(text.shareFail, true)
    }
  })

  // Copy the published page URL only. Never include the photo data or the current query string.
  const copyTemplate = $('template-copy')
  const template = document.querySelector('link[rel="canonical"]')?.href
  if (copyTemplate && template) {
    const status = $('template-status')
    const fallback = $('template-url')
    let dismiss
    copyTemplate.hidden = false
    copyTemplate.addEventListener('click', async () => {
      clearTimeout(dismiss)
      status.textContent = ''
      fallback.hidden = true
      try {
        await navigator.clipboard.writeText(template)
        status.textContent = copyTemplate.dataset.success
        dismiss = setTimeout(() => { status.textContent = '' }, 4000)
      } catch {
        status.textContent = copyTemplate.dataset.manual
        fallback.value = template
        fallback.hidden = false
        fallback.focus()
        fallback.select()
      }
    })
  }

  sample.onload = () => { if (!count()) refresh() }
  sample.src = document.querySelector('link[rel="preload"][as="image"]').href
  refresh()
  if (document.fonts) document.fonts.ready.then(refresh)
})()
