'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, MessageCircle } from 'lucide-react';
import styles from './contact-whatsapp-wizard.module.css';

export const TAMIL_NADU_DISTRICTS = [
  'Ariyalur',
  'Chengalpattu',
  'Chennai',
  'Coimbatore',
  'Cuddalore',
  'Dharmapuri',
  'Dindigul',
  'Erode',
  'Kallakurichi',
  'Kanchipuram',
  'Kanyakumari',
  'Karur',
  'Krishnagiri',
  'Madurai',
  'Mayiladuthurai',
  'Nagapattinam',
  'Namakkal',
  'Nilgiris',
  'Perambalur',
  'Pudukkottai',
  'Ramanathapuram',
  'Ranipet',
  'Salem',
  'Sivaganga',
  'Tenkasi',
  'Thanjavur',
  'Theni',
  'Thoothukudi',
  'Tiruchirappalli',
  'Tirunelveli',
  'Tirupattur',
  'Tiruppur',
  'Tiruvallur',
  'Tiruvannamalai',
  'Tiruvarur',
  'Vellore',
  'Viluppuram',
  'Virudhunagar',
] as const;

export const DEFAULT_ENQUIRY_TYPES = [
  'Total Contract (Turnkey Home)',
  'Architectural Planning & Design',
  'Labour Contract',
  'Renovation & Repairs',
  'Commercial Construction',
  'Cost Estimate / Consultation',
  'General Enquiry',
] as const;

const WHATSAPP_NUMBER = '919566305001';

export function ContactWhatsappWizard({
  initialEnquiry,
  projectTitle,
  enquiryOptions,
  districts,
  whatsappNumber,
}: {
  initialEnquiry?: string;
  projectTitle?: string;
  enquiryOptions?: string[];
  districts?: string[];
  whatsappNumber?: string;
}) {
  const options = enquiryOptions?.length ? enquiryOptions : [...DEFAULT_ENQUIRY_TYPES];
  const districtList = useMemo(
    () => (districts?.length ? districts : [...TAMIL_NADU_DISTRICTS]),
    [districts],
  );
  const targetWhatsapp = (whatsappNumber || WHATSAPP_NUMBER).replace(/\D/g, '') || WHATSAPP_NUMBER;
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [enquiryType, setEnquiryType] = useState(initialEnquiry || options[0]);
  const [town, setTown] = useState('');
  const [districtQuery, setDistrictQuery] = useState('');
  const [district, setDistrict] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [sqft, setSqft] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const wizardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wizardRef.current;
    if (!el) return;
    let rafId = 0;
    let cancelled = false;
    const cancel = () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
    window.addEventListener('wheel', cancel, { passive: true, once: true });
    window.addEventListener('touchstart', cancel, { passive: true, once: true });
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const isMobile = window.innerWidth <= 880;
      const target = isMobile
        ? ((el.closest('.panel') as HTMLElement | null) ?? el)
        : ((el.closest('.contact-grid') as HTMLElement | null) ?? el);
      const targetY = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 122);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.scrollTo(0, targetY);
        return;
      }
      const startY = window.scrollY;
      const distance = targetY - startY;
      if (Math.abs(distance) < 12) return;
      const duration = 950;
      const start = performance.now();
      const tick = (now: number) => {
        if (cancelled) return;
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 4);
        window.scrollTo(0, startY + distance * eased);
        if (t < 1) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }, 180);
    return () => {
      cancel();
      window.clearTimeout(timer);
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
    };
  }, []);

  const filteredDistricts = useMemo(() => {
    const q = districtQuery.trim().toLowerCase();
    if (!q) return districtList;
    return districtList.filter((d) => d.toLowerCase().includes(q));
  }, [districtQuery, districtList]);

  const progress = ((step + 1) / 4) * 100;

  function goNext() {
    setError('');
    if (step === 1) {
      const chosenDistrict = district || (filteredDistricts.length === 1 ? filteredDistricts[0] : districtQuery.trim());
      if (!chosenDistrict) {
        setError('Please select or type your district in Tamil Nadu.');
        return;
      }
      if (!district) setDistrict(chosenDistrict);
      setDropdownOpen(false);
    }
    if (step === 2) {
      if (name.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 10) {
        setError('Please enter a valid 10-digit phone number.');
        return;
      }
    }
    setDirection('forward');
    setStep((s) => Math.min(3, s + 1));
  }

  function goBack() {
    setError('');
    setDirection('back');
    setStep((s) => Math.max(0, s - 1));
  }

  function handleSendWhatsapp() {
    setError('');
    const chosenDistrict = district || districtQuery.trim() || 'Tamil Nadu';
    const locationLine = town.trim() ? `${town.trim()}, ${chosenDistrict}, Tamil Nadu` : `${chosenDistrict}, Tamil Nadu`;
    const lines = [
      'Hello FM Builders,',
      'I would like to enquire about a project:',
      '',
      `Enquiry Type: ${enquiryType}`,
      `Location: ${locationLine}`,
      `Name: ${name.trim()}`,
      `Phone: +91 ${phone.trim()}`,
      ...(sqft.trim() ? [`Built-up Area: ${sqft.trim()} sq.ft`] : []),
      ...(projectTitle ? [`Reference Project: ${projectTitle}`] : []),
    ];
    const url = `https://wa.me/${targetWhatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setSubmitted(true);
  }

  function handleReset() {
    setError('');
    setDirection('back');
    setStep(0);
    setSubmitted(false);
  }

  const slideClass = direction === 'forward' ? styles.slideForward : styles.slideBack;

  if (submitted) {
    return (
      <div className={styles.wizard} ref={wizardRef}>
        <div className={`${styles.thankYouBox} ${styles.slideForward}`} role="status" aria-live="polite">
          <span className={styles.thankYouBadge} aria-hidden="true">
            <Check size={24} />
          </span>
          <h3 className={styles.thankYouTitle}>Thank you for your enquiry!</h3>
          <p className={styles.thankYouText}>
            Your consultation details have been prepared for WhatsApp. Our engineering team will get back to you shortly.
          </p>
          <div className={styles.summaryBox}>
            <div><strong>Consultation:</strong> {enquiryType}</div>
            <div>
              <strong>Location:</strong>{' '}
              {town.trim() ? `${town.trim()}, ${district || districtQuery.trim()}` : district || districtQuery.trim()}, Tamil Nadu
            </div>
            <div><strong>Name:</strong> {name.trim()}</div>
            <div><strong>Phone:</strong> +91 {phone.trim()}</div>
            {sqft.trim() && <div><strong>Area:</strong> {sqft.trim()} sq.ft</div>}
          </div>
          <div className={styles.navRow}>
            <button type="button" className={styles.backBtn} onClick={handleReset}>
              Send another enquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wizard} ref={wizardRef}>
      <div className={styles.progressWrap}>
        <div className={styles.progressMeta}>
          <span className={styles.stepLabel}>Quick WhatsApp Enquiry</span>
          <span>Step {step + 1} of 4</span>
        </div>
        <div className={styles.progressTrack} aria-hidden="true">
          <div className={styles.progressFill} style={{ width: `${progress}%` }} />
        </div>
        <div className={styles.dots} aria-hidden="true">
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`${styles.dot} ${idx === step ? styles.dotActive : idx < step ? styles.dotDone : ''}`}
            />
          ))}
        </div>
      </div>

      <div key={step} className={`${styles.stage} ${slideClass}`}>
        {step === 0 && (
          <div className={styles.questionBlock}>
            <h3 className={styles.questionTitle}>1. What is your consultation about?</h3>
            <p className={styles.questionHint}>Choose the service or consultation type you need help with.</p>
            <div className={styles.inputWrap}>
              <select
                className={`${styles.textInput} ${styles.selectInput}`}
                value={enquiryType}
                onChange={(e) => setEnquiryType(e.target.value)}
                aria-label="Consultation type"
              >
                {initialEnquiry && !options.includes(initialEnquiry) && (
                  <option value={initialEnquiry}>{initialEnquiry}</option>
                )}
                {options.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <ChevronDown size={18} className={styles.dropdownIcon} aria-hidden="true" />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className={styles.questionBlock}>
            <h3 className={styles.questionTitle}>2. Select your district &amp; town</h3>
            <p className={styles.questionHint}>Choose from Tamil Nadu districts or start typing to filter.</p>

            <div className={styles.dropdownBox}>
              <div className={styles.dropdownTrigger}>
                <input
                  type="text"
                  className={styles.textInput}
                  placeholder="Type or select Tamil Nadu district (e.g. Thanjavur)"
                  value={districtQuery}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setDistrictQuery(e.target.value);
                    setDistrict('');
                    setDropdownOpen(true);
                    setError('');
                  }}
                  aria-label="Tamil Nadu district"
                />
                <ChevronDown
                  size={18}
                  className={`${styles.dropdownIcon} ${dropdownOpen ? styles.dropdownIconOpen : ''}`}
                  aria-hidden="true"
                />
              </div>

              {dropdownOpen && (
                <div className={styles.suggestions} role="listbox" aria-label="Tamil Nadu districts">
                  {filteredDistricts.length > 0 ? (
                    filteredDistricts.map((item) => (
                      <button
                        key={item}
                        type="button"
                        role="option"
                        aria-selected={district === item}
                        className={`${styles.suggestionItem} ${district === item ? styles.suggestionItemSelected : ''}`}
                        onClick={() => {
                          setDistrict(item);
                          setDistrictQuery(item);
                          setDropdownOpen(false);
                          setError('');
                        }}
                      >
                        <span>{item}</span>
                        {district === item && <Check size={15} aria-hidden="true" />}
                      </button>
                    ))
                  ) : (
                    <div className={styles.suggestionItem}>No matching district found</div>
                  )}
                </div>
              )}
            </div>

            <div className={styles.inputWrap}>
              <input
                type="text"
                className={styles.textInput}
                placeholder="Town / Village / Locality (optional, e.g. Kumbakonam)"
                value={town}
                onChange={(e) => setTown(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); goNext(); } }}
              />
            </div>
            {error && <p className={styles.errorMsg}>{error}</p>}
          </div>
        )}

        {step === 2 && (
          <div className={styles.questionBlock}>
            <h3 className={styles.questionTitle}>3. Your contact details</h3>
            <p className={styles.questionHint}>Enter your name and mobile number.</p>

            <div className={styles.inputWrap}>
              <input
                type="text"
                className={styles.textInput}
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(''); }}
                aria-label="Full name"
                autoFocus
              />
            </div>

            <div className={styles.phoneRow}>
              <span className={styles.countryCode}>+91</span>
              <input
                type="tel"
                inputMode="numeric"
                className={styles.textInput}
                placeholder="Mobile number (e.g. 98765 43210)"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); goNext(); } }}
                aria-label="Mobile number"
              />
            </div>
            {error && <p className={styles.errorMsg}>{error}</p>}
          </div>
        )}

        {step === 3 && (
          <div className={styles.questionBlock}>
            <h3 className={styles.questionTitle}>4. Approximate built-up area (optional)</h3>
            <p className={styles.questionHint}>Share your estimated square feet if known, or send directly.</p>

            <div className={styles.inputWrap}>
              <input
                type="text"
                inputMode="numeric"
                className={styles.textInput}
                placeholder="Approximate area in sq.ft (optional, e.g. 1200)"
                value={sqft}
                onChange={(e) => setSqft(e.target.value)}
                aria-label="Approximate area in square feet (optional)"
                autoFocus
              />
            </div>

            <div className={styles.summaryBox}>
              <div><strong>Consultation:</strong> {enquiryType}</div>
              <div>
                <strong>Location:</strong>{' '}
                {town.trim() ? `${town.trim()}, ${district || districtQuery.trim()}` : district || districtQuery.trim()}, Tamil Nadu
              </div>
              <div><strong>Name:</strong> {name.trim()}</div>
              <div><strong>Phone:</strong> +91 {phone.trim()}</div>
              {sqft.trim() && <div><strong>Area:</strong> {sqft.trim()} sq.ft</div>}
            </div>
          </div>
        )}

        <div className={styles.navRow}>
          {step > 0 && (
            <button type="button" className={styles.backBtn} onClick={goBack}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back</span>
            </button>
          )}
          {step < 3 ? (
            <button type="button" className={styles.nextBtn} onClick={goNext}>
              <span>Next</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className={styles.whatsappBtn} onClick={handleSendWhatsapp}>
              <MessageCircle size={18} aria-hidden="true" />
              <span>Send message on WhatsApp</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
