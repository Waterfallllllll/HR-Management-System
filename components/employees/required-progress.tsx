export function RequiredProgress({
  done,
  total,
  label,
}: {
  done: number;
  total: number;
  label: string;
}) {
  const labelId = `progress-${label.replaceAll(" ", "-")}`;

  return (
    <div className="flex flex-col gap-2">
      <p id={labelId} className="text-sm leading-5 text-on-surface">
        {label}
      </p>
      {total > 0 ? (
        <progress
          aria-labelledby={labelId}
          value={done}
          max={total}
          className="h-1.5 w-full appearance-none overflow-hidden rounded-full bg-outline [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-outline [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
        />
      ) : null}
    </div>
  );
}
