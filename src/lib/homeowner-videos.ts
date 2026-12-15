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

function youtubeVideoId(href:string) {
  try {
    const url = new URL(href);
    const parts = url.pathname.split('/');
    let id: string | null = null;
    if (url.hostname==='youtu.be') id = parts[1];
    if (['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)) {
      if (url.pathname==='/watch') id = url.searchParams.get('v');
      if (['shorts','embed','live'].includes(parts[1])) id = parts[2];
    }
    if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
      return id;
    }
  } catch {
    return null;
  }
  return null;
}

function youtubeStoryEmbed(href:string) {
  const id = youtubeVideoId(href);
  if (id) {
    return 'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1';
  }
}

function isYoutubeShort(href:string) {
  try {
    const url = new URL(href);
    return ['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname) && url.pathname.startsWith('/shorts/');
  } catch {
    return false;
  }
}

function youtubePoster(href:string) {
  const id = youtubeVideoId(href);
  if (!id) return null;
  return isYoutubeShort(href)
    ? `https://i.ytimg.com/vi/${id}/oar2.jpg`
    : `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
}

export async function homeownerStoryVideos():Promise<StoryVideo[]> {
  const entriesWithLinks=await entries('testimonial',{size:40,withLink:true});
  const publishedVideos=entriesWithLinks.filter(({published})=>published.link&&safeLink(published.link)&&!featuredStories.some(story=>story.href===published.link));
  const coverImages=await publicImages(publishedVideos.flatMap(({published})=>published.images.slice(0,1)));
  const covers=new Set(coverImages.map(image=>image.id));

  const directYouTubeShortHref = 'https://youtube.com/shorts/mFrjh4D3k-M?si=giR7JoE-OYtxWI4l';
  const directYouTubeShortHref2 = 'https://youtube.com/shorts/rMDk0N7Yj58?si=nJIRIY_xBhorYro6';

  return [
    ...featuredStories.map(story=>{
      const id=story.platform.toLowerCase();
      const path='/videos/homeowner-stories/'+id;
      return {...story,id,poster:path+'.webp',source:path+'.mp4'};
    }),
    {
      id:'youtube-short-2',
      platform:'YouTube' as const,
      title:'FM Builders construction story',
      href:directYouTubeShortHref,
      poster:'/images/youtube-short-2.jpg',
      embed:youtubeStoryEmbed(directYouTubeShortHref)+'&playsinline=1',
      portrait:true,
    },
    {
      id:'youtube-short-3',
      platform:'YouTube' as const,
      title:'FM Builders site update',
      href:directYouTubeShortHref2,
      poster:'/images/youtube-short-3.jpg',
      embed:youtubeStoryEmbed(directYouTubeShortHref2)+'&playsinline=1',
      portrait:true,
    },
    ...publishedVideos.map(({id,published})=>{
      const cover=published.images[0];
      const ytPoster=youtubePoster(published.link);
      const isShort=isYoutubeShort(published.link);
      const embed=youtubeStoryEmbed(published.link);
      return {
        id,
        platform:published.platform,
        title:published.title,
        caption:published.locality,
        poster:cover&&covers.has(cover)?mediaSrc(cover,768):(ytPoster??'/images/construction/site-structure.webp'),
        href:published.link,
        embed:embed&&isShort?embed+'&playsinline=1':embed,
        portrait:isShort,
      };
    }),
  ];
}
