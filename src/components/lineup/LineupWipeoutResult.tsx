import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import LineupLeaderboard from './LineupLeaderboard'
import LineupResultCard from './LineupResultCard'
import LineupResultCardExport from './LineupResultCardExport'
import type { LineupCharacter } from '../../data/lineupCharacters'
import type { LineupCopy, LineupLanguage } from '../../data/lineupCopy'
import type { LineupScore } from '../../lib/lineupLeaderboard'

// TOP TURN 11.3D: extracted from LineupGame's `phase === 'wipeout'` JSX,
// verbatim — presentational only. LineupGame keeps owning phase
// orchestration, the leaderboard submit-then-fetch lifecycle
// (scoreSubmittedRef, submitLineupScore/getTopLineupScores), and the
// Try Again / Change Surfer state-transition logic behind the callbacks
// below; this component only renders the current result and calls back
// up. LineupLeaderboard is reused here (not re-inlined) the same way
// LineupHUD/LineupControls are reused inside LineupStage.
// TOP TURN 13.0A: Wipeout/Rides/Try Again/Change Surfer all stay
// hardcoded English in both languages (brand vocabulary + explicitly
// permitted button copy) — `leaderboardCopy` is only threaded through to
// LineupLeaderboard, which needs its loading/empty/error fallback text.
// TOP TURN 13.1: also owns the Save Result export — this is genuinely
// local, ephemeral UI state (did the last PNG export succeed?), not
// anything LineupGame or the leaderboard needs to know about, so
// `exportCardRef`/`saveState` live here rather than being threaded down
// from the parent. `waveReached` is the same `waveNumber` value LineupGame
// already submits to Supabase (see its submit-then-fetch effect) — the
// result card must reflect the player's own direct run data, never
// leaderboard rank or the current-row highlight (a run outside the Top
// 10 must still be able to save an image).
// TOP TURN 13.2: establishes the final result-screen CTA hierarchy
// (Try Again primary / Save Result + Compete With Friends secondary /
// Change Surfer tertiary — see the CSS classes below and LineupGame.css)
// and fixes Save Result on iOS, where a plain `<a download>` of a data
// URL is silently a no-op (iOS Safari doesn't honor `download` for
// triggering a save, and there's no Photos-library write path via a bare
// anchor at all). Both Save Result and the new Compete With Friends CTA
// now try `navigator.share` first (native share sheet — the only
// reliable way to reach "Save Image" on iOS) and fall back to the
// existing anchor-download / clipboard-copy behavior when unsupported.
// The Result Card/export composition itself (LineupResultCard.tsx,
// LineupResultCardExport.tsx, RESULT_EXPORT_WIDTH/HEIGHT/PIXEL_RATIO
// below) is unchanged — locked per this turn's instructions.
// TOP TURN 13.2A: two real-device fixes on top of 13.2.
// (1) Desktop macOS Chrome also implements navigator.share/canShare with
// files, so Save Result was opening the native share sheet on desktop
// too — nearly indistinguishable from Compete With Friends. File-share
// *capability* alone was never a reliable "is this a phone" signal;
// isCoarsePointerDevice() below gates the share path on the primary
// input device's precision instead, so a MacBook trackpad/mouse (fine
// pointer) always gets a direct download and a real touchscreen (coarse
// pointer) gets the native share sheet.
// (2) Real iPhone QA showed the exported PNG rendered everything except
// the surfer character. Root cause (verified by reading html-to-image's
// own source, node_modules/html-to-image/lib/dataurl.js): when an
// exported <img>'s src isn't already a data: URL, html-to-image tries to
// re-fetch and inline it itself during SVG serialization
// (embedImageNode → resourceToDataURL) — but that internal fetch is
// wrapped in a try/catch that, on ANY failure, silently falls back to
// `options.imagePlaceholder || ''` (we never set imagePlaceholder) and
// only `console.warn`s; it never throws or rejects toPng(). That
// produced exactly the observed symptom: a "successful" export with
// `<img src="">` where the character should be, no error anywhere the
// app could see. handleSaveResult now resolves the character sprite to
// a data URL itself, sets it directly on the export <img>, and awaits
// its decode() BEFORE calling toPng() — once the src is already a data:
// URL, html-to-image's own isDataUrl() check skips that fetch path
// entirely, so the export no longer depends on it succeeding at all.
interface LineupWipeoutResultProps {
  character: LineupCharacter
  nickname: string
  rides: number
  waveReached: number
  reason: string
  language: LineupLanguage
  onTryAgain: () => void
  onChangeSurfer: () => void
  leaderboardStatus: 'idle' | 'loading' | 'ready' | 'error'
  leaderboardEntries: LineupScore[]
  submittedScore: LineupScore | null
  leaderboardCopy: LineupCopy['leaderboard']
  resultCopy: LineupCopy['result']
}

// Sanitizes only the filename — the nickname rendered inside the card
// itself is never altered. Allows Hangul (나-힣) through since nicknames
// can legitimately be Korean; collapses everything else (spaces,
// symbols) to a single hyphen and trims the ends, falling back to
// "surfer" if that leaves nothing.
function buildResultFilename(nickname: string, rides: number): string {
  const safeNickname =
    nickname
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9가-힣]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'surfer'
  return `the-lineup-${safeNickname}-${rides}-rides.png`
}

// TOP TURN 13.2: the plain public game URL Compete With Friends shares —
// deliberately no query params/challenge token (see the top-of-file
// note): a friend who opens this always lands on the normal Intro.
const LINEUP_URL = 'https://sunjin-sunny.github.io/the-lineup/'

// Converts the toPng() data URL into a File for navigator.share/
// canShare's file-sharing path. fetch() on a data: URL never hits the
// network — this is just the standard way to get a Blob out of one
// without hand-rolling base64 decoding, and it works on iOS Safari.
async function dataUrlToFile(dataUrl: string, filename: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob()
  return new File([blob], filename, { type: 'image/png' })
}

// TOP TURN 13.2A: the same fetch→Blob→FileReader technique html-to-image
// itself uses internally (see resourceToDataURL in
// node_modules/html-to-image/lib/dataurl.js) to inline external images —
// done explicitly here and awaited before toPng() runs, instead of
// trusting html-to-image's own internal re-fetch during SVG
// serialization to succeed. See the top-of-file note and
// handleSaveResult for the full root-cause writeup.
async function assetToDataUrl(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to fetch export asset: ${url} (${response.status})`)
  }
  const blob = await response.blob()
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () =>
      reject(reader.error ?? new Error('FileReader failed to read export asset'))
    reader.onloadend = () => resolve(reader.result as string)
    reader.readAsDataURL(blob)
  })
}

// TOP TURN 13.2A: `pointer: coarse` reflects the PRIMARY pointing
// device's precision — a mouse/trackpad is `fine`, a touchscreen is
// `coarse`. Deliberately not UA/platform sniffing (brittle, easy to spoof
// and drift out of date) and not file-share capability alone (macOS
// Chrome supports navigator.share/canShare with files too — see the
// top-of-file note on why that alone isn't a reliable "is this mobile"
// signal).
function isCoarsePointerDevice(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches
  )
}

// Matches .lineup-result-export's own background (see LineupGame.css) —
// html-to-image's own backgroundColor is a safety net during
// rasterization, not the composition's real background.
const RESULT_CARD_BACKGROUND = '#efe6d2'

// TOP TURN 13.1A: must exactly match .lineup-result-export's own hardcoded
// CSS width/height. html-to-image sizes its SVG/foreignObject capture box
// from these two numbers (falling back to a *live* clientWidth/
// clientHeight measurement of the original node whenever either is
// omitted) — passing both, matched exactly to the export node's own fixed
// size, is what makes the output deterministic and immune to the
// mismatch-driven cropping bug from TOP TURN 13.1 (see
// LineupResultCardExport.tsx for the full root-cause writeup). At
// pixelRatio 2 this produces the target 1080x1920 Instagram Story PNG.
const RESULT_EXPORT_WIDTH = 540
const RESULT_EXPORT_HEIGHT = 960
const RESULT_EXPORT_PIXEL_RATIO = 2

// Chrome 138+ started including CSS custom properties in
// getComputedStyle() results (tracked at crbug.com/41451306 — Firefox/
// Safari already did). html-to-image inlines every computed-style
// property onto every cloned node; since this game defines its design
// tokens (--sand, --ocean, --navy, etc.) on :root, they now show up in
// every single element's computed style and make export take 20+
// seconds or effectively hang (see bubkoo/html-to-image#542, confirmed
// by a Chrome engineer with this exact fix). Restricting to the
// standard (non "--"-prefixed) property names, computed once, is the
// verified workaround — cheap enough to just do on module load rather
// than caching behind a lazy getter.
const STANDARD_STYLE_PROPERTIES = Array.from(
  getComputedStyle(document.documentElement),
).filter((name) => !name.startsWith('--'))

function LineupWipeoutResult({
  character,
  nickname,
  rides,
  waveReached,
  reason,
  language,
  onTryAgain,
  onChangeSurfer,
  leaderboardStatus,
  leaderboardEntries,
  submittedScore,
  leaderboardCopy,
  resultCopy,
}: LineupWipeoutResultProps) {
  const exportCardRef = useRef<HTMLDivElement>(null)
  const exportPortraitRef = useRef<HTMLImageElement>(null)
  const [saveState, setSaveState] = useState<'idle' | 'saving'>('idle')
  const [competeState, setCompeteState] = useState<'idle' | 'sharing'>('idle')
  // TOP TURN 13.2: one shared compact feedback slot for both result
  // actions (per this turn's spec — a single mechanism, not one error
  // paragraph per button). Auto-dismisses itself; see the effect below.
  const [feedback, setFeedback] = useState<
    { tone: 'success' | 'error'; text: string } | null
  >(null)

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(null), 3200)
    return () => window.clearTimeout(timer)
  }, [feedback])

  // AbortError means the player cancelled the native share sheet — that
  // is not a failure, so both handlers below check for it explicitly and
  // return to idle silently rather than falling through to the shared
  // failure feedback.
  function isShareAbort(error: unknown): boolean {
    return error instanceof Error && error.name === 'AbortError'
  }

  async function handleSaveResult() {
    if (!exportCardRef.current || saveState === 'saving') return
    setSaveState('saving')
    setFeedback(null)
    try {
      // TOP TURN 13.2A: resolve the character sprite to a data URL and
      // wait for it to actually decode BEFORE calling toPng() — see the
      // top-of-file note for why the export can no longer depend on
      // html-to-image's own internal image re-fetch succeeding. A
      // failure here throws straight into the catch below, which stops
      // the export entirely rather than silently producing a
      // character-less "success".
      if (!exportPortraitRef.current) {
        throw new Error('Export portrait image not mounted')
      }
      const portraitDataUrl = await assetToDataUrl(character.sprites.wipeout)
      exportPortraitRef.current.src = portraitDataUrl
      if (typeof exportPortraitRef.current.decode === 'function') {
        await exportPortraitRef.current.decode()
      }
      if (!exportPortraitRef.current.naturalWidth) {
        throw new Error('Export portrait image failed to decode (naturalWidth is 0)')
      }
      if (document.fonts) {
        await document.fonts.ready
      }

      const dataUrl = await toPng(exportCardRef.current, {
        pixelRatio: RESULT_EXPORT_PIXEL_RATIO,
        width: RESULT_EXPORT_WIDTH,
        height: RESULT_EXPORT_HEIGHT,
        backgroundColor: RESULT_CARD_BACKGROUND,
        cacheBust: true,
        includeStyleProperties: STANDARD_STYLE_PROPERTIES,
      })
      const filename = buildResultFilename(nickname, rides)

      // TOP TURN 13.2A: native file sharing only on a coarse (touch)
      // primary pointer — see isCoarsePointerDevice's own comment for why
      // file-share capability alone isn't enough. A desktop mouse/
      // trackpad always falls through to the direct download below.
      if (
        isCoarsePointerDevice() &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function'
      ) {
        const file = await dataUrlToFile(dataUrl, filename)
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file] })
            setSaveState('idle')
            return
          } catch (shareError) {
            if (isShareAbort(shareError)) {
              setSaveState('idle')
              return
            }
            throw shareError
          }
        }
      }

      // Desktop (or a touch device without file-share support): direct
      // download, unchanged from TOP TURN 13.1.
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = filename
      link.click()
      setSaveState('idle')
    } catch (error) {
      // Non-secret, developer-facing only — never surfaced to the
      // player beyond the localized fallback message below.
      console.error('[LineupResultCard] PNG export/share failed', error)
      setSaveState('idle')
      setFeedback({ tone: 'error', text: resultCopy.saveFailed })
    }
  }

  async function handleCompete() {
    if (competeState === 'sharing') return
    setCompeteState('sharing')
    setFeedback(null)
    try {
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({
            text: resultCopy.challengeMessage(rides),
            url: LINEUP_URL,
          })
          setCompeteState('idle')
          return
        } catch (shareError) {
          if (isShareAbort(shareError)) {
            setCompeteState('idle')
            return
          }
          throw shareError
        }
      }

      // Fallback: desktop/unsupported-browser clipboard copy.
      await navigator.clipboard.writeText(LINEUP_URL)
      setCompeteState('idle')
      setFeedback({ tone: 'success', text: resultCopy.challengeCopied })
    } catch (error) {
      console.error('[LineupWipeoutResult] Compete share failed', error)
      setCompeteState('idle')
      setFeedback({ tone: 'error', text: resultCopy.challengeShareFailed })
    }
  }

  return (
    <div className="lineup-wipeout">
      <img
        className="lineup-wipeout__portrait"
        src={character.sprites.wipeout}
        alt={`${character.label} wiped out`}
      />

      <p className="lineup-wipeout__headline">Wipeout</p>

      <p className="lineup-wipeout__character">{character.label}</p>
      <p className="lineup-wipeout__nickname">{nickname}</p>

      <p className="lineup-wipeout__rides">Rides: {rides}</p>
      <p className="lineup-wipeout__reason">{reason}</p>

      <LineupResultCard
        nickname={nickname}
        character={character}
        rides={rides}
        waveReached={waveReached}
        reason={reason}
        language={language}
      />

      {/* TOP TURN 13.1A: off-screen only — never visible, exists purely
          so Save Result has a fixed-size 9:16 composition to capture. See
          LineupResultCardExport.tsx / RESULT_EXPORT_WIDTH/HEIGHT above. */}
      <LineupResultCardExport
        ref={exportCardRef}
        portraitRef={exportPortraitRef}
        nickname={nickname}
        character={character}
        rides={rides}
        waveReached={waveReached}
        reason={reason}
        language={language}
      />

      <div className="lineup-wipeout__actions">
        <button
          type="button"
          className="project-cta project-cta--primary lineup-game__start"
          onClick={onTryAgain}
        >
          Try Again
        </button>

        <div className="lineup-wipeout__secondary-actions">
          <button
            type="button"
            className="project-cta lineup-wipeout__secondary-action"
            disabled={saveState === 'saving'}
            onClick={handleSaveResult}
          >
            {saveState === 'saving' ? resultCopy.saving : 'Save Result'}
          </button>

          <button
            type="button"
            className="project-cta lineup-wipeout__secondary-action"
            disabled={competeState === 'sharing'}
            onClick={handleCompete}
          >
            Compete With Friends
          </button>
        </div>

        <button
          type="button"
          className="text-link lineup-wipeout__change-surfer"
          onClick={onChangeSurfer}
        >
          Change Surfer
        </button>
      </div>

      {feedback && (
        <p
          className={`lineup-wipeout__feedback lineup-wipeout__feedback--${feedback.tone}`}
          role="status"
          aria-live="polite"
        >
          {feedback.text}
        </p>
      )}

      {/* TOP TURN 10.2: extends the existing wipeout screen — not a
          separate route/modal. */}
      <LineupLeaderboard
        status={leaderboardStatus}
        entries={leaderboardEntries}
        submittedScore={submittedScore}
        copy={leaderboardCopy}
      />
    </div>
  )
}

export default LineupWipeoutResult
