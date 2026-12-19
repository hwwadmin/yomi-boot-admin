import { clsx } from 'clsx'
import type { ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// 与 tailwind.css 的自定义刻度保持一致，防止字号和文字颜色互相覆盖。
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['caption', 'label', 'dialog'],
      radius: ['control', 'panel', 'dialog'],
      container: ['dialog', 'detail'],
      'font-weight': ['heading'],
    },
  },
})

/** 合并 className，后者覆盖同名 Tailwind 工具类 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
