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
      borderRadius: '11px',
    }, {
      margin: '0 10px 8px',
      textAlign: 'center',
      opacity: 1,
    }),
    createRegisteredComponent('coupon', {}, { margin: '0' }),
    createRegisteredComponent('goodsList', {
      productOneImage: asset('marketing/product-sunscreen.svg'),
      productTwoImage: asset('marketing/product-headphones.svg'),
    }, { margin: '0' }),
    createRegisteredComponent('marketingForm', {}, { margin: '0' }),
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
      activeColor: '#1769ff',
      inactiveColor: '#8b99aa',
    }, { margin: '0' }),
  ]

  return page
}
