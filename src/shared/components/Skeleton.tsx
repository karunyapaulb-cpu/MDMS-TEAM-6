export default function Skeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading content</span>
      <div className="skeleton" aria-hidden="true" />
      <div className="skeleton" aria-hidden="true" />
      <div className="skeleton" aria-hidden="true" />
    </div>
  );
}
