const targetForm = document.querySelector<HTMLFormElement>('#target-form')!
const targetInput = document.querySelector<HTMLInputElement>('#target-text')!
const practiceForm = document.querySelector<HTMLFormElement>('#practice-form')!
const practiceInput = document.querySelector<HTMLInputElement>('#practice-input')!
const practiceArea = document.querySelector<HTMLElement>('#practice-area')!
const practiceText = document.querySelector<HTMLElement>('#practice-text')!
const lineIndex = document.querySelector<HTMLElement>('#line-index')!
const currentTarget = document.querySelector<HTMLElement>('#current-target')!
const practiceStatus = document.querySelector<HTMLElement>('#practice-status')!
const resetButton = document.querySelector<HTMLButtonElement>('#reset-practice')!

const practiceTarget = new URLSearchParams(window.location.search).get('practice')

if (practiceTarget !== null) {
  targetInput.value = practiceTarget
}

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

function splitText(value: string) {
  return Array.from(segmenter.segment(value), ({ segment }) => segment)
}

let target = targetInput.value
let targetCharacters = splitText(target)
let lineNumber = 1

function setStatus(message: string) {
  if (practiceStatus.textContent !== message) {
    practiceStatus.textContent = message
  }
}

function renderPracticeText(updateStatus = false) {
  const value = practiceInput.value
  const typedCharacters = splitText(value)
  const caretOffset = practiceInput.selectionEnd ?? value.length
  const content = document.createDocumentFragment()
  const caret = document.createElement('span')
  caret.className = 'practice-caret'

  let offset = 0
  let hasTypo = false
  typedCharacters.forEach((character, index) => {
    if (offset === caretOffset) {
      content.append(caret)
    }

    const matches = character === targetCharacters[index]
    const letter = document.createElement('span')
    letter.className = matches ? 'typed' : 'typo'
    letter.textContent = !matches && character === ' ' ? '·' : character
    content.append(letter)
    hasTypo ||= !matches
    offset += character.length
  })

  if (!caret.parentNode) {
    content.append(caret)
  }

  content.append(targetCharacters.slice(typedCharacters.length).join(''))
  practiceText.replaceChildren(content)

  if (updateStatus) {
    if (value === target) {
      setStatus('Line complete. Press Enter to continue.')
    } else if (hasTypo) {
      setStatus('Fix the highlighted text to continue.')
    } else {
      setStatus(value ? 'Keep typing' : 'Ready to type')
    }
  }

  const caretBounds = caret.getBoundingClientRect()
  const textBounds = practiceText.getBoundingClientRect()
  if (caretBounds.bottom + 12 > textBounds.bottom) {
    practiceText.scrollTop += caretBounds.bottom + 12 - textBounds.bottom
  } else if (caretBounds.top - 12 < textBounds.top) {
    practiceText.scrollTop += caretBounds.top - 12 - textBounds.top
  }
}

function startLine() {
  lineIndex.textContent = String(lineNumber).padStart(2, '0')
  practiceInput.value = ''
  practiceText.scrollTop = 0
  renderPracticeText(true)
}

function resetPractice() {
  lineNumber = 1
  currentTarget.textContent = `Target: ${target}`
  startLine()
}

function focusPractice() {
  practiceInput.focus({ preventScroll: true })
}

targetForm.addEventListener('submit', (event) => {
  event.preventDefault()
  if (targetInput.value !== target) {
    target = targetInput.value
    targetCharacters = splitText(target)
    resetPractice()
  }
  focusPractice()
})

resetButton.addEventListener('click', () => {
  resetPractice()
  focusPractice()
})

practiceArea.addEventListener('click', focusPractice)
practiceInput.addEventListener('input', () => renderPracticeText(true))
document.addEventListener('selectionchange', () => {
  if (document.activeElement === practiceInput) {
    renderPracticeText()
  }
})

practiceForm.addEventListener('submit', (event) => {
  event.preventDefault()
  focusPractice()

  if (practiceInput.value !== target) {
    setStatus('Match the practice text before starting the next line.')
    return
  }

  lineNumber += 1
  startLine()
})

resetPractice()
focusPractice()
