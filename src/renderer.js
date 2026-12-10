const listenButton = document.querySelector('#listen-button')
const buttonLabel = document.querySelector('#button-label')
const statusText = document.querySelector('#status')
const volumeControl = document.querySelector('#volume')
const volumeValue = document.querySelector('#volume-value')
const clickEnabled = document.querySelector('#click-enabled')
const keyEnabled = document.querySelector('#key-enabled')
const previewClickButton = document.querySelector('#preview-click')
const previewKeyButton = document.querySelector('#preview-key')
const audioOutputControl = document.querySelector('#audio-output')
const outputStatus = document.querySelector('#output-status')

let listening = false
let audioContext
let selectedOutput = 'default'
const soundBuffers = new Map()
const soundBufferPromises = new Map()
const VOLUME_MULTIPLIER = 2

const savedVolume = Number(localStorage.getItem('clicktone-volume'))
if (Number.isFinite(savedVolume) && savedVolume >= 0 && savedVolume <= 100) {
  volumeControl.value = String(savedVolume)
}
volumeValue.value = `${volumeControl.value}%`
clickEnabled.checked = localStorage.getItem('clicktone-click-enabled') !== 'false'
keyEnabled.checked = localStorage.getItem('clicktone-key-enabled') !== 'false'

function setStatus(status, message = '') {
  statusText.classList.toggle('is-error', status === 'error')
  listenButton.classList.toggle('is-listening', status === 'listening')
  listenButton.disabled = false

  if (status === 'listening') {
    listening = true
    buttonLabel.textContent = 'Dinlemeyi durdur'
    statusText.textContent = 'Açık · Tıklama ve tuş sesleri etkin'
  } else {
    listening = false
    buttonLabel.textContent = 'Dinlemeyi başlat'
    if (status === 'error') {
      statusText.textContent = `Dinleme başlatılamadı: ${message}`
    } else {
      statusText.textContent = 'Kapalı · Pencereyi kapatsan da ClickTone çalışır'
    }
  }
}

function reportError(message) {
  statusText.classList.add('is-error')
  statusText.textContent = message
}

function getAudioContext() {
  if (!audioContext) {
    audioContext = new AudioContext()
  }
  return audioContext
}

function loadSoundBuffer(soundName) {
  if (!soundBufferPromises.has(soundName)) {
    const soundPromise = window.clickTone.getSound(soundName)
      .then((bytes) => getAudioContext().decodeAudioData(bytes.buffer))
      .then((buffer) => {
        soundBuffers.set(soundName, buffer)
        return buffer
      })
      .catch((error) => {
        soundBufferPromises.delete(soundName)
        throw error
      })
    soundBufferPromises.set(soundName, soundPromise)
  }
  return soundBufferPromises.get(soundName)
}

function playSample(soundName, duration, gainScale) {
  const context = getAudioContext()
  const buffer = soundBuffers.get(soundName)
  if (context.state !== 'running' || !buffer) return

  const now = context.currentTime
  const playDuration = Math.min(duration, buffer.duration)
  const source = context.createBufferSource()
  const gain = context.createGain()
  const peak = (Number(volumeControl.value) / 100) * gainScale * VOLUME_MULTIPLIER

  source.buffer = buffer
  gain.gain.setValueAtTime(Math.max(peak, 0.0001), now)
  if (playDuration > 0.025) {
    gain.gain.setValueAtTime(Math.max(peak, 0.0001), now + playDuration - 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + playDuration)
  }
  source.connect(gain)
  gain.connect(context.destination)
  source.start(now, 0, playDuration)
  source.onended = () => {
    source.disconnect()
    gain.disconnect()
  }
}

function prepareEnabledSounds() {
  const sounds = []
  if (clickEnabled.checked) sounds.push(loadSoundBuffer('mouse'))
  if (keyEnabled.checked) sounds.push(loadSoundBuffer('keyboard'))
  return Promise.all(sounds)
}

async function applyAudioOutput(deviceId) {
  const context = getAudioContext()
  if (typeof context.setSinkId !== 'function') {
    throw new Error('Bu sistemde ayrı ses çıkışı seçimi desteklenmiyor.')
  }

  await context.setSinkId(deviceId)
  selectedOutput = deviceId
  localStorage.setItem('clicktone-output', deviceId)
}

async function refreshAudioOutputs() {
  if (!navigator.mediaDevices?.enumerateDevices) {
    audioOutputControl.disabled = true
    outputStatus.textContent = 'Ses çıkışı seçimi bu sistemde kullanılamıyor.'
    return
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices()
    const outputs = devices.filter((device) =>
      device.kind === 'audiooutput' && device.deviceId !== 'default'
    )
    const savedOutput = localStorage.getItem('clicktone-output') || 'default'

    audioOutputControl.replaceChildren(new Option('Sistem varsayılanı', 'default'))
    outputs.forEach((device, index) => {
      audioOutputControl.add(new Option(device.label || `Ses çıkışı ${index + 1}`, device.deviceId))
    })

    const savedOutputExists = savedOutput === 'default'
      || outputs.some((device) => device.deviceId === savedOutput)
    audioOutputControl.value = savedOutputExists ? savedOutput : 'default'
    if (!savedOutputExists) localStorage.removeItem('clicktone-output')

    if (typeof AudioContext.prototype.setSinkId !== 'function') {
      audioOutputControl.disabled = true
      selectedOutput = 'default'
      outputStatus.textContent = 'Çıkış seçimi desteklenmiyor; sistem varsayılanı kullanılıyor.'
      return
    }

    audioOutputControl.disabled = false
    if (!savedOutputExists) {
      selectedOutput = 'default'
      outputStatus.textContent = 'Kaydedilen aygıt bulunamadı; sistem varsayılanı kullanılıyor.'
      return
    }

    if (savedOutput !== 'default') {
      try {
        await applyAudioOutput(savedOutput)
      } catch (error) {
        audioOutputControl.value = 'default'
        selectedOutput = 'default'
        localStorage.removeItem('clicktone-output')
        outputStatus.textContent = `Kaydedilen ses çıkışı kullanılamadı: ${error.message}`
        return
      }
    } else {
      selectedOutput = 'default'
    }
    outputStatus.textContent = 'Uygulama seviyesi ayrı ayarlanır; sistem sessizi yine geçerlidir.'
  } catch (error) {
    audioOutputControl.disabled = true
    outputStatus.textContent = `Ses aygıtları listelenemedi: ${error.message}`
  }
}

listenButton.addEventListener('click', async () => {
  listenButton.disabled = true
  statusText.classList.remove('is-error')

  try {
    if (listening) {
      await window.clickTone.setListening(false)
    } else {
      const context = getAudioContext()
      await context.resume()
      await prepareEnabledSounds()
      await window.clickTone.setListening(true)
    }
  } catch (error) {
    listenButton.disabled = false
    reportError(`Ses başlatılamadı: ${error instanceof Error ? error.message : String(error)}`)
  }
})

async function previewSound(button, soundName, gainScale) {
  button.disabled = true
  try {
    await getAudioContext().resume()
    const buffer = await loadSoundBuffer(soundName)
    playSample(soundName, buffer.duration, gainScale)
  } catch (error) {
    reportError(`Örnek ses çalınamadı: ${error instanceof Error ? error.message : String(error)}`)
  } finally {
    button.disabled = false
  }
}

previewClickButton.addEventListener('click', () => previewSound(previewClickButton, 'mouse', 0.55))
previewKeyButton.addEventListener('click', () => previewSound(previewKeyButton, 'keyboard', 0.45))

volumeControl.addEventListener('input', () => {
  volumeValue.value = `${volumeControl.value}%`
  localStorage.setItem('clicktone-volume', volumeControl.value)
})

clickEnabled.addEventListener('change', () => {
  localStorage.setItem('clicktone-click-enabled', String(clickEnabled.checked))
  if (clickEnabled.checked && listening) {
    loadSoundBuffer('mouse').catch((error) => {
      reportError(`Fare sesi yüklenemedi: ${error instanceof Error ? error.message : String(error)}`)
    })
  }
})

keyEnabled.addEventListener('change', () => {
  localStorage.setItem('clicktone-key-enabled', String(keyEnabled.checked))
  if (keyEnabled.checked && listening) {
    loadSoundBuffer('keyboard').catch((error) => {
      reportError(`Klavye sesi yüklenemedi: ${error instanceof Error ? error.message : String(error)}`)
    })
  }
})

audioOutputControl.addEventListener('change', async () => {
  const previousOutput = selectedOutput
  audioOutputControl.disabled = true
  try {
    await applyAudioOutput(audioOutputControl.value)
    outputStatus.textContent = 'Çıkış aygıtı değiştirildi; sistem sessizi yine geçerlidir.'
  } catch (error) {
    audioOutputControl.value = previousOutput
    outputStatus.textContent = `Ses çıkışı değiştirilemedi: ${error.message}`
  } finally {
    audioOutputControl.disabled = false
  }
})

window.clickTone.onStatus(({ status, message }) => setStatus(status, message))
window.clickTone.onInput((type) => {
  if (type === 'click' && clickEnabled.checked) playSample('mouse', soundBuffers.get('mouse')?.duration ?? 0, 0.55)
  if (type === 'key' && keyEnabled.checked) playSample('keyboard', 0.18, 0.45)
})

refreshAudioOutputs()
