import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { UserAccount } from '../types';
import { User, Phone, MapPin, Building, ShieldCheck, Star, Mail, FileText, X, Edit3, Camera, Check, Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import RatingSummary from './RatingSummary';
import { getContactNumbers, normalizeAdditionalContactNumbers } from '../lib/contactDetails';
import { isValidMobileNumber, normalizeMobileNumber } from '../lib/phoneNumber';
import { getBusinessCapability } from '../lib/businessCapabilities';
import { defaultProfileAvatar } from '../lib/profileAvatar';

function RegistrationDetail({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 rounded-xl border border-slate-200/60 bg-slate-50 p-3 dark:border-slate-700/60 dark:bg-slate-800/40">
    <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt>
    <dd className="mt-1 break-words text-xs font-semibold text-slate-800 dark:text-slate-200">{value}</dd>
  </div>;
}

interface UserProfileModalProps {
  user: UserAccount;
  isOpen: boolean;
  onClose: () => void;
  onUpdateUser?: (originalName: string, updated: UserAccount, before?: UserAccount) => void;
}


export default function UserProfileModal({
  user,
  isOpen,
  onClose,
  onUpdateUser,
}: UserProfileModalProps) {
  const { lang } = useApp();
  const [isEditing, setIsEditing] = useState(false);
  const [pendingSave, setPendingSave] = useState<UserAccount | null>(null);
  const formBaseline = useRef(user);
  // Form states
  const [name, setName] = useState(user.name || '');
  const [contactNumber, setContactNumber] = useState(user.contactNumber || '');
  const [additionalContactNumbers, setAdditionalContactNumbers] = useState<string[]>(user.additionalContactNumbers || []);
  const [address, setAddress] = useState(user.address || '');
  const [businessName, setBusinessName] = useState(user.businessName || user.legalCompanyName || '');
  const [contactPersonName, setContactPersonName] = useState(user.contactPersonName || '');
  const [operatingAddress, setOperatingAddress] = useState(user.operatingAddress || '');
  const [serviceCoverageArea, setServiceCoverageArea] = useState(user.serviceCoverageArea || '');
  const [rsbsaNumber, setRsbsaNumber] = useState(user.rsbsaNumber || '');
  const [palaySenseId, setPalaySenseId] = useState(user.palaySenseId || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || user.documents?.avatarData || '');
  const [avatarFailed, setAvatarFailed] = useState(false);
  useEffect(() => setAvatarFailed(false), [avatarUrl]);
  const [bio, setBio] = useState(user.bio || '');
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(user.emailNotificationsEnabled === true);
  const [phoneError, setPhoneError] = useState('');


  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (!isValidMobileNumber(contactNumber) || additionalContactNumbers.some(number => number.trim() && !isValidMobileNumber(number))) {
      setPhoneError(lang === 'en' ? 'Enter valid Philippine mobile numbers (09 or +63). Dummy numbers are not allowed.' : 'Maglagay ng wastong Philippine mobile number (09 o +63). Bawal ang pekeng numero.');
      return;
    }
    setPhoneError('');

    const updatedUser: UserAccount = {
      ...user,
      name: name.trim(),
      fullName: user.role === 'farmer' ? name.trim() : user.fullName,
      contactNumber: normalizeMobileNumber(contactNumber),
      additionalContactNumbers: normalizeAdditionalContactNumbers(normalizeMobileNumber(contactNumber), additionalContactNumbers.map(normalizeMobileNumber)).slice(0, 1),
      address: address.trim(),
      businessName: businessName.trim(),
      legalCompanyName: user.role === 'agricultural_business' ? businessName.trim() : user.legalCompanyName,
      contactPersonName: user.role === 'agricultural_business' ? contactPersonName.trim() : user.contactPersonName,
      operatingAddress: user.role === 'agricultural_business' ? operatingAddress.trim() : user.operatingAddress,
      serviceCoverageArea: user.role === 'agricultural_business' ? serviceCoverageArea.trim() : user.serviceCoverageArea,
      rsbsaNumber: rsbsaNumber.trim(),
      palaySenseId: user.role === 'farmer' ? palaySenseId.trim().toUpperCase() : undefined,
      avatarUrl: avatarUrl,
      bio: bio.trim(),
      emailNotificationsEnabled,
      emailNotificationConsentAsked: true,
      emailNotificationConsentAt: new Date().toISOString(),
    };

    setPendingSave(updatedUser);
  };

  const confirmSave = () => {
    if (!pendingSave) return;
    onUpdateUser?.(user.name, pendingSave, formBaseline.current);
    formBaseline.current = pendingSave;
    setPendingSave(null);
    setIsEditing(false);
  };


  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const getRoleTitle = (role: string) => {
    switch (role) {
      case 'farmer': return lang === 'en' ? 'Verified Farmer' : 'Verified Magsasaka';
      case 'buyer': return lang === 'en' ? 'Grains Buyer / Trader' : 'Mamimili ng Palay at Bigas';
      case 'agricultural_business': return lang === 'en' ? 'Agricultural Business' : 'Negosyong Pang-agrikultura';
      case 'logistics': return lang === 'en' ? 'Logistics & Processing Provider' : 'Provider ng Logistics at Processing';
      case 'truck': return lang === 'en' ? 'Logistics / Trucker' : 'Tagapaghatid ng Palay';
      case 'storage': return lang === 'en' ? 'Storage Operator' : 'Tagapamahala ng Imbakan';
      case 'dryer': return lang === 'en' ? 'Dryer Facility Operator' : 'Patuyuan ng Palay';
      case 'miller': return lang === 'en' ? 'Rice Mill Operator' : 'Gilingan ng Bigas';
      case 'admin': return lang === 'en' ? 'System Administrator' : 'Kawing Admin';
      default: return role;
    }
  };

  const registeredServices = (['transport', 'storage', 'drying', 'milling'] as const)
    .map(type => ({ type, profile: getBusinessCapability(user, type) }))
    .filter(item => item.profile?.enabled);

  const saveSummary = pendingSave ? ([
    { label: lang === 'en' ? 'Name' : 'Pangalan', value: pendingSave.name, before: user.name },
    { label: lang === 'en' ? 'Contact phone' : 'Numero ng telepono', value: pendingSave.contactNumber, before: user.contactNumber || '' },
    { label: lang === 'en' ? 'Additional contact' : 'Karagdagang contact', value: (pendingSave.additionalContactNumbers || []).join(', '), before: (user.additionalContactNumbers || []).join(', ') },
    { label: lang === 'en' ? 'Address' : 'Tirahan', value: pendingSave.address, before: user.address || '' },
    { label: lang === 'en' ? 'Business name' : 'Pangalan ng negosyo', value: pendingSave.businessName || '', before: user.businessName || user.legalCompanyName || '' },
    { label: lang === 'en' ? 'Contact person' : 'Taong kokontakin', value: pendingSave.contactPersonName || '', before: user.contactPersonName || '' },
    { label: lang === 'en' ? 'Operating address' : 'Address ng operasyon', value: pendingSave.operatingAddress || '', before: user.operatingAddress || '' },
    { label: lang === 'en' ? 'Service coverage area' : 'Lugar na sakop ng serbisyo', value: pendingSave.serviceCoverageArea || '', before: user.serviceCoverageArea || '' },
    { label: 'RSBSA', value: pendingSave.rsbsaNumber || '', before: user.rsbsaNumber || '' },
    { label: 'PalaySense ID', value: pendingSave.palaySenseId || '', before: user.palaySenseId || '' },
    { label: lang === 'en' ? 'Profile photo' : 'Larawan sa profile', value: pendingSave.avatarUrl ? (lang === 'en' ? 'Updated' : 'Na-update') : '', before: user.avatarUrl ? (lang === 'en' ? 'Set' : 'May larawan') : '' },
    { label: lang === 'en' ? 'Short bio / remarks' : 'Karagdagang impormasyon', value: pendingSave.bio || '', before: user.bio || '' },
    { label: lang === 'en' ? 'Email updates' : 'Mga update sa email', value: pendingSave.emailNotificationsEnabled ? (lang === 'en' ? 'Enabled' : 'Naka-enable') : (lang === 'en' ? 'Disabled' : 'Naka-disable'), before: user.emailNotificationsEnabled ? (lang === 'en' ? 'Enabled' : 'Naka-enable') : (lang === 'en' ? 'Disabled' : 'Naka-disable') },
  ] as Array<{ label: string; value: string; before: string }>).filter((item) => item.value !== item.before) : [];

  return createPortal(
    <div className="fixed inset-0 z-[2000] overflow-y-auto bg-black/60 p-2 backdrop-blur-xs md:flex md:items-center md:justify-center md:p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        className="workspace-dialog mx-auto flex max-h-[calc(100dvh-1rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white text-left shadow-2xl dark:border-slate-800 dark:bg-slate-900 md:max-h-[calc(100dvh-2rem)]"
      >
        {/* Modal Header */}
        <div className="relative flex shrink-0 items-center justify-between bg-gradient-to-r from-emerald-600 to-teal-700 px-4 py-4 text-white md:px-6 md:py-5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-xs">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg font-display">
                {lang === 'en' ? 'User Profile' : 'Aking Profile at Impormasyon'}
              </h3>
              <p className="text-xs text-emerald-100 font-medium">
                {lang === 'en' ? 'View and update your personal information' : 'Tingnan at baguhin ang iyong personal na impormasyon'}
              </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-4 md:p-6">
          {/* User Header Badge & Avatar */}
          <div className="flex flex-wrap items-center gap-4 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
            <div className="relative shrink-0">
              {(avatarUrl || defaultProfileAvatar(user.role)) && !avatarFailed ? <img
                src={avatarUrl || defaultProfileAvatar(user.role)}
                alt={user.name}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500 shadow-sm"
                onError={() => setAvatarFailed(true)}
              /> : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <User className="h-8 w-8" aria-hidden="true" />
                </div>
              )}
              <span className="absolute -bottom-1 -right-1 p-1 bg-emerald-600 text-white rounded-full border-2 border-white dark:border-slate-900 text-[10px]">
                <ShieldCheck className="w-3 h-3" />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h4 className="font-extrabold text-base text-slate-900 dark:text-white truncate font-display">
                  {name || user.name}
                </h4>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 uppercase tracking-wider shrink-0">
                  {user.isApproved !== false ? (lang === 'en' ? 'Verified' : 'Inaprubahan') : 'Pending Approval'}
                </span>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                {getRoleTitle(user.role)}
              </p>

              <div className="flex items-center gap-3 mt-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <RatingSummary email={user.email} />
                  </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-500 font-mono text-[11px]">
                  {user.email || (lang === 'en' ? 'No email on file' : 'Walang email sa talaan')}
                </span>
              </div>
            </div>
            {user.role === 'farmer' && (
              <div className="w-full min-w-0 rounded-xl border border-emerald-200 bg-white/80 px-4 py-3 text-left dark:border-emerald-900/60 dark:bg-slate-900/60 sm:ml-auto sm:w-auto sm:min-w-40 sm:max-w-52 sm:shrink-0 sm:text-right">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">PalaySense ID</span>
                <span className="mt-0.5 block truncate font-mono text-base font-extrabold text-emerald-700 dark:text-emerald-300">{user.palaySenseId || (lang === 'en' ? 'Not registered' : 'Hindi nakarehistro')}</span>
              </div>
            )}
          </div>

          {!isEditing ? (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/60 dark:border-slate-700/60 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <Phone className="w-3 h-3 text-emerald-600" />
                    {lang === 'en' ? 'Phone Number' : 'Numero ng Telepono'}
                  </span>
                  <div className="space-y-1 font-mono text-sm font-bold text-slate-800 dark:text-slate-200">
                    {getContactNumbers({ contactNumber, additionalContactNumbers }).map(number => <span key={number} className="block">{number}</span>)}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/60 dark:border-slate-700/60 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-emerald-600" />
                    {lang === 'en' ? 'Barangay & Address' : 'Barangay at Lokasyon'}
                  </span>
                  <strong className="text-xs font-bold text-slate-800 dark:text-slate-200 block truncate">
                    {address}
                  </strong>
                </div>
              </div>

              {(user.role === 'farmer' || user.role === 'agricultural_business') && <section className="space-y-3 rounded-2xl border border-emerald-200 p-4 dark:border-emerald-900/60">
                <h4 className="flex items-center gap-2 text-sm font-extrabold text-emerald-800 dark:text-emerald-300"><FileText className="h-4 w-4" />{lang === 'en' ? 'Registration Requirements' : 'Mga Detalye ng Rehistrasyon'}</h4>
                <dl className="grid gap-3 sm:grid-cols-2">
                  {user.role === 'farmer' ? <>
                    <RegistrationDetail label={lang === 'en' ? 'Full name' : 'Buong pangalan'} value={user.fullName || (lang === 'en' ? 'Not provided' : 'Walang inilagay')} />
                    <RegistrationDetail label="RSBSA Number" value={rsbsaNumber || (lang === 'en' ? 'Not provided' : 'Walang inilagay')} />
                    <RegistrationDetail label="PalaySense ID" value={palaySenseId || (lang === 'en' ? 'Not provided' : 'Walang inilagay')} />
                  </> : <>
                    <RegistrationDetail label={lang === 'en' ? 'Contact person' : 'Taong kokontakin'} value={user.contactPersonName || (lang === 'en' ? 'Not provided' : 'Walang inilagay')} />
                    <RegistrationDetail label={lang === 'en' ? 'Legal company name' : 'Rehistradong pangalan ng kumpanya'} value={user.legalCompanyName || businessName || (lang === 'en' ? 'Not provided' : 'Walang inilagay')} />
                    <RegistrationDetail label={lang === 'en' ? 'Operating address' : 'Address ng operasyon'} value={user.operatingAddress || (lang === 'en' ? 'Not provided' : 'Walang inilagay')} />
                    <RegistrationDetail label={lang === 'en' ? 'Service coverage area' : 'Lugar na sakop ng serbisyo'} value={user.serviceCoverageArea || (lang === 'en' ? 'Not provided' : 'Walang inilagay')} />
                  </>}
                </dl>
                {registeredServices.map(({ type, profile }) => <div key={type} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <h5 className="mb-2 text-xs font-extrabold uppercase text-emerald-700 dark:text-emerald-300">{type === 'transport' ? 'Trucking' : type === 'storage' ? 'Storage' : type === 'drying' ? 'Drying' : 'Milling'}</h5>
                  <dl className="grid gap-2 sm:grid-cols-2">
                    {type === 'transport' && <><RegistrationDetail label={lang === 'en' ? 'Truck type' : 'Uri ng trak'} value={profile?.vehicleType || '—'} /><RegistrationDetail label={lang === 'en' ? 'Plate number' : 'Numero ng plaka'} value={profile?.plateNumber || '—'} /><RegistrationDetail label={lang === 'en' ? 'Carrying capacity' : 'Kapasidad'} value={profile?.carryingCapacity || profile?.capacity || '—'} /></>}
                    {type === 'storage' && <><RegistrationDetail label={lang === 'en' ? 'Storage type' : 'Uri ng imbakan'} value={profile?.storageType || '—'} /><RegistrationDetail label={lang === 'en' ? 'Storage capacity' : 'Kapasidad'} value={profile?.storageCapacity || profile?.capacity || '—'} /><RegistrationDetail label={lang === 'en' ? 'Facility location' : 'Lokasyon ng pasilidad'} value={profile?.facilityLocation || '—'} /></>}
                    {type === 'drying' && <><RegistrationDetail label={lang === 'en' ? 'Dryer type' : 'Uri ng patuyuan'} value={profile?.dryerType || '—'} /><RegistrationDetail label={lang === 'en' ? 'Batch capacity' : 'Kapasidad ng batch'} value={profile?.batchCapacity || profile?.capacity || '—'} /><RegistrationDetail label={lang === 'en' ? 'Facility location' : 'Lokasyon ng pasilidad'} value={profile?.facilityLocation || '—'} /></>}
                    {type === 'milling' && <><RegistrationDetail label={lang === 'en' ? 'Mill type' : 'Uri ng gilingan'} value={profile?.millType || '—'} /><RegistrationDetail label={lang === 'en' ? 'Milling capacity' : 'Kapasidad'} value={profile?.millingCapacity || profile?.capacity || '—'} /><RegistrationDetail label={lang === 'en' ? 'Facility location' : 'Lokasyon ng pasilidad'} value={profile?.facilityLocation || '—'} /></>}
                  </dl>
                </div>)}
              </section>}

              {(user.role === 'buyer' || user.role === 'logistics' || user.role === 'truck' || user.role === 'storage' || user.role === 'dryer' || user.role === 'miller') && businessName && <RegistrationDetail label={lang === 'en' ? 'Registered business name' : 'Pangalan ng kumpanya'} value={businessName} />}

              {bio && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    {lang === 'en' ? 'Bio / Notes' : 'Mensahe / Karagdagang Impormasyon'}
                  </span>
                  <p className="text-slate-700 dark:text-slate-300 text-xs">{bio}</p>
                </div>
              )}

              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-emerald-600" />
                    {lang === 'en' ? 'Email Notifications' : 'Mga Abiso sa Email'}
                  </span>
                  <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-300 break-all">{user.email}</p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase ${emailNotificationsEnabled ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                  {emailNotificationsEnabled ? (lang === 'en' ? 'Enabled' : 'Naka-enable') : (lang === 'en' ? 'Disabled' : 'Naka-disable')}
                </span>
              </div>

              {(user.role === 'farmer' || user.role === 'agricultural_business') && <section className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                <h4 className="flex items-center gap-2 text-sm font-extrabold text-slate-800 dark:text-slate-200"><ShieldCheck className="h-4 w-4 text-emerald-600" />{lang === 'en' ? 'Registration Documents' : 'Mga Dokumento sa Rehistrasyon'}</h4>
                {user.registrationSource === 'kiosk' && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">{lang === 'en' ? 'Kiosk registration: documents are checked in person by staff.' : 'Rehistrasyon sa kiosk: pisikal na sinusuri ng kawani ang mga dokumento.'}</p>}
                <dl className="grid gap-3 sm:grid-cols-2">
                  <RegistrationDetail label={user.role === 'farmer' ? 'RSBSA Registration ID' : 'Company Registration ID'} value={user.documents?.govId || (user.registrationSource === 'kiosk' ? (lang === 'en' ? 'Physical verification required' : 'Kailangang suriin nang personal') : (lang === 'en' ? 'No file stored' : 'Walang nakaimbak na file'))} />
                  {user.documents?.avatar && <RegistrationDetail label={lang === 'en' ? 'Profile photo' : 'Larawan sa profile'} value={user.documents.avatar} />}
                  {registeredServices.some(({ type }) => type === 'transport') && <RegistrationDetail label="Truck OR/CR" value={user.documents?.transportOrCr || (user.registrationSource === 'kiosk' ? (lang === 'en' ? 'Physical verification required' : 'Kailangang suriin nang personal') : (lang === 'en' ? 'No file stored' : 'Walang nakaimbak na file'))} />}
                  {registeredServices.some(({ type }) => type === 'storage') && <RegistrationDetail label={lang === 'en' ? 'Storage proof' : 'Patunay ng imbakan'} value={user.documents?.storageProof || (user.registrationSource === 'kiosk' ? (lang === 'en' ? 'Physical verification required' : 'Kailangang suriin nang personal') : (lang === 'en' ? 'No file stored' : 'Walang nakaimbak na file'))} />}
                  {registeredServices.some(({ type }) => type === 'drying') && <RegistrationDetail label={lang === 'en' ? 'Drying proof' : 'Patunay ng patuyuan'} value={user.documents?.dryingProof || (user.registrationSource === 'kiosk' ? (lang === 'en' ? 'Physical verification required' : 'Kailangang suriin nang personal') : (lang === 'en' ? 'No file stored' : 'Walang nakaimbak na file'))} />}
                  {registeredServices.some(({ type }) => type === 'milling') && <RegistrationDetail label={lang === 'en' ? 'Milling proof' : 'Patunay ng gilingan'} value={user.documents?.millingProof || (user.registrationSource === 'kiosk' ? (lang === 'en' ? 'Physical verification required' : 'Kailangang suriin nang personal') : (lang === 'en' ? 'No file stored' : 'Walang nakaimbak na file'))} />}
                </dl>
              </section>}

              {/* Edit Profile Trigger Button */}
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Edit3 className="w-4 h-4" />
                <span>{lang === 'en' ? 'Edit Profile Details' : 'I-edit ang Aking Impormasyon'}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6 text-sm">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 block uppercase text-xs">
                  {lang === 'en' ? 'Full Name' : 'Buong Pangalan'}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold text-sm"
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 p-4">
                <div>
                  <label htmlFor="profile-email-notifications" className="font-bold text-slate-700 dark:text-slate-300 block uppercase text-xs">
                    {lang === 'en' ? 'Email Notifications' : 'Mga Abiso sa Email'}
                  </label>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'en' ? 'Receive important KAWING activity updates.' : 'Tumanggap ng mahahalagang update mula sa KAWING.'}
                  </p>
                </div>
                <button
                  id="profile-email-notifications"
                  type="button"
                  role="switch"
                  aria-checked={emailNotificationsEnabled}
                  onClick={() => setEmailNotificationsEnabled((current) => !current)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${emailNotificationsEnabled ? 'bg-emerald-600' : 'bg-slate-400 dark:bg-slate-600'}`}
                >
                  <span className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${emailNotificationsEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300 block uppercase text-xs">
                    {lang === 'en' ? 'Contact Phone' : 'Numero ng Telepono'}
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value.replace(/[\s-]/g, ''))}
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <span className="block h-[16px]" aria-hidden="true" />
                  <div className="space-y-2">
                    {additionalContactNumbers.slice(0, 1).map((number, index) => (
                      <div key={index} className="flex gap-2">
                        <input type="tel" inputMode="tel" value={number} onChange={(event) => setAdditionalContactNumbers(current => current.map((item, itemIndex) => itemIndex === index ? event.target.value.replace(/[\s-]/g, '') : item))} placeholder={lang === 'en' ? 'Additional contact number' : 'Karagdagang numero'} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                        <button type="button" onClick={() => setAdditionalContactNumbers(current => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={lang === 'en' ? 'Remove contact number' : 'Alisin ang contact number'} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-300 text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"><Trash2 className="size-4" /></button>
                      </div>
                    ))}
                    {additionalContactNumbers.length === 0 && <button type="button" onClick={() => setAdditionalContactNumbers([''])} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-500 hover:border-emerald-400 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-emerald-700 dark:hover:text-emerald-300"><Plus className="size-4" />{lang === 'en' ? 'Add contact number' : 'Magdagdag ng numero'}</button>}
                  </div>
                </div>
              </div>

              {phoneError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{phoneError}</p>}

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">{lang === 'en' ? 'Barangay & Address' : 'Barangay at Lokasyon'}</label>
                <input type="text" required value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                <p className="pt-1 text-[11px] text-slate-500 dark:text-slate-400">{lang === 'en' ? 'Contact details are shared only after a connection is accepted.' : 'Ibabahagi lamang ang contact details kapag tinanggap na ang koneksyon.'}</p>
              </div>

              {user.role === 'farmer' ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300 block uppercase text-xs">
                    {lang === 'en' ? 'RSBSA Number (Farmer Registry ID)' : 'Numero ng Magsasaka sa RSBSA'}
                  </label>
                  <input
                    type="text"
                    value={rsbsaNumber}
                    onChange={(e) => setRsbsaNumber(e.target.value)}
                    placeholder="e.g. RSBSA-03-4912-8821"
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold text-sm"
                  />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="profile-palaysense-id" className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">PalaySense ID</label>
                    <input id="profile-palaysense-id" type="text" value={palaySenseId} onChange={(event) => setPalaySenseId(event.target.value.toUpperCase())} maxLength={64} pattern="[A-Za-z0-9][A-Za-z0-9_-]{2,63}" spellCheck={false} autoComplete="off" placeholder={lang === 'en' ? 'ID printed on your PalaySense' : 'ID na nakalagay sa iyong PalaySense'} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">{lang === 'en' ? 'This ID connects your PalaySense to your harvest form.' : 'Ikokonekta ng ID na ito ang PalaySense sa form ng ani mo.'}</p>
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="profile-business-name" className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">{user.role === 'agricultural_business' ? (lang === 'en' ? 'Legal Company Name' : 'Rehistradong Pangalan ng Kumpanya') : (lang === 'en' ? 'Registered Business Name' : 'Pangalan ng Kumpanya')}</label>
                    <input id="profile-business-name" type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                  </div>
                  {user.role === 'agricultural_business' && <>
                    <div className="space-y-1">
                      <label htmlFor="profile-contact-person" className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">{lang === 'en' ? 'Contact Person' : 'Taong Kokontakin'}</label>
                      <input id="profile-contact-person" type="text" value={contactPersonName} onChange={(e) => setContactPersonName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="profile-operating-address" className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">{lang === 'en' ? 'Operating Address' : 'Address ng Operasyon'}</label>
                      <input id="profile-operating-address" type="text" value={operatingAddress} onChange={(e) => setOperatingAddress(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="profile-coverage-area" className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">{lang === 'en' ? 'Service Coverage Area' : 'Lugar na Sakop ng Serbisyo'}</label>
                      <input id="profile-coverage-area" type="text" value={serviceCoverageArea} onChange={(e) => setServiceCoverageArea(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                    </div>
                  </>}
                </div>
              )}

              {/* Profile Photo Upload (Optional) */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300 block uppercase text-xs flex items-center justify-between">
                  <span>{lang === 'en' ? 'Profile Photo' : 'Larawan sa Profile'}</span>
                  <span className="text-slate-400 font-normal text-xs lowercase">({lang === 'en' ? 'optional' : 'opsyonal'})</span>
                </label>
                <div className="flex items-center gap-3">
                  {(avatarUrl || defaultProfileAvatar(user.role)) && !avatarFailed && (
                    <img
                      src={avatarUrl || defaultProfileAvatar(user.role)}
                      alt="Avatar preview"
                      onError={() => setAvatarFailed(true)}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  )}
                  <div className="relative flex-1">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            if (reader.result) {
                              setAvatarUrl(reader.result as string);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="hidden"
                      id="profile-page-avatar-upload"
                    />
                    <label
                      htmlFor="profile-page-avatar-upload"
                      className="flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:border-emerald-500 dark:hover:border-emerald-400 hover:bg-emerald-50/30 cursor-pointer transition-all w-full"
                    >
                      <Camera className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>{avatarUrl ? (lang === 'en' ? 'Change Photo (Optional)' : 'Palitan ang Larawan (Opsyonal)') : (lang === 'en' ? 'Upload Photo (Optional)' : 'Mag-upload ng Larawan (Opsyonal)')}</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 block uppercase text-xs">
                  {lang === 'en' ? 'Short Bio / Remarks' : 'Karagdagang Impormasyon'}
                </label>
                <textarea
                  rows={2}
                  ref={(field) => {
                    if (!field) return;
                    field.style.height = 'auto';
                    field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`;
                  }}
                  style={{ overflow: 'hidden' }}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="e.g. Specialized in high-quality Dinorado and RC222 grains."
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                />
              </div>

              {/* Form Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-2.5 px-4 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
                >
                  {lang === 'en' ? 'Cancel' : 'Kanselahin'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{lang === 'en' ? 'Save Changes' : 'I-save ang Pagbabago'}</span>
                </button>
              </div>
            </form>
          )}

        </div>
      </motion.div>
      {pendingSave && (
        <div className="fixed inset-0 z-[2100] flex items-center justify-center bg-black/55 p-2 md:p-4" role="presentation">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-save-confirm-title"
            className="workspace-dialog flex max-h-[calc(100dvh-1rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 md:max-h-[calc(100dvh-2rem)]"
          >
            <div className="bg-emerald-700 px-5 py-4 text-white">
              <h4 id="profile-save-confirm-title" className="text-base font-extrabold">
                {lang === 'en' ? 'Review profile changes' : 'Suriin ang mga pagbabago sa profile'}
              </h4>
              <p className="mt-1 text-sm text-emerald-100">
                {lang === 'en' ? 'Check these details before saving.' : 'Tingnan muna ang mga detalyeng ito bago i-save.'}
              </p>
            </div>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
              {saveSummary.length ? saveSummary.map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800">
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{item.label}</div>
                  <div className="mt-1 break-words text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.value || (lang === 'en' ? 'Cleared' : 'Inalis')}
                  </div>
                </div>
              )) : (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {lang === 'en' ? 'No profile details changed.' : 'Walang binagong detalye sa profile.'}
                </p>
              )}
            </div>
            <div className="flex gap-3 border-t border-slate-200 p-4 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setPendingSave(null)}
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {lang === 'en' ? 'Back to editing' : 'Bumalik sa pag-edit'}
              </button>
              <button
                type="button"
                onClick={confirmSave}
                className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 font-extrabold text-white hover:bg-emerald-500"
              >
                {lang === 'en' ? 'Confirm & Save' : 'Kumpirmahin at I-save'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>,
    document.body,
  );
}
