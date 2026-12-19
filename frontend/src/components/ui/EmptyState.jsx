export default function EmptyState({ message, action }) {
  return (
    <div className="py-12 text-center">
      <p className="text-sm text-muted">{message}</p>
      {action && (
        <button onClick={action.onClick} className="btn-primary mt-4">
          {action.label}
        </button>
      )}
    </div>
  );
}
