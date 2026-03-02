import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useToast } from './useToast'

describe('useToast', () => {
  it('initializes with empty messages', () => {
    const { result } = renderHook(() => useToast())

    expect(result.current.messages).toEqual([])
  })

  it('adds success toast', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.success('Success message')
    })

    expect(result.current.messages).toHaveLength(1)
    expect(result.current.messages[0].type).toBe('success')
    expect(result.current.messages[0].message).toBe('Success message')
  })

  it('adds error toast', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.error('Error message')
    })

    expect(result.current.messages).toHaveLength(1)
    expect(result.current.messages[0].type).toBe('error')
    expect(result.current.messages[0].message).toBe('Error message')
  })

  it('adds warning toast', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.warning('Warning message')
    })

    expect(result.current.messages).toHaveLength(1)
    expect(result.current.messages[0].type).toBe('warning')
    expect(result.current.messages[0].message).toBe('Warning message')
  })

  it('adds info toast', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.info('Info message')
    })

    expect(result.current.messages).toHaveLength(1)
    expect(result.current.messages[0].type).toBe('info')
    expect(result.current.messages[0].message).toBe('Info message')
  })

  it('adds multiple toasts', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.success('Success 1')
      result.current.error('Error 1')
      result.current.warning('Warning 1')
    })

    expect(result.current.messages).toHaveLength(3)
    expect(result.current.messages[0].message).toBe('Success 1')
    expect(result.current.messages[1].message).toBe('Error 1')
    expect(result.current.messages[2].message).toBe('Warning 1')
  })

  it('removes toast by id', () => {
    const { result } = renderHook(() => useToast())

    let toastId: string

    act(() => {
      toastId = result.current.success('Success message')
    })

    expect(result.current.messages).toHaveLength(1)

    act(() => {
      result.current.removeToast(toastId)
    })

    expect(result.current.messages).toHaveLength(0)
  })

  it('clears all toasts', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.success('Success 1')
      result.current.error('Error 1')
      result.current.warning('Warning 1')
    })

    expect(result.current.messages).toHaveLength(3)

    act(() => {
      result.current.clearAll()
    })

    expect(result.current.messages).toHaveLength(0)
  })

  it('adds toast with custom duration', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.success('Success message', 5000)
    })

    expect(result.current.messages[0].duration).toBe(5000)
  })

  it('adds error toast with action', () => {
    const { result } = renderHook(() => useToast())
    const action = {
      label: 'Retry',
      onClick: () => console.log('Retry'),
    }

    act(() => {
      result.current.error('Error message', { action })
    })

    expect(result.current.messages[0].action).toEqual(action)
  })

  it('generates unique ids for each toast', () => {
    const { result } = renderHook(() => useToast())

    let id1: string, id2: string

    act(() => {
      id1 = result.current.success('Message 1')
      id2 = result.current.success('Message 2')
    })

    expect(id1).not.toBe(id2)
    expect(result.current.messages[0].id).toBe(id1)
    expect(result.current.messages[1].id).toBe(id2)
  })

  it('returns toast id when adding toast', () => {
    const { result } = renderHook(() => useToast())

    let toastId: string

    act(() => {
      toastId = result.current.success('Success message')
    })

    expect(toastId).toBeDefined()
    expect(typeof toastId).toBe('string')
    expect(result.current.messages[0].id).toBe(toastId)
  })
})
