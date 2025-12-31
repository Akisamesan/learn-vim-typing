export type VimMode = 'NORMAL' | 'INSERT' | 'VISUAL_LINE'

export type BufferState = {
  lines: string[]
  cursorLine: number
  cursorColumn: number
  mode: VimMode
}

export type VimState = {
  buffer: BufferState
  registerLine: string | null
  undoStack: BufferState[]
}

const WORD_CHAR = /[A-Za-z0-9_]/

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function normalizeBufferState(input: Omit<BufferState, 'mode'> & { mode?: VimMode }): BufferState {
  const lines = input.lines.length > 0 ? input.lines : ['']
  const cursorLine = clampNumber(input.cursorLine, 0, Math.max(0, lines.length - 1))
  const rawColumn = input.cursorColumn
  const lineLength = lines[cursorLine]?.length ?? 0
  const cursorColumn = clampNumber(rawColumn, 1, Math.max(1, lineLength + 1))
  const mode = input.mode ?? 'NORMAL'
  return { lines, cursorLine, cursorColumn, mode }
}

function withUndo(state: VimState): VimState {
  return { ...state, undoStack: [...state.undoStack, state.buffer] }
}

function currentLineText(buffer: BufferState): string {
  return buffer.lines[buffer.cursorLine] ?? ''
}

function setCurrentLine(buffer: BufferState, text: string): BufferState {
  const nextLines = buffer.lines.slice()
  nextLines[buffer.cursorLine] = text
  return normalizeBufferState({ ...buffer, lines: nextLines })
}

function leadingWhitespace(text: string): string {
  const match = text.match(/^\s+/)
  return match?.[0] ?? ''
}

function moveToLineStart(buffer: BufferState): BufferState {
  return normalizeBufferState({ ...buffer, cursorColumn: 1 })
}

function moveToLineEnd(buffer: BufferState): BufferState {
  const line = currentLineText(buffer)
  const column = Math.max(1, line.length)
  return normalizeBufferState({ ...buffer, cursorColumn: column })
}

function findNextWordStart(line: string, fromIndex: number): number | null {
  for (let index = fromIndex; index < line.length; index += 1) {
    if (WORD_CHAR.test(line[index] ?? '')) return index
  }
  return null
}

function findPrevWordStart(line: string, fromIndex: number): number | null {
  for (let index = fromIndex; index >= 0; index -= 1) {
    const char = line[index] ?? ''
    const prevChar = line[index - 1] ?? ''
    if (WORD_CHAR.test(char) && !WORD_CHAR.test(prevChar)) return index
  }
  return null
}

function deleteCharUnderCursor(buffer: BufferState): BufferState {
  const line = currentLineText(buffer)
  const index = buffer.cursorColumn - 1
  if (index < 0 || index >= line.length) return buffer
  const nextLine = line.slice(0, index) + line.slice(index + 1)
  return setCurrentLine(buffer, nextLine)
}

function deleteCurrentLine(buffer: BufferState): BufferState {
  if (buffer.lines.length <= 1) {
    return normalizeBufferState({ ...buffer, lines: [''], cursorLine: 0, cursorColumn: 1 })
  }
  const nextLines = buffer.lines.slice()
  nextLines.splice(buffer.cursorLine, 1)
  const nextLine = clampNumber(buffer.cursorLine, 0, nextLines.length - 1)
  return normalizeBufferState({ ...buffer, lines: nextLines, cursorLine: nextLine, cursorColumn: 1 })
}

function deleteWordFromCursor(buffer: BufferState): BufferState {
  const line = currentLineText(buffer)
  const startIndex = clampNumber(buffer.cursorColumn - 1, 0, Math.max(0, line.length))
  const cursorChar = line[startIndex] ?? ''

  if (!WORD_CHAR.test(cursorChar)) {
    return deleteCharUnderCursor(buffer)
  }

  let endIndex = startIndex
  while (endIndex < line.length && WORD_CHAR.test(line[endIndex] ?? '')) {
    endIndex += 1
  }
  while (endIndex < line.length && /\s/.test(line[endIndex] ?? '')) {
    endIndex += 1
  }

  const nextLine = line.slice(0, startIndex) + line.slice(endIndex)
  return normalizeBufferState({ ...setCurrentLine(buffer, nextLine), cursorColumn: startIndex + 1 })
}

function changeLine(buffer: BufferState): BufferState {
  const line = currentLineText(buffer)
  const indent = leadingWhitespace(line)
  const next = setCurrentLine(buffer, indent)
  return normalizeBufferState({ ...next, cursorColumn: indent.length + 1, mode: 'INSERT' })
}

function yankLine(state: VimState): VimState {
  const line = currentLineText(state.buffer)
  return { ...state, registerLine: line }
}

function pasteBelow(state: VimState): VimState {
  if (state.registerLine == null) return state
  const nextState = withUndo(state)
  const nextLines = nextState.buffer.lines.slice()
  nextLines.splice(nextState.buffer.cursorLine + 1, 0, state.registerLine)
  const nextBuffer = normalizeBufferState({
    ...nextState.buffer,
    lines: nextLines,
    cursorLine: nextState.buffer.cursorLine + 1,
    cursorColumn: 1,
  })
  return { ...nextState, buffer: nextBuffer }
}

function openLineBelow(buffer: BufferState): BufferState {
  const currentLine = currentLineText(buffer)
  const indent = leadingWhitespace(currentLine)
  const nextLines = buffer.lines.slice()
  nextLines.splice(buffer.cursorLine + 1, 0, indent)
  return normalizeBufferState({
    ...buffer,
    lines: nextLines,
    cursorLine: buffer.cursorLine + 1,
    cursorColumn: indent.length + 1,
    mode: 'INSERT',
  })
}

function enterInsert(buffer: BufferState): BufferState {
  return normalizeBufferState({ ...buffer, mode: 'INSERT' })
}

function appendAtLineEnd(buffer: BufferState): BufferState {
  const line = currentLineText(buffer)
  return normalizeBufferState({ ...buffer, cursorColumn: line.length + 1, mode: 'INSERT' })
}

function moveToNextWord(buffer: BufferState): BufferState {
  const line = currentLineText(buffer)
  const startIndex = clampNumber(buffer.cursorColumn, 0, line.length)
  const nextWordStart = findNextWordStart(line, startIndex)
  if (nextWordStart == null) return buffer
  return normalizeBufferState({ ...buffer, cursorColumn: nextWordStart + 1 })
}

function moveToPrevWord(buffer: BufferState): BufferState {
  const line = currentLineText(buffer)
  const startIndex = clampNumber(buffer.cursorColumn - 2, 0, Math.max(0, line.length - 1))
  const prevWordStart = findPrevWordStart(line, startIndex)
  if (prevWordStart == null) return buffer
  return normalizeBufferState({ ...buffer, cursorColumn: prevWordStart + 1 })
}

function enterVisualLine(buffer: BufferState): BufferState {
  return normalizeBufferState({ ...buffer, mode: 'VISUAL_LINE' })
}

function undo(state: VimState): VimState {
  const previous = state.undoStack[state.undoStack.length - 1]
  if (!previous) return state
  const nextUndoStack = state.undoStack.slice(0, -1)
  return { ...state, buffer: previous, undoStack: nextUndoStack }
}

export function applyVimCommand(state: VimState, command: string): VimState {
  switch (command) {
    case 'dd': {
      const next = withUndo(state)
      return { ...next, buffer: deleteCurrentLine(next.buffer) }
    }
    case 'dw': {
      const next = withUndo(state)
      return { ...next, buffer: deleteWordFromCursor(next.buffer) }
    }
    case 'x': {
      const next = withUndo(state)
      return { ...next, buffer: deleteCharUnderCursor(next.buffer) }
    }
    case 'cc': {
      const next = withUndo(state)
      return { ...next, buffer: changeLine(next.buffer) }
    }
    case 'yy':
      return yankLine(state)
    case 'p':
      return pasteBelow(state)
    case '0':
      return { ...state, buffer: moveToLineStart(state.buffer) }
    case '$':
      return { ...state, buffer: moveToLineEnd(state.buffer) }
    case 'w':
      return { ...state, buffer: moveToNextWord(state.buffer) }
    case 'b':
      return { ...state, buffer: moveToPrevWord(state.buffer) }
    case 'i':
      return { ...state, buffer: enterInsert(state.buffer) }
    case 'A':
      return { ...state, buffer: appendAtLineEnd(state.buffer) }
    case 'o': {
      const next = withUndo(state)
      return { ...next, buffer: openLineBelow(next.buffer) }
    }
    case 'V':
      return { ...state, buffer: enterVisualLine(state.buffer) }
    case 'u':
      return undo(state)
    default:
      return state
  }
}

