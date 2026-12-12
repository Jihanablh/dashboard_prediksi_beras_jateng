import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { ThemeProvider, useTheme } from './useTheme'

function ThemeControl() {
  const { theme, toggleTheme } = useTheme()
  return <button type="button" onClick={toggleTheme}>Tema {theme}</button>
}

describe('tema', () => {
  afterEach(() => { cleanup(); localStorage.clear(); document.documentElement.classList.remove('dark') })
  it('membaca, mengubah, dan menyimpan preferensi', async () => {
    localStorage.setItem('dashboard-theme', 'dark')
    const user = userEvent.setup()
    render(<ThemeProvider><ThemeControl /></ThemeProvider>)
    expect(screen.getByRole('button', { name: 'Tema dark' })).toBeInTheDocument()
    expect(document.documentElement).toHaveClass('dark')
    await user.click(screen.getByRole('button', { name: 'Tema dark' }))
    expect(screen.getByRole('button', { name: 'Tema light' })).toBeInTheDocument()
    expect(localStorage.getItem('dashboard-theme')).toBe('light')
  })
})
