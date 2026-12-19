import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Textarea } from '../ui/FormFields';
import { changeIncidentStatus } from '../../api/incidents.api';
import { STATUS_ACTIONS } from '../../utils/constants';
import { getErrorMessage } from '../../utils/formatters';

/**
 * Dialog for every status transition.
 * - Resolving: resolution notes are required (the backend enforces it too); root cause is optional.
 * - Other transitions: an optional note is stored in the activity history.
 */
export default function StatusChangeDialog({ open, incident, targetStatus, onClose, onUpdated, onConflict }) {
  if (!open) return null;
  return (
    <StatusChangeDialogForm
      key={`${incident?._id ?? 'incident'}-${targetStatus ?? 'status'}`}
      incident={incident}
      targetStatus={targetStatus}
      onClose={onClose}
      onUpdated={onUpdated}
      onConflict={onConflict}
    />
  );
}

function StatusChangeDialogForm({ incident, targetStatus, onClose, onUpdated, onConflict }) {
  const [note, setNote] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [rootCause, setRootCause] = useState(incident?.rootCause ?? '');
  const [fieldError, setFieldError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!incident || !targetStatus) return null;

  const isResolving = targetStatus === 'Resolved';
  const action = STATUS_ACTIONS[incident.status]?.find((item) => item.to === targetStatus);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    if (isResolving) {
      if (!resolutionNotes.trim()) return setFieldError('Resolution notes are required to resolve an incident');
      if (resolutionNotes.trim().length > 2000) return setFieldError('Resolution notes must be 2000 characters or fewer');
    }
    setFieldError('');

    // Send exactly what the backend expects: { status, note? } or { status, resolutionNotes, rootCause? }
    const body = { status: targetStatus };
    if (isResolving) {
      body.resolutionNotes = resolutionNotes.trim();
      body.rootCause = rootCause.trim();
    } else if (note.trim()) {
      body.note = note.trim();
    }

    setSubmitting(true);
    setError('');
    try {
      const updated = await changeIncidentStatus(incident._id, body);
      toast.success(`Status changed to ${updated.status}`);
      onUpdated(updated);
    } catch (err) {
      if (err.response?.status === 409) {
        // Someone else changed the incident first: close the dialog and reload the latest data.
        toast.error(getErrorMessage(err));
        onClose();
        onConflict();
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open title={action?.label ?? 'Change status'} onClose={onClose} busy={submitting}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <p className="text-sm text-muted">
          {incident.incidentRef} will move from <strong className="text-ink">{incident.status}</strong> to{' '}
          <strong className="text-ink">{targetStatus}</strong>.
        </p>

        {error && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}

        {isResolving ? (
          <>
            <Textarea
              id="resolutionNotes"
              label="Resolution notes"
              required
              rows={4}
              value={resolutionNotes}
              onChange={(event) => {
                setResolutionNotes(event.target.value);
                setFieldError('');
              }}
              error={fieldError}
              placeholder="How was the incident resolved?"
            />
            <Textarea
              id="rootCause"
              label="Root cause"
              rows={3}
              value={rootCause}
              onChange={(event) => setRootCause(event.target.value)}
              placeholder="Optional. What caused the incident?"
            />
          </>
        ) : (
          <Textarea
            id="note"
            label="Note"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            hint="Optional. Saved in the activity timeline."
            maxLength={1000}
          />
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {action?.label ?? 'Confirm'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}