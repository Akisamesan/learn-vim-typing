(() => {
  const challenges = [
    {
      task: 'カーソル行を丸ごと削除したい',
      code: [
        "const UserCard = ({ user }) => {",
        "  const isPro = user.plan === 'pro';",
        "  return (",
        "    <div className='card'>",
        "      <h2>{user.name}</h2>",
        "    </div>",
        "  );",
        "};",
      ],
      cursorLine: 3,
      cursorColumn: 5,
      fileName: 'components/UserCard.tsx',
      answer: 'dd',
      hint: 'NORMALモードで行全体を削除するショートカット。',
      description: 'divタグの行を削除したいので行単位で削除します。',
    },
    {
      task: 'カーソル位置から単語を削除したい',
      code: [
        "function greet(user: { name: string }) {",
        "  const message = `Hello, ${user.name}!`;",
        "  console.log(message);",
        "  return message;",
        "}",
      ],
      cursorLine: 2,
      cursorColumn: 4,
      fileName: 'utils/greet.ts',
      answer: 'dw',
      hint: 'カーソル位置の単語を右方向に1単語削除します。',
      description: 'console.logを削除したいときに使う単語削除コマンドです。',
    },
    {
      task: '余分なセミコロンを1文字だけ削除したい',
      code: [
        "const total = prices.reduce((sum, p) => sum + p, 0);;",
        "console.log(total);",
      ],
      cursorLine: 0,
      cursorColumn: 69,
      fileName: 'services/pricing.ts',
      answer: 'x',
      hint: '1文字だけ削除するシンプルなコマンド。',
      description: '末尾に余計なセミコロンがあるので1文字削除します。',
    },
    {
      task: 'カーソル行を書き換えるために行全体をカットしたい',
      code: [
        "const theme = useTheme();",
        "const buttonClass = theme === 'dark' ? 'btn-dark' : 'btn';",
        "return (",
        "  <Button className={buttonClass}>保存</Button>",
        ");",
      ],
      cursorLine: 1,
      cursorColumn: 6,
      fileName: 'components/ThemeButton.tsx',
      answer: 'cc',
      hint: '行全体を削除して挿入モードに入ります。',
      description: 'ボタンのクラス計算を別の処理に書き換えたいときに便利です。',
    },
    {
      task: 'この行をコピーして別の場所に貼り付けたい',
      code: [
        "const shortcuts = ['dd', 'yy', 'p'];",
        "const active = shortcuts.includes(input);",
        "return active;",
      ],
      cursorLine: 0,
      cursorColumn: 1,
      fileName: 'hooks/useShortcuts.ts',
      answer: 'yy',
      hint: '行単位でヤンク（コピー）します。',
      description: 'ショートカットの配列をコピーして他の場所で使う準備をします。',
    },
    {
      task: 'コピー済みの行を直後に貼り付けたい',
      code: [
        "const shortcuts = ['dd', 'yy', 'p'];",
        "const active = shortcuts.includes(input);",
        "return active;",
      ],
      cursorLine: 1,
      cursorColumn: 3,
      fileName: 'hooks/useShortcuts.ts',
      answer: 'p',
      hint: '直近でヤンクした内容をカーソルの次の行や文字に貼り付けます。',
      description: 'コピーした行をすぐ下に複製したいときに使います。',
    },
    {
      task: '行頭に移動して確認したい',
      code: [
        "  const tasks = await fetchTasks();",
        "  return tasks.filter(t => t.done);",
      ],
      cursorLine: 1,
      cursorColumn: 15,
      fileName: 'api/tasks.ts',
      answer: '0',
      hint: '現在行の先頭へ瞬時に移動します。',
      description: 'return文のインデントや文頭を確認するときに便利です。',
    },
    {
      task: '行末へジャンプして末尾を編集したい',
      code: [
        "const url = `https://api.example.com/users/${user.id}`;",
        "fetch(url).then(res => res.json());",
      ],
      cursorLine: 0,
      cursorColumn: 15,
      fileName: 'api/users.ts',
      answer: '$',
      hint: '現在行の末尾に移動します。',
      description: 'URLの末尾を編集するときにカーソルを一気に移動します。',
    },
    {
      task: '次の単語先頭へ移動したい',
      code: [
        "const score = state.progress.current;",
        "return score / state.progress.total;",
      ],
      cursorLine: 0,
      cursorColumn: 12,
      fileName: 'store/useProgress.ts',
      answer: 'w',
      hint: '次の単語の先頭に移動します。',
      description: 'scoreという単語からprogressへ移動したいシーンです。',
    },
    {
      task: '前の単語に戻って確認したい',
      code: [
        "const router = useRouter();",
        "router.push('/dashboard');",
      ],
      cursorLine: 1,
      cursorColumn: 12,
      fileName: 'routes/navigation.ts',
      answer: 'b',
      hint: '1単語分後ろに戻ります。',
      description: 'pushの前にrouterを見直したいときに単語単位で戻ります。',
    },
    {
      task: 'カーソル位置にテキストを挿入したい',
      code: [
        "const [name, setName] = useState('');",
        "return <input value={name} />;",
      ],
      cursorLine: 1,
      cursorColumn: 8,
      fileName: 'components/Form.tsx',
      answer: 'i',
      hint: '現在位置で挿入モードに入ります。',
      description: 'input要素に属性を追加するためカーソル位置から書き込みます。',
    },
    {
      task: '行末に追記したい',
      code: [
        "const logger = createLogger({ level: 'info' });",
        "logger.info('boot');",
      ],
      cursorLine: 0,
      cursorColumn: 10,
      fileName: 'utils/logger.ts',
      answer: 'A',
      hint: '行末に移動して挿入モードに入ります。',
      description: 'loggerの設定にオプションを追加するときに役立ちます。',
    },
    {
      task: '現在行の下に新しい行を作りたい',
      code: [
        "const columns = ['name', 'email'];",
        "const data = rows.map(row => ({",
        "  name: row.name,",
        "  email: row.email,",
        "}));",
      ],
      cursorLine: 1,
      cursorColumn: 20,
      fileName: 'tables/useColumns.ts',
      answer: 'o',
      hint: '現在行の下に新しい行を挿入し、挿入モードに入ります。',
      description: 'mapの前にコメント行を差し込みたいときに使います。',
    },
    {
      task: '行全体を選択状態にしたい',
      code: [
        "const result = items.filter(item => item.active);",
        "return result.length > 0;",
      ],
      cursorLine: 0,
      cursorColumn: 6,
      fileName: 'filters/activeItems.ts',
      answer: 'V',
      hint: 'ビジュアルラインモードで行全体を選択します。',
      description: 'filterの行を丸ごとコピーしたいときに役立ちます。',
    },
    {
      task: '直前の変更を取り消したい',
      code: [
        "const [count, setCount] = useState(0);",
        "setCount(count + 1);",
      ],
      cursorLine: 1,
      cursorColumn: 5,
      fileName: 'components/Counter.tsx',
      answer: 'u',
      hint: '直前の操作を取り消します。',
      description: 'カウントを増やしすぎたときに変更を戻します。',
    },
  ];

  const totalQuestions = challenges.length;

  const els = {
    task: document.getElementById('task'),
    description: document.getElementById('description'),
    timer: document.getElementById('timer'),
    input: document.getElementById('commandInput'),
    hintBtn: document.getElementById('hintBtn'),
    skipBtn: document.getElementById('skipBtn'),
    feedback: document.getElementById('feedback'),
    hintBox: document.getElementById('hintBox'),
    codeArea: document.getElementById('codeArea'),
    cursorPos: document.getElementById('cursorPos'),
    progressText: document.getElementById('progressText'),
    progressPercent: document.getElementById('progressPercent'),
    progressBar: document.getElementById('progressBar'),
    scoreLabel: document.getElementById('scoreLabel'),
    filename: document.getElementById('filename'),
    resultCard: document.getElementById('resultCard'),
    gameCard: document.getElementById('gameCard'),
    editorCard: document.getElementById('editorCard'),
    finalScore: document.getElementById('finalScore'),
    finalTime: document.getElementById('finalTime'),
    avgTime: document.getElementById('avgTime'),
    restartBtn: document.getElementById('restartBtn'),
  };

  let current = 0;
  let score = 0;
  let hintUsed = false;
  let timerId = null;
  let timeLeft = 10;
  let startTime = null;
  let totalTime = 0;
  let awaitingNext = false;
  let isTimeUp = false;

  function escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function setFeedback(type, message) {
    if (!els.feedback) return;
    els.feedback.textContent = message;
    els.feedback.className = `feedback show ${type}`;
    if (type === '') {
      els.feedback.classList.remove('show');
    }
  }

  function setHint(text) {
    els.hintBox.innerHTML = text;
    els.hintBox.classList.add('show');
  }

  function updateScore() {
    els.scoreLabel.textContent = `スコア: ${score}`;
  }

  function updateProgress() {
    const percent = Math.round(((current + 1) / totalQuestions) * 100);
    els.progressText.textContent = `問題 ${current + 1} / ${totalQuestions}`;
    els.progressPercent.textContent = `${percent}%`;
    els.progressBar.style.width = `${percent}%`;
  }

  function updateTimerUI() {
    const display = timeLeft.toFixed(1);
    els.timer.textContent = `${display}s`;
    els.timer.classList.remove('green', 'orange', 'red', 'pulse');
    if (timeLeft >= 6) {
      els.timer.classList.add('green');
    } else if (timeLeft >= 4) {
      els.timer.classList.add('orange');
    } else {
      els.timer.classList.add('red', 'pulse');
    }
  }

  function renderCode(challenge) {
    els.codeArea.innerHTML = '';
    challenge.code.forEach((line, idx) => {
      const row = document.createElement('div');
      row.className = 'editor-line' + (idx === challenge.cursorLine ? ' cursor' : '');

      const lineNo = document.createElement('span');
      lineNo.textContent = `${idx + 1}`.padStart(2, ' ');
      row.appendChild(lineNo);

      const code = document.createElement('span');
      code.className = 'code';
      if (idx === challenge.cursorLine) {
        code.innerHTML = `<span class="cursor-block"></span>${escapeHtml(line)}`;
      } else {
        code.textContent = line;
      }
      row.appendChild(code);
      els.codeArea.appendChild(row);
    });

    const col = challenge.cursorColumn || 1;
    els.cursorPos.textContent = `${challenge.cursorLine + 1},${col}`;
    els.filename.textContent = challenge.fileName || 'example.tsx';
  }

  function focusInput() {
    requestAnimationFrame(() => {
      els.input.focus();
    });
  }

  function addElapsedTime() {
    if (startTime) {
      totalTime += (performance.now() - startTime) / 1000;
      startTime = null;
    }
  }

  function handleCorrect() {
    awaitingNext = true;
    stopTimer();
    addElapsedTime();
    score += hintUsed ? 5 : 10;
    updateScore();
    setFeedback('success', '正解！ ✓');
    setTimeout(nextChallenge, 600);
  }

  function handleWrong() {
    setFeedback('error', '不正解... もう一度！');
    setTimeout(() => {
      els.feedback.classList.remove('show');
    }, 800);
    els.input.value = '';
    focusInput();
  }

  function handleTimeUp() {
    if (awaitingNext) return;
    awaitingNext = true;
    isTimeUp = true;
    stopTimer();
    addElapsedTime();
    const answer = challenges[current].answer;
    setFeedback('warn', `時間切れ！ 答えは「${answer}」`);
    setTimeout(nextChallenge, 2000);
  }

  function handleSkip() {
    if (awaitingNext) return;
    awaitingNext = true;
    stopTimer();
    addElapsedTime();
    setFeedback('warn', 'スキップしました');
    setTimeout(nextChallenge, 600);
  }

  function startTimer() {
    stopTimer();
    timeLeft = 10;
    startTime = performance.now();
    updateTimerUI();
    timerId = setInterval(() => {
      timeLeft -= 0.1;
      if (timeLeft <= 0) {
        timeLeft = 0;
        updateTimerUI();
        handleTimeUp();
      } else {
        updateTimerUI();
      }
    }, 100);
  }

  function showHintBox(challenge) {
    if (hintUsed || awaitingNext) return;
    hintUsed = true;
    const hintHtml = `💡 ${challenge.hint}<br/>説明: ${challenge.description}<code>${challenge.answer}</code>`;
    setHint(hintHtml);
  }

  function nextChallenge() {
    current += 1;
    if (current >= totalQuestions) {
      endGame();
      return;
    }
    loadChallenge();
  }

  function loadChallenge() {
    const challenge = challenges[current];
    awaitingNext = false;
    isTimeUp = false;
    hintUsed = false;
    els.input.value = '';
    els.hintBox.classList.remove('show');
    els.feedback.classList.remove('show', 'success', 'error', 'warn');
    els.task.textContent = challenge.task;
    els.description.textContent = challenge.description;
    renderCode(challenge);
    updateProgress();
    focusInput();
    startTimer();
  }

  function endGame() {
    stopTimer();
    els.gameCard.style.display = 'none';
    els.editorCard.style.display = 'none';
    els.resultCard.style.display = 'block';
    const maxScore = totalQuestions * 10;
    els.finalScore.textContent = `${score} / ${maxScore}`;
    els.finalTime.textContent = `${totalTime.toFixed(1)}s`;
    els.avgTime.textContent = `${(totalTime / totalQuestions).toFixed(1)}s`;
  }

  function restart() {
    current = 0;
    score = 0;
    totalTime = 0;
    els.resultCard.style.display = 'none';
    els.gameCard.style.display = 'block';
    els.editorCard.style.display = 'block';
    updateScore();
    updateProgress();
    loadChallenge();
  }

  function init() {
    els.input.addEventListener('input', (e) => {
      if (awaitingNext || isTimeUp) return;
      const value = e.target.value.trim();
      const answer = challenges[current].answer;
      if (value === answer) {
        handleCorrect();
      } else if (value.length >= answer.length) {
        handleWrong();
      }
    });

    els.hintBtn.addEventListener('click', () => {
      showHintBox(challenges[current]);
      focusInput();
    });

    els.skipBtn.addEventListener('click', () => {
      handleSkip();
    });

    els.restartBtn.addEventListener('click', restart);

    updateScore();
    updateProgress();
    loadChallenge();
  }

  init();
})();
