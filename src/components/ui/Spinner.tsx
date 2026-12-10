export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <div
      className="rounded-full border-2 border-border border-t-primary animate-spin"
      style={{ width: size, height: size }}
    />
  );
}