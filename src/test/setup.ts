import '@testing-library/jest-dom/vitest'

// Radix (Checkbox) usa ResizeObserver, que jsdom no trae.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
