import Image from 'next/image';
import { Handshake, Settings, Truck } from 'lucide-react';
import styles from './home-handover.module.css';

const moments = [
  { image: 'framed-gift', alt: 'A family and an FM Builders representative holding a framed gift at home' },
  { image: 'pink-wrapped-gift', alt: 'A group holding a pink wrapped gift at a home handover' },
];

const details = [
  { title: 'Get to know your home', description: 'Find the main water shutoff, electrical panel, and other controls you’ll want to know before moving in.', Icon: Settings },
  { title: 'Plan your move-in', description: 'Use your final visit to check access for furniture deliveries and decide what needs to be ready for your first day.', Icon: Truck },
  { title: 'Support after you move in', description: 'We explain the agreed maintenance scope at handover, so you know what support is available after completion.', Icon: Handshake },
];

export function HomeHandover() {
  return <section className={`section ${styles.section}`} aria-labelledby="home-handover-title">
    <div className="wrap">
      <h2 id="home-handover-title">Celebrating <em>your new home.</em></h2>
      <p className={styles.intro}>Handover is a chance to walk through your finished home together and celebrate the start of life in it.</p>
      <div className={styles.gallery}>
        {moments.map(({image,alt})=><div key={image} className={styles.photo}>
          <Image src={'/images/home-handover/'+image+'.webp'} alt={alt} fill
            sizes="(max-width: 600px) 92vw, (max-width: 1440px) 46vw, 710px"/>
        </div>)}
      </div>
      <ul className={styles.details}>
        {details.map(({title,description,Icon})=><li key={title}>
          <span className={styles.icon} aria-hidden="true"><Icon size={23} strokeWidth={1.7}/></span>
          <h3>{title}</h3>
          <p>{description}</p>
        </li>)}
      </ul>
    </div>
  </section>;
}
