/** "PEÑA, Juan-Carlos" -> "penajuancarlos": strips accents (ñ -> n), case, spaces and punctuation. */
export const normalizeName = (value: unknown): string =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
