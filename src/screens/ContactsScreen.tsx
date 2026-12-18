import React, { useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  RotateCcw,
  Search,
  Share2,
  Star,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { Contact } from '../types';
import { getContactDisplayName, getContactInitials, tr } from '../utils/i18n';

const SAMPLE_GOOGLE_CSV = `First Name,Middle Name,Last Name,Phonetic First Name,Phonetic Middle Name,Phonetic Last Name,Name Prefix,Name Suffix,Nickname,File As,Organization Name,Organization Title,Organization Department,Birthday,Notes,Photo,Labels,Phone 1 - Label,Phone 1 - Value,Address 1 - Formatted,Address 1 - Street,Address 1 - City,Address 1 - PO Box,Address 1 - Region,Address 1 - Postal Code,Address 1 - Country,Address 1 - Extended Address
Nesrin Ouis,,,,,,,,,,Nesrin Ouis,,,,Here is the link to Nesrin Ouis profile on CanadaPages.com. https://www.canadapages.com/wp/nesrin-ouis-saintleonard-qc-4383809395/,,* myContacts ::: * starred,Mobile,+1 438-985-5041,4347 Rue De Venise Saint-Leonard QC H1S1G2 Canada,4347 Rue De Venise,Saint-Leonard,,QC,H1S1G2,Canada,Saint-Leonard`;

const EMPTY_CONTACT: Omit<Contact, 'id'> = {
  firstName: '',
  middleName: '',
  lastName: '',
  organization: '',
  phoneNumber: '',
  phoneLabel: 'Mobile',
  email: '',
  addressFormatted: '',
  street: '',
  city: '',
  region: '',
  postalCode: '',
  country: 'Canada',
  extendedAddress: '',
  notes: '',
  profileUrl: '',
  labels: '* myContacts',
  isStarred: false,
};

export const ContactsScreen: React.FC = () => {
  const {
    appLanguage,
    contacts,
    contactsSearchQuery,
    setContactsSearchQuery,
    filterStarredOnly,
    toggleFilterStarredOnly,
    addContact,
    updateContact,
    deleteContact,
    toggleContactStarred,
    importContactsFromCsv,
    restoreDefaultContact,
    recordings,
    shareRecordingFile,
    showToast,
  } = useAudioSync();

  const [editingContact, setEditingContact] = useState<Omit<Contact, 'id'> & { id?: number } | null>(
    null
  );
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_GOOGLE_CSV);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);

  const filteredContacts = useMemo(() => {
    const q = contactsSearchQuery.trim().toLowerCase();
    return contacts.filter((c) => {
      if (filterStarredOnly && !c.isStarred) return false;
      if (!q) return true;
      return (
        getContactDisplayName(c).toLowerCase().includes(q) ||
        c.phoneNumber.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.addressFormatted.toLowerCase().includes(q) ||
        c.organization.toLowerCase().includes(q)
      );
    });
  }, [contacts, contactsSearchQuery, filterStarredOnly]);

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContact) return;
    if (editingContact.id) {
      updateContact(editingContact as Contact);
      showToast(
        tr(appLanguage, 'Contact mis à jour.', 'Contact updated.'),
        'success'
      );
    } else {
      addContact(editingContact);
      showToast(
        tr(appLanguage, 'Contact ajouté.', 'Contact added.'),
        'success'
      );
    }
    setEditingContact(null);
  };

  const handleCsvImport = () => {
    const imported = importContactsFromCsv(csvText);
    if (imported > 0) {
      setShowCsvModal(false);
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleShareAudioMemo = async (contact: Contact) => {
    const latest = recordings[0];
    if (latest) {
      await shareRecordingFile(latest);
    } else {
      showToast(
        `${tr(appLanguage, 'Contact prêt pour partage :', 'Contact ready for sharing:')} ${getContactDisplayName(contact)}`,
        'info'
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-500">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                {tr(
                  appLanguage,
                  'Contacts & Destinataires Audio',
                  'Contacts & Audio Recipients'
                )}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {contacts.length}{' '}
                {tr(appLanguage, 'contact(s) enregistré(s)', 'saved contact(s)')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={restoreDefaultContact}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Restaurer Nesrin Ouis', 'Restore Nesrin Ouis')}
            </button>
            <button
              type="button"
              onClick={() => setShowCsvModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-500/20 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Importer CSV Google', 'Import Google CSV')}
            </button>
            <button
              type="button"
              onClick={() => setEditingContact({ ...EMPTY_CONTACT })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {tr(appLanguage, 'Nouveau Contact', 'Add Contact')}
            </button>
          </div>
        </div>

        {/* Search & Starred Filter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={contactsSearchQuery}
              onChange={(e) => setContactsSearchQuery(e.target.value)}
              placeholder={tr(
                appLanguage,
                'Rechercher nom, téléphone, adresse...',
                'Search name, phone, address...'
              )}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            onClick={toggleFilterStarredOnly}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              filterStarredOnly
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${
                filterStarredOnly ? 'fill-amber-500 text-amber-500' : ''
              }`}
            />
            {tr(appLanguage, 'Favoris Uniquement', 'Starred Only')}
          </button>
        </div>
      </div>

      {/* Contact Cards */}
      {filteredContacts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
          {tr(appLanguage, 'Aucun contact trouvé.', 'No contacts found.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredContacts.map((contact) => {
            const displayName = getContactDisplayName(contact);
            const initials = getContactInitials(contact);
            const mapsUrl = contact.addressFormatted
              ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  contact.addressFormatted
                )}`
              : '';

            return (
              <div
                key={contact.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-sm font-black text-violet-600 dark:text-violet-400 shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                        {displayName}
                      </h3>
                      {contact.organization && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                          <Building2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{contact.organization}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleContactStarred(contact)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Star"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          contact.isStarred
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-400'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingContact(contact)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title={tr(appLanguage, 'Modifier', 'Edit')}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(contact)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title={tr(appLanguage, 'Supprimer', 'Delete')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  {contact.phoneNumber && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="font-mono">{contact.phoneNumber}</span>
                      <span className="text-[11px] text-slate-500">
                        ({contact.phoneLabel})
                      </span>
                    </div>
                  )}
                  {contact.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span>{contact.email}</span>
                    </div>
                  )}
                  {contact.addressFormatted && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span>{contact.addressFormatted}</span>
                    </div>
                  )}
                  {contact.notes && (
                    <p className="text-[11px] text-slate-500 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 break-words">
                      {contact.notes}
                    </p>
                  )}
                </div>

                {/* Quick Contact Action Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {contact.phoneNumber && (
                    <>
                      <a
                        href={`tel:${contact.phoneNumber.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-500/25"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {tr(appLanguage, 'Appeler', 'Call')}
                      </a>
                      <a
                        href={`sms:${contact.phoneNumber.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 text-xs font-semibold hover:bg-blue-500/25"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        SMS
                      </a>
                    </>
                  )}
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Maps
                    </a>
                  )}
                  {contact.profileUrl && (
                    <a
                      href={contact.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      CanadaPages
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleShareAudioMemo(contact)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold ml-auto"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    {tr(appLanguage, 'Partager Audio', 'Share Memo')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {editingContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveContact}
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingContact.id
                  ? tr(appLanguage, 'Modifier le Contact', 'Edit Contact')
                  : tr(appLanguage, 'Nouveau Contact', 'New Contact')}
              </h2>
              <button
                type="button"
                onClick={() => setEditingContact(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">
                    {tr(appLanguage, 'Prénom', 'First Name')} *
                  </label>
                  <input
                    required
                    type="text"
                    value={editingContact.firstName}
                    onChange={(e) =>
                      setEditingContact({ ...editingContact, firstName: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">
                    {tr(appLanguage, 'Nom', 'Last Name')}
                  </label>
                  <input
                    type="text"
                    value={editingContact.lastName}
                    onChange={(e) =>
                      setEditingContact({ ...editingContact, lastName: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">
                    {tr(appLanguage, 'Téléphone', 'Phone')}
                  </label>
                  <input
                    type="text"
                    value={editingContact.phoneNumber}
                    onChange={(e) =>
                      setEditingContact({ ...editingContact, phoneNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">
                    {tr(appLanguage, 'Email', 'Email')}
                  </label>
                  <input
                    type="email"
                    value={editingContact.email}
                    onChange={(e) =>
                      setEditingContact({ ...editingContact, email: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-500 mb-1">
                  {tr(appLanguage, 'Organisation', 'Organization')}
                </label>
                <input
                  type="text"
                  value={editingContact.organization}
                  onChange={(e) =>
                    setEditingContact({ ...editingContact, organization: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-500 mb-1">
                  {tr(appLanguage, 'Adresse Complète', 'Formatted Address')}
                </label>
                <input
                  type="text"
                  value={editingContact.addressFormatted}
                  onChange={(e) =>
                    setEditingContact({
                      ...editingContact,
                      addressFormatted: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-500 mb-1">
                  {tr(appLanguage, 'Notes', 'Notes')}
                </label>
                <textarea
                  rows={2}
                  value={editingContact.notes}
                  onChange={(e) =>
                    setEditingContact({ ...editingContact, notes: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingContact(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {tr(appLanguage, 'Annuler', 'Cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold"
              >
                {tr(appLanguage, 'Enregistrer', 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CSV Import Modal */}
      {showCsvModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {tr(
                  appLanguage,
                  'Importer des Contacts Google CSV',
                  'Import Google Contacts CSV'
                )}
              </h2>
              <button
                type="button"
                onClick={() => setShowCsvModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  {tr(
                    appLanguage,
                    'Collez un export CSV Google Contacts ou chargez un fichier .csv',
                    'Paste a Google Contacts CSV export or load a .csv file'
                  )}
                </span>
                <label className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                  {tr(appLanguage, 'Charger fichier .csv', 'Load .csv file')}
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <textarea
                rows={7}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-[11px] text-slate-800 dark:text-slate-200"
              />
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCsvModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {tr(appLanguage, 'Annuler', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={handleCsvImport}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                {tr(appLanguage, 'Importer maintenant', 'Import Now')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {tr(appLanguage, 'Confirmer la suppression', 'Confirm Deletion')}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {tr(
                appLanguage,
                `Supprimer définitivement le contact "${getContactDisplayName(deleteTarget)}" ?`,
                `Permanently delete contact "${getContactDisplayName(deleteTarget)}"?`
              )}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                {tr(appLanguage, 'Annuler', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteContact(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                {tr(appLanguage, 'Supprimer', 'Delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
