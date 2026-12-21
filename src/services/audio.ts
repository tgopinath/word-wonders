/**
 * Pronunciation service abstraction.
 * Today: browser speech synthesis. Later: recorded native-speaker clips —
 * RecordedFirstPronunciation already plays `audioSrc` when an item has one
 * and falls back to speech synthesis otherwise.
 */
export interface SpeakOptions {
  slow?: boolean
  /** Recorded clip to prefer over synthesis */
  src?: string
}

export interface PronunciationService {
  readonly available: boolean
  speak(text: string, opts?: SpeakOptions): Promise<void>
  stop(): void
  subscribe(fn: (speaking: string | null) => void): () => void
}

type Listener = (speaking: string | null) => void

class SpeechSynthesisPronunciation implements PronunciationService {
  available = typeof window !== 'undefined' && 'speechSynthesis' in window
  private listeners = new Set<Listener>()
  private voice: SpeechSynthesisVoice | null = null
  rate = 0.9

  constructor() {
    if (!this.available) return
    const pick = () => {
      const voices = speechSynthesis.getVoices()
      const prefer = ['Samantha', 'Google US English', 'Karen', 'Daniel', 'Microsoft Aria', 'Microsoft Jenny']
      this.voice =
        prefer.map((n) => voices.find((v) => v.name.includes(n))).find(Boolean) ??
        voices.find((v) => v.lang === 'en-US') ??
        voices.find((v) => v.lang.startsWith('en')) ??
        null
    }
    pick()
    speechSynthesis.addEventListener?.('voiceschanged', pick)
  }

  private emit(v: string | null) { this.listeners.forEach((l) => l(v)) }

  subscribe(fn: Listener) {
    this.listeners.add(fn)
    return () => { this.listeners.delete(fn) }
  }

  stop() {
    if (this.available) speechSynthesis.cancel()
    this.emit(null)
  }

  speak(text: string, opts: SpeakOptions = {}): Promise<void> {
    if (!this.available) return Promise.resolve()
    speechSynthesis.cancel()
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text)
      u.lang = 'en-US'
      if (this.voice) u.voice = this.voice
      u.rate = opts.slow ? 0.55 : this.rate
      u.pitch = 1.1
      let done = false
      const finish = () => {
        if (done) return
        done = true
        this.emit(null)
        resolve()
      }
      u.onstart = () => this.emit(text)
      u.onend = finish
      u.onerror = finish
      this.emit(text)
      speechSynthesis.speak(u)
      // Safety net: some browsers never fire onend
      setTimeout(finish, 1500 + text.length * 160 * (opts.slow ? 1.8 : 1))
    })
  }
}

class RecordedFirstPronunciation implements PronunciationService {
  private tts: SpeechSynthesisPronunciation
  private audio: HTMLAudioElement | null = null
  constructor(tts: SpeechSynthesisPronunciation) { this.tts = tts }
  get available() { return this.tts.available }
  subscribe(fn: Listener) { return this.tts.subscribe(fn) }
  setRate(r: number) { this.tts.rate = r }
  stop() {
    this.audio?.pause()
    this.audio = null
    this.tts.stop()
  }
  async speak(text: string, opts: SpeakOptions = {}) {
    if (opts.src) {
      try {
        this.stop()
        const a = new Audio(opts.src)
        a.playbackRate = opts.slow ? 0.7 : 1
        this.audio = a
        await a.play()
        await new Promise<void>((r) => { a.onended = () => r() })
        return
      } catch {
        // fall through to synthesis when the clip is missing or blocked
      }
    }
    return this.tts.speak(text, opts)
  }
}

export const pronunciation = new RecordedFirstPronunciation(new SpeechSynthesisPronunciation())

/** A device voice for a language code ('ta', 'es'), preferring the given regions (es-ES first for Spanish). */
export function langVoice(lang: string, prefer: string[] = []): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  const voices = speechSynthesis.getVoices()
  const norm = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace('_', '-')
  for (const p of prefer) { const v = voices.find((x) => norm(x) === p.toLowerCase()); if (v) return v }
  return voices.find((v) => norm(v) === lang || norm(v).startsWith(`${lang}-`)) ?? null
}

/** Speak in another language, only when the device has a voice for it. Resolves when done. */
function speakIn(lang: string, prefer: string[], text: string, slow = false): Promise<void> {
  const v = langVoice(lang, prefer)
  if (!v) return Promise.resolve()
  pronunciation.stop()
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text)
    u.voice = v
    u.lang = v.lang
    u.rate = slow ? 0.55 : 0.85
    let done = false
    const finish = () => { if (!done) { done = true; resolve() } }
    u.onend = finish
    u.onerror = finish
    speechSynthesis.speak(u)
    setTimeout(finish, 1500 + text.length * 180 * (slow ? 1.8 : 1))
  })
}

/** Tamil speech, only when the device has a Tamil voice (most Android phones do; many desktops don't). */
export const tamilVoice = () => langVoice('ta')
export function speakTamil(text: string) { void speakIn('ta', [], text) }

/** Spanish speech with an es voice (Spain first, then any Spanish voice), only when the device has one. */
const ES_PREFER = ['es-ES', 'es-MX', 'es-US']
export const spanishVoice = () => langVoice('es', ES_PREFER)
export const speakSpanish = (text: string, slow = false) => speakIn('es', ES_PREFER, text, slow)

/** Re-render when the device's voice list arrives (it loads late in Chrome). */
export function onVoicesChanged(fn: () => void): () => void {
  if (typeof speechSynthesis === 'undefined') return () => {}
  speechSynthesis.addEventListener?.('voiceschanged', fn)
  return () => speechSynthesis.removeEventListener?.('voiceschanged', fn)
}
