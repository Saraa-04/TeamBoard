import { useState } from "react";
import Modal from "./ui/Modal";
import { useToast } from "../context/hooks";

export default function NewBoardModal({ onCreate, onClose }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!name.trim()) return;

    try {
      setSaving(true);
      await onCreate(name.trim());
      onClose();
    } catch (err) {
      toast.error(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal title="Create a board" size="sm" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="board-name">Board name</label>
          <input
            id="board-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            placeholder="e.g. Website Redesign"
          />
        </div>

        <div className="row-actions modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving || !name.trim()}>
            {saving ? "Creating…" : "Create board"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
