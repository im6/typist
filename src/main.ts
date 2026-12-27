const targetForm = document.querySelector<HTMLFormElement>('#target-form')!
const targetInput = document.querySelector<HTMLInputElement>('#target-text')!
const practiceForm = document.querySelector<HTMLFormElement>('#practice-form')!
const practiceInput = document.querySelector<HTMLInputElement>('#practice-input')!
const practiceRows = document.querySelector<HTMLElement>('#practice-rows')!
const currentTarget = document.querySelector<HTMLElement>('#current-target')!
const completedCount = document.querySelector<HTMLElement>('#completed-count')!
const practiceStatus = document.querySelector<HTMLElement>('#practice-status')!
const resetButton = document.querySelector<HTMLButtonElement>('#reset-practice')!

const practiceTarget = new URLSearchParams(window.location.search).get('practice')

if (practiceTarget !== null) {
  targetInput.value = practiceTarget
}

const visibleRows = 5
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

function splitText(value: string) {
  return Array.from(segmenter.segment(value), ({ segment }) => segment)
}

let target = targetInput.value
let targetCharacters = splitText(target)
let completedLines = 0
let activeRow: HTMLElement
let activeText: HTMLElement

function createRow(number: number) {
  const row = document.createElement('div')
  row.className = 'practice-row'

  const label = document.createElement('span')
  label.className = 'row-number'
  label.textContent = String(number).padStart(2, '0')

  const text = document.createElement('span')
  text.className = 'row-text'
  text.textContent = target

  row.append(label, text)
  return row
}

function setStatus(message: string) {
  if (practiceStatus.textContent !== message) {
    practiceStatus.textContent = message
  }
}

function renderActiveRow(updateStatus = false) {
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
  activeText.replaceChildren(content)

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
  const rowsBounds = practiceRows.getBoundingClientRect()
  if (caretBounds.bottom + 12 > rowsBounds.bottom) {
    practiceRows.scrollTop += caretBounds.bottom + 12 - rowsBounds.bottom
  } else if (caretBounds.top - 12 < rowsBounds.top) {
    practiceRows.scrollTop += caretBounds.top - 12 - rowsBounds.top
  }
}

function activateRow(row: HTMLElement) {
  activeRow = row
  activeText = row.querySelector<HTMLElement>('.row-text')!
  activeRow.classList.add('is-active')
  practiceInput.value = ''
  renderActiveRow(true)
}

function resetPractice() {
  completedLines = 0
  completedCount.textContent = '0 lines completed'
  currentTarget.textContent = `Target: ${target}`
  practiceRows.replaceChildren(
    ...Array.from({ length: visibleRows }, (_, index) => createRow(index + 1)),
  )
  practiceRows.scrollTop = 0
  activateRow(practiceRows.firstElementChild as HTMLElement)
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

practiceRows.addEventListener('click', focusPractice)
practiceInput.addEventListener('input', () => renderActiveRow(true))
document.addEventListener('selectionchange', () => {
  if (document.activeElement === practiceInput) {
    renderActiveRow()
  }
})

practiceForm.addEventListener('submit', (event) => {
  event.preventDefault()
  focusPractice()

  if (practiceInput.value !== target) {
    setStatus('Match the practice text before starting the next line.')
    return
  }

  activeRow.classList.replace('is-active', 'is-complete')
  activeText.textContent = target
  completedLines += 1
  completedCount.textContent = `${completedLines} ${completedLines === 1 ? 'line' : 'lines'} completed`
  practiceRows.append(createRow(completedLines + visibleRows))
  activateRow(activeRow.nextElementSibling as HTMLElement)
})

resetPractice()
focusPractice()
