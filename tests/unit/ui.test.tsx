import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Conduits } from '@/components/panels/Conduits'
import { Inventory } from '@/components/panels/Simple'
import { TerminalScreen, resetTerminal } from '@/components/panels/TerminalScreen'
import { EventPanel } from '@/components/hud/Hud'
import { useGame } from '@/store/gameStore'
import { useUI } from '@/store/uiStore'

beforeEach(() => { useGame.getState().newGame(); useUI.getState().goto('game'); resetTerminal(); Element.prototype.scrollIntoView = () => {} })

describe('screens reflect and change game state', () => {
  it('runs terminal commands and shows errors', async () => {
    const user = userEvent.setup()
    render(<TerminalScreen />)
    await user.type(screen.getByLabelText('Command'), 'status{Enter}')
    expect(screen.getByText(/REACTOR DORMANT/)).toBeInTheDocument()
    expect(useGame.getState().missions.done).toContain('terminal')
    await user.type(screen.getByLabelText('Command'), 'dance{Enter}')
    expect(screen.getByText('Unknown command: DANCE.')).toBeInTheDocument()
  })
  it('turns a conduit tile', async () => {
    render(<Conduits />)
    const before = useGame.getState().puzzles.conduits[0]
    await userEvent.click(screen.getByRole('button', { name: /Row 1, column 1/ }))
    expect(useGame.getState().puzzles.conduits[0]).not.toBe(before)
  })
  it('spends an oxygen canister', async () => {
    act(() => useGame.getState().interact('canister'))
    render(<Inventory />)
    const o2 = useGame.getState().ship.oxygen
    await userEvent.click(screen.getByRole('button', { name: 'Use' }))
    expect(useGame.getState().ship.oxygen).toBe(o2 + 30)
    expect(useGame.getState().inventory.canister).toBe(1)
  })
  it('disables event choices the player cannot afford', () => {
    act(() => { useGame.setState((s) => ({ events: { ...s.events, active: { id: 'oxygen-leak', remaining: 40 } } })); useUI.setState({ cards: [], overlay: null }) })
    render(<EventPanel />)
    expect(screen.getByRole('button', { name: /sealant/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /outer section/ })).toBeEnabled()
  })
})
