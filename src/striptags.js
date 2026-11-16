'use strict';

// Scanner states.
const STATE_PLAINTEXT = 1;
const STATE_WHITESPACE = 2;
const STATE_HTML = 3;

// Character codes we need to recognise while scanning.
const LEFT_CHEVRON = 0x3C;
const RIGHT_CHEVRON = 0x3E;
const DASH = 0x2D;
const DOUBLE_QUOTE = 0x22;
const SINGLE_QUOTE = 0x27;
const EXCLAMATION = 0x21;
const SPACE = 0x20;
const TAB = 0x09;
const NEW_LINE = 0x0A;
const RETURN = 0x0D;
const SPACE_FLAG = 1;
const NEW_LINE_FLAG = 2;

// Whitespace to write, space count + space type returns collapsed whitepace.
const WHITE_SPACE = [
  '',
  '',
  ' ',
  '\n',
  '\n\n',
];

/**
 * True if the character code is a whitespace character (space, tab, LF or CR).
 * @param {number} code
 * @returns {boolean}
 */
function isWhitespace (code) {
  return code === SPACE || code === TAB || code === NEW_LINE || code === RETURN;
}

/**
 * Strip tags from a string of HTML.
 * @param {string} html
 * @param {boolean} preserveLinebreaks
 * @returns {string} tag stripped text
 */
module.exports = function striptags (html, preserveLinebreaks) {
  let length = html.length;
  let output = '';

  if (length === 0) {
    return output;
  }

  let state = STATE_PLAINTEXT;
  let spaceCount = 0;
  let inSpaceChar = SPACE_FLAG;
  let inQuoteChar = 0;
  let newLineChar = SPACE_FLAG;
  let newLineLimit = 1;
  let code = 0;
  let idx = 0;

  // When preserving line breaks, a run of whitespace may collapse to one or
  // two line breaks rather than a single space.
  if (preserveLinebreaks) {
    newLineChar = NEW_LINE_FLAG;
    newLineLimit = 2;
  }

  // Trim leading whitespace.
  while (idx !== length && isWhitespace(html.charCodeAt(idx))) {
    idx++;
  }

  // Trim trailing whitespace.
  while (idx !== length && isWhitespace(html.charCodeAt(length - 1))) {
    length--;
  }

  // The string was entirely whitespace.
  if (idx === length) {
    return output;
  }

  let textStart = idx;
  while (idx !== length) {
    if (state === STATE_PLAINTEXT) {
      // Scan plaintext until a tag or whitespace char is found. Normal text
      // characters (code > SPACE and not '<') are the common case, so fast
      // path them with a single comparison before handling the rest.
      while (idx !== length) {
        code = html.charCodeAt(idx);
        if (code > SPACE && code !== LEFT_CHEVRON) {
          idx++;
          continue;
        }
        if (code === LEFT_CHEVRON) {
          output += html.slice(textStart, idx);
          state = STATE_HTML;
          idx++;
          break;
        }
        if (code === SPACE || code === TAB) {
          output += html.slice(textStart, idx);
          state = STATE_WHITESPACE;
          spaceCount = 1;
          idx++;
          break;
        }
        if (code === NEW_LINE || code === RETURN) {
          output += html.slice(textStart, idx);
          state = STATE_WHITESPACE;
          spaceCount = 1;
          inSpaceChar = newLineChar;
          idx++;
          break;
        }
        // Other control chars (< SPACE) are treated as normal text.
        idx++;
      }
    } else if (state === STATE_WHITESPACE) {
      // Collapse a run of whitespace characters.
      while (idx !== length) {
        code = html.charCodeAt(idx);
        if (code === SPACE || code === TAB) {
          if (spaceCount === 0) spaceCount = 1;
        } else if (code === NEW_LINE || code === RETURN) {
          if (spaceCount !== newLineLimit) {
            if (inSpaceChar !== newLineChar) spaceCount = 0;
            spaceCount++;
            inSpaceChar = newLineChar;
          }
        } else if (code === LEFT_CHEVRON) {
          state = STATE_HTML;
          idx++;
          break;
        } else {
          // End of the whitespace run: emit the collapsed whitespace (unless
          // it is leading whitespace) and switch back to plaintext.
          if (spaceCount !== 0 && output.length !== 0) {
            output += WHITE_SPACE[inSpaceChar + spaceCount];
            inSpaceChar = SPACE_FLAG;
          }
          spaceCount = 0;
          state = STATE_PLAINTEXT;
          textStart = idx;
          idx++;
          break;
        }
        idx++;
      }
    } else {
      // STATE_HTML: scan over (and discard) a tag or comment.
      code = html.charCodeAt(idx);

      // An HTML comment: skip to the closing '-->'.
      if (code === EXCLAMATION &&
        html.charCodeAt(idx + 1) === DASH &&
        html.charCodeAt(idx + 2) === DASH) {
        idx += 5;
        while (idx !== length) {
          if (html.charCodeAt(idx) === RIGHT_CHEVRON &&
            html.charCodeAt(idx - 1) === DASH &&
            html.charCodeAt(idx - 2) === DASH) {
            textStart = idx++;
            state = STATE_WHITESPACE;
            break;
          }
          idx++;
        }
        continue;
      }

      // A whitespace char immediately after '<' means it is not a valid tag,
      // so treat the '<' as literal plaintext.
      if (isWhitespace(code)) {
        if (spaceCount !== 0) output += WHITE_SPACE[inSpaceChar + spaceCount];
        state = STATE_WHITESPACE;
        output += '<';
        spaceCount = 1;
        inSpaceChar = code === SPACE || code === TAB ? SPACE_FLAG : newLineChar;
        idx++;
        continue;
      }

      // Scan to the end of the tag, respecting quoted attributes.
      while (idx !== length) {
        code = html.charCodeAt(idx);
        if (code === RIGHT_CHEVRON) {
          if (inQuoteChar === 0) {
            state = STATE_WHITESPACE;
            textStart = idx++;
            break;
          }
        } else if (code === DOUBLE_QUOTE || code === SINGLE_QUOTE) {
          if (code === inQuoteChar) {
            inQuoteChar = 0;
          } else if (inQuoteChar === 0) {
            inQuoteChar = code;
          }
        }
        idx++;
      }
    }
  }

  // Emit any trailing plaintext that followed the last tag.
  if (textStart !== length - 1 || output.length === 0) {
    output += html.slice(textStart, length);
  }

  return output;
};
