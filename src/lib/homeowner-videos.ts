import type {StoryVideo} from '@/components/homeowner-stories';
import {entries} from './content';
import {safeLink} from './content-schema';
import {publicImages} from './media';
import {mediaSrc} from './paths';

const featuredStories = [
  { platform:'YouTube', title:'FM Builders project showcase', href:'https://youtube.com/shorts/AOspAzpjMHM?si=90zGVdimkxdlroiZ' },
  { platform:'Instagram', title:'From the FM Builders team', href:'https://www.instagram.com/reel/Db5yXWNvr3O/?knvt=OWtrdmFtdDYyOXJz' },
  { platform:'Facebook', title:'A house owner shares her experience', href:'https://www.facebook.com/share/v/1AJeA1URiU/' },
] as const;

function youtubeStoryEmbed(href:string) {
  const url = new URL(href);
  const parts = url.pathname.split('/');
  let id: string | null = null;
  if (url.hostname==='youtu.be') id = parts[1];
  if (['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)) {
    if (url.pathname==='/watch') id = url.searchParams.get('v');
    if (['shorts','embed','live'].includes(parts[1])) id = parts[2];
  }
  if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
    return 'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1';
  }
}

export async function homeownerStoryVideos():Promise<StoryVideo[]> {
  const entriesWithLinks=await entries('testimonial',{size:40,withLink:true});
  const publishedVideos=entriesWithLinks.filter(({published})=>published.link&&safeLink(published.link)&&!featuredStories.some(story=>story.href===published.link));
  const coverImages=await publicImages(publishedVideos.flatMap(({published})=>published.images.slice(0,1)));
  const covers=new Set(coverImages.map(image=>image.id));

  return [
    ...featuredStories.map(story=>{
      const id=story.platform.toLowerCase();
      const path='/videos/homeowner-stories/'+id;
      return {...story,id,poster:path+'.webp',source:path+'.mp4'};
    }),
    ...publishedVideos.map(({id,published})=>{
      const cover=published.images[0];
      return {
        id,
        title:published.title,
        caption:published.locality,
        poster:cover&&covers.has(cover)?mediaSrc(cover,768):'/images/construction/site-structure.webp',
        href:published.link,
        embed:youtubeStoryEmbed(published.link),
      };
    }),
  ];
}
