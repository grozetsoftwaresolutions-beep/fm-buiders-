import type {Metadata} from 'next';
import {brochureSymbol} from '@/lib/paths';
import {publicOrigin} from '@/lib/http';
import '@fontsource-variable/manrope';
import './style.css';
import './(public)/estimate.css';

export const metadata:Metadata={
  metadataBase:new URL(publicOrigin()),
  title:{default:'FM Builders | Construction & Civil Engineering in Kumbakonam',template:'%s | FM Builders'},
  icons:{
    icon:[
      {url:'/favicon.ico',sizes:'48x48'},
      {url:'/icon-48.png',sizes:'48x48',type:'image/png'},
      {url:'/icon-192.png',sizes:'192x192',type:'image/png'},
      {url:brochureSymbol,type:'image/svg+xml'},
    ],
    shortcut:'/favicon.ico',
    apple:[{url:'/apple-touch-icon.png',sizes:'180x180',type:'image/png'}],
  },
  description:'FM Builders — Trusted civil engineering, architectural planning, and residential & commercial construction in Kumbakonam and the Delta District.',
  keywords:[
    'FM Builders',
    'fmbuilders',
    'Kumbakonam construction',
    'construction in Kumbakonam',
    'building contractors in Kumbakonam',
    'civil engineers Kumbakonam',
    'house construction Kumbakonam',
    'Delta District construction',
  ],
  openGraph:{
    siteName:'FM Builders',
    locale:'en_IN',
    type:'website',
    url:publicOrigin(),
  },
};

export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en-IN"><body><a className="skip" href="#main">Skip to content</a>{children}</body></html>;
}
