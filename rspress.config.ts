import { defineConfig } from '@rspress/core'

export default defineConfig({
  root: 'docs',
  llms: false,
  webMcp: false,
  lang: 'zh',
  title: '拾页 · 个人知识库',
  description: '学习笔记、实践记录与源码',
  icon: '/ocean.svg',
  themeConfig: {
    fallbackHeadingTitle: false,
  },
})
