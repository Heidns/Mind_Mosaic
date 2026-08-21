import { useState } from 'react';
import { Modal, ModalButton } from './Modal';
import { useTheme } from '../../context/ThemeContext';
import { ALARMS, playAlarm, primeAudio } from '../../utils/alarm';

const DURATION_FIELDS = [
  { name: 'work', label: 'Work duration', unit: 'minutes', min: 1, max: 180 },
  { name: 'shortBreak', label: 'Short break', unit: 'minutes', min: 1, max: 60 },
  { name: 'longBreak', label: 'Long break', unit: 'minutes', min: 1, max: 120 },
  { name: 'longBreakInterval', label: 'Long break after', unit: 'pomodoros', min: 2, max: 12 },
];

export function SettingsModal({ preferences, onSave, onClose }) {
  const theme = useTheme();
  const [draft, setDraft] = useState(preferences);
  const [errors, setErrors] = useState({});

  const setField = (name, value) => setDraft((prev) => ({ ...prev, [name]: value }));

  const validate = () => {
    const next = {};
    for (const field of DURATION_FIELDS) {
      const value = Number(draft[field.name]);
      if (!Number.isFinite(value) || value < field.min || value > field.max) {
        next[field.name] = `Must be between ${field.min} and ${field.max}.`;
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    const normalized = { ...draft };
    for (const field of DURATION_FIELDS) normalized[field.name] = Number(draft[field.name]);
    onSave(normalized);
    onClose();
  };

  const previewAlarm = (alarmId) => {
    primeAudio();
    playAlarm(alarmId, draft.volume);
  };

  const inputClass = `w-full rounded-lg border p-2 ${theme.inputSolid} ${theme.border} ${theme.textPrimary} focus:outline-none focus:ring-2 focus:ring-indigo-500`;

  return (
    <Modal
      title="Timer Settings"
      onClose={onClose}
      size="max-w-md"
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" onClick={handleSave}>
            Save
          </ModalButton>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          {DURATION_FIELDS.map((field) => (
            <div key={field.name}>
              <label
                htmlFor={field.name}
                className={`mb-1 block text-sm font-medium ${theme.textSecondary}`}
              >
                {field.label}
                <span className={`ml-1 text-xs ${theme.textMuted}`}>({field.unit})</span>
              </label>
              <input
                type="number"
                id={field.name}
                name={field.name}
                min={field.min}
                max={field.max}
                value={draft[field.name]}
                onChange={(e) => setField(field.name, e.target.value)}
                aria-invalid={Boolean(errors[field.name])}
                aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                className={inputClass}
              />
              {errors[field.name] && (
                <p id={`${field.name}-error`} className="mt-1 text-xs text-red-400">
                  {errors[field.name]}
                </p>
              )}
            </div>
          ))}
        </div>

        <div>
          <label
            htmlFor="alarmId"
            className={`mb-1 block text-sm font-medium ${theme.textSecondary}`}
          >
            Alarm sound
          </label>
          <div className="flex gap-2">
            <select
              id="alarmId"
              name="alarmId"
              value={draft.alarmId}
              onChange={(e) => {
                setField('alarmId', e.target.value);
                previewAlarm(e.target.value);
              }}
              className={inputClass}
            >
              {ALARMS.map((alarm) => (
                <option key={alarm.id} value={alarm.id}>
                  {alarm.name}
                </option>
              ))}
            </select>
            <ModalButton onClick={() => previewAlarm(draft.alarmId)} className="shrink-0">
              Preview
            </ModalButton>
          </div>
        </div>

        <div>
          <label
            htmlFor="volume"
            className={`mb-1 block text-sm font-medium ${theme.textSecondary}`}
          >
            Volume
            <span className={`ml-1 text-xs ${theme.textMuted}`}>
              ({Math.round(draft.volume * 100)}%)
            </span>
          </label>
          <input
            type="range"
            id="volume"
            min="0"
            max="1"
            step="0.05"
            value={draft.volume}
            onChange={(e) => setField('volume', Number(e.target.value))}
            className="w-full accent-indigo-500"
          />
        </div>

        <label className={`flex items-center gap-3 text-sm ${theme.textSecondary}`}>
          <input
            type="checkbox"
            checked={draft.notificationsEnabled}
            onChange={async (e) => {
              const enabled = e.target.checked;
              // Ask for permission at the moment the user opts in — a permission prompt on page
              // load is both hostile and usually auto-denied.
              if (enabled && typeof Notification !== 'undefined') {
                if (Notification.permission === 'default') {
                  const result = await Notification.requestPermission();
                  if (result !== 'granted') {
                    setField('notificationsEnabled', false);
                    return;
                  }
                } else if (Notification.permission === 'denied') {
                  setField('notificationsEnabled', false);
                  return;
                }
              }
              setField('notificationsEnabled', enabled);
            }}
            className="h-4 w-4 accent-indigo-500"
          />
          Desktop notification when a phase ends
        </label>
      </div>
    </Modal>
  );
}
