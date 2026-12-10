'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, MessageCircle } from 'lucide-react';
import styles from './contact-whatsapp-wizard.module.css';

const TAMIL_NADU_DISTRICTS = [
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

const ENQUIRY_TYPES = [
  'Total Contract (Turnkey Home)',
  'Architectural Planning & Design',
  'Labour Contract',
  'Renovation & Repairs',
  'Commercial Construction',
  'Cost Estimate / Consultation',
] as const;

const WHATSAPP_NUMBER = '919791466531';

export function ContactWhatsappWizard({
  initialEnquiry,
  projectTitle,
}: {
  initialEnquiry?: string;
  projectTitle?: string;
}) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [town, setTown] = useState('');
  const [districtQuery, setDistrictQuery] = useState('');
  const [district, setDistrict] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [enquiryType, setEnquiryType] = useState(initialEnquiry || ENQUIRY_TYPES[0]);
  const [sqft, setSqft] = useState('');
  const [error, setError] = useState('');

  const filteredDistricts = useMemo(() => {
    const q = districtQuery.trim().toLowerCase();
    if (!q) return [...TAMIL_NADU_DISTRICTS];
    return TAMIL_NADU_DISTRICTS.filter((d) => d.toLowerCase().includes(q));
  }, [districtQuery]);

  const progress = ((step + 1) / 4) * 100;

  function goNext() {
    setError('');
    if (step === 0 && name.trim().length < 2) {
      setError('Please enter your name to continue.');
      return;
    }
    if (step === 1) {
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 10) {
        setError('Please enter a valid 10-digit phone number.');
        return;
      }
    }
    if (step === 2) {
      const chosenDistrict = district || (filteredDistricts.length === 1 ? filteredDistricts[0] : districtQuery.trim());
      if (!chosenDistrict) {
        setError('Please select or type your district in Tamil Nadu.');
        return;
      }
      if (!district) setDistrict(chosenDistrict);
      setDropdownOpen(false);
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
    const chosenDistrict = district || districtQuery.trim() || 'Tamil Nadu';
    const locationLine = town.trim() ? `${town.trim()}, ${chosenDistrict}, Tamil Nadu` : `${chosenDistrict}, Tamil Nadu`;
    const lines = [
      'Hello FM Builders,',
      'I would like to enquire about a project:',
      '',
      `Name: ${name.trim()}`,
      `Phone: +91 ${phone.trim()}`,
      `Location: ${locationLine}`,
      `Enquiry Type: ${enquiryType}`,
      ...(sqft.trim() ? [`Built-up Area: ${sqft.trim()} sq.ft`] : []),
      ...(projectTitle ? [`Reference Project: ${projectTitle}`] : []),
    ];
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  const slideClass = direction === 'forward' ? styles.slideForward : styles.slideBack;

  return (
    <div className={styles.wizard}>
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
            <h3 className={styles.questionTitle}>1. What is your name?</h3>
            <p className={styles.questionHint}>Let us know who we will be speaking with.</p>
            <div className={styles.inputWrap}>
              <input
                type="text"
                className={styles.textInput}
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); goNext(); } }}
                autoFocus
              />
            </div>
            {error && <p className={styles.errorMsg}>{error}</p>}
          </div>
        )}

        {step === 1 && (
          <div className={styles.questionBlock}>
            <h3 className={styles.questionTitle}>2. What is your phone number?</h3>
            <p className={styles.questionHint}>Share your mobile or WhatsApp number for quick follow-up.</p>
            <div className={styles.phoneRow}>
              <span className={styles.countryCode}>+91</span>
              <input
                type="tel"
                inputMode="numeric"
                className={styles.textInput}
                placeholder="98765 43210"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); goNext(); } }}
                autoFocus
              />
            </div>
            {error && <p className={styles.errorMsg}>{error}</p>}
          </div>
        )}

        {step === 2 && (
          <div className={styles.questionBlock}>
            <h3 className={styles.questionTitle}>3. Select your district &amp; town</h3>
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

        {step === 3 && (
          <div className={styles.questionBlock}>
            <h3 className={styles.questionTitle}>4. Choose your enquiry type</h3>
            <p className={styles.questionHint}>Select what you need help with, then send directly on WhatsApp.</p>

            <div className={styles.enquiryGrid}>
              {ENQUIRY_TYPES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`${styles.enquiryOption} ${enquiryType === item ? styles.enquiryOptionActive : ''}`}
                  onClick={() => setEnquiryType(item)}
                >
                  <span>{item}</span>
                  {enquiryType === item && <Check size={16} aria-hidden="true" />}
                </button>
              ))}
            </div>

            <div className={styles.inputWrap}>
              <input
                type="text"
                inputMode="numeric"
                className={styles.textInput}
                placeholder="Approximate area in sq.ft (optional, e.g. 1200)"
                value={sqft}
                onChange={(e) => setSqft(e.target.value)}
                aria-label="Approximate area in square feet (optional)"
              />
            </div>

            <div className={styles.summaryBox}>
              <div><strong>Name:</strong> {name.trim()}</div>
              <div><strong>Phone:</strong> +91 {phone.trim()}</div>
              <div>
                <strong>Location:</strong>{' '}
                {town.trim() ? `${town.trim()}, ${district || districtQuery.trim()}` : district || districtQuery.trim()}, Tamil Nadu
              </div>
              <div><strong>Enquiry:</strong> {enquiryType}</div>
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
