import { mediaSrc } from '@/lib/paths';
import type {PublicImage} from '@/lib/media';

type Props={
  image:PublicImage; alt?:string; className?:string; sizes?:string; showCaption?:boolean; priority?:boolean;
};
export function Asset({image,alt,className,sizes='(max-width: 720px) 100vw, 44vw',showCaption=false,priority=false}:Props) {
  return <figure className={className}>
    {/* The media endpoint serves the uploaded responsive variants and enforces publication. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={mediaSrc(image.id)} srcSet={[480,768,1200,1800].map(w=>mediaSrc(image.id,w)+' '+w+'w').join(', ')} sizes={sizes} width={image.width} height={image.height} alt={alt??image.alt} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'}/>
    {showCaption&&image.caption&&<figcaption>{image.caption}</figcaption>}
  </figure>;
}
