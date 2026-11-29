/* eslint-disable @next/next/no-img-element */
export function PlayerAvatar({ name, photo, size = 40 }: { name: string; photo: string | null; size?: number }) {
  if (photo) {
    return (
      <img
        src={`/medya/${photo}`}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover ring-1 ring-line"
        style={{ width: size, height: size }}
        loading="lazy"
      />
    );
  }
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toLocaleUpperCase("tr-TR");
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-chalk font-semibold text-muted ring-1 ring-line"
      style={{ width: size, height: size, fontSize: size * 0.34 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
