import type { ReactNode } from 'react'
import { Modal, Sheet } from 'glisse'
import { useIsMobile } from '../lib/useMediaQuery'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  /** shown in the top bar's far corner */
  action?: ReactNode
  children: ReactNode
}

/** A centred glass modal on desktop, a bottom sheet on phones. */
export function ResponsivePanel({ open, onOpenChange, title, action, children }: Props) {
  const mobile = useIsMobile()
  if (mobile) {
    return (
      <Sheet
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        action={action}
        closeButton={!action}
        snapPoints={[0.9]}
      >
        <div className="panel-scroll">{children}</div>
      </Sheet>
    )
  }
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} action={action}>
      <div className="panel-body">{children}</div>
    </Modal>
  )
}
