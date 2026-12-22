import { useEffect, useState } from "react";
import { commentsApi } from "../../services/api";
import { useSocketEvents } from "../../hooks/useRealtime";
import { useToast } from "../../context/hooks";
import Avatar from "../ui/Avatar";
import { timeAgo } from "../../utils/format";

const addIfMissing = (list, comment) =>
  list.some((item) => item._id === comment._id) ? list : [...list, comment];

// Comments are fetched only when a task is opened (not for every card)
export default function CommentsSection({ taskId, currentUserId, isBoardOwner }) {
  const toast = useToast();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    commentsApi
      .list(taskId, controller.signal)
      .then(setComments)
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [taskId]);

  const forThisTask = (handler) => (data) => {
    if (String(data?.taskId) === String(taskId)) handler(data);
  };

  useSocketEvents(
    {
      "comment:created": forThisTask(({ comment }) =>
        setComments((current) => addIfMissing(current, comment))
      ),
      "comment:updated": forThisTask(({ comment }) =>
        setComments((current) =>
          current.map((item) => (item._id === comment._id ? comment : item))
        )
      ),
      "comment:deleted": forThisTask(({ commentId }) =>
        setComments((current) => current.filter((item) => item._id !== commentId))
      )
    },
    [taskId]
  );

  const submit = async (event) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;

    try {
      setSending(true);
      const comment = await commentsApi.add(taskId, value);
      setComments((current) => addIfMissing(current, comment));
      setText("");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  const saveEdit = async (commentId) => {
    const value = editText.trim();
    if (!value) return;

    try {
      const updated = await commentsApi.edit(commentId, value);
      setComments((current) =>
        current.map((item) => (item._id === commentId ? updated : item))
      );
      setEditingId(null);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async (commentId) => {
    try {
      await commentsApi.remove(commentId);
      setComments((current) => current.filter((item) => item._id !== commentId));
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <section className="modal-section" aria-labelledby="comments-heading">
      <h3 id="comments-heading">
        Comments <span className="count-badge">{comments.length}</span>
      </h3>

      {loading && <p className="muted">Loading comments…</p>}
      {error && <p className="field-error">{error}</p>}
      {!loading && !error && comments.length === 0 && (
        <p className="muted">No comments yet. Start the conversation.</p>
      )}

      <ul className="comment-list">
        {comments.map((comment) => {
          const isAuthor = String(comment.user?._id) === String(currentUserId);

          return (
            <li key={comment._id} className="comment">
              <Avatar name={comment.user?.name} size={30} />

              <div className="comment-main">
                <div className="comment-head">
                  <strong>{comment.user?.name || "Team member"}</strong>
                  <time dateTime={comment.createdAt}>{timeAgo(comment.createdAt)}</time>
                  {comment.updatedAt !== comment.createdAt && <span className="muted">(edited)</span>}
                </div>

                {editingId === comment._id ? (
                  <div className="comment-edit">
                    <textarea
                      rows={2}
                      value={editText}
                      maxLength={1000}
                      onChange={(event) => setEditText(event.target.value)}
                      aria-label="Edit comment"
                    />
                    <div className="row-actions">
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(comment._id)}>
                        Save
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="comment-text">{comment.text}</p>
                )}

                {editingId !== comment._id && (isAuthor || isBoardOwner) && (
                  <div className="comment-actions">
                    {isAuthor && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(comment._id);
                          setEditText(comment.text);
                        }}
                      >
                        Edit
                      </button>
                    )}
                    <button type="button" onClick={() => remove(comment._id)}>
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <form className="comment-form" onSubmit={submit}>
        <textarea
          rows={2}
          value={text}
          maxLength={1000}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) submit(event);
          }}
          placeholder="Write a comment…  (Ctrl + Enter to send)"
          aria-label="Write a comment"
        />
        <button type="submit" className="btn btn-primary" disabled={sending || !text.trim()}>
          {sending ? "Sending…" : "Comment"}
        </button>
      </form>
    </section>
  );
}
