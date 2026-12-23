function PrimaryButton({
  children,
  type = "button",
  onClick,
  disabled = false,
  loading = false,
}) {
  return (
    <button
      type={type}
      className="resynq-primary-button"
      onClick={onClick}
      disabled={disabled || loading}
    >
      {loading ? (
        <>
          <span className="resynq-button-spinner" />

          <span>
            {children}
          </span>
        </>
      ) : (
        <>
          <span>
            {children}
          </span>

          <span
            className="resynq-button-arrow"
            aria-hidden="true"
          >
            →
          </span>
        </>
      )}
    </button>
  );
}

export default PrimaryButton;