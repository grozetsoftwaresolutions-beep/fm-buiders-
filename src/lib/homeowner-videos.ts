export function youtubeStoryEmbed(href:string) {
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
