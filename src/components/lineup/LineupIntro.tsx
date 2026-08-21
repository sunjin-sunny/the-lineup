import {
  POSE_GUIDE_CHARACTER,
  POSE_GUIDE_ENTRIES,
} from '../../data/lineupCharacters'

const BASE = import.meta.env.BASE_URL
// Same key visual used on the AI Wave Lab project-detail page for The
// Lineup (public/images/the-lineup-key-visual.png there) — copied over
// unmodified rather than redesigned, so a first-time player sees the
// same artwork whichever entry point they arrive from.
const KEY_VISUAL_SRC = `${BASE}images/the-lineup-key-visual.png`

// TOP TURN 13.0: the entry screen shown once, before Character Select —
// presentational only. LineupGame keeps owning `phase` and every other
// piece of game state; this component only renders static content and
// calls back up through `onStart` when the player is ready to move on.
// The page's own "THE LINEUP" <h1> is rendered by LineupGame itself
// (shown for every non-playing phase), so this component starts with the
// concept tagline rather than repeating the title.
interface LineupIntroProps {
  onStart: () => void
}

function LineupIntro({ onStart }: LineupIntroProps) {
  // Local alias: TypeScript only narrows a `poseGuideCharacter && (...)`
  // guard across the .map() closure below for a plain same-scope
  // `const` — an imported binding doesn't qualify for that narrowing,
  // even though it's exactly as immutable.
  const poseGuideCharacter = POSE_GUIDE_CHARACTER

  return (
    <div className="lineup-intro">
      <p className="lineup-intro__concept">
        Read the wave.
        <br />
        Respect the lineup.
        <br />
        Pick your moment.
      </p>

      <div className="lineup-intro__layout">
        <img
          className="lineup-intro__visual"
          src={KEY_VISUAL_SRC}
          alt="Pixel-art surfers paddling out, waiting their turn, and taking off on a wave in The Lineup"
        />

        <div className="lineup-intro__panel">
          <div className="lineup-intro__how-to">
            <p className="lineup-intro__section-title">How To Play</p>

            <div className="lineup-intro__how-to-item">
              <p className="lineup-intro__how-to-heading">Read The Wave</p>
              <p className="lineup-intro__how-to-text">
                Watch the wave and the surfers around you.
              </p>
            </div>

            <div className="lineup-intro__how-to-item">
              <p className="lineup-intro__how-to-heading">Make The Call</p>
              <p className="lineup-intro__how-to-text">
                Choose LEFT, STOP, or RIGHT before the moment passes.
              </p>
            </div>

            <div className="lineup-intro__how-to-item">
              <p className="lineup-intro__how-to-heading">
                Respect The Lineup
              </p>
              <p className="lineup-intro__how-to-text">
                Priority surfers have the right of way. Paddle-out surfers
                may leave your line clear.
              </p>
            </div>
          </div>

          {/* TOP TURN 13.0: two mutually-exclusive control explanations,
              switched by a CSS media query (see .lineup-intro__controls--*
              in LineupGame.css) — not JS device detection, so it responds
              to actual viewport width the same way the rest of the game's
              mobile/desktop treatment already does. */}
          <div className="lineup-intro__controls lineup-intro__controls--desktop">
            <p className="lineup-intro__section-title">Keyboard Controls</p>

            <div className="lineup-intro__keys">
              <span className="lineup-intro__key-row">
                <span className="lineup-intro__keycap" aria-hidden="true">
                  ←
                </span>
                LEFT
              </span>
              <span className="lineup-intro__key-row">
                <span
                  className="lineup-intro__keycap lineup-intro__keycap--wide"
                  aria-hidden="true"
                >
                  SPACE
                </span>
                STOP
              </span>
              <span className="lineup-intro__key-row">
                <span className="lineup-intro__keycap" aria-hidden="true">
                  →
                </span>
                RIGHT
              </span>
            </div>

            <p className="lineup-intro__controls-note">
              You can also use the on-screen controls.
            </p>
          </div>

          <div className="lineup-intro__controls lineup-intro__controls--mobile">
            <p className="lineup-intro__section-title">Touch Controls</p>
            <p className="lineup-intro__controls-note">
              Use the on-screen: LEFT · STOP · RIGHT
            </p>
          </div>
        </div>
      </div>

      {poseGuideCharacter && (
        <div className="lineup-intro__poses">
          <p className="lineup-intro__section-title">Know Your Surfer</p>

          <div className="lineup-intro__poses-grid">
            {POSE_GUIDE_ENTRIES.map((entry) => (
              <div key={entry.spriteKey} className="lineup-intro__pose">
                <img
                  className="lineup-intro__pose-sprite"
                  src={poseGuideCharacter.sprites[entry.spriteKey]}
                  alt={`${poseGuideCharacter.name} — ${entry.label}`}
                />
                <p className="lineup-intro__pose-label">{entry.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        className="project-cta project-cta--primary lineup-intro__cta"
        onClick={onStart}
      >
        Let's Paddle Up →
      </button>
    </div>
  )
}

export default LineupIntro
