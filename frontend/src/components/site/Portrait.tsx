// My photo. The original is 400 pixels wide, so show it at 200 CSS pixels or less to keep it sharp.
import { profile } from '../../data/profile';

export function Portrait({ className, sizes, lazy = false }: { className: string; sizes: string; lazy?: boolean }) {
  return (
    <img src={profile.photo} srcSet={`${profile.photo.replace('.webp', '-200.webp')} 200w, ${profile.photo} 400w`} sizes={sizes} alt={profile.name} width={400} height={400} loading={lazy ? 'lazy' : undefined} decoding="async" className={`aspect-square object-cover ${className}`} />
  );
}
