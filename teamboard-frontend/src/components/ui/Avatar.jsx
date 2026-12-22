import { avatarHue, initials } from "../../utils/format";

export default function Avatar({ name, size = 28, ring = false }) {
  const hue = avatarHue(name || "");

  return (
    <span
      className={`avatar ${ring ? "avatar-ring" : ""}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.4)),
        background: `hsl(${hue} 70% 46%)`
      }}
      title={name}
      role="img"
      aria-label={name || "Unassigned"}
    >
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ people = [], max = 4, size = 30 }) {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;

  return (
    <div className="avatar-stack">
      {shown.map((person) => (
        <Avatar key={person._id} name={person.name} size={size} ring />
      ))}
      {extra > 0 && (
        <span className="avatar avatar-more avatar-ring" style={{ width: size, height: size }}>
          +{extra}
        </span>
      )}
    </div>
  );
}
