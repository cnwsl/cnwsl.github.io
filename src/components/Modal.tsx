import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

type ModalProps = {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  width?: number
}

export function Modal({ title, onClose, children, footer, width = 520 }: ModalProps) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handler)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div
      className='overlay'
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className='modal' style={{ maxWidth: width }} role='dialog' aria-modal='true' aria-label={title}>
        <header className='modal-head'>
          <h2>{title}</h2>
          <button className='icon-btn' onClick={onClose} aria-label='关闭'>
            <Icon name='close' />
          </button>
        </header>
        <div className='modal-body'>{children}</div>
        {footer ? <footer className='modal-foot'>{footer}</footer> : null}
      </div>
    </div>
  )
}
