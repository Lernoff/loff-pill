'use strict'

// CSS handles motion and reversal, including changes to reduced-motion preferences.
function islandPreview(button) {
  function setOpen(open) {
    button.setAttribute('aria-expanded', String(open))
    button.setAttribute('aria-label', open ? button.dataset.collapse : button.dataset.expand)
  }

  button.disabled = false
  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'))
  button.addEventListener('keydown', event => {
    if (event.key === 'Escape') setOpen(false)
  })
}

// Keep native video controls when scripting is disabled. Never auto-play on scroll.
function demo(clip) {
  const video = clip.querySelector('video')
  const control = clip.querySelector('button')
  const example = clip.closest('details')
  // Closing a previous example above the viewport can push the new one
  // off screen. Only adjust for a user action, never on a direct #plus link.
  example.querySelector('summary').addEventListener('click', () => {
    if (example.open || !matchMedia('(max-width: 880px)').matches) return
    requestAnimationFrame(() => {
      if (!example.open) return
      const { top, bottom } = example.getBoundingClientRect()
      if (top < 0 || bottom > innerHeight) example.scrollIntoView({ block: 'start' })
    })
  })

  function nativeControls() {
    const focused = document.activeElement === control
    control.hidden = true
    video.controls = true
    if (focused) video.focus({ preventScroll: true })
  }
  if (!video.canPlayType('video/mp4')) return
  video.controls = false
  control.hidden = false
  control.addEventListener('click', () => {
    // Native controls give the longer walkthrough a timeline and full screen.
    nativeControls()
    video.play().catch(() => { /* The browser's play control remains available. */ })
  })
  video.addEventListener('playing', () => {
    if (!example.open || document.hidden) video.pause()
    clip.classList.add('loaded')
  })
  video.addEventListener('error', nativeControls)
  example.addEventListener('toggle', () => {
    if (!example.open) video.pause()
    else {
      // Older browsers ignore the shared name of the disclosure group.
      for (const other of document.querySelectorAll('.example[open]')) {
        if (other !== example) other.open = false
      }
    }
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause() })
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause()
    }).observe(clip)
  }
}

// The HTML already points to a published release. Use a newer stable one only
// when the corresponding Windows archive really exists in the same repository.
async function updateRelease() {
  if (location.protocol !== 'https:') return
  const repo = 'Lernoff/loff-tablet'
  try {
    const response = await fetch('https://api.github.com/repos/' + repo + '/releases/latest', {
      priority: 'low', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(4500)
    })
    if (!response.ok) return
    const {tag_name: tag, assets, draft, prerelease} = await response.json()
    if (draft || prerelease || !/^v\d+\.\d+(\.\d+)?$/.test(tag)) return
    const current = document.querySelector('[data-version]').textContent
    const version = tag.slice(1)
    if (version.localeCompare(current, 'en', {numeric:true}) <= 0) return
    const base = 'https://github.com/' + repo + '/releases'
    const zip = assets.find(asset => {
      const match = /^LOFF-(\d+\.\d+(?:\.\d+)?)-win64\.zip$/.exec(asset.name)
      return match && (match[1] === version || match[1] + '.0' === version) &&
        asset.browser_download_url === base + '/download/' + tag + '/' + asset.name && asset.size > 0
    })
    if (!zip) return
    document.querySelectorAll('[data-zip]').forEach(link => { link.href = zip.browser_download_url })
    document.querySelectorAll('[data-notes]').forEach(link => { link.href = base + '/tag/' + tag })
    document.querySelectorAll('[data-version]').forEach(el => { el.textContent = version })
  } catch {
    // Offline, API rate limits or timeout: keep both static links intact.
  }
}

islandPreview(document.querySelector('.island'))
document.querySelectorAll('.clip').forEach(demo)
updateRelease()
