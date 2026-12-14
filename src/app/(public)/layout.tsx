import {Header,Footer} from '@/components/common';
import {PublicMotion} from '@/components/public-motion';
import {SiteIntro} from '@/components/site-intro';
import {WhatsappFloat} from '@/components/whatsapp-float';
import './motion.css';

export const dynamic='force-dynamic';
export default function PublicLayout({children}:{children:React.ReactNode}) {
  return <div className="public-site">
    <SiteIntro/>
    <Header/>
    <main id="main">{children}</main>
    <Footer/>
    <WhatsappFloat/>
    <PublicMotion/>
  </div>;
}
