import { Modal } from './Modal';
import { useTheme } from '../../context/ThemeContext';
import { THEMES } from '../../theme/themes';

export function ThemeModal({ currentThemeId, onSelect, onClose }) {
  const theme = useTheme();

  return (
    <Modal title="Select theme" onClose={onClose} size="max-w-md">
      <div role="radiogroup" aria-label="Colour theme" className="grid grid-cols-2 gap-4">
        {THEMES.map((option) => {
          const selected = currentThemeId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onSelect(option.id)}
              className={`rounded-lg border-2 p-4 transition-all ${option.appBg} ${
                option.dark ? 'text-white' : 'text-slate-900'
              } ${selected ? 'border-indigo-500 scale-105' : `${theme.border} hover:border-indigo-400`}`}
            >
              <span
                className={`mx-auto mb-2 block h-10 w-16 rounded-md border border-white/20 ${option.swatch}`}
              />
              {option.name}
              {selected && <span className="sr-only-text"> (selected)</span>}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
