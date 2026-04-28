import { ReactNode, useEffect, useRef } from 'react';

type AutocompleteInputProps<T> = {
  value: string;
  placeholder?: string;
  options: T[];
  showDropdown: boolean;
  getOptionKey: (option: T) => string;
  renderOption: (option: T) => ReactNode;
  onValueChange: (next: string) => void;
  onSelect: (option: T) => void;
  onOpen: () => void;
  onClose: () => void;
  className?: string;
  inputClassName?: string;
};

export function AutocompleteInput<T>({
  value,
  placeholder,
  options,
  showDropdown,
  getOptionKey,
  renderOption,
  onValueChange,
  onSelect,
  onOpen,
  onClose,
  className,
  inputClassName,
}: AutocompleteInputProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        onClose();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div className={className} ref={rootRef}>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onValueChange(e.target.value)}
        onFocus={onOpen}
        className={inputClassName}
      />
      {showDropdown && options.length > 0 && (
        <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {options.map((option) => (
            <button
              key={getOptionKey(option)}
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(option);
              }}
              className="w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 border-b border-slate-50 last:border-0"
            >
              {renderOption(option)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
