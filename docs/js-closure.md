---
description: 从作用域、词法作用域到生命周期与内存管理，直观理解 JavaScript 闭包。
---

# 什么是闭包

闭包是指：**一个函数和它定义时所处的外层作用域绑定在一起**，即使外层作用域已经执行结束，这个函数依然能访问当时的局部变量。

它最常见的价值有两个：把私有状态藏在局部、避免污染全局变量，同时让这些局部变量在需要时继续保留。

## 1. 先看清 JavaScript 的三种作用域

在 ES6+ 中，JavaScript 的作用域主要分为 3 种：

- **全局作用域**：在最外层声明的变量，全局都能访问；但如果全局变量过多，一方面容易互相覆盖造成全局污染，另一方面会一直常驻内存。
- **函数作用域**：在函数内部声明的变量，外部无法直接访问；普通函数执行完毕、执行上下文出栈后，没有被引用的局部变量会被垃圾回收机制（GC）清理。
- **块级作用域**：使用 `let` / `const` 在 `{}` 内声明的变量，只在当前代码块内生效，同样可以和函数配合形成闭包。

```js
function demo() {
  const local = '函数内可见'

  if (true) {
    const block = '仅在 if 块内可见'
    console.log(local, block) // 函数内可见 仅在 if 块内可见
  }

  // console.log(block) // ReferenceError: block is not defined
}

demo()
```

## 2. 闭包是怎么工作的

核心原因是 JavaScript 采用**词法作用域**（静态作用域）：函数能访问哪些外层变量，在它被**定义**的那一刻就已经决定了，而不是看它在哪里被调用。

最经典的写法是在父函数里声明局部变量，再把内部函数 `return` 出去。父函数执行完后，只要返回的函数还在被引用，它用到的局部变量就会保留下来：

```js
function createCounter() {
  let count = 0

  return function increment() {
    count += 1
    return count
  }
}

const counterA = createCounter()
const counterB = createCounter()

console.log(counterA()) // 1
console.log(counterA()) // 2
console.log(counterB()) // 1（每次调用都会创建独立的状态，互不干扰）
```

这里 `count` 没有暴露到全局，避免了全局污染，外部也只能通过 `increment` 间接读写它。

## 3. 形成闭包不一定非要 `return`

`return` 只是最常见的形式。只要**内部函数引用了外层作用域的变量**，闭包就已经成立；如果这个函数被外部保留下来（比如赋给外部变量、传给 `setTimeout` 或事件监听），外层变量就会跟着继续存活：

```js
// 方式一：块级作用域 + 赋值给外部变量
let getToken
{
  const token = 'session-a'
  getToken = () => token
}
console.log(getToken()) // session-a

// 方式二：作为回调传给异步任务（如 setTimeout、DOM 事件监听、Promise）
function scheduleLog(message) {
  setTimeout(() => {
    console.log(message)
  }, 50)
}

scheduleLog('父函数早已返回，回调仍能读取 message')
```

## 4. 闭包与内存泄漏的关系

- **闭包本身不是内存泄漏**：它的本质是**延长了被引用局部变量的生命周期**，这是正常特性。
- **什么时候会造成内存泄漏**：当你业务上**不再需要**这份数据时，却依然保留着对内部函数的引用（例如一直挂在全局变量上，或忘记移除挂在 `window` 上的事件监听），导致本该释放的内存一直占着无法回收。
- **如何释放**：及时解除不再需要的引用，一旦相关对象不再可达，垃圾回收机制就能正常清理。

```js
// 沿用上面的 createCounter
let counter = createCounter()
console.log(counter()) // 1

// 用完后解除引用，对应的 count 就会进入可回收状态
counter = null
```
