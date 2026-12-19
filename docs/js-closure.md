---
description: 闭包一定要 return 内部函数吗？函数执行完后变量没回收，就算内存泄漏吗？
---

# JavaScript 闭包到底靠什么留住局部变量？

闭包的本质，是函数在定义时就绑定了它所处的外层作用域，因此即便代码之后离开原来的作用域，这个函数依然能读写当时的外层局部变量。它确实能把状态藏在局部、避免全局变量互相污染，但形成闭包并不要求把内部函数 `return` 出去，闭包本身也不等于内存泄漏。

## 作用域不止全局和函数两种

使用 `var` 时（也是 ES5 的常见写法），JavaScript 的作用域主要按全局作用域和函数作用域划分（另有个别例外，比如 `catch` 的错误参数只在对应块内可见）。写在函数外的全局变量处处可见，但数量多了容易命名冲突，也会在程序运行期间一直保持存活；写在函数里的局部变量外部无法直接访问，等函数执行完毕、执行上下文出栈后，那些不能再从运行中的根对象访问到（即**不可达**）的局部变量才具备被垃圾回收清理的条件。

ES6 引入 `let` 和 `const` 后，语句块 `{}` 里的 `let` 和 `const` 声明多出了第三种**块级作用域**（同一语句块里的 `var` 仍属于外层作用域，对象字面量的花括号也不会创建作用域）。只要内部函数引用了外层变量，不管这个变量声明在外层函数里，还是声明在块级作用域里，都能形成闭包。

`counter.js` 是最常见的返回函数写法。每次调用 `createCounter()` 都会新建一份独立的 `count`，外部无法直接改它，只能通过返回的函数递增。两个计数器各自维护自己的状态，也没有向全局暴露变量。在 Node.js 22.23.5 下运行该文件，三次输出依次为 `1`、`2`、`11`。

```js filename="counter.js"
// 返回闭包：用局部变量隔离状态，避免污染全局作用域
function createCounter(initialValue = 0) {
  let count = initialValue

  return function increment() {
    count += 1
    return count
  }
}

let firstCounter = createCounter()
const secondCounter = createCounter(10)

console.log(firstCounter()) // 1
console.log(firstCounter()) // 2
console.log(secondCounter()) // 11

// 不再需要时解除这条引用路径，相关环境失去可达引用后才具备回收条件
firstCounter = null
```

## 不写 return 也会形成闭包

在函数里定义新函数再 `return`，只是观察闭包最常见的一种形态。按 [MDN 对闭包的定义](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Closures)，闭包是函数与它捆绑的周边状态（即**词法环境**）的组合。只要内部函数引用了外层作用域的变量，在函数创建时就已经和外层词法环境绑定形成闭包，哪怕它只在外层函数返回前被调用也一样；把它 `return` 出去、赋给外部变量或作为异步回调，则是让这个闭包在离开原作用域后继续存活。

背后起作用的规则是：函数能访问哪些外层变量，在它被**定义**的那一刻就已经定死，和之后在哪里调用无关。这种按代码书写位置决定作用域的规则叫**词法作用域**（静态作用域）。下面这段代码里，`read` 在 `createReader` 外部调用，调用处能看到外层的 `label`，但它取到的仍是定义时所在函数里的 `label`（Node.js 22.23.5 实测输出 `createReader 内部`）：

```js
const label = '外层作用域'

function createReader() {
  const label = 'createReader 内部'

  return function read() {
    return label
  }
}

const read = createReader()
console.log(read()) // createReader 内部
```

因此，把内部函数赋给外部变量、传给 `setTimeout`，或者注册为事件监听回调，都不用写 `return` 就能在离开原作用域后继续使用闭包。运行 `no-return.js`（Node.js 22.23.5 实测），离开块级作用域后调用 `readToken()` 会输出 `session-a`，定时回调触发时也能继续读取早已返回的 `scheduleReminder` 里的 `message`。

```js filename="no-return.js"
let readToken

// 块级作用域同样能形成闭包，不必通过 return 暴露内部函数
{
  const token = 'session-a'

  readToken = function getToken() {
    return token
  }
}

// 离开块级作用域后，外部仍能通过函数访问 token，但无法直接读取它
console.log(readToken()) // session-a

function scheduleReminder(message, delayMs) {
  // 回调在定义时捕获外层参数，函数返回后依然可用
  setTimeout(() => {
    console.log(message)
  }, delayMs)
}

scheduleReminder('定时回调触发时仍可访问外层参数', 50)
```

## 没被立刻回收，不等于内存泄漏

普通函数执行完毕、执行上下文出栈后，原本只在栈帧中引用的局部变量如果不再可达，就具备了垃圾回收条件；说成“函数本身被释放时才释放变量”不够准确。形成闭包后，内部函数继续持有相关外层词法环境的引用，只要这个内部函数依然可达，它用到的外层变量就不会在父函数返回后立刻被清理。

这只是**延长了变量的生命周期**，属于闭包的正常能力，本身不构成内存泄漏。真正造成内存泄漏的情况，是业务上已经不再需要这份状态，却仍有存活的对象抓着内部函数不放，例如一直挂在全局对象上，或者组件卸载后，仍然存活的 `window` 等目标还留着事件监听回调，回调又引用着组件状态，导致本该清理的内存长期保持可达、无法回收。

只要及时断开这些不再需要的引用路径，例如在 `counter.js` 末尾把 `firstCounter` 置为 `null`，或在组件卸载时解绑仍在存活目标上的事件监听，相关闭包环境一旦不再可达，垃圾回收机制就可以在后续回收时清理它（具体时机由引擎决定）。
