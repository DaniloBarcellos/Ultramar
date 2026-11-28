interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  ariaLabel
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative w-12 h-7 rounded-full border transition-colors cursor-pointer shrink-0 ${
        checked
          ? 'bg-[#4273B8] border-[#4273B8]'
          : 'bg-transparent border-[#8E8E93]/50'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full transition-transform ${
          checked
            ? 'translate-x-6 bg-[#E9E8FF]'
            : 'translate-x-1 bg-[#8E8E93]'
        }`}
      />
    </button>
  );
}