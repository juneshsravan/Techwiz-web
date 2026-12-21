export default function Avatar({ src, name, size = 40, className = '' }) {
  const initials =
    (name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join('') || '?';

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Member avatar'}
        className={`tw-avatar ${className}`}
        style={{ width: size, height: size }}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={`tw-avatar tw-avatar-fallback ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-label={name || 'Member avatar'}
    >
      {initials}
    </div>
  );
}
