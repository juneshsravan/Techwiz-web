import { useId, useState } from 'react';
import { X } from 'lucide-react';

// Chips input: type and press Enter or comma to add, Backspace to remove the last one
export default function TagInput({
  value,
  onChange,
  max = 15,
  maxLength = 30,
  placeholder = 'Type and press Enter',
  suggestions = [],
}) {
  const [text, setText] = useState('');
  const listId = useId();

  const add = (raw) => {
    const tag = raw.trim().replace(/,$/, '').slice(0, maxLength);
    if (!tag) return;
    if (value.length >= max) return;
    if (value.some((t) => t.toLowerCase() === tag.toLowerCase())) return;
    onChange([...value, tag]);
    setText('');
  };

  const remove = (tag) => onChange(value.filter((t) => t !== tag));

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      add(text);
    } else if (event.key === 'Backspace' && !text && value.length) {
      remove(value[value.length - 1]);
    }
  };

  const handleChange = (event) => {
    const next = event.target.value;
    // Picking a datalist suggestion fills the whole word: add it straight away
    if (suggestions.some((s) => s.toLowerCase() === next.toLowerCase())) {
      add(next);
      return;
    }
    setText(next);
  };

  return (
    <div className="tw-tag-input">
      {value.map((tag) => (
        <span key={tag} className="tw-tag tw-tag-chip">
          {tag}
          <button type="button" onClick={() => remove(tag)} aria-label={`Remove ${tag}`}>
            <X size={12} />
          </button>
        </span>
      ))}

      {value.length < max && (
        <input
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={() => add(text)}
          placeholder={value.length ? '' : placeholder}
          maxLength={maxLength}
          list={suggestions.length ? listId : undefined}
        />
      )}

      {suggestions.length > 0 && (
        <datalist id={listId}>
          {suggestions
            .filter((s) => !value.some((t) => t.toLowerCase() === s.toLowerCase()))
            .map((s) => (
              <option key={s} value={s} />
            ))}
        </datalist>
      )}
    </div>
  );
}
