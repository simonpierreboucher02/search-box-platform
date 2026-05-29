# JavaScript  
## Strings, Dates, and Built-in Objects

---

## Overview

JavaScript, as a versatile and dynamic programming language, provides a rich set of **built-in objects** to facilitate common programming tasks. Among these, **Strings** and **Dates** are fundamental data types extensively used in virtually every JavaScript application. Strings represent sequences of characters, enabling text manipulation, while Dates allow for the representation, manipulation, and formatting of temporal data.

This chapter offers a comprehensive and authoritative reference on JavaScript’s **Strings**, **Dates**, and other essential **built-in objects**. It covers their internal mechanics, ECMAScript standards, syntax, APIs, best practices, performance considerations, and more. The goal is to empower professional developers with deep insights and practical knowledge to write robust, efficient, and maintainable code.

---

## Core Concepts

### Strings

A **String** in JavaScript is an immutable sequence of UTF-16 code units representing textual data. Strings are primitive values but can be wrapped by the `String` object to access methods and properties.

- **Immutability** means once a string is created, it cannot be changed. Operations on strings produce new strings.
- Strings support Unicode, including surrogate pairs for characters outside the Basic Multilingual Plane (BMP).
- JavaScript strings are zero-indexed, allowing access to individual characters via bracket notation or methods.

### Dates

The **Date** object encapsulates a single point in time, internally represented as the number of milliseconds elapsed since the ECMAScript epoch (January 1, 1970, 00:00:00 UTC). It provides methods for date/time arithmetic, formatting, and parsing.

- Dates are mutable objects.
- The internal time value is stored as a 64-bit floating-point number.
- Supports both local time and UTC-based operations.

### Built-in Objects

JavaScript provides numerous built-in objects beyond Strings and Dates, such as:

- `Number`, `Boolean`, `Symbol`, `BigInt` (primitive wrappers)
- `Array`, `Map`, `Set`, `WeakMap`, `WeakSet`
- `RegExp`
- `Math`
- `JSON`
- `Promise`
- `Error` and its subclasses

These objects are standardized by ECMAScript and provide essential functionality for everyday programming.

---

## Terminology

| Term               | Definition                                                                                          |
|--------------------|---------------------------------------------------------------------------------------------------|
| **Primitive**       | A data type that is not an object and has no methods (e.g., string, number, boolean).              |
| **Wrapper Object**  | An object that wraps a primitive value to provide methods and properties (e.g., `new String()`).   |
| **Immutable**      | An object or value that cannot be changed after creation.                                          |
| **Epoch**           | The reference point for time calculations (January 1, 1970, 00:00:00 UTC in JavaScript).          |
| **Surrogate Pair**  | Two 16-bit code units used to represent a single Unicode character outside the BMP.                |
| **UTC**             | Coordinated Universal Time, a time standard independent of time zones.                             |
| **Local Time**      | Time relative to the host environment’s time zone.                                                |

---

## Internal Mechanics

### Strings

Internally, JavaScript strings are sequences of UTF-16 code units. Each code unit is a 16-bit unsigned integer. This design allows JavaScript to represent Unicode characters but introduces complexity when handling characters outside the BMP (code points > U+FFFF), which require **surrogate pairs**.

```js
const s = '𝟘'; // Unicode Mathematical Double-Struck Digit Zero (U+1D7D8)
console.log(s.length); // 2, because it's represented as two UTF-16 code units
```

JavaScript engines optimize string storage and operations, often using **rope data structures** or **string interning** to improve performance and memory usage.

### Dates

The `Date` object stores time as a floating-point number representing milliseconds since the epoch. This internal representation allows for arithmetic operations such as addition or subtraction of time intervals.

```js
const now = new Date();
const timestamp = now.getTime(); // milliseconds since epoch
```

Date methods convert this internal timestamp to human-readable components (year, month, day, etc.) in either local time or UTC.

---

## ECMAScript Standards & Language Evolution

The ECMAScript specification (currently ECMAScript 2024) defines the behavior of strings, dates, and built-in objects in detail.

- **Strings**: ECMAScript 2015 (ES6) introduced several string enhancements such as template literals, `String.prototype.includes()`, `startsWith()`, `endsWith()`, and Unicode code point methods (`codePointAt`, `fromCodePoint`).
- **Dates**: The Date object has remained relatively stable, but proposals such as **Temporal** (Stage 3 as of 2024) aim to replace Date with a more robust API for date/time handling.
- **Built-in Objects**: ECMAScript continually evolves built-in objects, adding methods like `Array.prototype.flat()`, `Promise.allSettled()`, and more.

---

## Syntax and APIs

### Strings

#### Creation

Strings can be created using:

```js
const s1 = 'Hello, World!';      // String literal
const s2 = "Hello, World!";      // Double quotes
const s3 = `Hello, ${name}!`;    // Template literals (ES6)
const s4 = new String('Hello');  // String object (rarely used)
```

#### Common String Methods

| Method                  | Description                                                  | Example                                 |
|-------------------------|--------------------------------------------------------------|-----------------------------------------|
| `charAt(index)`         | Returns character at specified index                         | `'abc'.charAt(1) // 'b'`                |
| `charCodeAt(index)`     | Returns UTF-16 code unit at index                            | `'abc'.charCodeAt(1) // 98`             |
| `codePointAt(index)`    | Returns full Unicode code point at index (handles surrogate pairs) | `'𝟘'.codePointAt(0) // 120792`          |
| `concat(...strings)`    | Concatenates strings                                         | `'Hello'.concat(' ', 'World')`          |
| `includes(substring)`   | Checks if substring exists                                   | `'abc'.includes('b') // true`           |
| `indexOf(substring)`    | Returns index of substring or -1                             | `'abc'.indexOf('b') // 1`                |
| `slice(start, end)`     | Extracts substring                                          | `'abc'.slice(1, 3) // 'bc'`              |
| `split(separator)`      | Splits string into array                                    | `'a,b,c'.split(',') // ['a','b','c']`   |
| `startsWith(substring)` | Checks if string starts with substring                      | `'abc'.startsWith('a') // true`         |
| `endsWith(substring)`   | Checks if string ends with substring                        | `'abc'.endsWith('c') // true`           |
| `toLowerCase()`         | Converts to lowercase                                       | `'ABC'.toLowerCase() // 'abc'`           |
| `toUpperCase()`         | Converts to uppercase                                       | `'abc'.toUpperCase() // 'ABC'`           |
| `trim()`                | Removes whitespace from both ends                           | `'  abc  '.trim() // 'abc'`              |

#### Template Literals (ES6)

Template literals provide multi-line strings and embedded expressions:

```js
const name = 'Alice';
const greeting = `Hello, ${name}!
Welcome to JavaScript.`;
```

### Dates

#### Creation

```js
const now = new Date();                     // Current date/time
const specificDate = new Date('2024-06-01T12:00:00Z'); // ISO 8601 string
const fromTimestamp = new Date(1685600000000);         // Milliseconds since epoch
const fromComponents = new Date(2024, 5, 1, 12, 0, 0); // Year, month(0-based), day, etc.
```

#### Common Date Methods

| Method                   | Description                                                  | Example                                  |
|--------------------------|--------------------------------------------------------------|------------------------------------------|
| `getTime()`              | Returns milliseconds since epoch                             | `date.getTime()`                         |
| `getFullYear()`          | Returns 4-digit year                                         | `date.getFullYear()`                     |
| `getMonth()`             | Returns month (0-11)                                         | `date.getMonth()`                        |
| `getDate()`              | Returns day of month (1-31)                                  | `date.getDate()`                         |
| `getDay()`               | Returns day of week (0-6, Sunday=0)                          | `date.getDay()`                          |
| `getHours()`             | Returns hour (0-23)                                          | `date.getHours()`                        |
| `getMinutes()`           | Returns minutes (0-59)                                       | `date.getMinutes()`                      |
| `getSeconds()`           | Returns seconds (0-59)                                       | `date.getSeconds()`                      |
| `getMilliseconds()`      | Returns milliseconds (0-999)                                 | `date.getMilliseconds()`                 |
| `getUTCFullYear()`       | Returns year in UTC                                          | `date.getUTCFullYear()`                  |
| `setFullYear(year)`      | Sets year                                                  | `date.setFullYear(2025)`                 |
| `toISOString()`          | Returns ISO 8601 string                                     | `date.toISOString()`                     |
| `toLocaleString()`       | Returns localized string                                    | `date.toLocaleString('en-US')`           |

---

## Common Workflows

### String Manipulation

Strings are frequently manipulated for tasks such as:

- **Validation:** Checking if input contains certain substrings or matches patterns.
- **Parsing:** Extracting data from formatted strings.
- **Formatting:** Constructing user-friendly messages or HTML templates.
- **Normalization:** Handling Unicode normalization for consistent comparison.

Example: Extracting a username from an email address:

```js
function extractUsername(email) {
  if (!email.includes('@')) throw new Error('Invalid email');
  return email.slice(0, email.indexOf('@'));
}

console.log(extractUsername('user@example.com')); // 'user'
```

### Date Handling

Common date workflows include:

- **Parsing user input** into Date objects.
- **Date arithmetic**: Adding days, months, or years.
- **Formatting dates** for display.
- **Time zone conversions**.
- **Comparing dates**.

Example: Adding 7 days to the current date:

```js
function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

const today = new Date();
console.log(addDays(today, 7).toLocaleDateString());
```

---

## Best Practices

### Strings

- Prefer **string literals** and template literals over `new String()`.
- Use **template literals** for multi-line strings and interpolation.
- Use `String.prototype.includes()` instead of `indexOf()` for readability.
- Handle Unicode carefully; use `codePointAt()` and `fromCodePoint()` for full Unicode support.
- Avoid concatenating large strings in loops; use array joins or template literals for efficiency.

### Dates

- Always use **ISO 8601** strings for date parsing to avoid inconsistencies.
- Prefer UTC methods (`getUTC*()`) when working with time zones or backend APIs.
- Avoid mutating Date objects when possible; create new instances for clarity.
- For complex date/time operations, consider using libraries like **Luxon** or **date-fns** or the upcoming **Temporal** API.
- Validate date inputs to avoid invalid Date objects (`isNaN(date.getTime())`).

---

## Common Mistakes and Anti-Patterns

### Strings

- Using `new String()` creates wrapper objects, causing unexpected behavior in comparisons:

```js
const a = 'test';
const b = new String('test');
console.log(a === b); // false, because b is an object
```

- Ignoring Unicode surrogate pairs when iterating over strings can lead to broken characters.
- Using `==` instead of `===` for string comparison can cause type coercion bugs.

### Dates

- Relying on the Date constructor with non-standard string formats leads to inconsistent parsing across browsers.
- Modifying Date objects directly without cloning can cause side effects.
- Comparing dates using `==` or `===` compares object references, not values.
- Ignoring time zones when comparing or displaying dates causes bugs.

---

## Advanced Techniques

### Strings

- Use **Tagged Template Literals** to customize string interpolation and implement DSLs or safe HTML escaping.

```js
function safeHTML(strings, ...values) {
  return strings.reduce((acc, str, i) => {
    const val = values[i] ? String(values[i]).replace(/&/g, '&amp;').replace(/</g, '&lt;') : '';
    return acc + str + val;
  }, '');
}

const userInput = '<script>alert("xss")</script>';
const safeString = safeHTML`User input: ${userInput}`;
console.log(safeString); // User input: &lt;script&gt;alert("xss")&lt;/script&gt;
```

- Use `String.raw` to get raw string literals without escape processing.

### Dates

- Use `Intl.DateTimeFormat` for localized, performant date formatting.

```js
const formatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeStyle: 'short' });
console.log(formatter.format(new Date()));
```

- Implement custom date arithmetic for months and years, considering varying month lengths and leap years.

---

## Performance Considerations

### Strings

- String concatenation with `+` is efficient for small operations but can degrade in large loops. Use arrays and `join()` for large concatenations.
- Avoid unnecessary string copying; reuse strings where possible.
- Beware of memory bloat with large strings or repeated concatenations.
- Use `startsWith` and `endsWith` for efficient prefix/suffix checks instead of regex.

### Dates

- Creating many Date objects in tight loops can be expensive; reuse or cache when possible.
- Date parsing is costly; parse once and reuse timestamps.
- Use native `Intl` APIs for formatting instead of manual string manipulation for better performance.

---

## Security Considerations

- Always sanitize strings used in HTML contexts to prevent **Cross-Site Scripting (XSS)**.
- Avoid using `eval()` or `new Function()` with user input strings.
- When parsing dates from untrusted sources, validate input to prevent injection attacks or logic errors.
- Use strict equality (`===`) to avoid coercion vulnerabilities.
- Beware of time zone and daylight saving time issues that can cause logic errors in security-sensitive applications.

---

## Browser Compatibility

| Feature                      | Support Status (2024)                          | Notes                                      |
|------------------------------|-----------------------------------------------|--------------------------------------------|
| Template Literals             | All modern browsers (Chrome 41+, Firefox 34+) | Widely supported                            |
| `String.prototype.includes`  | All modern browsers                            | Polyfill available for older browsers      |
| `String.prototype.codePointAt`| Modern browsers (Chrome 38+, Firefox 31+)    |                                            |
| `Date.prototype.toISOString` | All modern browsers                            |                                            |
| `Intl.DateTimeFormat`        | All modern browsers                            |                                            |

For legacy browsers, polyfills or transpilation (e.g., Babel) may be necessary.

---

## Node.js Considerations

- Node.js fully supports ECMAScript string and date features.
- Use `Buffer` for binary data, not strings.
- Node.js provides additional date/time utilities via libraries like `moment`, `date-fns`, or `luxon`.
- For server-side localization, `Intl` APIs are available but may require full ICU data for comprehensive locale support.
- Be cautious with timezone handling on servers; use UTC internally.

---

## Real-world Examples

### Example 1: Parsing and Formatting Dates

```js
/**
 * Parses a date string in ISO format and returns a formatted string in local time.
 * @param {string} isoString - ISO 8601 date string.
 * @returns {string} Formatted date string.
 */
function formatLocalDate(isoString) {
  const date = new Date(isoString);
  if (isNaN(date.getTime())) {
    throw new Error('Invalid date string');
  }
  return date.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

console.log(formatLocalDate('2024-06-01T15:30:00Z'));
// Output: "Saturday, June 1, 2024, 11:30 AM" (depending on local timezone)
```

### Example 2: Unicode-safe String Iteration

```js
/**
 * Iterates over a string by Unicode code points.
 * @param {string} str - Input string.
 * @returns {string[]} Array of Unicode characters.
 */
function unicodeChars(str) {
  const chars = [];
  for (const ch of str) {
    chars.push(ch);
  }
  return chars;
}

const s = 'Hello 𝟘';
console.log(unicodeChars(s)); // ['H','e','l','l','o',' ','𝟘']
```

### Example 3: Safe HTML Template Literal

```js
/**
 * Escapes HTML special characters to prevent XSS.
 * @param {string} str - Input string.
 * @returns {string} Escaped string.
 */
function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (char) => {
    const escapeMap = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return escapeMap[char];
  });
}

/**
 * Tagged template literal for safe HTML.
 */
function html(strings, ...values) {
  return strings.reduce((result, str, i) => {
    const val = i < values.length ? escapeHTML(String(values[i])) : '';
    return result + str + val;
  }, '');
}

const userInput = '<script>alert("XSS")</script>';
const safeOutput = html`<div>${userInput}</div>`;
console.log(safeOutput); // <div>&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;</div>
```

---

## Professional Recommendations

- Use **primitive strings** and template literals for clarity and performance.
- Always validate and sanitize string inputs, especially when rendering HTML or interacting with external systems.
- Prefer **ISO 8601** format for date serialization and parsing to ensure cross-platform consistency.
- Use UTC internally for date/time calculations to avoid timezone-related bugs.
- Consider adopting the **Temporal API** when it becomes standard for more robust date/time handling.
- Leverage native `Intl` APIs for localization and formatting rather than manual string manipulation.
- Avoid mutating Date objects; prefer pure functions that return new instances.
- Profile and benchmark string and date operations in performance-critical applications.
- Stay updated with ECMAScript proposals and browser/Node.js support for new features.

---

## References

1. [MDN Web Docs: String](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String)  
2. [MDN Web Docs: Date](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date)  
3. [ECMAScript® 2024 Language Specification](https://tc39.es/ecma262/)  
4. [MDN Web Docs: Template Literals](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals)  
5. [MDN Web Docs: Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat)  
6. [Node.js Documentation: Global Objects](https://nodejs.org/api/globals.html)  
7. [TC39 Proposal: Temporal](https://tc39.es/proposal-temporal/)  
8. [MDN Web Docs: String.prototype.codePointAt()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/codePointAt)  
9. [MDN Web Docs: Date.parse()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse)  
10. [OWASP: Cross Site Scripting Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)  

---

This chapter serves as a definitive guide to mastering JavaScript strings, dates, and built-in objects, providing the foundation for writing robust, efficient, and secure applications.