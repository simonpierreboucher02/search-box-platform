# JavaScript  
## Objects and Prototypes

---

JavaScript is fundamentally a **prototype-based, object-oriented language**. Understanding **objects and prototypes** is crucial for mastering JavaScript's inheritance model, enabling developers to write efficient, maintainable, and idiomatic code. This chapter provides an exhaustive reference guide covering every aspect of JavaScript objects and prototypes, from core concepts and internal mechanics to advanced techniques and professional recommendations.

---

## Overview

In JavaScript, **objects** are collections of key-value pairs, where keys are strings (or symbols) and values can be any JavaScript data type, including other objects and functions. Unlike classical class-based languages, JavaScript uses **prototypes** to implement inheritance and shared behavior. Every object has an internal link to another object called its **prototype**, forming a prototype chain that JavaScript uses to resolve property lookups.

This prototype-based inheritance system is a defining feature of JavaScript and underpins many language features, including method delegation, property shadowing, and dynamic object extension.

---

## Core Concepts

### Objects

An **object** in JavaScript is a standalone entity, with properties and methods. Properties are associations between keys and values, and methods are functions stored as properties.

```js
const person = {
  name: "Alice",
  greet() {
    console.log(`Hello, my name is ${this.name}`);
  }
};

person.greet(); // Hello, my name is Alice
```

### Prototypes

Every JavaScript object has an internal property called `[[Prototype]]` (commonly accessed via `__proto__` or `Object.getPrototypeOf`). This prototype is either another object or `null`. When accessing a property, if it is not found on the object itself, JavaScript looks up the prototype chain until it finds the property or reaches `null`.

### Prototype Chain

The **prototype chain** is the linked list of objects connected via `[[Prototype]]`. It enables inheritance by delegating property and method lookups.

```js
const animal = {
  speak() {
    console.log("Animal speaks");
  }
};

const dog = Object.create(animal);
dog.speak(); // Animal speaks
```

Here, `dog` inherits the `speak` method from `animal` via the prototype chain.

---

## Terminology

| Term               | Definition                                                                                      |
|--------------------|------------------------------------------------------------------------------------------------|
| Object             | A collection of key-value pairs (properties and methods).                                      |
| Property           | A key-value pair on an object. Keys are strings or symbols; values can be any JavaScript value. |
| Method             | A function stored as an object property.                                                       |
| Prototype          | An object from which another object inherits properties.                                       |
| Prototype Chain    | The linked chain of prototypes used for property lookup.                                       |
| `[[Prototype]]`    | Internal slot referencing an object's prototype.                                               |
| `__proto__`        | Legacy accessor property for `[[Prototype]]`.                                                  |
| Constructor        | A function used to create objects with shared prototype.                                       |
| `Object.create()`  | A method to create a new object with a specified prototype.                                    |
| Shadowing          | When an object property hides a property with the same key on its prototype.                   |

---

## Internal Mechanics

### The `[[Prototype]]` Internal Slot

Every JavaScript object has an internal `[[Prototype]]` slot, which points to another object or `null`. This slot is not directly accessible but can be read or modified via:

- `Object.getPrototypeOf(obj)`
- `Object.setPrototypeOf(obj, proto)`
- The deprecated `__proto__` accessor property

### Property Lookup Algorithm

When accessing `obj.prop`, JavaScript performs the following steps:

1. Check if `obj` has an **own property** named `prop`.
2. If yes, return its value.
3. Otherwise, get `obj`'s `[[Prototype]]`.
4. Repeat the lookup on the prototype.
5. If the prototype is `null`, return `undefined`.

This lookup is dynamic and reflects changes to the prototype chain at runtime.

### Property Shadowing

If an object has its own property with the same key as a property on its prototype, the own property **shadows** the prototype property.

```js
const proto = { a: 1 };
const obj = Object.create(proto);
obj.a = 2; // shadows proto.a
console.log(obj.a); // 2
```

### Constructor Functions and `prototype` Property

Functions used as constructors have a special `prototype` property, which is an object assigned as the `[[Prototype]]` of instances created via `new`.

```js
function Person(name) {
  this.name = name;
}
Person.prototype.greet = function () {
  console.log(`Hi, I'm ${this.name}`);
};

const alice = new Person("Alice");
alice.greet(); // Hi, I'm Alice
```

Here, `alice`'s `[[Prototype]]` is `Person.prototype`.

---

## ECMAScript Standards & Language Evolution

The ECMAScript specification defines the behavior of objects and prototypes in detail. Key milestones include:

- **ES5 (2009)**: Introduced `Object.create()`, `Object.getPrototypeOf()`, and `Object.setPrototypeOf()`, formalizing prototype manipulation.
- **ES6 (2015)**: Introduced `class` syntax as syntactic sugar over prototype-based inheritance.
- **ES2015+**: Added `Reflect` API for meta-programming, including prototype operations.
- **ES2022**: Introduced `Object.hasOwn()` for safer own-property checks.

The prototype system remains central, with the class syntax providing a clearer abstraction for developers.

---

## Syntax and APIs

### Creating Objects

| Method                          | Description                                                                                      | Example                                                                                   |
|--------------------------------|------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------|
| Object literal                  | Creates an object with specified properties.                                                   | `const obj = { a: 1, b: 2 };`                                                            |
| `Object.create(proto)`          | Creates a new object with `proto` as its prototype.                                            | `const obj = Object.create(proto);`                                                      |
| Constructor function + `new`   | Creates an object with prototype set to constructor's `prototype`.                             | `const obj = new Constructor();`                                                         |
| `class` syntax                 | Defines a class with constructor and methods (syntactic sugar over prototypes).                 | `class Person { constructor(name) { this.name = name; } greet() { ... } }`                |

### Prototype Access and Manipulation

| API                            | Description                                                                                      | Example                                                                                   |
|--------------------------------|------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------|
| `Object.getPrototypeOf(obj)`   | Returns the prototype of `obj`.                                                                 | `const proto = Object.getPrototypeOf(obj);`                                              |
| `Object.setPrototypeOf(obj, proto)` | Sets the prototype of `obj` to `proto`. (Performance cost: avoid frequent use)             | `Object.setPrototypeOf(obj, proto);`                                                     |
| `obj.__proto__`                | Legacy getter/setter for prototype. Avoid in production code.                                   | `console.log(obj.__proto__);`                                                            |
| `Object.prototype.isPrototypeOf(obj)` | Checks if the object exists in the prototype chain of `obj`.                              | `proto.isPrototypeOf(obj);`                                                               |

### Property Definition and Descriptor APIs

| API                            | Description                                                                                      | Example                                                                                   |
|--------------------------------|------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------|
| `Object.defineProperty(obj, prop, descriptor)` | Defines or modifies a property with detailed descriptors (writable, enumerable, configurable). | `Object.defineProperty(obj, 'a', { value: 1, writable: false });`                         |
| `Object.getOwnPropertyDescriptor(obj, prop)` | Retrieves the property descriptor for an own property.                                      | `const desc = Object.getOwnPropertyDescriptor(obj, 'a');`                                |

---

## Common Workflows

### Creating Objects with Shared Behavior

The most common pattern is to create objects that share methods via prototypes to avoid duplicating functions.

```js
const animal = {
  speak() {
    console.log(`${this.name} makes a noise.`);
  }
};

const dog = Object.create(animal);
dog.name = "Rex";
dog.speak(); // Rex makes a noise.
```

### Constructor Functions and Prototypes

Using constructor functions to create multiple instances sharing methods on the prototype.

```js
function Person(name) {
  this.name = name;
}
Person.prototype.greet = function () {
  console.log(`Hello, I'm ${this.name}`);
};

const alice = new Person("Alice");
const bob = new Person("Bob");

alice.greet(); // Hello, I'm Alice
bob.greet();   // Hello, I'm Bob
```

### ES6 Classes

Using class syntax for clearer and more concise prototype-based inheritance.

```js
class Person {
  constructor(name) {
    this.name = name;
  }
  greet() {
    console.log(`Hello, I'm ${this.name}`);
  }
}

const alice = new Person("Alice");
alice.greet(); // Hello, I'm Alice
```

### Extending Prototypes

Adding methods to built-in prototypes (e.g., `Array.prototype`) is possible but discouraged due to potential conflicts.

```js
Array.prototype.first = function () {
  return this[0];
};

console.log([1, 2, 3].first()); // 1
```

---

## Best Practices

- **Prefer `Object.create()` over `new Object()` or `new Constructor()`** when you only need to set the prototype without extra initialization.
- Use **constructor functions or ES6 classes** for creating multiple instances with shared behavior.
- Avoid **modifying built-in prototypes** to prevent conflicts and compatibility issues.
- Use **`Object.getPrototypeOf()` and `Object.setPrototypeOf()`** instead of `__proto__`.
- Use **property descriptors** (`Object.defineProperty`) to control property behavior (e.g., making properties non-writable or non-enumerable).
- Avoid frequent use of `Object.setPrototypeOf()` on existing objects as it can degrade performance.
- Use **`hasOwnProperty`** or `Object.hasOwn()` to check for own properties, not inherited ones.
- Prefer **composition over inheritance** when possible to reduce complexity.
- Use **`class` syntax** for clearer, more maintainable code, especially in teams.

---

## Common Mistakes and Anti-Patterns

- **Confusing `prototype` and `__proto__`**: `prototype` is a property of functions used for instances created by `new`. `__proto__` is an accessor for an object's prototype.
- **Modifying built-in prototypes**: This can cause unpredictable behavior and break third-party code.
- **Using `Object.setPrototypeOf()` excessively**: This is slow and can cause performance issues.
- **Not using `hasOwnProperty` when iterating properties**: Leads to unintended access of inherited properties.
- **Assuming `class` syntax creates classical inheritance**: It is syntactic sugar over prototypes, not classical inheritance.
- **Creating methods inside constructors**: This duplicates functions for every instance, wasting memory.

---

## Advanced Techniques

### Prototype Manipulation

You can dynamically change an object's prototype, but this should be done cautiously.

```js
const proto1 = { greet() { console.log("Hello from proto1"); } };
const proto2 = { greet() { console.log("Hello from proto2"); } };

const obj = Object.create(proto1);
obj.greet(); // Hello from proto1

Object.setPrototypeOf(obj, proto2);
obj.greet(); // Hello from proto2
```

### Parasitic Inheritance

Creating objects that inherit from another object and augment it.

```js
function createAugmentedObject(original) {
  const clone = Object.create(original);
  clone.sayHello = function () {
    console.log("Hello!");
  };
  return clone;
}

const base = { a: 1 };
const augmented = createAugmentedObject(base);
augmented.sayHello(); // Hello!
```

### Mixins

Combining properties from multiple sources into one object.

```js
const canEat = {
  eat() {
    console.log("Eating");
  }
};

const canWalk = {
  walk() {
    console.log("Walking");
  }
};

const person = Object.assign({}, canEat, canWalk);
person.eat(); // Eating
person.walk(); // Walking
```

### Prototype Pollution Attack Awareness

Prototype pollution is a security vulnerability where an attacker modifies the prototype of base objects, affecting all objects.

```js
// Vulnerable code example
function merge(target, source) {
  for (let key in source) {
    target[key] = source[key];
  }
}

merge({}, JSON.parse('{"__proto__": {"polluted": "yes"}}'));
console.log({}.polluted); // "yes" - prototype polluted
```

Mitigate by validating keys and avoiding direct prototype assignment.

---

## Performance Considerations

### Memory

- Methods defined on prototypes are shared, saving memory compared to defining methods inside constructors.
- Creating many objects with duplicated methods wastes memory.

### CPU

- Property lookup along the prototype chain is generally fast due to JavaScript engine optimizations but can degrade if the chain is excessively long or dynamically changed.
- Avoid frequent use of `Object.setPrototypeOf()` or `__proto__` setter as it de-optimizes object shape and slows down property access.

### Optimization Tips

- Define methods on prototypes or classes, not inside constructors.
- Avoid deep prototype chains.
- Use `Object.create(null)` to create objects without prototypes when you need pure dictionaries.
- Avoid modifying prototypes of built-in objects.

---

## Security Considerations

- **Prototype Pollution**: Attackers can inject properties into `Object.prototype` or other prototypes, affecting all objects and causing security issues.
- Always **sanitize input** when merging or extending objects.
- Avoid using `eval()`, `with`, or dynamic property access that can be exploited.
- Use **`Object.create(null)`** for dictionaries to avoid inherited properties.
- Use **`Object.freeze()`** or **`Object.seal()`** to prevent prototype or object modification when necessary.

---

## Browser Compatibility

- `Object.create()`, `Object.getPrototypeOf()`, and `Object.defineProperty()` are supported in all modern browsers and IE9+.
- `Object.setPrototypeOf()` is supported in modern browsers but not in IE11 and below; polyfills exist but with performance penalties.
- The `class` syntax is supported in all modern browsers; for older environments, transpilation (e.g., Babel) is necessary.
- Avoid using `__proto__` in production code due to inconsistent support and performance.

---

## Node.js Considerations

- Node.js fully supports all standard ECMAScript prototype features.
- Prototype pollution is a significant security risk in Node.js applications, especially when using libraries that merge objects (e.g., `lodash.merge`).
- Use security linters and audit tools (`npm audit`) to detect prototype pollution vulnerabilities.
- Node.js V8 engine optimizes prototype chains aggressively; avoid dynamic prototype changes at runtime.
- Use `Object.create(null)` for pure maps to avoid prototype pollution.

---

## Real-World Examples

### Example 1: Creating a Prototype Chain with `Object.create()`

```js
// Base object
const vehicle = {
  start() {
    console.log(`${this.type} started.`);
  }
};

// Create a car object inheriting from vehicle
const car = Object.create(vehicle);
car.type = "Car";
car.start(); // Car started.

// Create a sportsCar inheriting from car
const sportsCar = Object.create(car);
sportsCar.type = "Sports Car";
sportsCar.start(); // Sports Car started.
```

### Example 2: Using ES6 Classes with Inheritance

```js
class Animal {
  constructor(name) {
    this.name = name;
  }
  speak() {
    console.log(`${this.name} makes a noise.`);
  }
}

class Dog extends Animal {
  speak() {
    console.log(`${this.name} barks.`);
  }
}

const dog = new Dog("Rex");
dog.speak(); // Rex barks.
```

### Example 3: Avoiding Prototype Pollution

```js
function safeMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      continue; // Skip dangerous keys
    }
    target[key] = source[key];
  }
}

const obj = {};
safeMerge(obj, JSON.parse('{"__proto__": {"polluted": "yes"}}'));
console.log({}.polluted); // undefined, safe from pollution
```

### Example 4: Defining Non-Enumerable Prototype Methods

```js
function Person(name) {
  this.name = name;
}

Object.defineProperty(Person.prototype, "greet", {
  value: function () {
    console.log(`Hello, I'm ${this.name}`);
  },
  enumerable: false, // hides from for...in loops
  writable: true,
  configurable: true
});

const alice = new Person("Alice");
alice.greet(); // Hello, I'm Alice

for (const key in alice) {
  console.log(key); // only logs 'name', not 'greet'
}
```

---

## Professional Recommendations

- **Master the prototype chain**: Understanding how JavaScript resolves properties is foundational for debugging and writing efficient code.
- Use **`Object.create()`** for prototype delegation when you want to avoid constructor overhead.
- Prefer **ES6 classes** for clearer syntax and better tooling support.
- Avoid modifying built-in prototypes to maintain compatibility and prevent bugs.
- Always **check for own properties** using `hasOwnProperty` or `Object.hasOwn()` during property enumeration.
- Be cautious with **dynamic prototype manipulation**; it can degrade performance and complicate code.
- Protect your applications from **prototype pollution** by sanitizing inputs and using secure merge utilities.
- Use **property descriptors** to control property behavior and improve API robustness.
- Benchmark and profile code if you manipulate prototypes dynamically or create complex inheritance chains.
- Keep up-to-date with ECMAScript proposals and browser/Node.js support to leverage new features safely.

---

## References

1. [MDN Web Docs: Working with Objects](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Working_with_Objects)  
2. [MDN Web Docs: Object.create()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/create)  
3. [MDN Web Docs: Prototype](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Inheritance_and_the_prototype_chain)  
4. [ECMAScript® 2023 Language Specification](https://tc39.es/ecma262/)  
5. [Node.js Documentation: Security Best Practices](https://nodejs.org/en/docs/guides/security-best-practices/)  
6. [OWASP: Prototype Pollution](https://owasp.org/www-community/attacks/Prototype_Pollution)  
7. [JavaScript Info: Prototypes, Inheritance](https://javascript.info/prototype-inheritance)  
8. [V8 JavaScript Engine Blog](https://v8.dev/blog)  
9. [MDN Web Docs: Object.setPrototypeOf()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/setPrototypeOf)  
10. [MDN Web Docs: Classes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes)  

---

This chapter serves as a comprehensive reference for professional JavaScript developers seeking to deepen their understanding of objects and prototypes, enabling them to write robust, efficient, and secure JavaScript applications.