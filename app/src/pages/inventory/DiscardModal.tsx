import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Overlay'
import { icons } from '../../lib/assets'

export function DiscardModal({
  open,
  onKeepEditing,
  onSaveDraft,
  onDiscard,
}: {
  open: boolean
  onKeepEditing: () => void
  onSaveDraft: () => void
  onDiscard: () => void
}) {
  return (
    <Modal open={open} onClose={onKeepEditing} width={480} label="Leave without saving?">
      <div className="flex flex-col gap-2">
        <h2 className="t-h4 text-ink">Leave without saving?</h2>
        <p className="t-md text-ink-2">
          You have unsaved changes to this product draft. Save your progress as a draft or discard changes to leave.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Button variant="accent" accentIcon={icons.arrowRight} onClick={onSaveDraft} className="w-full">
          Save draft & leave
        </Button>
        <Button variant="soft" onClick={onKeepEditing} className="w-full">
          Keep editing
        </Button>
        <button
          type="button"
          onClick={onDiscard}
          className="flex h-11 w-full items-center justify-center rounded-full t-md font-medium text-err-text transition-colors hover:bg-err-bg"
        >
          Discard changes
        </button>
      </div>
    </Modal>
  )
}
