const controlClass = (error) =>
  `block w-full rounded-md border bg-white px-3 py-2 text-sm text-ink placeholder:text-olive transition-colors disabled:bg-canvas disabled:text-muted ${
    error ? 'border-red-500' : 'border-line hover:border-olive focus:border-brand'
  }`;

function Field({ id, label, error, hint, required, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {required && (
          <span className="text-red-700" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id, error) => (error ? `${id}-error` : undefined);

export function Input({ id, label, error, hint, required, endAdornment, ...props }) {
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required}>
      <div className="relative">
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, error)}
          className={`${controlClass(error)} ${endAdornment ? 'pr-10' : ''}`}
          {...props}
        />
        {endAdornment && <div className="absolute inset-y-0 right-0 flex items-center pr-1.5">{endAdornment}</div>}
      </div>
    </Field>
  );
}

export function Textarea({ id, label, error, hint, required, rows = 4, ...props }) {
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required}>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error)}
        className={controlClass(error)}
        {...props}
      />
    </Field>
  );
}

// options: [{ value, label }]
export function Select({ id, label, error, hint, required, options, placeholder, ...props }) {
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required}>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error)}
        className={controlClass(error)}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}