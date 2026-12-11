const symbols = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~";

export const passwordHint = 'Use at least 12 characters, including an uppercase letter, a lowercase letter, a number, and a symbol. Maximum: 72 bytes.';

export function passwordValid(value) {
  return typeof value === 'string' && [...value].length >= 12
    && new TextEncoder().encode(value).length <= 72
    && /[A-Z]/.test(value) && /[a-z]/.test(value) && /[0-9]/.test(value)
    && [...value].some((character) => symbols.includes(character));
}
