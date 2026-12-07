import {Header,Footer} from '@/components/common';
import {PublicMotion} from '@/components/public-motion';
import './motion.css';

export const dynamic='force-dynamic';
export default function PublicLayout({children}:{children:React.ReactNode}) {
  return <div className="public-site">
    <Header/>
    <main id="main">{children}</main>
    <Footer/>
    <PublicMotion/>
  </div>;
}
