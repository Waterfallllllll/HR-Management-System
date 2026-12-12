export function RequiredProgress({
  id,
  done,
  total,
  label,
}: {
  id: string;
  done: number;
  total: number;
  label: string;
}) {
  const labelId = `${id}-label`;

  return (
    <div className="flex items-center gap-3">
      <p id={labelId} className="shrink-0 text-sm leading-5 text-on-surface">
        {label}
      </p>
      {total > 0 ? (
        <progress
          aria-labelledby={labelId}
          value={done}
          max={total}
          className="h-1.5 min-w-0 flex-1 appearance-none overflow-hidden rounded-full border-0 bg-outline [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
        />
      ) : null}
    </div>
  );
}
