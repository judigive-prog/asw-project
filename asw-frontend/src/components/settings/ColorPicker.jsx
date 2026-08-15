import { CATALOG_COLOR_CHOICES } from '../../config/catalogColors.js'

export default function ColorPicker({ name = 'color', value, onChange, disabled = false }) {
  return (
    <div className="catalog-color-options" role="radiogroup" aria-label="Color">
      {CATALOG_COLOR_CHOICES.map(({ value: hex, label }) => (
        <label
          key={hex}
          className="catalog-color-swatch"
          style={{ backgroundColor: hex }}
          title={label}
        >
          <input
            type="radio"
            name={name}
            value={hex}
            checked={value === hex}
            disabled={disabled}
            onChange={() => onChange(hex)}
          />
        </label>
      ))}
    </div>
  )
}
