// Iraq uses both Arabic-Indic and Eastern Arabic-Indic numerals.
export const formatPhoneInput = (value: string) => value
  .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
  .replace(/[^0-9+]/g, '')
  .replace(/(?!^)\+/g, '');

// Existing phone logins use the national number without a trunk prefix.
export const normalizeIraqiPhone = (value: string) => formatPhoneInput(value)
  .replace(/^\+/, '')
  .replace(/^(?:00)?964/, '')
  .replace(/^0/, '');

export const isIraqiMobile = (value: string) =>
  /^\+?[0-9٠-٩۰-۹\s()-]+$/.test(value.trim()) &&
  /^(?:(?:\+|00)?964|0)?7\d{9}$/.test(formatPhoneInput(value));
