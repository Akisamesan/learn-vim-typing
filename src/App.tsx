import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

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

const CHALLENGES: Challenge[] = [
  {
    task: '不要になったデバッグログ行を削除',
    code: [
      'const fetchUser = async () => {',
      '  const user = await api.getUser();',
      "  console.log('debug user', user);",
      '  return user;',
      '};',
    ],
    cursorLine: 2,
    cursorColumn: 3,
    answer: 'dd',
    hint: 'カーソル行を丸ごと消して次の行に移動するコマンドです。',
    description: 'ログ行だけを消してコードをすっきりさせます。ddはシンプルな行削除の基本。',
  },
  {
    task: '一時変数 tempValue を削除',
    code: [
      'function formatName(user: User) {',
      '  const tempValue = user.name.trim();',
      '  return tempValue.toUpperCase();',
      '}',
    ],
    cursorLine: 1,
    cursorColumn: 9,
    answer: 'dw',
    hint: 'カーソル位置から次の単語境界まで削除します。',
    description: 'dw は単語単位の削除。単語末尾までをまとめて消せます。',
  },
  {
    task: '配列の余分なカンマを1文字削除',
    code: [
      'const tools = [',
      "  'vim',",
      "  'emacs',",
      "  'nano',",
      '];',
    ],
    cursorLine: 3,
    cursorColumn: 9,
    answer: 'x',
    hint: 'カーソル下の1文字だけを消す最小削除コマンドです。',
    description: 'x はピンポイントに1文字を削除します。カンマや括弧消しで頻出。',
  },
  {
    task: 'TODO の行を丸ごと書き換える',
    code: [
      'const Button = () => {',
      '  return <button>TODO</button>;',
      '};',
    ],
    cursorLine: 1,
    cursorColumn: 3,
    answer: 'cc',
    hint: '行の内容を削除して挿入モードへ入ります。',
    description: 'cc は行全体を置き換えるときに便利。書き換えたい行で実行します。',
  },
  {
    task: '依存配列の行をコピー',
    code: [
      'useEffect(() => {',
      '  loadData();',
      '}, [userId]);',
    ],
    cursorLine: 2,
    cursorColumn: 1,
    answer: 'yy',
    hint: '行をヤンク（コピー）します。ペーストに備えて取得しましょう。',
    description: 'yy は現在行をレジスタへコピーします。ペーストは p で。',
  },
  {
    task: 'コピー済みの処理をすぐ下に貼り付け',
    code: [
      'const numbers = [1, 2, 3];',
      'const doubled = numbers.map((n) => n * 2);',
      '// 同じ処理をもう一度書く場所',
    ],
    cursorLine: 1,
    cursorColumn: 1,
    answer: 'p',
    hint: '直前にヤンクした内容をカーソル行の下へ貼り付けます。',
    description: 'p は現在行の下にペースト。大文字Pは上に貼り付け。',
  },
  {
    task: '行頭のインデントにすぐ移動',
    code: [
      "    const headline = user.title || 'Guest';",
    ],
    cursorLine: 0,
    cursorColumn: 18,
    answer: '0',
    hint: '行の最初の文字へジャンプします。',
    description: '0 でインデント先頭へ移動。^ との違いも覚えておくと便利。',
  },
  {
    task: '行末のセミコロンへジャンプ',
    code: [
      "  const isAdmin = role === 'admin';",
    ],
    cursorLine: 0,
    cursorColumn: 5,
    answer: '$',
    hint: '現在行の末尾へ移動します。',
    description: '$ は最終文字にジャンプ。長い行の編集に素早く使えます。',
  },
  {
    task: '次の単語 email へ移動',
    code: [
      'const { name, email } = user;',
    ],
    cursorLine: 0,
    cursorColumn: 9,
    answer: 'w',
    hint: '次の単語の先頭へジャンプします。',
    description: 'w は単語の先頭へ順方向に移動。カンマ区切りの移動に最適。',
  },
  {
    task: '一つ前の単語 user に戻る',
    code: [
      'return user.profile.displayName;',
    ],
    cursorLine: 0,
    cursorColumn: 13,
    answer: 'b',
    hint: '前の単語の先頭へ戻ります。',
    description: 'b は逆方向の単語移動。戻りたいときの基本操作。',
  },
  {
    task: 'カーソル位置の前から文字を挿入',
    code: [
      "const status = 'pending';",
    ],
    cursorLine: 0,
    cursorColumn: 7,
    answer: 'i',
    hint: 'ノーマルモードから挿入モードに入る基本コマンド。',
    description: 'i はカーソル位置の手前に文字を追加できます。最も頻出のモード切替。',
  },
  {
    task: '行末にコメントを追加する位置へ移動',
    code: [
      'function save(user: User) {',
      '  return api.save(user)',
      '}',
    ],
    cursorLine: 1,
    cursorColumn: 5,
    answer: 'A',
    hint: '現在行の末尾にカーソルを移動し、挿入モードへ入ります。',
    description: 'A は追記作業に便利。末尾へのジャンプと挿入を同時に行います。',
  },
  {
    task: '次の行に空行を挿入して return を分ける',
    code: [
      'if (!user) return null;',
      'return <Profile user={user} />;',
    ],
    cursorLine: 0,
    cursorColumn: 1,
    answer: 'o',
    hint: '現在行の下に新しい行を開いて挿入モードに入ります。',
    description: 'o は次の行を作成して即挿入。if と return を分けたいときに便利。',
  },
  {
    task: 'この行からまとめて選択を開始',
    code: [
      "const lines = text.split('\\n');",
      'const trimmed = lines.map((l) => l.trim());',
      'const filtered = trimmed.filter(Boolean);',
    ],
    cursorLine: 1,
    cursorColumn: 1,
    answer: 'V',
    hint: '行単位のビジュアルモードを開始します。',
    description: 'V は丸ごと行選択。複数行のインデントや削除に使います。',
  },
  {
    task: '直前の編集を取り消す',
    code: [
      'setCount(count + 1);',
      '// 変更を元に戻したい',
    ],
    cursorLine: 0,
    cursorColumn: 5,
    answer: 'u',
    hint: '最後の変更を1つ取り消します。',
    description: 'u は直前の操作をアンドゥ。連打でさらに戻せます。',
  },
]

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
  const [startTime, setStartTime] = useState<number | null>(Date.now())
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
    setTotalTime((prev) => {
      const elapsed = startTime ? (Date.now() - startTime) / 1000 : 0
      return prev + elapsed
    })
    setStartTime(null)
  }, [startTime])

  const goToNext = useCallback(() => {
    setCurrentChallenge((prev) => {
      const next = prev + 1
      if (next >= CHALLENGES.length) {
        setIsComplete(true)
        return prev
      }
      return next
    })
  }, [])

  const resetForChallenge = useCallback(() => {
    if (isComplete) return
    setInput('')
    setShowHint(false)
    setUsedHint(false)
    setFeedback(null)
    setIsTimeUp(false)
    setLocked(false)
    setTimeLeft(TOTAL_TIME)
    setStartTime(Date.now())
  }, [isComplete])

  useEffect(() => {
    resetForChallenge()
  }, [currentChallenge, resetForChallenge])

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
        return next
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [isComplete, locked, currentChallenge])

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
    if (timeLeft <= 0 && !locked && !isComplete) {
      handleTimeUp()
    }
  }, [handleTimeUp, isComplete, locked, timeLeft])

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
    setStartTime(Date.now())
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
              <span className="badge">15問</span>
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
