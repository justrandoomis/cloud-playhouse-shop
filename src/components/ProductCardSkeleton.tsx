export default function ProductCardSkeleton() {
  return (
    <div aria-hidden className="animate-pulse overflow-hidden rounded-2xl border bg-card sm:rounded-3xl">
      <div className="aspect-square bg-secondary" />
      <div className="space-y-3 p-3 sm:p-4">
        <div className="h-5 w-3/4 rounded-full bg-muted" />
        <div className="h-5 w-2/5 rounded-full bg-muted" />
      </div>
    </div>
  );
}
