// TOP TURN 13.0A: Korean / English copy for The Lineup — deliberately NOT
// a full i18n layer. Brand/game vocabulary (THE LINEUP, HOW TO PLAY,
// LEFT/STOP/RIGHT, WAIT/PADDLE/RIDE/WIPEOUT, CLEAN TAKEOFF, TOP RIDERS,
// character names, etc.) stays hardcoded in English directly in JSX —
// it's part of the game's visual identity, not something either
// language variant should ever change. This module only holds the
// EXPLANATORY copy that actually needs translating so a Korean player
// understands what's happening: the Intro's concept/how-to-play text,
// Character Select's instructions, the Ready headline, each tutorial
// step's instruction, the two hazard-hint sentences, and the
// leaderboard's loading/empty/error fallback states.
//
// Multi-line strings embed a literal `\n` rather than JSX <br/> — the
// consuming component renders them with `white-space: pre-line` (see
// LineupGame.css), so a single-line EN string and a two-line KO string
// share the exact same rendering path with no per-language JSX branching.
//
// Structured as Record<LineupLanguage, LineupCopy> specifically so a
// later turn can add new top-level sections (e.g. `result`, `challenge`
// for the planned Result Card / Save Result / Challenge a Friend
// features) without touching this shape — just add a new key to
// LineupCopy and both language entries below.

export type LineupLanguage = 'ko' | 'en'

export interface LineupCopy {
  intro: {
    concept: string
    readTheWave: string
    makeTheCall: string
    respectTheLineup: string
    keyboardNote: string
    touchNote: string
  }
  characterSelect: {
    chooseSurfer: string
    nicknameLabel: string
  }
  ready: {
    headline: string
  }
  tutorial: {
    // Indexed to match TUTORIAL_WAVES' order in LineupGame.tsx exactly —
    // step titles (READ THE WAVE, DUMP = DON'T GO, PRIORITY, CLEAR THE
    // LINE) stay English in both languages and live only in
    // TUTORIAL_WAVES, not here.
    steps: string[]
    outro: string
  }
  hazard: {
    priority: string
    paddleOut: string
  }
  leaderboard: {
    loading: string
    empty: string
    error: string
  }
  // TOP TURN 13.1: the Save Result button's own transient states — the
  // card's actual content (THE LINEUP, nickname, RIDES/WAVE, the reason
  // text, the footer URL) is either brand vocabulary or raw run data
  // with no per-language difference (see LineupResultCard.tsx), so
  // "Save Result" itself stays hardcoded English like every other CTA
  // in this game; only these two transient/fallback strings genuinely
  // need translating.
  // TOP TURN 13.2: challengeMessage is a function (not a plain string,
  // unlike everything else in this file) because it's the one piece of
  // copy that needs a run value — the player's ride count — interpolated
  // with correct word order per language. "Compete With Friends" itself
  // stays hardcoded English like every other CTA (see
  // LineupWipeoutResult.tsx); only the transient share/copy feedback
  // strings live here.
  result: {
    saving: string
    saveFailed: string
    challengeMessage: (rides: number) => string
    challengeCopied: string
    challengeShareFailed: string
  }
}

export const LINEUP_COPY: Record<LineupLanguage, LineupCopy> = {
  ko: {
    intro: {
      concept: '파도를 읽고.\n라인업을 지키고.\n순간을 잡아라.',
      readTheWave: '파도의 방향과 주변 서퍼를 확인하세요.',
      makeTheCall: '타이밍을 보고 LEFT, STOP, RIGHT 중 하나를 선택하세요.',
      respectTheLineup:
        '피크에 더 가까운 서퍼에게 우선권이 있어요.\n패들아웃 중인 서퍼가 진행 경로를 벗어났다면 그대로 가도 됩니다.',
      keyboardNote: '화면의 버튼으로도 플레이할 수 있어요.',
      touchNote: '화면의 LEFT · STOP · RIGHT 버튼을 사용하세요.',
    },
    characterSelect: {
      chooseSurfer: '서퍼를 선택하세요.',
      nicknameLabel: '라인업에서 사용할 닉네임을 입력하세요.',
    },
    ready: {
      headline: '라인업에 들어왔어요',
    },
    tutorial: {
      steps: [
        '파도가 가까워지면 RIGHT를 누르세요.',
        '파도가 한 번에 무너지면 타지 말고 STOP하세요.',
        '피크에 더 가까운 서퍼에게 우선권이 있습니다. 이럴 땐 STOP하고 양보하세요.',
        '패들아웃 중인 서퍼가 있다면 타지 말고 STOP하세요.',
      ],
      outro: '이제부터는 혼자예요',
    },
    hazard: {
      priority: 'PRIORITY: 피크에 더 가까운 서퍼에게 우선권이 있어요.',
      paddleOut: 'PADDLE OUT: 진행 경로를 비켜주세요.',
    },
    leaderboard: {
      loading: '라인업을 불러오는 중...',
      empty: '아직 기록이 없어요.\n첫 번째 라이더가 되어보세요.',
      error: '지금은 라인업 기록을 불러올 수 없어요.',
    },
    result: {
      saving: '저장 중...',
      saveFailed: '이미지를 저장하지 못했어요. 다시 시도해 주세요.',
      challengeMessage: (rides) =>
        `나는 THE LINEUP에서 ${rides}번 탔어 🌊\n내 기록 깰 수 있어?`,
      challengeCopied: '도전 링크를 복사했어요! 🌊',
      challengeShareFailed: '링크를 공유하지 못했어요. 다시 시도해 주세요.',
    },
  },
  en: {
    intro: {
      concept: 'Read the wave.\nRespect the lineup.\nPick your moment.',
      readTheWave: 'Watch the wave and the surfers around you.',
      makeTheCall: 'Choose LEFT, STOP, or RIGHT before the moment passes.',
      respectTheLineup:
        'Priority surfers have the right of way. Paddle-out surfers may leave your line clear.',
      keyboardNote: 'You can also use the on-screen controls.',
      touchNote: 'Use the on-screen: LEFT · STOP · RIGHT',
    },
    characterSelect: {
      chooseSurfer: 'Choose your surfer and paddle out.',
      nicknameLabel: 'Your Surf Name',
    },
    ready: {
      headline: 'You’re in the lineup',
    },
    tutorial: {
      steps: [
        'Tap RIGHT when the wave gets close.',
        'Press STOP.',
        'Closest surfer to the peak goes first.',
        "Don't take off into a surfer paddling out.",
      ],
      outro: 'YOU’RE ON YOUR OWN',
    },
    hazard: {
      priority: 'Priority: Closest To The Peak',
      paddleOut: 'Paddle Out: Keep The Line Clear',
    },
    leaderboard: {
      loading: 'Loading Lineup...',
      empty: 'No Riders Yet.\nBe The First In The Lineup.',
      error: 'The Lineup Is Quiet Right Now.',
    },
    result: {
      saving: 'Saving...',
      saveFailed: "Couldn't save the image. Please try again.",
      challengeMessage: (rides) =>
        `I got ${rides} rides in THE LINEUP 🌊\nCan you beat my score?`,
      challengeCopied: 'Challenge link copied! 🌊',
      challengeShareFailed: "Couldn't share the link. Please try again.",
    },
  },
}
