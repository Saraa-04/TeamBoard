import { useState } from "react";
import Avatar from "../components/ui/Avatar";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import Icon from "../components/ui/Icon";
import { boardsApi } from "../services/api";
import { useToast } from "../context/hooks";
import { isOwner } from "../utils/tasks";

const ROLE_HELP = {
  Owner: "Full control of the board",
  Editor: "Create, edit and move tasks",
  Viewer: "Read-only, can comment"
};

export default function TeamMembers({
  board,
  membersState,
  currentUserId,
  onRename,
  onDelete,
  onLeave
}) {
  const toast = useToast();
  const { people, loading, error, reload } = membersState;
  const owner = isOwner(board?.myRole);

  const [invite, setInvite] = useState({ email: "", role: "Editor" });
  const [inviting, setInviting] = useState(false);
  const [name, setName] = useState(board?.name || "");
  const [confirm, setConfirm] = useState(null); // { type, member? }

  const [syncedName, setSyncedName] = useState(board?.name || "");
  if ((board?.name || "") !== syncedName) {
    setSyncedName(board?.name || "");
    setName(board?.name || "");
  }

  if (!board) {
    return (
      <div className="page-narrow">
        <EmptyState icon="users" title="No board selected">
          Create or select a board from the sidebar to manage its team.
        </EmptyState>
      </div>
    );
  }

  const attempt = async (action, successMessage) => {
    try {
      await action();
      if (successMessage) toast.success(successMessage);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const sendInvite = async (event) => {
    event.preventDefault();
    setInviting(true);
    await attempt(async () => {
      await boardsApi.addMember(board._id, { email: invite.email.trim(), role: invite.role });
      setInvite({ email: "", role: "Editor" });
      await reload();
    }, "Member added");
    setInviting(false);
  };

  const changeRole = (member, role) =>
    attempt(async () => {
      await boardsApi.changeRole(board._id, member._id, role);
      await reload();
    }, `${member.name} is now ${role === "Editor" ? "an Editor" : "a Viewer"}`);

  const removeMember = (member) =>
    attempt(async () => {
      await boardsApi.removeMember(board._id, member._id);
      await reload();
    }, `${member.name} was removed`);

  const rename = (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed === board.name) return;
    attempt(() => onRename(board._id, trimmed));
  };

  return (
    <div className="page-narrow">
      {owner && (
        <section className="card">
          <h2>Board name</h2>
          <form className="inline-form" onSubmit={rename}>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              aria-label="Board name"
            />
            <button type="submit" className="btn btn-primary" disabled={!name.trim() || name.trim() === board.name}>
              Save
            </button>
          </form>
        </section>
      )}

      {owner && (
        <section className="card">
          <h2>Invite a teammate</h2>
          <p className="muted">They need a TeamBoard account with this email address.</p>

          <form className="inline-form" onSubmit={sendInvite}>
            <input
              type="email"
              required
              value={invite.email}
              onChange={(event) => setInvite((c) => ({ ...c, email: event.target.value }))}
              placeholder="teammate@example.com"
              aria-label="Teammate email"
            />
            <select
              value={invite.role}
              onChange={(event) => setInvite((c) => ({ ...c, role: event.target.value }))}
              aria-label="Role"
            >
              <option value="Editor">Editor</option>
              <option value="Viewer">Viewer</option>
            </select>
            <button type="submit" className="btn btn-primary" disabled={inviting}>
              {inviting ? "Adding…" : "Add member"}
            </button>
          </form>
        </section>
      )}

      <section className="card">
        <h2>
          Members <span className="count-badge">{people.length}</span>
        </h2>

        {loading && <p className="muted">Loading members…</p>}
        {error && <p className="field-error">{error}</p>}

        <ul className="member-list">
          {people.map((member) => {
            const isMe = member._id === currentUserId;
            const canManage = owner && member.role !== "Owner";

            return (
              <li key={member._id} className="member-row">
                <Avatar name={member.name} size={38} />

                <div className="member-info">
                  <strong>
                    {member.name} {isMe && <span className="muted">(you)</span>}
                  </strong>
                  <span className="muted">{member.email}</span>
                </div>

                {canManage ? (
                  <select
                    value={member.role}
                    onChange={(event) => changeRole(member, event.target.value)}
                    aria-label={`Role for ${member.name}`}
                    title={ROLE_HELP[member.role]}
                  >
                    <option value="Editor">Editor</option>
                    <option value="Viewer">Viewer</option>
                  </select>
                ) : (
                  <span className={`role-badge role-${member.role.toLowerCase()}`} title={ROLE_HELP[member.role]}>
                    {member.role === "Owner" && <Icon name="shield" size={13} />}
                    {member.role}
                  </span>
                )}

                {canManage && (
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Remove ${member.name}`}
                    onClick={() => setConfirm({ type: "remove", member })}
                  >
                    <Icon name="trash" size={18} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card card-danger">
        <h2>{owner ? "Delete board" : "Leave board"}</h2>
        <p className="muted">
          {owner
            ? "Permanently delete this board with all of its tasks, comments and attachments."
            : "You will lose access to this board. Tasks assigned to you become unassigned."}
        </p>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => setConfirm({ type: owner ? "delete" : "leave" })}
        >
          {owner ? "Delete this board" : "Leave this board"}
        </button>
      </section>

      {confirm?.type === "remove" && (
        <ConfirmDialog
          title="Remove member?"
          message={`${confirm.member.name} will lose access to "${board.name}".`}
          confirmLabel="Remove"
          danger
          onConfirm={() => removeMember(confirm.member)}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm?.type === "delete" && (
        <ConfirmDialog
          title={`Delete "${board.name}"?`}
          message="This permanently deletes the board with all its tasks, comments and attachments. This cannot be undone."
          confirmLabel="Delete board"
          danger
          onConfirm={() => attempt(() => onDelete(board._id))}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm?.type === "leave" && (
        <ConfirmDialog
          title={`Leave "${board.name}"?`}
          message="You will lose access to this board until the owner adds you again."
          confirmLabel="Leave board"
          danger
          onConfirm={() => attempt(() => onLeave(board._id))}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}
