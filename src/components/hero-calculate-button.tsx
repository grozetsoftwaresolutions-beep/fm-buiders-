'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Calculator } from 'lucide-react';

export function HeroCalculateButton() {
  const [clicked, setClicked] = useState(false);

  return (
    <Link
      className={clicked ? 'button' : 'button header-estimate-shake'}
      href="/cost-calculator"
      onClick={() => setClicked(true)}
    >
      <Calculator size={18} /> Calculate construction cost
    </Link>
  );
}
