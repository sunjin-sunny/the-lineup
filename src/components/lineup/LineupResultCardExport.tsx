import { forwardRef } from 'react'
import type { Ref } from 'react'
import type { LineupResultCardProps } from './LineupResultCard'
import { LINEUP_PUBLIC_URL_DISPLAY } from '../../data/lineupConfig'

// TOP TURN 13.2A: portraitRef gives LineupWipeoutResult imperative access
// to the actual <img> DOM node so it can overwrite `.src` with a
// pre-fetched data URL and await `.decode()` immediately before calling
// toPng() — see handleSaveResult's root-cause comment in
// LineupWipeoutResult.tsx for why the export can no longer trust
// html-to-image's own internal image re-fetch. Passed as a plain prop
// (not a second forwardRef) since a component can only forwardRef one
// ref; attaching a ref object via a normal prop is the standard way to
// reach a second internal node.
export interface LineupResultCardExportProps extends LineupResultCardProps {
  portraitRef: Ref<HTMLImageElement>
}

// TOP TURN 13.1A: a SEPARATE, fixed-size, off-screen composition captured
// by html-to-image instead of the responsive on-screen `LineupResultCard`.
//
// Root cause of the previous (13.1) cropping: html-to-image sizes its
// SVG/foreignObject wrapper from `getImageSize()`, which falls back to the
// LIVE, currently-rendered node's `clientHeight` whenever `options.height`
// is not passed — while `applyStyle()` separately forces `options.width`
// onto the CLONED node before rendering. TOP TURN 13.1 only passed
// `width`, never `height`, so the output box height came from the
// on-screen card's current (viewport-dependent) height, while the clone's
// actual content height changed independently once its width was
// overridden — any mismatch between those two numbers got silently
// clipped, because SVG `foreignObject` clips overflow by default. The fix
// here is to never rely on a live measurement at all: this node has a
// hardcoded CSS width/height (540x960, matching the `width`/`height`
// passed to `toPng()` in LineupWipeoutResult exactly — see
// RESULT_EXPORT_WIDTH/RESULT_EXPORT_HEIGHT there), so the box html-to-image
// captures always matches the box the content is actually laid out in.
//
// Reuses the same props (and thus the same underlying run data) as the
// visible `LineupResultCard` — same brand/character/nickname/stats/reason/
// footer, same visual language (colors, type, pixelated sprite rendering)
// — just recomposed to fill a 9:16 canvas intentionally instead of being
// a compact card. It stays mounted and fully laid out (never
// `display: none`, which would prevent layout/paint and break capture) so
// it's always ready to capture.
//
// The off-screen hiding lives on a WRAPPER (`.lineup-result-export-
// offscreen`), never on `.lineup-result-export` itself — the captured node
// must stay at `position: static`. html-to-image's Chrome-138 workaround
// (STANDARD_STYLE_PROPERTIES in LineupWipeoutResult) inlines every
// standard computed style property onto the html-to-image clone,
// including `position`/`inset`; an earlier version of this component put
// `position: fixed; left: -99999px` directly on the captured node to hide
// it, and that same computed offset got copied onto the clone, rendering
// the whole composition 99999px outside the SVG foreignObject's bounds —
// clipped to nothing, producing a blank PNG. A zero-size, overflow:hidden
// wrapper hides the node from users without ever touching the captured
// node's own `position`.
const LineupResultCardExport = forwardRef<HTMLDivElement, LineupResultCardExportProps>(
  function LineupResultCardExport(
    { nickname, character, rides, waveReached, reason, language, portraitRef },
    ref,
  ) {
    return (
      <div className="lineup-result-export-offscreen" aria-hidden="true">
        <div className="lineup-result-export" lang={language} ref={ref}>
          <div className="lineup-result-export__content">
            <p className="lineup-result-export__brand">THE LINEUP</p>

            <img
              ref={portraitRef}
              className="lineup-result-export__portrait"
              src={character.sprites.wipeout}
              alt=""
            />

            <p className="lineup-result-export__nickname">{nickname}</p>

            <p className="lineup-result-export__stats">
              {rides} RIDES · WAVE {waveReached}
            </p>

            <p className="lineup-result-export__reason">{reason}</p>
          </div>

          <p className="lineup-result-export__footer">
            {LINEUP_PUBLIC_URL_DISPLAY}
          </p>
        </div>
      </div>
    )
  },
)

export default LineupResultCardExport
