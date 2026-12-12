// Input types the user types into. Sliders, checkboxes and the rest keep focus after being
// clicked, so treating every <input> as typing would switch the shortcuts off.
const TEXT_INPUT_TYPES = ['text', 'search', 'email', 'password', 'url', 'tel', 'number']

type KeyTarget = { tagName: string; type?: string; isContentEditable?: boolean }

function isTextEntry({ tagName, type, isContentEditable }: KeyTarget): boolean {
  if (isContentEditable) return true
  if (tagName === 'INPUT') return TEXT_INPUT_TYPES.includes(type ?? 'text')
  // Not text, but a focused <select> needs Space to open and letters to pick an option.
  return tagName === 'TEXTAREA' || tagName === 'SELECT'
}

export { isTextEntry }
export type { KeyTarget }
