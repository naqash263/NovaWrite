/** Live products on the home page stage, in the order they stand on the ring. */
export interface StageProduct {
  name: string;
  where: string;
  to: string;
  /** Light the product gives the stage. */
  glow: string;
  device: 'monitor' | 'laptop' | 'phones';
  /** Screens under /images/case-studies/. Phones show two. */
  screens: string[];
}

export const stageProducts: StageProduct[] = [
  { name: 'CloudPOS4U', where: 'Web and Android', to: '/case-studies/cloudpos4u-restaurant-pos-saas', glow: '#ffb02e', device: 'monitor', screens: ['cloudpos4u-dashboard'] },
  { name: 'Zakifi', where: 'Android', to: '/case-studies/zakifi-muslim-family-budget-app', glow: '#2fd08a', device: 'phones', screens: ['zakifi-home', 'zakifi-zakat'] },
  { name: 'Zakifi Kids', where: 'Android and web', to: '/case-studies/zakifi-kids-learning-app', glow: '#9a8cff', device: 'phones', screens: ['zakifi-kids-map', 'zakifi-kids-shapes'] },
  { name: 'SocialAI Prompter', where: 'Mac and web', to: '/case-studies/socialai-prompter-teleprompter', glow: '#4fa3ff', device: 'laptop', screens: ['socialai-strip'] },
  { name: 'TimeToTime Tools', where: 'Web', to: '/case-studies/timetotime-online-tools', glow: '#35d0d8', device: 'laptop', screens: ['timetotime-home'] },
];

/** First picture of the stage and the page's largest element. The prerendered page preloads it. */
export const heroPicture = {
  src: '/images/case-studies/cloudpos4u-pos.webp',
  srcSet: '/images/case-studies/cloudpos4u-pos-480.webp 480w, /images/case-studies/cloudpos4u-pos-800.webp 800w, /images/case-studies/cloudpos4u-pos.webp 1200w',
  sizes: '(min-width: 1024px) 480px, (min-width: 600px) 500px, 80vw',
};
