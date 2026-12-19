---
description: 同一份结账脚本，为什么用 Node.js 要付 100 元，换成 Bun 只付 80 元？
---

# bun index.js 和 node index.js 有什么区别？

换掉命令开头的名字，就换了执行脚本的程序，也就是**运行时**。Node.js 和 Bun 都能跑 JavaScript，单算 `100 * 0.8` 都得 80，但它们启动时读入的配置和提供的内置 API 可能不同。

## 同一份脚本，为什么差了 20 元？

在空目录里保存下面的 `index.js`，先确认终端没有设置 `DEMO_RATE`。商品原价 100 元，脚本从环境变量取折扣系数，取不到就用 1，按原价结算。

```js filename="index.js"
const rate = Number(process.env.DEMO_RATE ?? 1)
console.log("实付", 100 * rate, "元")
```

先各跑一次，再在同目录新建 `.env`，只写一行 `DEMO_RATE=0.8`。在这个目录里重新运行命令。下面是 macOS 上用 Node.js 20.17.0 和 Bun 1.5.0 实测的结果，脚本始终没改。

| 当前目录与启动方式 | Node.js | Bun |
| --- | --- | --- |
| 只有脚本，分别运行 `node index.js` 和 `bun index.js` | 实付 100 元 | 实付 100 元 |
| 加入 `.env`，命令不变 | 实付 100 元 | 实付 80 元 |
| 保留 `.env`，只把 Node.js 命令改成 `node --env-file=.env index.js` | 实付 80 元 | 实付 80 元 |

同一份脚本结果不同，关键在于**脚本开始前谁读了 `.env`**。[Bun 默认加载它](https://bun.sh/docs/runtime/environment-variables)，把字符串 `"0.8"` 放进环境变量。Node.js 默认不加载这个文件，所以脚本取到默认值 1。给 [Node.js 指定同一个文件](https://nodejs.org/download/release/v20.17.0/docs/api/cli.html#--env-fileconfig)后，两边都输出 80 元。

## 装了 Node.js，还要装 Bun 吗？

Bun 需要[单独安装](https://bun.sh/docs/installation)，可以和 Node.js 共存。macOS 上已有 Homebrew 的话，可以用 `brew install oven-sh/bun/bun` 安装，再用 `bun --version` 确认版本。

试试让两个运行时检查同一个全局对象。这里的 `-p` 会计算表达式并打印结果。

```sh
node -p 'typeof Bun'  # undefined
bun -p 'typeof Bun'   # object
```

这也解释了为什么用了 `Bun.file()` 读取文件的脚本不能直接换回 Node.js。普通 Node.js 环境里连 `Bun` 这个名字都找不到。

## 以前能跑 node index.ts，为什么还要看版本？

之前能运行扩展名为 `.ts` 的文件，不代表当前版本能处理类型标注。把下面两行保存为 `index.ts`，分别运行 `node index.ts` 和 `bun index.ts`。

```ts filename="index.ts"
const price: number = 100
console.log(price)
```

实测 Bun 1.5.0 和 Node.js 22.23.5 都输出 100，Node.js 20.17.0 在第一行报语法错误。按 [Node.js 文档](https://nodejs.org/api/typescript.html)，从 22.18.0 和 23.6.0 起，各自分支默认支持去掉可擦除的类型语法再执行。这里去掉 `: number` 就是普通 JavaScript。能执行不代表通过了类型检查。

## 短脚本快多少？

去掉 `.env` 后，用相同的结账脚本在这台 Mac 上各预热 5 次，再交替各运行 50 次。从启动进程到退出的耗时中位数，Node.js 20.17.0 为 **26.8 ms**，Bun 1.5.0 为 **9.7 ms**。这次计时包含启动、打印和退出，不能据此推断接口吞吐量或项目整体性能。
