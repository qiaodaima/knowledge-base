import { defineConfig } from '@rspress/core'

export default defineConfig({
  root: 'docs',
  llms: false,
  webMcp: false,
  lang: 'zh',
  title: '拾页',
  description: '面试复习笔记与源码',
  icon: '/ocean.svg',
  themeConfig: {
    fallbackHeadingTitle: false,
  },
})
