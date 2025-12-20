import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import rawChallenges from './challenges.json'

type FeedbackType = 'correct' | 'wrong' | 'timeup'

type Challenge = {
  task: string
  code: string[]
  cursorLine: number
  cursorColumn?: number
  answer: string
  hint: string
  description: string
}

const TOTAL_TIME = 10

const CHALLENGES = rawChallenges as Challenge[]

const MAX_SCORE = CHALLENGES.length * 10

type Feedback = {
  type: FeedbackType
  message: string
}

function App() {
  const [currentChallenge, setCurrentChallenge] = useState(0)
  const [input, setInput] = useState('')
  const [score, setScore] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [usedHint, setUsedHint] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME)
  const [isTimeUp, setIsTimeUp] = useState(false)
  const [isComplete, setIsComplete] = useState(false)
  const [totalTime, setTotalTime] = useState(0)
  const startTimeRef = useRef<number | null>(null)
  const [locked, setLocked] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const challenge = CHALLENGES[currentChallenge]
  const displayNumber = Math.min(currentChallenge + 1, CHALLENGES.length)
  const progressPercent = isComplete
    ? 100
    : Math.min(100, (displayNumber / CHALLENGES.length) * 100)

  const timerTone = useMemo(() => {
    if (timeLeft <= 3) return 'danger'
    if (timeLeft <= 5) return 'warning'
    return 'safe'
  }, [timeLeft])

  const registerTimeSpent = useCallback(() => {
    const startTime = startTimeRef.current
    if (startTime == null) return
    const elapsed = (Date.now() - startTime) / 1000
    setTotalTime((prev) => prev + elapsed)
    startTimeRef.current = null
  }, [])

  useEffect(() => {
    startTimeRef.current = Date.now()
  }, [])

  const goToNext = useCallback(() => {
    setCurrentChallenge((prev) => {
      const next = prev + 1
      if (next >= CHALLENGES.length) {
        setIsComplete(true)
        return prev
      }
      setInput('')
      setShowHint(false)
      setUsedHint(false)
      setFeedback(null)
      setIsTimeUp(false)
      setLocked(false)
      setTimeLeft(TOTAL_TIME)
      startTimeRef.current = Date.now()
      return next
    })
  }, [])

  const handleTimeUp = useCallback(() => {
    if (locked || isComplete || isTimeUp) return
    registerTimeSpent()
    setIsTimeUp(true)
    setLocked(true)
    setInput('')
    setTimeLeft(0)
    setFeedback({ type: 'timeup', message: `時間切れ！ 答えは「${challenge.answer}」` })
    setTimeout(() => {
      goToNext()
    }, 2000)
  }, [challenge.answer, goToNext, isComplete, isTimeUp, locked, registerTimeSpent])

  useEffect(() => {
    if (!isComplete) {
      inputRef.current?.focus()
    }
  }, [currentChallenge, feedback, isComplete])

  useEffect(() => {
    if (isComplete || locked) return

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
  }, [handleTimeUp, isComplete, locked])

  const handleCorrect = useCallback(() => {
    if (locked || isComplete) return
    registerTimeSpent()
    setLocked(true)
    setFeedback({ type: 'correct', message: '正解！ ✓' })
    setScore((prev) => prev + (usedHint ? 5 : 10))
    setTimeout(() => {
      goToNext()
    }, 600)
  }, [goToNext, isComplete, locked, registerTimeSpent, usedHint])

  const handleWrong = useCallback(() => {
    if (locked || isComplete) return
    setFeedback({ type: 'wrong', message: '不正解... もう一度！' })
    setInput('')
    setTimeout(() => setFeedback(null), 800)
  }, [isComplete, locked])

  const onInputChange = (value: string) => {
    setInput(value)
    if (locked || isComplete) return

    if (value === challenge.answer) {
      handleCorrect()
    } else if (value.length >= challenge.answer.length) {
      handleWrong()
    }
  }

  const showHintBox = () => {
    if (showHint || isComplete) return
    setShowHint(true)
    setUsedHint(true)
  }

  const handleSkip = () => {
    if (locked || isComplete) return
    registerTimeSpent()
    setLocked(true)
    setFeedback(null)
    goToNext()
  }

  const handleRestart = () => {
    setIsComplete(false)
    setScore(0)
    setTotalTime(0)
    setCurrentChallenge(0)
    setInput('')
    setShowHint(false)
    setFeedback(null)
    setTimeLeft(TOTAL_TIME)
    setIsTimeUp(false)
    setUsedHint(false)
    setLocked(false)
    startTimeRef.current = Date.now()
  }

  const averageTime = useMemo(() => totalTime / CHALLENGES.length, [totalTime])

  if (isComplete) {
    return (
      <div className="app-shell">
        <div className="app-container">
          <header className="hero">
            <div>
              <p className="eyebrow">Vim Master</p>
              <h1>結果発表</h1>
              <p className="subtext">全 {CHALLENGES.length} 問のチャレンジを完走しました。</p>
            </div>
          </header>

          <div className="result-card">
            <div className="result-row">
              <div className="result-stat">
                <span>総スコア</span>
                <strong>
                  {score} / {MAX_SCORE}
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
            </div>
            <button className="primary" onClick={handleRestart}>
              もう一度プレイ
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <div className="app-container">
        <header className="hero">
          <div>
            <p className="eyebrow">Vim Master</p>
            <h1>実践シナリオでVimコマンドを覚える</h1>
            <p className="subtext">
              React/TypeScriptコードを題材に、1問10秒のテンポでVim操作を体に刻みましょう。
            </p>
            <div className="badges">
              <span className="badge">{CHALLENGES.length}問</span>
              <span className="badge">制限時間 10s</span>
              <span className="badge">ノーマルモード</span>
            </div>
          </div>
          <div className="hero-stats">
            <div className="stat">
              <span>Score</span>
              <div className="stat-value">
                {score} <small>/ {MAX_SCORE}</small>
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
                <span>問題 {displayNumber} / {CHALLENGES.length}</span>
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
                <button className="hint" onClick={showHintBox} disabled={showHint}>
                  ヒントを見る (-5点)
                </button>
                <button className="ghost" onClick={handleSkip}>
                  スキップ
                </button>
              </div>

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
                {challenge.code.map((line, index) => {
                  const isCursorLine = index === challenge.cursorLine
                  const cursorColumn = challenge.cursorColumn ?? 1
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
                <span>-- NORMAL --</span>
                <span>
                  {challenge.cursorLine + 1},{challenge.cursorColumn ?? 1}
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
