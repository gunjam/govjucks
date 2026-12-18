'use strict';

const { format, inspect } = require('node:util');
const lib = require('./lib');
const striptags = require('./striptags.js');
const r = require('./runtime');
const { SPACES } = require('./constants.js');

const hasOwnProperty = Object.prototype.hasOwnProperty;

module.exports.format = format;

/**
 * If value is nullish or false, return the default value, otherwise return the
 * original value.
 * @template V
 * @param {V} value
 * @template D
 * @param {D} defaultValue
 * @returns {V|D}
 */
function normalize (value, defaultValue) {
  if (value === null || value === undefined || value === false) {
    return defaultValue;
  }
  return value;
}

module.exports.abs = Math.abs;

/**
 * Return a list of lists with the given number of items.
 * @param {Array} arr
 * @param {number} linecount
 * @param {any} fillWith
 */
function batch (arr, linecount, fillWith) {
  const length = arr.length;
  const groups = Math.ceil(length / linecount);
  const res = new Array(groups);
  let tmp = [];

  for (let i = 0, p = 0; i < length; i++) {
    if (i % linecount === 0 && i !== 0) {
      res[p++] = tmp;
      tmp = [];
    }

    tmp.push(arr[i]);
  }

  if (fillWith !== undefined) {
    for (let i = tmp.length; i < linecount; i++) {
      tmp.push(fillWith);
    }
  }

  res[groups - 1] = tmp;

  return res;
}

module.exports.batch = batch;

/**
 * Make the first letter uppercase, the rest lower case.
 * @param {string} str
 */
function capitalize (str) {
  str = normalize(str, '');
  const ret = str.toLowerCase();
  return r.copySafeness(str, ret.charAt(0).toUpperCase() + ret.slice(1));
}

module.exports.capitalize = capitalize;

/**
 * Center the value in a field of a given width.
 * @param {string} str
 * @param {number} [width=80]
 */
function center (str, width = 80) {
  str = normalize(str, '');
  if (str.length >= width) return str;

  const space = width - str.length;
  const padWidth = Math.floor(space / 2);
  const pad = SPACES[padWidth] ?? ' '.repeat(padWidth);
  return r.copySafeness(
    str,
    pad + str + (space % 2 === 0 ? pad : pad + ' ')
  );
}

module.exports.center = center;

/**
 * If `value` is strictly `undefined`, return `default`, otherwise `value`. If
 * `boolean` is true, any JavaScript falsy value will return `default` (false,
 * "", etc).
 * @template V
 * @param {V} val
 * @template D
 * @param {D} def
 * @param {boolean} bool
 */
function default_ (val, def, bool) {
  if (bool) {
    return val || def;
  }
  return val !== undefined ? val : def;
}

// TODO: it is confusing to export something called 'default'
module.exports['default'] = default_;

/**
 * Sort a dict and yield (key, value) pairs.
 * @param {object} val
 * @param {boolean} [caseSensitive=false]
 * @param {'key'|'value'} [by='key']
 * @param {boolean} [reverse=false]
 */
function dictsort (val, caseSensitive = false, by = 'key', reverse = false) {
  if (!lib.isObject(val)) {
    throw new lib.TemplateError('dictsort filter: val must be an object');
  }

  const kwargs = arguments[arguments.length - 1];
  if (r.isKeywordArgs(kwargs)) {
    caseSensitive = kwargs.case_sensitive ?? caseSensitive;
    by = kwargs.by ?? by;
    reverse = kwargs.reverse ?? reverse;
  }

  let si;

  if (by === 'key') {
    si = 0;
  } else if (by === 'value') {
    si = 1;
  } else {
    throw new lib.TemplateError(
      'dictsort filter: You can only sort by either key or value');
  }

  const array = [];
  // deliberately include properties from the object's prototype
  for (const k in val) {
    array.push([k, val[k]]);
  }

  array.sort((t1, t2) => {
    let a = t1[si];
    let b = t2[si];

    if (caseSensitive === false) {
      a = a.toLowerCase?.() ?? a;
      b = b.toLowerCase?.() ?? b;
    }

    return a > b ? 1 : (a === b ? 0 : -1);
  });

  if (reverse) array.reverse();
  return array;
}

module.exports.dictsort = dictsort;

/**
 * Call {@link https://developer.mozilla.org/en/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify|`JSON.stringify`}
 * on an object and dump the result into the template. Useful for debugging:
 * `{{ items | dump }}`.
 * @param {*} obj
 * @param {number} [spaces]
 */
function dump (obj, spaces) {
  return JSON.stringify(obj, null, spaces);
}

module.exports.dump = dump;

/**
 * Convert the characters &, <, >, ‘, and ” in strings to HTML-safe sequences
 * Use this if you need to display text that might contain such characters in
 * HTML. Marks return value as markup string.
 * @param {any} str
 * @returns {string|SafeString}
 */
function escape (str) {
  if (r.SafeString.isSafeString(str)) {
    return str;
  }
  if (str === null || str === undefined) {
    return new r.SafeString('');
  }
  return new r.SafeString(lib.escape(str.toString()));
}

module.exports.escape = escape;

/**
 * Mark the value as safe which means that in an environment with automatic
 * escaping enabled this variable will not be escaped.
 * @param {any} str
 * @returns {string|SafeString}
 */
function safe (str) {
  if (r.SafeString.isSafeString(str)) {
    return str;
  }
  if (str === null || str === undefined) {
    return new r.SafeString('');
  }
  return new r.SafeString(str.toString());
}

module.exports.safe = safe;

/**
 * Get the first item in an array or the first letter if it's a string.
 * @param {Array|string} arr
 */
function first (arr) {
  return arr[0];
}

module.exports.first = first;

/**
 * Enforce HTML escaping. This will probably double escape variables.
 * @param {any} str
 */
function forceescape (str) {
  if (str === null || str === undefined) {
    return new r.SafeString('');
  }
  return new r.SafeString(lib.escape(str.toString()));
}

module.exports.forceescape = forceescape;

/**
 * Group a sequence of objects by a common attribute.
 * @param {Array<object>} arr
 * @param {string} attr
 * @returns {object}
 */
function groupby (arr, attr) {
  return lib.groupBy(arr, attr, this.env.opts.throwOnUndefined);
}

module.exports.groupby = groupby;

/**
 * Indent a string using spaces. Default behaviour is *not* to indent the first
 * line. Default indentation is 4 spaces.
 * @param {string} str
 * @param {number} [width=4]
 * @param {boolean} [indentfirst=false]
 * @param {boolean} [blank=false]
 * @returns
 */
function indent (str, width = 4, indentfirst = false, blank = false) {
  str = normalize(str, '');
  if (str.length === 0) return str;

  const lines = str.split('\n');
  const sp = SPACES[width] ?? ' '.repeat(width);
  const nl = '\n' + sp;
  let res = indentfirst === true ? sp + lines[0] : lines[0];

  for (let i = 1, len = lines.length; i !== len; ++i) {
    const line = lines[i];
    res += (line.length === 0 && !blank) ? '\n' : nl + line;
  }

  return r.copySafeness(str, res);
}

module.exports.indent = indent;

/**
 * Return a string which is the concatenation of the strings in a sequence.
 * @param {Array<string|object>} arr
 * @param {string} [del='']
 * @param {string} [attr]
 * @returns
 */
function join (arr, del, attr) {
  del = del || '';

  if (attr) {
    const getter = lib.getAttrGetter(attr);
    let str = getter(arr[0]);
    for (let i = 1, len = arr.length; i !== len; ++i) {
      str += `${del}${getter(arr[i])}`;
    }
    return str;
  }

  let str = arr[0];
  for (let i = 1, len = arr.length; i !== len; ++i) {
    str += `${del}${arr[i]}`;
  }
  return str;
}

module.exports.join = join;

/**
 * Get the last item in an array or the last letter if it's a string.
 * @param {Array|string} arr
 */
function last (arr) {
  return arr[arr.length - 1];
}

module.exports.last = last;

/**
 * Return the length of an array or string, or the number of keys in an object.
 * @param {Array|Map|Set|string|object} val
 * @returns {number}
 */
function lengthFilter (val) {
  const value = normalize(val, undefined);
  if (value === undefined) {
    return 0;
  }
  if (value instanceof Map || value instanceof Set) {
    return value.size;
  }
  if (lib.isObject(value) && r.SafeString.isSafeString(value) === false) {
    let i = 0;
    for (const key in value) {
      if (hasOwnProperty.call(value, key)) {
        i++;
      }
    }
    return i;
  }
  return value.length;
}

module.exports.length = lengthFilter;
module.exports.count = lengthFilter;
/**
 * Convert the value into a list.
 * If it was a string the returned list will be a list of characters.
 * @param {string|object} val
 * @throws {TemplateError}
 * @returns {Array}
 */
function list (val) {
  if (lib.isString(val)) {
    return val.split('');
  }
  if (lib.isObject(val)) {
    const keys = Object.keys(val);
    const len = keys.length;
    const arr = new Array(len);
    for (let i = 0; i !== len; ++i) {
      const key = keys[i];
      arr[i] = { key, value: val[key] };
    }
    return arr;
  }
  if (Array.isArray(val)) {
    return val;
  }
  throw new lib.TemplateError('list filter: type not iterable');
}

module.exports.list = list;

/**
 * Convert string to all lower case.
 * @param {string} str
 */
function lower (str) {
  str = normalize(str, '');
  return str.toLowerCase();
}

module.exports.lower = lower;

const newLines = /\r\n|\n/g;

/**
 * Replace new lines with `<br>` HTML elements.
 * @param {string} str
 * @returns {string|Safestring}
 */
function nl2br (str) {
  if (str === null || str === undefined) {
    return '';
  }
  return r.copySafeness(str, str.replace(newLines, '<br>\n'));
}

module.exports.nl2br = nl2br;

/**
 * Select a random value from an array.
 * (This will change everytime the page is refreshed).
 * @param {Array} arr
 */
function random (arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

module.exports.random = random;

/**
 * Construct select or reject filter
 *
 * @param {boolean} expectedTestResult
 * @returns {function(array, string, *): array}
 */
function getSelectOrReject (expectedTestResult) {
  /**
   * @param {Array} arr
   * @param {string} [testName]
   * @param {any} [secondArg]
   * @returns {Array}
   */
  function filter (arr, testName, secondArg) {
    let _arr;

    if (Array.isArray(arr)) {
      _arr = arr;
    } else if (typeof arr === 'string' || r.SafeString.isSafeString(arr)) {
      _arr = arr.split('');
    } else {
      return [];
    }

    if (!testName) {
      return _arr.filter((v) => !!v === expectedTestResult);
    }

    const test = this.env.getTest(testName).bind(this);
    return _arr.filter((item) => test(item, secondArg) === expectedTestResult);
  }

  return filter;
}

module.exports.reject = getSelectOrReject(false);

/**
 * Filter a sequence of objects by applying a test to the specified attribute
 * of each object, and rejecting the objects with the test succeeding.
 *
 * This is the opposite of ```selectattr``` filter.
 *
 * If no test is specified, the attribute’s value will be evaluated as a
 * boolean.
 * @param {Array<object>} arr
 * @param {string} attr
 * @param {string} testName
 * @param {any} secondArg
 * @returns {Array<object>}
 */
module.exports.rejectattr = function rejectattr (arr, attr, testName, secondArg) {
  const getter = lib.getAttrGetter(attr);

  if (!testName) {
    return arr.filter((item) => !getter(item));
  }

  const test = this.env.getTest(testName).bind(this);
  return arr.filter((item) => !test(getter(item), secondArg));
};

module.exports.select = getSelectOrReject(true);

/**
 * Filter a sequence of objects by applying a test to the specified attribute
 * of each object, and only selecting the objects with the test succeeding.
 *
 * This is the opposite to ```rejectattr```.
 *
 * If no test is specified, the attribute’s value will be evaluated as a
 * boolean.
 * @param {Array<object>} arr
 * @param {string} attr
 * @param {string} testName
 * @param {any} secondArg
 * @returns {Array<object>}
 */
module.exports.selectattr = function selectattr (arr, attr, testName, secondArg) {
  const getter = lib.getAttrGetter(attr);

  if (!testName) {
    return arr.filter(getter);
  }

  const test = this.env.getTest(testName).bind(this);
  return arr.filter((item) => test(getter(item), secondArg));
};

/**
 * Replace one item with another. The first item is the item to be
 * replaced, the second item is the replaced value.
 * @param {string} str
 * @param {string|RegExp} old
 * @param {string} [new_]
 * @param {number} [maxCount=Infinity]
 * @returns {string|Safestring}
 */
function replace (str, old, new_, maxCount) {
  if (old instanceof RegExp) {
    if (r.SafeString.isSafeString(str) &&
      typeof new_ === 'string' &&
      !r.SafeString.isSafeString(new_)) {
      new_ = lib.escape(new_);
    }

    return r.copySafeness(str, str.replace(old, new_));
  }

  const originalStr = str;
  let res = ''; // Output

  // Cast Numbers in the search term to string
  if (typeof old === 'number') {
    old = '' + old;
  } else if (typeof old !== 'string') {
    // If it is something other than number or string,
    // return the original string
    return str;
  }

  // Cast numbers in the replacement to string
  if (typeof str === 'number') {
    str = '' + str;
  }

  // If by now, we don't have a string, throw it back
  if (typeof str !== 'string' && r.SafeString.isSafeString(str) === false) {
    return str;
  }

  // If the input string is marked as safe make sure to escape the replacement
  // to avoid injected unsafe HTML.
  if (r.SafeString.isSafeString(originalStr) && !r.SafeString.isSafeString(new_)) {
    new_ = lib.escape('' + new_);
  }

  // ShortCircuits
  if (old === '') {
    // Mimic the python behaviour: empty string is replaced
    // by replacement e.g. "abc"|replace("", ".") -> .a.b.c.
    for (let i = 0; i !== str.length; ++i) {
      res += `${new_}${str.charAt(i)}`;
    }
    res += new_;

    return r.copySafeness(str, res);
  }

  maxCount = maxCount || Infinity;
  let nextIndex = str.indexOf(old);
  // if # of replacements to perform is 0, or the string to does
  // not contain the old value, return the string
  if (maxCount === 0 || nextIndex === -1) {
    return str;
  }

  let pos = 0;
  let count = 0; // # of replacements made
  const oldLength = old.length;

  while (nextIndex !== -1 && count !== maxCount) {
    // Grab the next chunk of src string and add it with the
    // replacement, to the result
    res += str.slice(pos, nextIndex) + new_;
    // Increment our pointer in the src string
    pos = nextIndex + oldLength;
    count++;
    // See if there are any more replacements to be made
    nextIndex = str.indexOf(old, pos);
  }

  // We've either reached the end, or done the max # of
  // replacements, tack on any remaining string
  if (pos < str.length) {
    res += str.slice(pos);
  }

  return r.copySafeness(originalStr, res);
}

module.exports.replace = replace;

/**
 * Reverse a string.
 * @param {string|Array} val
 * @returns {string|Safestring|Array}
 */
function reverse (val) {
  const length = val.length;

  if (lib.isString(val)) {
    let str = '';
    for (let i = length; i !== -1; --i) {
      str += val.charAt(i);
    }
    return r.copySafeness(val, str);
  }

  // Copy it
  const arr = new Array(length);
  for (let i = 0; i !== length; ++i) {
    arr[i] = val[length - 1 - i];
  }

  return arr;
}

module.exports.reverse = reverse;

/**
 * Round a number.
 * @param {number} val
 * @param {number} [precision=0]
 * @param {'ceil'|'floor'|'round'} [method='round']
 * @returns {number}
 */
function round (val, precision, method) {
  precision = precision || 0;
  const factor = Math.pow(10, precision);
  let rounder;

  if (method === 'ceil') {
    rounder = Math.ceil;
  } else if (method === 'floor') {
    rounder = Math.floor;
  } else {
    rounder = Math.round;
  }

  return rounder(val * factor) / factor;
}

module.exports.round = round;

/**
 * Slice an iterator and return a list of lists containing those items.
 * @param {Array} arr
 * @param {number} slices
 * @param {any} [fillWith]
 * @returns {Array}
 */
function slice (arr, slices, fillWith) {
  const sliceLength = Math.floor(arr.length / slices);
  const extra = arr.length % slices;
  const res = new Array(slices);
  let start = 0;

  for (let i = 0; i < slices; i++) {
    const offset = start;
    let arrLength = sliceLength;
    let fillAdjust = 0;
    if (i < extra) {
      arrLength++;
      start++;
    } else if (fillWith) {
      fillAdjust++;
    }
    const currSlice = new Array(arrLength + fillAdjust);
    for (let j = 0; j < arrLength; j++) {
      currSlice[j] = arr[offset + j];
    }
    currSlice[currSlice.length - 1] ??= fillWith;
    res[i] = currSlice;
    start += sliceLength;
  }

  return res;
}

module.exports.slice = slice;

/**
 * Output the sum of items in the array.
 * @param {Array<number|object>} arr
 * @param {string} [attr]
 * @param {number} [start=0]
 * @returns {number}
 */
function sum (arr, attr, start) {
  let sum = start ?? 0;
  if (attr) {
    const getter = lib.getAttrGetter(attr);
    for (let i = 0, len = arr.length; i !== len; ++i) {
      sum += getter(arr[i]);
    }
    return sum;
  }
  for (let i = 0, len = arr.length; i !== len; ++i) {
    sum += arr[i];
  }
  return sum;
}

module.exports.sum = sum;

module.exports.sort = r.makeMacro(
  ['value', 'reverse', 'case_sensitive', 'attribute'],
  /**
   * Sort `arr` with JavaScript's `arr.sort` function. If `reverse` is true,
   * result will be reversed. Sort is case-insensitive by default, but setting
   * `caseSens` to true makes it case-sensitive. If `attr` is passed, will
   * compare `attr` from each item.
   * @param {Array} arr
   * @param {boolean} [reversed=false]
   * @param {boolean} [caseSensitive=false]
   * @param {string} [attribute]
   * @returns {Array}
   */
  function sortFilter (arr, reversed, caseSens, attr) {
    const reverse = reversed ? -1 : 1;
    caseSens = caseSens || false;
    attr = attr || false;

    // Copy it
    const array = arr.slice(0);
    const getAttribute = attr && lib.getAttrGetter(attr);

    array.sort((a, b) => {
      let x = a;
      let y = b;

      if (attr) {
        x = getAttribute(a);
        y = getAttribute(b);

        if (
          this.env.opts.throwOnUndefined &&
          (x === undefined || y === undefined)
        ) {
          throw new TypeError(`sort: attribute "${attr}" resolved to undefined`);
        }
      }

      if (caseSens === false && lib.isString(x) && lib.isString(y)) {
        x = x.toLowerCase();
        y = y.toLowerCase();
      }

      if (x < y) {
        return -1 * reverse;
      }
      if (x > y) {
        return 1 * reverse;
      }
      return 0;
    });

    return array;
  });

/**
 * Convert an object to a string
 * @param {*} obj
 * @returns {string|SafeString}
 */
function string (obj) {
  return r.copySafeness(obj, obj);
}

module.exports.string = string;

/**
 * Analog of jinja's {@link http://jinja.pocoo.org/docs/templates/#striptags|striptags}.
 * If `preserve_linebreaks` is false (default), strips SGML/XML tags and
 * replaces adjacent whitespace with one space.  If `preserve_linebreaks` is
 * true, normalizes whitespace, trying to preserve original linebreaks.
 * @param {string} input
 * @param {boolean} [preserveLinebreaks=false]
 * @returns {string|SafeString}
 */
function striptagsFilter (input, preserveLinebreaks = false) {
  input = normalize(input, '');
  const res = striptags(input, preserveLinebreaks);
  return r.copySafeness(input, res);
}

module.exports.striptags = striptagsFilter;

/**
 * Make the first letter of the string uppercase.
 * @param {string} str
 * @returns {string|SafeString}
 */
function title (str) {
  str = normalize(str, '');
  const words = str.split(' ');
  const length = words.length;

  let res = '';
  if (length !== 0) {
    res += capitalize(words[0]);
    for (let i = 1; i < length; i++) {
      res += ` ${capitalize(words[i])}`;
    }
  }

  return r.copySafeness(str, res);
}

module.exports.title = title;

/**
 * Strip leading and trailing characters, by default whitespace.
 * @param {string} str input string
 * @param {string} [chars] chars to trim, if `undefined` will trim whitespace
 * @returns {string|SafeString}
 */
function trim (str, chars) {
  if (chars === undefined) {
    return r.copySafeness(str, str.trim());
  }

  const charsLen = chars.length;
  const strLen = str.length;
  let start = 0;
  let end = strLen - 1;

  // Scan for the last left character not matching the input chars
  for (let i = 0; i !== strLen; i++) {
    const char = str[i];
    let j = 0;
    for (; j !== charsLen; j++) {
      if (char === chars[j]) {
        start++;
        break;
      }
    }
    if (j === charsLen) break;
  }

  // We've trimmed everything, fast path for no copy or slice
  if (start === strLen) {
    return '';
  }

  // Scan for the last right character not matching the input chars
  for (let i = end; i !== start; i--) {
    const char = str[i];
    let j = 0;
    for (; j !== charsLen; j++) {
      if (char === chars[j]) {
        end--;
        break;
      }
    }
    if (j === charsLen) break;
  }

  // We've trimmed nothing, fast path for no copy or slice
  if (start === 0 && end === strLen - 1) {
    return str;
  }

  return r.copySafeness(str, str.slice(start, end + 1));
}

module.exports.trim = trim;

/**
 * Return a truncated copy of the string. The length is specified with the first
 * parameter which defaults to 255. The length is inclusive of the ellipsis
 * string, which will be appended if truncating is required. For example
 * truncating to a length of 10 on a 12 character word would result in 7
 * characters of the input string and 3 for the ellpisis ("...").
 *
 * If the second parameter (breakwords) is `true` the filter will cut the text
 * at length. Otherwise it will discard the last word. A different ellipsis sign
 * than "..." can be specified using the third parameter. The fourth parameter
 * is the leeway, which gives a tolerance margin to avoid truncation, if the
 * string is within the length and the given leeway it will not be truncated.
 * The default leeway is 5.
 * @param {string} input
 * @param {number} [length=255]
 * @param {boolean} [killwords=false]
 * @param {string} [end='...']
 * @param {number} [leeway=5]
 * @returns {string|SafeString}
 */
function truncate (input, length = 255, killwords = false, end = '...', leeway = 5) {
  let res = normalize(input, '');
  if (res.length <= length + leeway) {
    return input;
  }

  const lengthWithoutEnd = length - end.length;

  if (killwords) {
    return res.slice(0, lengthWithoutEnd) + end;
  }

  const idx = res.lastIndexOf(' ', lengthWithoutEnd);
  length = idx > -1 ? idx : lengthWithoutEnd;

  res = res.slice(0, length) + end;
  return r.copySafeness(input, res);
}

module.exports.truncate = truncate;

/**
 * Convert the string to upper case.
 * @param {string} str
 */
function upper (str) {
  str = normalize(str, '');
  return str.toUpperCase();
}

module.exports.upper = upper;

/**
 * Escape strings for use in URLs, using UTF-8 encoding.
 * Accepts both dictionaries and regular strings as well as pairwise iterables.
 * @param {any} obj
 * @returns {string}
 */
function urlencode (obj) {
  const enc = encodeURIComponent;
  if (lib.isString(obj)) {
    return enc(obj);
  }
  if (Array.isArray(obj)) {
    return new URLSearchParams(obj).toString();
  }
  const keys = Object.keys(obj);
  const first = keys[0];
  let str = `${enc(first)}=${enc(obj[first])}`;
  for (let i = 1, len = keys.length; i < len; i++) {
    const key = keys[i];
    str += `&${enc(key)}=${enc(obj[key])}`;
  }
  return str;
}

module.exports.urlencode = urlencode;

// For the jinja regexp, see
// https://github.com/mitsuhiko/jinja2/blob/f15b814dcba6aa12bc74d1f7d0c881d55f7126be/jinja2/utils.py#L20-L23
const puncRe = /^(?:\(|<|&lt;)?(.*?)(?:\.|,|\)|\n|&gt;)?$/;
// from http://blog.gerv.net/2011/05/html5_email_address_regexp/
const emailRe = /^[\w.!#$%&'*+\-/=?^`{|}~]+@[a-z\d-]+(\.[a-z\d-]+)+$/i;
const httpHttpsRe = /^https?:\/\/.*$/;
const wwwRe = /^www\./;
const tldRe = /\.(?:org|net|com)(?::|\/|$)/;
const spaceRe = /^\s+$/;
const splitRe = /(\s+)/;

/**
 * Convert URLs in plain text into clickable links.
 * @param {string} str
 * @param {number} [length=Infinity]
 * @param {boolean} [nofollow=false]
 * @returns {string}
 */
function urlize (str, length, nofollow) {
  if (Number.isNaN(length)) {
    length = Number.Infinity;
  }

  const noFollowAttr = (nofollow === true ? ' rel="nofollow"' : '');
  const words = str.split(splitRe);
  let urlized = '';

  for (let i = 0, len = words.length; i < len; i++) {
    const word = words[i];

    // If the word has no length, bail. This can happen for str with
    // trailing whitespace.
    if (word && word.length) {
      if (spaceRe.test(word)) {
        urlized += word;
        continue;
      }

      const matches = word.match(puncRe);
      const possibleUrl = matches ? matches[1] : word;
      const shortUrl = possibleUrl.substring(0, length);

      // url that starts with http or https
      if (httpHttpsRe.test(possibleUrl)) {
        urlized += `<a href="${possibleUrl}"${noFollowAttr}>${shortUrl}</a>`;
        continue;
      }

      // url that starts with www.
      if (wwwRe.test(possibleUrl)) {
        urlized += `<a href="http://${possibleUrl}"${noFollowAttr}>${shortUrl}</a>`;
        continue;
      }

      // an email address of the form username@domain.tld
      if (emailRe.test(possibleUrl)) {
        urlized += `<a href="mailto:${possibleUrl}">${possibleUrl}</a>`;
        continue;
      }

      // url that ends in .com, .org or .net that is not an email address
      if (tldRe.test(possibleUrl)) {
        urlized += `<a href="http://${possibleUrl}"${noFollowAttr}>${shortUrl}</a>`;
        continue;
      }

      urlized += word;
    }
  }

  return urlized;
}

module.exports.urlize = urlize;

/**
 * Count and output the number of words in a string.
 * @param {string} str
 */
function wordcount (str) {
  str = normalize(str, '');
  const words = (str) ? str.match(/\w+/g) : null;
  return (words) ? words.length : null;
}

module.exports.wordcount = wordcount;

/**
 * Convert a value into a floating point number. If the conversion fails 0.0 is
 * returned.
 * This default can be overridden by using the first parameter.
 * @param {string} val
 * @param {any} def
 */
function float (val, def) {
  const res = parseFloat(val);
  return (Number.isNaN(res)) ? def : res;
}

module.exports.float = float;

const intFilter = r.makeMacro(
  ['value', 'default', 'base'],
  /**
   * Convert the value into an integer.
   * If the conversion fails 0 is returned. You can override this default using
   * the first parameter. You can also override the default base (10) in the
   * second parameter.
   * @param {string} value
   * @param {*} defaultValue
   * @param {number} [base=10]
   */
  function doInt (value, defaultValue, base = 10) {
    const res = Number.parseInt(value, base);
    return (Number.isNaN(res)) ? defaultValue : res;
  }
);

module.exports.int = intFilter;

module.exports.map = function map (...args) {
  const kwargs = args[args.length - 1];

  if (r.isKeywordArgs(kwargs)) {
    const value = args[0];
    const len = value.length;
    const arr = new Array(len);
    const attribute = kwargs.attribute;
    const defaultValue = kwargs.default;

    if (!attribute) {
      throw new lib.TemplateError('missing "attribute" keyword argument');
    }

    const getter = lib.getAttrGetter(attribute);

    for (let i = 0; i < len; i++) {
      arr[i] = getter(value[i]) ?? defaultValue;
    }
    return arr;
  }

  const filterName = args[1];

  if (!filterName) {
    throw new lib.TemplateError('missing filter name');
  }

  const value = args[0];
  const len = value.length;
  const arr = new Array(len);
  const filter = this.env.getFilter(filterName).bind(this);
  const filterArgs = args.slice(2);
  for (let i = 0; i < len; i++) {
    arr[i] = filter(value[i], ...filterArgs);
  }

  return arr;
};

/**
 * Format a file size into a human readable format. Uses a decimal format by
 * default, but passing true in the binary parameter will use a binary format.
 * @param {number} value
 * @param {boolean} [binary=false]
 */
function filesizeformat (value, binary = false) {
  let size = Math.abs(value);
  let thresh;
  let units;

  if (binary) {
    thresh = 1_024;
    units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB', 'RiB', 'QiB'];
  } else {
    thresh = 1_000;
    units = ['B', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB', 'RB', 'QB'];
  }

  if (size < thresh) {
    return `${value} B`;
  }

  let unitIndex = 0;

  while (size >= thresh && unitIndex < units.length - 1) {
    size /= thresh;
    unitIndex++;
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

module.exports.filesizeformat = filesizeformat;

const invalidKey = /[ />=]/;

/**
 * Create a string of XML attribute key value pairs from an input object.
 * @param {Record<string, any>} obj Object map of attribute keys and values
 * @param {boolean} [autospace=true] Render with leading space (default: true)
 * @throws {lib.TemplateError}
 * @returns {string}
 */
function xmlattr (obj, autospace = true) {
  let attrs = autospace ? ' ' : '';
  let first = true;

  for (const attribute in obj) {
    const value = obj[attribute];

    if (Object.prototype.hasOwnProperty.call(obj, attribute) &&
      value !== undefined &&
      value !== null) {
      const attrStr = attribute.toString();

      if (invalidKey.test(attrStr)) {
        throw new lib.TemplateError(
          `Invalid attribute name: "${attrStr}", cannot contain [ />=]`
        );
      }

      attrs += `${first ? '' : ' '}${lib.escape(attrStr)}="${lib.escape(value.toString())}"`;
      first &&= false;
    }
  }

  return new r.SafeString(attrs);
}

module.exports.xmlattr = xmlattr;

/** @param {boolean} check */
function minMax (check) {
  /**
   * @param {number[] | string[] | Record<string, number>[] | Record<string, string>[]} array
   * @param {boolean} [caseSensitive=false]
   * @param {string} [attribute]
   */
  function find (array, caseSensitive, attribute) {
    caseSensitive ??= false;
    const getter = attribute && lib.getAttrGetter(attribute);

    let min = array[0];
    let minCompare = attribute ? getter(min) : min;
    minCompare = !caseSensitive && typeof minCompare === 'string'
      ? minCompare.toLowerCase()
      : minCompare;

    for (let i = 1, len = array.length; i < len; i++) {
      let vc = attribute ? getter(array[i]) : array[i];
      if (caseSensitive) {
        if ((vc < minCompare) === check) {
          min = array[i];
          minCompare = vc;
        }
      } else {
        vc = typeof vc === 'string' ? vc.toLowerCase() : vc;
        if ((vc < minCompare) === check) {
          min = array[i];
          minCompare = vc;
        }
      }
    }

    return min;
  }

  return r.makeMacro(['value', 'case_sensitive', 'attribute'], find);
}

/**
 * Get the smallest item in a list of strings or numbers. For strings the
 * comparison is case-insensitive by default, but can be made case-sensitive by
 * passing `true` as the `caseSensitive` argument.
 *
 * For lists of objects, the `attribute` argument can be used to specify a
 * property to compare.
 * @param {number[] | string[] | Record<string, number>[] | Record<string, string>[]} array
 * @param {boolean} [caseSensitive=false]
 * @param {string} [attribute]
 */
const min = minMax(true);

/**
 * Get the largest item in a list of strings or numbers. For strings the
 * comparison is case-insensitive by default, but can be made case-sensitive by
 * passing `true` as the `caseSensitive` argument.
 *
 * For lists of objects, the `attribute` argument can be used to specify a
 * property to compare.
 * @param {number[] | string[] | Record<string, number>[] | Record<string, string>[]} array
 * @param {boolean} [caseSensitive=false]
 * @param {string} [attribute]
 */
const max = minMax(false);

module.exports.min = min;
module.exports.max = max;

/**
 * Stringfy an input value using `JSON.stringify()` and escape it for use
 * within a `<script>` tag. Values that are `undefined` will return an empty
 * string.
 * @param {any} value Input value
 * @param {number} [indent=0] Number of spaces to indent the JSON string.
 * @returns {string} Escaped JSON string.
 */
function tojson (value, indent = 0) {
  if (value === undefined) {
    return '';
  }

  const spaces = SPACES[indent] ?? ' '.repeat(indent);
  return new r.SafeString(lib.escapeJSON(JSON.stringify(value, null, spaces)));
}

module.exports.tojson = tojson;

/**
 * Return a new array containing only unique values from the input array.
 * @param {Array} array
 * @param {boolean} [caseSensitive=false]
 * @param {string} [attribute]
*/
const unique = r.makeMacro(
  ['value', 'case_sensitive', 'attribute'],
  /**
   * @param {Array} array
   * @param {boolean} [caseSensitive=false]
   * @param {string} [attribute]
   */
  function (array, caseSensitive, attribute) {
    if (caseSensitive && !attribute) {
      const set = new Set(array);
      return [...set];
    }

    const getter = attribute && lib.getAttrGetter(attribute);
    const set = new Set();
    const arr = [];

    for (let i = 0, len = array.length; i < len; i++) {
      const val = attribute ? getter(array[i]) : array[i];
      const key = !caseSensitive && typeof val === 'string' ? val.toLowerCase() : val;
      if (!set.has(key)) {
        arr.push(array[i]);
        set.add(key);
      }
    }
    return arr;
  }
);

module.exports.unique = unique;

/**
 * Pretty print a variable. Useful for debugging. Wraps node:util inspect.
 * @param {any} val Value to inspect
 * @param {number | null} [depth=2]
 * @param {number | null} [maxArrayLength=100]
 * @param {number | null} [maxStringLength=10000]
 * @param {number} [breakLength=80]
 * @param {number | boolean} [compact=3]
 */
module.exports.pprint = r.makeMacro(
  ['val', 'depth', 'max_array_length', 'max_string_length', 'break_length', 'compact'],
  function pprint (val, depth = 2, maxArrayLength = 100, maxStringLength = 10_000, breakLength = 80, compact = 3) {
    return inspect(val, {
      compact,
      depth,
      maxArrayLength,
      maxStringLength,
      breakLength,
    });
  }
);

// Aliases
module.exports.d = module.exports.default;
module.exports.e = module.exports.escape;

/** @typedef {import("./lib.js").TemplateError} TemplateError */
