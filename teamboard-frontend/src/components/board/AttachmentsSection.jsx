import { useRef, useState } from "react";
import { tasksApi } from "../../services/api";
import { useToast } from "../../context/hooks";
import Icon from "../ui/Icon";
import ConfirmDialog from "../ui/ConfirmDialog";
import { formatFileSize } from "../../utils/format";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_BYTES = 5 * 1024 * 1024;

export default function AttachmentsSection({ task, editable, onChange }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const attachments = task.attachments || [];

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED.includes(file.type)) {
      toast.error("Only JPG, PNG, WEBP and PDF files are allowed.");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("File size must not exceed 5 MB.");
      return;
    }

    try {
      setUploading(true);
      const { attachment } = await tasksApi.upload(task._id, file);
      onChange(
        attachments.some((item) => item._id === attachment._id)
          ? attachments
          : [...attachments, attachment]
      );
      toast.success("File attached");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const remove = async (attachment) => {
    try {
      await tasksApi.removeAttachment(task._id, attachment._id);
      onChange(attachments.filter((item) => item._id !== attachment._id));
      toast.success("Attachment removed");
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <section className="modal-section" aria-labelledby="attachments-heading">
      <div className="section-head">
        <h3 id="attachments-heading">
          Attachments <span className="count-badge">{attachments.length}</span>
        </h3>

        {editable && (
          <>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              <Icon name="paperclip" size={16} />
              {uploading ? "Uploading…" : "Attach file"}
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              onChange={upload}
              hidden
            />
          </>
        )}
      </div>

      {attachments.length === 0 ? (
        <p className="muted">
          No files yet.{editable && " JPG, PNG, WEBP or PDF, up to 5 MB."}
        </p>
      ) : (
        <ul className="attachment-grid">
          {attachments.map((attachment) => {
            const isImage = attachment.fileType?.startsWith("image/");

            return (
              <li key={attachment._id} className="attachment">
                <a href={attachment.fileUrl} target="_blank" rel="noreferrer" className="attachment-link">
                  {isImage ? (
                    <img src={attachment.fileUrl} alt={attachment.fileName} loading="lazy" />
                  ) : (
                    <span className="attachment-file">
                      <Icon name="file" size={28} />
                    </span>
                  )}
                </a>

                <div className="attachment-info">
                  <span className="attachment-name" title={attachment.fileName}>
                    {attachment.fileName}
                  </span>
                  <span className="muted">{formatFileSize(attachment.fileSize)}</span>
                </div>

                {editable && (
                  <button
                    type="button"
                    className="icon-btn attachment-remove"
                    aria-label={`Remove ${attachment.fileName}`}
                    onClick={() => setToDelete(attachment)}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Remove attachment?"
          message={`"${toDelete.fileName}" will be permanently deleted.`}
          confirmLabel="Remove"
          danger
          onConfirm={() => remove(toDelete)}
          onCancel={() => setToDelete(null)}
        />
      )}
    </section>
  );
}
