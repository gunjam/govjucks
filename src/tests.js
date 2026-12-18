import isPlainObj from 'is-plain-obj';
import { SafeString } from './runtime.js';

/**
 * Returns `true` if the input is a boolean, otherwise `false`.
 * @param { any } value
 * @returns { boolean }
 */
export function boolean (value) {
  return typeof value === 'boolean';
}

/**
 * Returns `true` if the object is a function, otherwise `false`.
 * @param { any } value
 * @returns { boolean }
 */
export function callable (value) {
  return typeof value === 'function';
}

/**
 * Returns `true` if the object is strictly not `undefined`.
 * @param { any } value
 * @returns { boolean }
 */
export function defined (value) {
  return value !== undefined;
}

/**
 * Returns `true` if the operand (one) is divisble by the test's argument
 * (two).
 * @param { number } one
 * @param { number } two
 * @returns { boolean }
 */
export function divisibleby (one, two) {
  return (one % two) === 0;
}

/**
 * Returns true if the string has been escaped (i.e., is a SafeString).
 * @param { any } value
 * @returns { boolean }
 */
export function escaped (value) {
  return value instanceof SafeString;
}

/**
 * Returns `true` if the arguments are strictly equal.
 * @param { any } one
 * @param { any } two
 */
export function equalto (one, two) {
  return one === two;
}

// Aliases
export { equalto as eq };
export { equalto as sameas };

/**
 * Returns `true` if the value is evenly divisible by 2.
 * @param { number } value
 * @returns { boolean }
 */
export function even (value) {
  return value % 2 === 0;
}

/**
 * Returns `true` if the input is `false`, otherwise `false`.
 * @param { any } value
 * @returns { boolean }
 */
function isFalse (value) {
  return value === false;
}

export { isFalse as false };

/**
 * Returns `true` if the value is falsy - if I recall correctly, '', 0, false,
 * undefined, NaN or null. I don't know if we should stick to the default JS
 * behavior or attempt to replicate what Python believes should be falsy (i.e.,
 * empty arrays, empty dicts, not 0...).
 * @param { any } value
 * @returns { boolean }
 */
export function falsy (value) {
  return !value;
}

/**
 * Returns `true` if a filter exists for the given name, otherwise `false`.
 * @param { string } value
 * @returns { boolean }
 */
export function filter (value) {
  return this.env.hasFilter(value);
}

/**
 * Returns `true` if a value is a float, otherwise `false`.
 * @param { any } value
 * @returns { boolean }
 */
export function float (value) {
  return Number(value) && !Number.isInteger(value);
}

/**
 * Returns `true` if the operand (one) is greater or equal to the test's
 * argument (two).
 * @param { number } one
 * @param { number } two
 * @returns { boolean }
 */
export function ge (one, two) {
  return one >= two;
}

/**
 * Returns `true` if the operand (one) is greater than the test's argument
 * (two).
 * @param { number } one
 * @param { number } two
 * @returns { boolean }
 */
export function greaterthan (one, two) {
  return one > two;
}

// alias
export { greaterthan as gt };

/**
 * Returns `true` if a value is in an object, otherwise `false`.
 * @param { any } value
 * @returns { boolean }
 */
function inArr (value, arr) {
  if (Array.isArray(arr)) {
    return arr.includes(value);
  }
  if (arr instanceof Map || arr instanceof Set) {
    return arr.has(value);
  }
  return typeof arr === 'object' && (value in arr);
}

export { inArr as in };

/**
 * Returns `true` if a value is an integer, otherwise `false`.
 * @param { any } value
 * @returns { boolean }
 */
export function integer (value) {
  return Number.isInteger(value);
}

/**
 * Returns `true` if the operand (one) is less than or equal to the test's
 * argument (two).
 * @param { number } one
 * @param { number } two
 * @returns { boolean }
 */
export function le (one, two) {
  return one <= two;
}

/**
 * Returns `true` if the operand (one) is less than the test's passed argument
 * (two).
 * @param { number } one
 * @param { number } two
 * @returns { boolean }
 */
export function lessthan (one, two) {
  return one < two;
}

// alias
export { lessthan as lt };

/**
 * Returns `true` if the string is lowercased.
 * @param { string } value
 * @returns { boolean }
 */
export function lower (value) {
  return value.toLowerCase() === value;
}

/**
 * Returns `true` if the operand (one) is not equal to the test's
 * argument (two).
 * @param { number } one
 * @param { number } two
 * @returns { boolean }
 */
export function ne (one, two) {
  return one !== two;
}

/**
 * Returns true if the value is strictly equal to `null`.
 * @param { any }
 * @returns { boolean }
 */
function nullTest (value) {
  return value === null;
}

export { nullTest as null };

/**
 * Returns true if value is a number.
 * @param { any }
 * @returns { boolean }
 */
export function number (value) {
  return typeof value === 'number';
}

/**
 * Returns `true` if the value is *not* evenly divisible by 2.
 * @param { number } value
 * @returns { boolean }
 */
export function odd (value) {
  return value % 2 === 1;
}

/**
 * Returns `true` if the value is a string, `false` if not.
 * @param { any } value
 * @returns { boolean }
 */
export function string (value) {
  return typeof value === 'string';
}

/**
 * Returns `true` if a test exists for the given name, otherwise `false`.
 * @param { string } value
 * @returns { boolean }
 */
export function test (value) {
  return this.env.hasTest(value);
}

/**
 * Returns `true` if the input is `true`, otherwise `false`.
 * @param { any } value
 * @returns { boolean }
 */
function isTrue (value) {
  return value === true;
}

export { isTrue as true };

/**
 * Returns `true` if the value is not in the list of things considered falsy:
 * '', null, undefined, 0, NaN and false.
 * @param { any } value
 * @returns { boolean }
 */
export function truthy (value) {
  return !!value;
}

/**
 * Returns `true` if the value is undefined.
 * @param { any } value
 * @returns { boolean }
 */
function undefinedTest (value) {
  return value === undefined;
}

export { undefinedTest as undefined };

/**
 * Returns `true` if the string is uppercased.
 * @param { string } value
 * @returns { boolean }
 */
export function upper (value) {
  return value.toUpperCase() === value;
}

/**
 * Returns `true` if the value implements the `Symbol.iterator` method.
 *
 * @param { any } value
 * @returns { boolean }
 */
export function iterable (value) {
  return value[Symbol.iterator] !== undefined;
}

/**
 * Returns `true` if the value is an object hash or an Map.
 * @param { any } value
 * @returns { boolean }
 */
export function mapping (value) {
  // only maps and object hashes
  return isPlainObj(value) || value instanceof Map;
}
