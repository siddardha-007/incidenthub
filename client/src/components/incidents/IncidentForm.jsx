import { useState } from 'react';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/FormFields';
import { SEVERITIES } from '../../utils/constants';
import { getErrorMessage, getFieldErrors } from '../../utils/formatters';

const SEVERITY_OPTIONS = SEVERITIES.map((value) => ({ value, label: value }));

/**
 * Shared by Create and Edit.
 * - mode "create": title, description, service, severity (the backend sets status and reference).
 * - mode "edit": also rootCause, and resolutionNotes when the incident is Resolved.
 * `onSubmit(payload)` must return a promise; if it throws, the error is shown on the form.
 */
export default function IncidentForm({ mode = 'create', incident = null, services, onSubmit, onCancel }) {
  const isEdit = mode === 'edit';
  const isResolved = incident?.status === 'Resolved';

  const [values, setValues] = useState({
    title: incident?.title ?? '',
    description: incident?.description ?? '',
    service: incident?.service?._id ?? '',
    severity: incident?.severity ?? '',
    rootCause: incident?.rootCause ?? '',
    resolutionNotes: incident?.resolutionNotes ?? '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  // Mirrors the backend Zod rules.
  function validate() {
    const found = {};
    const title = values.title.trim();
    if (title.length < 3) found.title = 'Title must be at least 3 characters';
    else if (title.length > 150) found.title = 'Title must be 150 characters or fewer';
    if (!values.description.trim()) found.description = 'Description is required';
    else if (values.description.trim().length > 5000) found.description = 'Description must be 5000 characters or fewer';
    if (!values.service) found.service = 'Please select a service';
    if (!values.severity) found.severity = 'Please select a severity';
    if (values.rootCause.trim().length > 2000) found.rootCause = 'Root cause must be 2000 characters or fewer';
    if (isEdit && isResolved && !values.resolutionNotes.trim()) {
      found.resolutionNotes = 'Resolution notes cannot be empty for a resolved incident';
    }
    return found;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Only fields the backend allows are ever sent.
    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      service: values.service,
      severity: values.severity,
    };
    if (isEdit) {
      payload.rootCause = values.rootCause.trim();
      if (isResolved) payload.resolutionNotes = values.resolutionNotes.trim();
    }

    setSubmitting(true);
    setFormError('');
    try {
      await onSubmit(payload);
    } catch (error) {
      setFormError(getErrorMessage(error));
      setErrors(getFieldErrors(error));
    } finally {
      setSubmitting(false);
    }
  }

  const serviceOptions = services.map((service) => ({
    value: service._id,
    label: `${service.name} (${service.environment})`,
  }));

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {formError}
        </p>
      )}

      <Input
        id="title"
        label="Title"
        required
        value={values.title}
        onChange={handleChange('title')}
        error={errors.title}
        placeholder="e.g. Payment API returning HTTP 500 errors"
        maxLength={150}
      />

      <Textarea
        id="description"
        label="Description"
        required
        rows={5}
        value={values.description}
        onChange={handleChange('description')}
        error={errors.description}
        placeholder="What is happening, who is affected and since when?"
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Select
          id="service"
          label="Service"
          required
          placeholder="Select a service"
          options={serviceOptions}
          value={values.service}
          onChange={handleChange('service')}
          error={errors.service}
        />
        <Select
          id="severity"
          label="Severity"
          required
          placeholder="Select severity"
          options={SEVERITY_OPTIONS}
          value={values.severity}
          onChange={handleChange('severity')}
          error={errors.severity}
        />
      </div>

      {isEdit && (
        <Textarea
          id="rootCause"
          label="Root cause"
          rows={3}
          value={values.rootCause}
          onChange={handleChange('rootCause')}
          error={errors.rootCause}
          placeholder="Optional. What caused the incident?"
        />
      )}

      {isEdit && isResolved && (
        <Textarea
          id="resolutionNotes"
          label="Resolution notes"
          required
          rows={3}
          value={values.resolutionNotes}
          onChange={handleChange('resolutionNotes')}
          error={errors.resolutionNotes}
        />
      )}

      <div className="flex justify-end gap-2 border-t border-line pt-5">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEdit ? 'Save changes' : 'Create incident'}
        </Button>
      </div>
    </form>
  );
}