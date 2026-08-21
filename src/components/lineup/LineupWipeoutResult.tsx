import { useRef, useState } from 'react'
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
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'error'>(
    'idle',
  )

  async function handleSaveResult() {
    if (!exportCardRef.current || saveState === 'saving') return
    setSaveState('saving')
    try {
      const dataUrl = await toPng(exportCardRef.current, {
        pixelRatio: RESULT_EXPORT_PIXEL_RATIO,
        width: RESULT_EXPORT_WIDTH,
        height: RESULT_EXPORT_HEIGHT,
        backgroundColor: RESULT_CARD_BACKGROUND,
        cacheBust: true,
        includeStyleProperties: STANDARD_STYLE_PROPERTIES,
      })
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = buildResultFilename(nickname, rides)
      link.click()
      setSaveState('idle')
    } catch (error) {
      // Non-secret, developer-facing only — never surfaced to the
      // player beyond the localized fallback message below.
      console.error('[LineupResultCard] PNG export failed', error)
      setSaveState('error')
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

        <button
          type="button"
          className="text-link lineup-wipeout__save-result"
          disabled={saveState === 'saving'}
          onClick={handleSaveResult}
        >
          {saveState === 'saving' ? resultCopy.saving : 'Save Result'}
        </button>

        <button type="button" className="text-link" onClick={onChangeSurfer}>
          Change Surfer
        </button>
      </div>

      {saveState === 'error' && (
        <p className="lineup-wipeout__save-error">{resultCopy.saveFailed}</p>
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
