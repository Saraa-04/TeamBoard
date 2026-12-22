
import { useEffect, useState } from "react";
import socket from "../socket";

import {
  getTaskComments,
  addTaskComment,
  updateTaskComment,
  deleteTaskComment,
  uploadTaskAttachment,
  deleteTaskAttachment
} from "../services/api";

// Add a comment only if it is not already in the list
function addIfMissing(list, comment) {
  return list.some((item) => item._id === comment._id)
    ? list
    : [...list, comment];
}

function TaskCard({
  id,
  currentUserId,
  title,
  description,
  tag,
  assignee,
  status,
  onStatusChange,
  onDelete,
  onEdit,
  priority,
  onDragStart,
  attachments = []
}) {
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [loadingComments, setLoadingComments] = useState(true);
  const [commentError, setCommentError] = useState("");
  const [addingComment, setAddingComment] = useState(false);

  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingText, setEditingText] = useState("");

  // Attachment states
  const [taskAttachments, setTaskAttachments] = useState(attachments);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");

  // Sync attachments from parent
  useEffect(() => {
    setTaskAttachments(attachments || []);
  }, [attachments]);

  // Load comments when the card appears
  useEffect(() => {
    const fetchComments = async () => {
      try {
        setLoadingComments(true);
        setCommentError("");

        const data = await getTaskComments(id);
        setComments(data);
      } catch (error) {
        setCommentError(error.message);
      } finally {
        setLoadingComments(false);
      }
    };

    if (id) {
      fetchComments();
    }
  }, [id]);

  // Live comments from other board members
  useEffect(() => {
    if (!id) return;

    const handleCommentCreated = (data) => {
      const newComment = data?.comment;
      if (!newComment) return;

      const commentTaskId =
        typeof newComment.task === "object"
          ? newComment.task?._id
          : newComment.task;

      if (String(commentTaskId || data.taskId) !== String(id)) return;

      setComments((previous) =>
        addIfMissing(previous, newComment)
      );
    };

    socket.on("comment:created", handleCommentCreated);

    return () => {
      socket.off("comment:created", handleCommentCreated);
    };
  }, [id]);

  // Live comment edits and deletes
  useEffect(() => {
    if (!id) return;

    const handleCommentUpdated = (data) => {
      if (String(data?.taskId) !== String(id)) return;

      setComments((previous) =>
        previous.map((comment) =>
          comment._id === data.comment._id
            ? data.comment
            : comment
        )
      );
    };

    const handleCommentDeleted = (data) => {
      if (String(data?.taskId) !== String(id)) return;

      setComments((previous) =>
        previous.filter(
          (comment) => comment._id !== data.commentId
        )
      );
    };

    socket.on("comment:updated", handleCommentUpdated);
    socket.on("comment:deleted", handleCommentDeleted);

    return () => {
      socket.off("comment:updated", handleCommentUpdated);
      socket.off("comment:deleted", handleCommentDeleted);
    };
  }, [id]);

  // Live attachment uploads
  useEffect(() => {
    if (!id) return;

    const handleAttachmentCreated = (data) => {
      if (String(data?.taskId) !== String(id)) return;

      if (!data.attachment) return;

      setTaskAttachments((previous) =>
        previous.some(
          (item) => item._id === data.attachment._id
        )
          ? previous
          : [...previous, data.attachment]
      );
    };

    const handleAttachmentDeleted = (data) => {
      if (String(data?.taskId) !== String(id)) return;

      setTaskAttachments((previous) =>
        previous.filter(
          (item) => item._id !== data.attachmentId
        )
      );
    };

    socket.on("attachment:created", handleAttachmentCreated);
    socket.on("attachment:deleted", handleAttachmentDeleted);

    return () => {
      socket.off("attachment:created", handleAttachmentCreated);
      socket.off("attachment:deleted", handleAttachmentDeleted);
    };
  }, [id]);

  // Upload attachment
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf"
    ];

    if (!allowedTypes.includes(file.type)) {
      setAttachmentError(
        "Only JPG, PNG, WEBP and PDF files are allowed."
      );
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setAttachmentError("File size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    try {
      setUploadingFile(true);
      setAttachmentError("");

      const data = await uploadTaskAttachment(id, file);

      setTaskAttachments((previous) =>
        previous.some(
          (item) => item._id === data.attachment._id
        )
          ? previous
          : [...previous, data.attachment]
      );

    } catch (error) {
      setAttachmentError(error.message);
    } finally {
      setUploadingFile(false);
      e.target.value = "";
    }
  };

  // Delete attachment
  const handleDeleteAttachment = async (attachmentId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this attachment?"
    );

    if (!confirmed) return;

    try {
      setAttachmentError("");

      await deleteTaskAttachment(id, attachmentId);

      setTaskAttachments((previous) =>
        previous.filter(
          (item) => item._id !== attachmentId
        )
      );

    } catch (error) {
      setAttachmentError(error.message);
    }
  };

  // Add a new comment
  const handleAddComment = async (e) => {
    e.preventDefault();

    if (!commentText.trim()) {
      setCommentError("Comment cannot be empty.");
      return;
    }

    try {
      setAddingComment(true);
      setCommentError("");

      const newComment = await addTaskComment(
        id,
        commentText.trim()
      );

      setComments((previous) =>
        addIfMissing(previous, newComment)
      );

      setCommentText("");
    } catch (error) {
      setCommentError(error.message);
    } finally {
      setAddingComment(false);
    }
  };

  // Update an existing comment
  const handleUpdateComment = async (commentId) => {
    if (!editingText.trim()) {
      setCommentError("Comment cannot be empty.");
      return;
    }

    try {
      setCommentError("");

      const updatedComment = await updateTaskComment(
        commentId,
        editingText.trim()
      );

      setComments((previous) =>
        previous.map((comment) =>
          comment._id === commentId
            ? updatedComment
            : comment
        )
      );

      setEditingCommentId(null);
      setEditingText("");
    } catch (error) {
      setCommentError(error.message);
    }
  };

  // Delete an existing comment
  const handleDeleteComment = async (commentId) => {
    try {
      setCommentError("");

      await deleteTaskComment(commentId);

      setComments((previous) =>
        previous.filter(
          (comment) => comment._id !== commentId
        )
      );
    } catch (error) {
      setCommentError(error.message);
    }
  };

  return (
    <div
      className="task-card"
      draggable={true}
      onDragStart={(e) => onDragStart(e, id)}
    >
      <span className="task-tag">{tag}</span>

      <span
        className={`priority-badge priority-${priority?.toLowerCase()}`}
      >
        {priority || "Medium"} Priority
      </span>

      <h3>{title}</h3>
      <p>{description}</p>

      <div className="task-footer">
        <span>Assigned to: {assignee}</span>

        <select
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="Todo">Todo</option>
          <option value="In Progress">In Progress</option>
          <option value="In Review">In Review</option>
          <option value="Done">Done</option>
        </select>

        <button
          onClick={onDelete}
          type="button"
          className="delete-btn"
        >
          Delete
        </button>

        <button
          onClick={onEdit}
          type="button"
          className="edit-btn"
        >
          Edit
        </button>
      </div>

      {/* TASK ATTACHMENTS */}
      <div className="task-attachments">
        <h4>Attachments ({taskAttachments.length})</h4>

        <label className="attachment-upload">
          {uploadingFile ? "Uploading..." : "📎 Attach File"}

          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf"
            onChange={handleFileUpload}
            disabled={uploadingFile}
            hidden
          />
        </label>

        <p className="attachment-hint">
          JPG, PNG, WEBP or PDF. Maximum 5 MB.
        </p>

        {attachmentError && (
          <p className="comment-error">{attachmentError}</p>
        )}

        <div className="attachment-list">
          {taskAttachments.map((attachment) => (
            <div
              className="attachment-item"
              key={attachment._id}
            >
              {attachment.fileType?.startsWith("image/") ? (
                <a
                  href={attachment.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img
                    src={attachment.fileUrl}
                    alt={attachment.fileName}
                    className="attachment-preview"
                  />
                </a>
              ) : (
                <a
                  href={attachment.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="attachment-pdf"
                >
                  📄 {attachment.fileName}
                </a>
              )}

              <span className="attachment-name">
                {attachment.fileName}
              </span>

              <button
                type="button"
                className="delete-btn"
                onClick={() =>
                  handleDeleteAttachment(attachment._id)
                }
              >
                Delete
              </button>
            </div>
          ))}

          {taskAttachments.length === 0 && (
            <p>No attachments yet.</p>
          )}
        </div>
      </div>

      {/* TASK COMMENTS */}
      <div className="task-comments">
        <h4>Comments ({comments.length})</h4>

        {loadingComments && <p>Loading comments...</p>}

        {!loadingComments &&
          comments.map((comment) => {
            const isAuthor =
              String(comment.user?._id) === String(currentUserId);

            return (
              <div className="task-comment" key={comment._id}>
                <strong>
                  {comment.user?.name || "Team member"}
                </strong>

                {editingCommentId === comment._id ? (
                  <div>
                    <input
                      value={editingText}
                      onChange={(e) =>
                        setEditingText(e.target.value)
                      }
                    />

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateComment(comment._id)
                      }
                    >
                      Save
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingCommentId(null);
                        setEditingText("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <p>{comment.text}</p>
                )}

                {isAuthor &&
                  editingCommentId !== comment._id && (
                    <div className="comment-actions">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCommentId(comment._id);
                          setEditingText(comment.text);
                        }}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteComment(comment._id)
                        }
                      >
                        Delete
                      </button>
                    </div>
                  )}
              </div>
            );
          })}

        {commentError && (
          <p className="comment-error">{commentError}</p>
        )}

        <form
          onSubmit={handleAddComment}
          className="comment-form"
        >
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Write a comment..."
            disabled={addingComment}
          />

          <button
            type="submit"
            disabled={addingComment}
          >
            {addingComment ? "Adding..." : "Add Comment"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default TaskCard;
