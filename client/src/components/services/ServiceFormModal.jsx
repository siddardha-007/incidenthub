import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/FormFields';
import { createService, updateService } from '../../api/services.api';
import { ENVIRONMENTS } from '../../utils/constants';
import { getErrorMessage, getFieldErrors } from '../../utils/formatters';

const ENVIRONMENT_OPTIONS = ENVIRONMENTS.map((value) => ({ value, label: value }));

// `service` = null -> create mode, otherwise edit mode.
export default function ServiceFormModal({ open, service, onClose, onSaved }) {
  if (!open) return null;
  return <ServiceFormModalForm key={service?._id ?? 'create'} service={service} onClose={onClose} onSaved={onSaved} />;
}

function ServiceFormModalForm({ service, onClose, onSaved }) {
  const isEdit = Boolean(service);
  const [values, setValues] = useState({
    name: service?.name ?? '',
    description: service?.description ?? '',
    environment: service?.environment ?? '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const found = {};
    const name = values.name.trim();
    if (name.length < 2) found.name = 'Service name must be at least 2 characters';
    else if (name.length > 80) found.name = 'Service name must be 80 characters or fewer';
    if (values.description.trim().length > 500) found.description = 'Description must be 500 characters or fewer';
    if (!values.environment) found.environment = 'Please select an environment';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = { name, description: values.description.trim(), environment: values.environment };

    setSubmitting(true);
    setFormError('');
    try {
      if (isEdit) await updateService(service._id, payload);
      else await createService(payload);
      toast.success(isEdit ? 'Service updated' : 'Service created');
      onSaved();
    } catch (error) {
      setFormError(getErrorMessage(error)); // e.g. duplicate name in the same environment (409)
      setErrors(getFieldErrors(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open title={isEdit ? 'Edit service' : 'New service'} onClose={onClose} busy={submitting}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {formError}
          </p>
        )}
        <Input
          id="service-name"
          label="Name"
          required
          value={values.name}
          onChange={handleChange('name')}
          error={errors.name}
          placeholder="e.g. Payment API"
          maxLength={80}
        />
        <Textarea
          id="service-description"
          label="Description"
          rows={3}
          value={values.description}
          onChange={handleChange('description')}
          error={errors.description}
          placeholder="Optional. What does this service do?"
        />
        <Select
          id="service-environment"
          label="Environment"
          required
          placeholder="Select environment"
          options={ENVIRONMENT_OPTIONS}
          value={values.environment}
          onChange={handleChange('environment')}
          error={errors.environment}
        />
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {isEdit ? 'Save changes' : 'Create service'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}