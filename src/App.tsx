import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import rawChallenges from './challenges.json'
import { applyVimCommand, normalizeBufferState, type VimMode, type VimState } from './vimEngine'

type FeedbackType = 'correct' | 'wrong' | 'timeup'

type Difficulty = 'easy' | 'normal' | 'hard'

type Challenge = {
  id: string
  difficulty: Difficulty
  task: string
  code: string[]
  cursorLine: number
  cursorColumn?: number
  answer: string
  hint: string
  description: string
  undoTo?: {
    code: string[]
    cursorLine: number
    cursorColumn?: number
  }
}

const TOTAL_TIME = 10

const ALL_CHALLENGES = rawChallenges as Challenge[]

type Feedback = {
  type: FeedbackType
  message: string
}

type Phase = 'start' | 'play' | 'result'

type SessionSettings = {
  random: boolean
  count: number
  difficulty: 'all' | Difficulty
  copyMode: boolean
}

const MISSED_STORAGE_KEY = 'vim-master.missed-ids'

function uniqueStrings(items: string[]): string[] {
  return Array.from(new Set(items))
}

function safeParseStringArray(raw: string | null): string[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((value): value is string => typeof value === 'string')
  } catch {
    return []
  }
}

function createInitialVimState(challenge: Challenge, previous: VimState | null): VimState {
  const buffer = normalizeBufferState({
    lines: challenge.code,
    cursorLine: challenge.cursorLine,
    cursorColumn: challenge.cursorColumn ?? 1,
    mode: 'NORMAL',
  })

  const undoStack = challenge.undoTo
    ? [
        normalizeBufferState({
          lines: challenge.undoTo.code,
          cursorLine: challenge.undoTo.cursorLine,
          cursorColumn: challenge.undoTo.cursorColumn ?? 1,
          mode: 'NORMAL',
        }),
      ]
    : []

  let registerLine = previous?.registerLine ?? null
  if (challenge.answer === 'p' && registerLine == null) {
    registerLine = buffer.lines[buffer.cursorLine] ?? ''
  }

  return {
    buffer,
    registerLine,
    undoStack,
  }
}

function modeLabel(mode: VimMode): string {
  switch (mode) {
    case 'INSERT':
      return '-- INSERT --'
    case 'VISUAL_LINE':
      return '-- VISUAL LINE --'
    default:
      return '-- NORMAL --'
  }
}

function App() {
  const [phase, setPhase] = useState<Phase>('start')
  const [settings, setSettings] = useState<SessionSettings>({
    random: true,
    count: Math.min(10, ALL_CHALLENGES.length),
    difficulty: 'all',
    copyMode: false,
  })
  const [sessionChallenges, setSessionChallenges] = useState<Challenge[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [input, setInput] = useState('')
  const [score, setScore] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [usedHint, setUsedHint] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME)
  const [isTimeUp, setIsTimeUp] = useState(false)
  const [totalTime, setTotalTime] = useState(0)
  const [missedThisRun, setMissedThisRun] = useState<string[]>([])
  const [storedMissed, setStoredMissed] = useState<string[] | null>(null)
  const [vimState, setVimState] = useState<VimState | null>(null)
  const startTimeRef = useRef<number | null>(null)
  const [locked, setLocked] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const challenge = sessionChallenges[currentIndex]
  const displayNumber = Math.min(currentIndex + 1, sessionChallenges.length)
  const progressPercent = phase === 'result'
    ? 100
    : Math.min(100, (displayNumber / Math.max(1, sessionChallenges.length)) * 100)

  const maxScore = sessionChallenges.length * 10

  const timerTone = useMemo(() => {
    if (timeLeft <= 3) return 'danger'
    if (timeLeft <= 5) return 'warning'
    return 'safe'
  }, [timeLeft])

  const addMissed = useCallback((id: string) => {
    setMissedThisRun((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }, [])

  const registerTimeSpent = useCallback(() => {
    const startTime = startTimeRef.current
    if (startTime == null) return
    const elapsed = (Date.now() - startTime) / 1000
    setTotalTime((prev) => prev + elapsed)
    startTimeRef.current = null
  }, [])

  const prepareForChallenge = useCallback((nextChallenge: Challenge) => {
    setInput('')
    setShowHint(false)
    setUsedHint(false)
    setFeedback(null)
    setIsTimeUp(false)
    setLocked(false)
    setTimeLeft(TOTAL_TIME)
    startTimeRef.current = Date.now()
    setVimState((prev) => createInitialVimState(nextChallenge, prev))
  }, [])

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => {
      const nextIndex = prev + 1
      const nextChallenge = sessionChallenges[nextIndex]
      if (!nextChallenge) {
        setPhase('result')
        return prev
      }
      prepareForChallenge(nextChallenge)
      return nextIndex
    })
  }, [prepareForChallenge, sessionChallenges])

  const startSession = useCallback(
    (requestedChallenges: Challenge[], nextSettings: SessionSettings) => {
      if (requestedChallenges.length === 0) return
      const count = Math.max(1, Math.min(nextSettings.count, requestedChallenges.length))
      const picked = requestedChallenges.slice(0, count)

      setSettings((prev) => ({ ...prev, ...nextSettings, count }))
      setSessionChallenges(picked)
      setCurrentIndex(0)
      setScore(0)
      setTotalTime(0)
      setMissedThisRun([])
      setPhase('play')
      startTimeRef.current = Date.now()
      setVimState(null)
      prepareForChallenge(picked[0] as Challenge)
    },
    [prepareForChallenge],
  )

  const buildChallenges = useCallback((nextSettings: SessionSettings): Challenge[] => {
    const filtered =
      nextSettings.difficulty === 'all'
        ? ALL_CHALLENGES.slice()
        : ALL_CHALLENGES.filter((c) => c.difficulty === nextSettings.difficulty)

    if (!nextSettings.random) return filtered
    const shuffled = filtered.slice()
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1))
      const temp = shuffled[index]
      shuffled[index] = shuffled[swapIndex] as Challenge
      shuffled[swapIndex] = temp as Challenge
    }
    return shuffled
  }, [])

  const handleStart = () => {
    const built = buildChallenges(settings)
    if (built.length === 0) return
    startSession(built, settings)
  }

  const handleLoadStoredMissed = () => {
    const ids = safeParseStringArray(window.localStorage.getItem(MISSED_STORAGE_KEY))
    setStoredMissed(uniqueStrings(ids))
  }

  const handleStartStoredMissed = () => {
    const ids = storedMissed ?? []
    const picked = ALL_CHALLENGES.filter((c) => ids.includes(c.id))
    if (picked.length === 0) return
    startSession(picked, { ...settings, random: false, count: picked.length })
  }

  const handleClearStoredMissed = () => {
    window.localStorage.removeItem(MISSED_STORAGE_KEY)
    setStoredMissed([])
  }

  const handleTimeUp = useCallback(() => {
    if (locked || phase !== 'play' || isTimeUp) return
    if (challenge) addMissed(challenge.id)
    registerTimeSpent()
    setIsTimeUp(true)
    setLocked(true)
    setInput('')
    setTimeLeft(0)
    setFeedback({ type: 'timeup', message: `時間切れ！ 答えは「${challenge?.answer ?? ''}」` })
    setTimeout(() => {
      goToNext()
    }, 2000)
  }, [addMissed, challenge, goToNext, isTimeUp, locked, phase, registerTimeSpent])

  useEffect(() => {
    if (phase === 'play') {
      inputRef.current?.focus()
    }
  }, [currentIndex, feedback, phase])

  useEffect(() => {
    if (phase !== 'play' || locked) return

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 1)
        if (prev > 0 && next === 0) {
          window.setTimeout(handleTimeUp, 0)
        }
        return next
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [handleTimeUp, locked, phase])

  const handleCorrect = useCallback(() => {
    if (locked || phase !== 'play' || !challenge) return
    registerTimeSpent()
    setLocked(true)
    setVimState((prev) => (prev ? applyVimCommand(prev, challenge.answer) : prev))
    setFeedback({ type: 'correct', message: '正解！ ✓' })
    setScore((prev) => prev + (settings.copyMode ? 10 : usedHint ? 5 : 10))
    setTimeout(() => {
      goToNext()
    }, 800)
  }, [challenge, goToNext, locked, phase, registerTimeSpent, settings.copyMode, usedHint])

  const handleWrong = useCallback(() => {
    if (locked || phase !== 'play') return
    setFeedback({ type: 'wrong', message: '不正解... もう一度！' })
    setInput('')
    setTimeout(() => setFeedback(null), 800)
  }, [locked, phase])

  const onInputChange = (value: string) => {
    setInput(value)
    if (locked || phase !== 'play' || !challenge) return

    const normalized = value.trim()
    if (normalized === challenge.answer) {
      handleCorrect()
    } else if (normalized.length >= challenge.answer.length) {
      handleWrong()
    }
  }

  const showHintBox = () => {
    if (showHint || phase !== 'play' || settings.copyMode || !challenge) return
    setShowHint(true)
    setUsedHint(true)
    addMissed(challenge.id)
  }

  const handleSkip = () => {
    if (locked || phase !== 'play' || !challenge) return
    addMissed(challenge.id)
    registerTimeSpent()
    setLocked(true)
    setFeedback(null)
    goToNext()
  }

  const handleRestartSameSettings = () => {
    const built = buildChallenges(settings)
    if (built.length === 0) return
    startSession(built, settings)
  }

  const handleBackToStart = () => {
    setPhase('start')
    setSessionChallenges([])
    setCurrentIndex(0)
    setInput('')
    setFeedback(null)
    setTimeLeft(TOTAL_TIME)
    setIsTimeUp(false)
    setLocked(false)
    setShowHint(false)
    setUsedHint(false)
    setVimState(null)
  }

  const handleRetryMissed = () => {
    const ids = missedThisRun
    const picked = sessionChallenges.filter((c) => ids.includes(c.id))
    if (picked.length === 0) return
    startSession(picked, { ...settings, random: false, count: picked.length })
  }

  const persistMissedThisRun = () => {
    const prev = safeParseStringArray(window.localStorage.getItem(MISSED_STORAGE_KEY))
    const next = uniqueStrings([...prev, ...missedThisRun])
    window.localStorage.setItem(MISSED_STORAGE_KEY, JSON.stringify(next))
  }

  const averageTime = useMemo(() => {
    const denom = Math.max(1, sessionChallenges.length)
    return totalTime / denom
  }, [sessionChallenges.length, totalTime])

  if (phase === 'start') {
    return (
      <div className="app-shell">
        <div className="app-container">
          <div className="card">
            <div className="settings-grid">
              <div className="field">
                <label htmlFor="count">出題数</label>
                <input
                  id="count"
                  type="number"
                  min={1}
                  max={ALL_CHALLENGES.length}
                  value={settings.count}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      count: Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : prev.count,
                    }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="difficulty">難易度</label>
                <select
                  id="difficulty"
                  value={settings.difficulty}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, difficulty: e.target.value as SessionSettings['difficulty'] }))
                  }
                >
                  <option value="all">すべて</option>
                  <option value="easy">easy</option>
                  <option value="normal">normal</option>
                  <option value="hard">hard</option>
                </select>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.random}
                  onChange={(e) => setSettings((prev) => ({ ...prev, random: e.target.checked }))}
                />
                ランダム出題
              </label>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings.copyMode}
                  onChange={(e) => setSettings((prev) => ({ ...prev, copyMode: e.target.checked }))}
                />
                写経モード（答え表示）
              </label>
            </div>

            <div className="controls">
              <button className="primary" onClick={handleStart}>
                スタート
              </button>
              {storedMissed == null ? (
                <button className="ghost" onClick={handleLoadStoredMissed}>
                  苦手問題を読み込む
                </button>
              ) : (
                <>
                  <button className="ghost" onClick={handleStartStoredMissed} disabled={storedMissed.length === 0}>
                    苦手だけやる（{storedMissed.length}問）
                  </button>
                  <button className="ghost" onClick={handleClearStoredMissed} disabled={storedMissed.length === 0}>
                    苦手をクリア
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (phase === 'result') {
    return (
      <div className="app-shell">
        <div className="app-container">
          <div className="result-card">
            <div className="result-row">
              <div className="result-stat">
                <span>総スコア</span>
                <strong>
                  {score} / {maxScore}
                </strong>
              </div>
              <div className="result-stat">
                <span>クリア時間</span>
                <strong>{totalTime.toFixed(1)}s</strong>
              </div>
              <div className="result-stat">
                <span>平均時間 / 問</span>
                <strong>{averageTime.toFixed(1)}s</strong>
              </div>
              <div className="result-stat">
                <span>苦手</span>
                <strong>{missedThisRun.length}問</strong>
              </div>
            </div>
            <div className="controls">
              <button className="primary" onClick={handleRestartSameSettings}>
                もう一度（同じ設定）
              </button>
              <button className="ghost" onClick={handleRetryMissed} disabled={missedThisRun.length === 0}>
                苦手だけもう一回
              </button>
              <button className="ghost" onClick={() => (persistMissedThisRun(), handleBackToStart())}>
                スタート画面へ
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!challenge || !vimState) {
    return null
  }

  return (
    <div className="app-shell">
      <div className="app-container">
        <header className="hero">
          <div className="hero-stats">
            <div className="stat">
              <span>Score</span>
              <div className="stat-value">
                {score} <small>/ {maxScore}</small>
              </div>
            </div>
            <div className={`stat timer ${timerTone} ${timeLeft <= 3 ? 'pulse' : ''}`}>
              <span>残り時間</span>
              <div className="stat-value">{timeLeft}s</div>
              <small>1問 {TOTAL_TIME} 秒</small>
            </div>
          </div>
        </header>

        <div className="card">
          <div className="top-row">
            <div className="progress-block">
              <div className="progress-header">
                <span>問題 {displayNumber} / {sessionChallenges.length}</span>
                <span className="progress-percent">{Math.round(progressPercent)}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
            <div className={`timer-chip ${timerTone} ${timeLeft <= 3 ? 'pulse' : ''}`}>
              <span className="chip-label">残り</span>
              <strong>{timeLeft}s</strong>
            </div>
          </div>

          <div className={`feedback-slot ${feedback ? 'visible' : ''}`} aria-live="polite">
            <div className={`feedback ${feedback?.type ?? ''}`}>
              {feedback?.message ?? ''}
            </div>
          </div>

          <div className="body-grid">
            <div className="task-panel">
              <div className="task-label">タスク</div>
              <h2>{challenge.task}</h2>
              <p className="task-desc">{challenge.description}</p>

              <div className="controls">
                {!settings.copyMode ? (
                  <button className="hint" onClick={showHintBox} disabled={showHint}>
                    ヒントを見る (-5点)
                  </button>
                ) : null}
                <button className="ghost" onClick={handleSkip}>
                  スキップ
                </button>
              </div>

              {settings.copyMode ? (
                <div className="hint-box copy-mode">
                  <pre className="hint-answer">{challenge.answer}</pre>
                </div>
              ) : null}

              {showHint ? (
                <div className="hint-box">
                  <div className="hint-icon">💡</div>
                  <div>
                    <p className="hint-title">ヒント</p>
                    <p className="hint-text">{challenge.hint}</p>
                    <pre className="hint-answer">{challenge.answer}</pre>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="editor">
              <div className="window-chrome">
                <div className="dots">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="filename">example.tsx</span>
              </div>

              <div className="code-area">
                {vimState.buffer.lines.map((line, index) => {
                  const isCursorLine = index === vimState.buffer.cursorLine
                  const cursorColumn = vimState.buffer.cursorColumn
                  const beforeCursor = line.slice(0, Math.max(0, cursorColumn - 1))
                  const afterCursor = line.slice(Math.max(0, cursorColumn - 1))

                  return (
                    <div
                      key={`${line}-${index}`}
                      className={`code-line ${isCursorLine ? 'active' : ''}`}
                    >
                      <div className="line-number">{index + 1}</div>
                      <div className="code-content">
                        {isCursorLine ? <span className="cursor-arrow">▶</span> : <span className="cursor-arrow" />}
                        <code className="code-text">
                          {isCursorLine ? (
                            <>
                              <span>{beforeCursor}</span>
                              <span className="cursor-block" aria-hidden="true" />
                              <span>{afterCursor}</span>
                            </>
                          ) : (
                            <span>{line}</span>
                          )}
                        </code>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="status-bar">
                <span>{modeLabel(vimState.buffer.mode)}</span>
                <span>
                  {vimState.buffer.cursorLine + 1},{vimState.buffer.cursorColumn}
                </span>
              </div>
            </div>
          </div>

          <div className="input-area">
            <label htmlFor="vim-input">コマンドを入力</label>
            <input
              id="vim-input"
              ref={inputRef}
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder="例: dd, dw, yy, p ..."
              autoComplete="off"
              disabled={locked || isTimeUp}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
