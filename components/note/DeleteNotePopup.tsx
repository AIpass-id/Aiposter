import Button from "@/components/ui/Button";
import Popup from "@/components/ui/Popup";

export default function DeleteNotePopup({
  all,
  onDelete,
  onClose,
}: {
  all: boolean;
  onDelete: () => void;
  onClose: () => void;
}) {
  return (
    <Popup
      title={all ? "Delete all notes?" : "Delete this note?"}
      text="You can't undo this."
      onClose={onClose}
    >
      <div className="flex gap-2">
        <Button variant="grey" onClick={onClose} className="flex-1">
          Cancel
        </Button>
        <Button onClick={onDelete} className="flex-1">
          {all ? "Delete all" : "Delete note"}
        </Button>
      </div>
    </Popup>
  );
}
