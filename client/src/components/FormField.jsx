function FormField({
  label,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  icon,
  helperText,
  disabled = false,
  rightElement = null,
  autoComplete,
}) {
  return (
    <div className="resynq-form-field">
      {label && (
        <label htmlFor={name}>
          {label}
        </label>
      )}

      <div className="resynq-input-shell">
        {icon && (
          <span
            className="resynq-input-icon"
            aria-hidden="true"
          >
            {icon}
          </span>
        )}

        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete={autoComplete}
        />

        {rightElement && (
          <div className="resynq-input-right">
            {rightElement}
          </div>
        )}
      </div>

      {helperText && (
        <small className="resynq-field-helper">
          {helperText}
        </small>
      )}
    </div>
  );
}

export default FormField;