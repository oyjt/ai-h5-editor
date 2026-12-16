import { resolveTokensDeep } from '@/design/tokens'
import type { PageSchema } from '@/types/schema'
import { createEmptyPageSchema } from '@/utils/schema-generator'
import { createRegisteredComponent } from './component-registry'

const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`


export function createMarketingDemoPage(): PageSchema {
  const page = createEmptyPageSchema('夏日焕新 · 营销活动页')

  page.meta = {
    title: '夏日焕新 · 营销活动页',
    description: '夏日焕新营销活动可视化搭建示例',
    keywords: ['夏日焕新', '营销活动', 'H5'],
    createTime: page.meta?.createTime ?? Date.now(),
    updateTime: Date.now(),
  }
  page.globalStyles = { backgroundColor: '#ffffff' }

  page.components = [
    createRegisteredComponent('image', {
      src: asset('marketing/summer-hero.svg'),
      alt: '夏日焕新季',
      width: '100%',
      height: '298px',
      objectFit: 'cover',
      objectPosition: 'center center',
      borderRadius: '{radius.lg}',
    }, {
      margin: '0 12px 8px',
      textAlign: 'center',
      opacity: 1,
    }),
    createRegisteredComponent('coupon', { backgroundColor: '{color.bg-soft}' }, { margin: '0' }),
    createRegisteredComponent('goodsList', {
      productOneImage: asset('marketing/product-sunscreen.svg'),
      productTwoImage: asset('marketing/product-headphones.svg'),
    }, { margin: '0' }),
    createRegisteredComponent('marketingForm', {
      accentColor: '{color.primary}',
      backgroundColor: '{color.primary-bg}',
    }, { margin: '0' }),
    createRegisteredComponent('tabbar', {
      tabs: [
        { name: 'home', text: '首页', icon: 'i-tabler-home', activeIcon: 'i-tabler-home-filled' },
        { name: 'activity', text: '活动', icon: 'i-tabler-heart', activeIcon: 'i-tabler-heart-filled' },
        { name: 'goods', text: '好物', icon: 'i-tabler-shopping-bag', activeIcon: 'i-tabler-shopping-bag-filled' },
        { name: 'user', text: '我的', icon: 'i-tabler-user', activeIcon: 'i-tabler-user-filled' },
      ],
      active: 'home',
      fixed: false,
      placeholder: false,
      safeAreaInsetBottom: false,
      activeColor: '{color.primary}',
      inactiveColor: '{color.text-tertiary}',
    }, { margin: '0' }),
  ]

  // 属性表单需要可直接编辑的颜色与尺寸值。
  return resolveTokensDeep(page, 'static')
}
