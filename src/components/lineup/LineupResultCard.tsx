import { forwardRef } from 'react'
import type { LineupCharacter } from '../../data/lineupCharacters'
import type { LineupLanguage } from '../../data/lineupCopy'
import { LINEUP_PUBLIC_URL_DISPLAY } from '../../data/lineupConfig'

// TOP TURN 13.1: the shareable result card shown on the wipeout screen —
// presentational only, and deliberately built from the same plain run
// data LineupWipeoutResult already has (nickname/character/rides/
// waveReached/reason), NEVER from leaderboard rank, submittedScore, or
// the current-row highlight — a run outside the Top 10 must still be
// able to save a result image. LineupWipeoutResult owns the export ref
// (forwarded here) and the Save Result button/state; this component
// never calls html-to-image itself.
//
// `language` only ever sets the root's `lang` attribute (correct
// semantics for a card whose nickname/reason text may be Korean) — every
// visible string here is either brand vocabulary (THE LINEUP, RIDES,
// WAVE) that stays English in both languages, or raw prop data. See
// lineupCopy.ts's `result` section for the two genuinely-localized
// strings (the Saving.../failure copy), which live in
// LineupWipeoutResult instead since they describe the *button*, not the
// card's own content.
export interface LineupResultCardProps {
  nickname: string
  character: LineupCharacter
  rides: number
  waveReached: number
  reason: string
  language: LineupLanguage
}

const LineupResultCard = forwardRef<HTMLDivElement, LineupResultCardProps>(
  function LineupResultCard(
    { nickname, character, rides, waveReached, reason, language },
    ref,
  ) {
    return (
      <div className="lineup-result-card" lang={language} ref={ref}>
        <p className="lineup-result-card__brand">THE LINEUP</p>

        <img
          className="lineup-result-card__portrait"
          src={character.sprites.wipeout}
          alt={`${character.label} wiped out`}
        />

        <p className="lineup-result-card__nickname">{nickname}</p>

        <p className="lineup-result-card__stats">
          {rides} RIDES · WAVE {waveReached}
        </p>

        <p className="lineup-result-card__reason">{reason}</p>

        <p className="lineup-result-card__footer">
          {LINEUP_PUBLIC_URL_DISPLAY}
        </p>
      </div>
    )
  },
)

export default LineupResultCard
