import type { Language, SettlementHistoryEntry, TransactionRecord } from '@/types';
import { formatDateWithWeekday, formatINR } from '@/lib/utils';
import { translateItemNameForLanguage } from '@/lib/items-catalog';

export const LANGUAGES: { code: Language; label: string; nativeLabel: string; shortLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', shortLabel: 'EN' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', shortLabel: 'తె' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', shortLabel: 'हि' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', shortLabel: 'த' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', shortLabel: 'ಕ' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', shortLabel: 'म' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', shortLabel: 'বা' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', shortLabel: 'ગુ' },
];

export const PRIMARY_LANGUAGES = LANGUAGES.slice(0, 3);
export const EXTRA_LANGUAGES = LANGUAGES.slice(3);

export function isSupportedLanguage(code: unknown): code is Language {
  return typeof code === 'string' && LANGUAGES.some((l) => l.code === code);
}

export interface Dictionary {
  appName: string;
  tagline: string;
  savedToCloud: string;
  savedLocallyOffline: string;
  noInternetPaymentBlocked: string;
  noInternetPaymentTitle: string;
  turnOnInternetRetry: string;
  syncingNow: string;
  syncPendingCount: (n: number) => string;
  syncNowBtn: string;
  online: string;
  offline: string;
  searchPlaceholder: string;
  addCustomer: string;
  addItem: string;
  recordPayment: string;
  markPaidFull: string;
  remindAllPending: string;
  sendOnWhatsApp: string;
  sendAndNext: string;
  skip: string;
  done: string;
  cancel: string;
  save: string;
  delete: string;
  close: string;
  loading: string;
  totalPendingLabel: string;
  customersLabel: string;
  pendingCustomers: string;
  paidCustomers: string;
  allCustomers: string;
  paidBadge: string;
  autoDeleteNote: (dateStr: string) => string;
  noCustomersYet: string;
  noCustomersHint: string;
  noMatches: string;
  // Navigation & menu
  dashboard: string;
  settings: string;
  subscription: string;
  aboutDev: string;
  adminPanel: string;
  logout: string;
  language: string;
  markItemPaid: string;
  itemPaidBadge: string;
  editCustomer: string;
  // Pre-expiry banner
  preExpiryBanner: (days: number, fee: number) => string;
  renewNow: string;
  // Subscription & Maintenance fee
  subTitle: string;
  planStatus: string;
  statusTrial: string;
  statusActive: string;
  statusExpired: string;
  lastPayment: string;
  freeTrialNoPayment: string;
  validTill: string;
  expiredOn: string;
  daysLeft: (n: number) => string;
  overdueDays: (n: number) => string;
  recentPayments: string;
  noPaymentsHistory: string;
  maintenanceFeeTitle: string;
  maintenanceFeeExplain: (fee: number) => string;
  expiredModalTitle: string;
  expiredModalBody: (fee: number) => string;
  upiInstructions: string;
  payViaUpi: string;
  renewEarlyUpi: string;
  sendScreenshotWa: string;
  recheckStatus: string;
  callHelpWa: string;
  offlineQueueGraceNote: (n: number) => string;
  upiNotConfigured: string;
  earlyRenewalNote: string;
  helpText: string;
  // Delete confirms
  deleteCustomerTitle: string;
  deleteCustomerBody: (name: string) => string;
  deleteItemTitle: string;
  deleteItemBody: string;
  confirmMarkPaidTitle: string;
  confirmMarkPaidBody: (amount: string, name: string) => string;
  // WhatsApp templates
  waBillHeader: string;
  waBillGreeting: (customerName: string, shopName: string) => string;
  waTotalPending: string;
  waBillFooter: string;
  waPaymentProof: (shopName: string, phone: string, amount: number) => string;
  waHelpMsg: (shopName: string, phone: string) => string;
  waCustomerCheckMsg: (
    shopName: string,
    customerName: string,
    phone: string,
    amountFormatted: string
  ) => string;
  sendSms: string;
  moreLanguages: string;
  chooseLanguage: string;
  checkBalanceLink: string;
}

const en: Dictionary = {
  appName: 'KiranaKhata',
  tagline: 'Simple Credit Ledger for Your Shop',
  savedToCloud: 'Saved to cloud',
  savedLocallyOffline: 'No internet — saved locally. Please turn on internet to sync.',
  noInternetPaymentBlocked:
    'No internet — please turn on internet to mark payment as paid.',
  noInternetPaymentTitle: 'Internet Required',
  turnOnInternetRetry: 'Please turn on mobile data or Wi-Fi and try again.',
  syncingNow: 'Syncing offline entries...',
  syncPendingCount: (n) => `${n} offline ${n === 1 ? 'entry' : 'entries'} waiting to sync`,
  syncNowBtn: 'Sync Now',
  online: 'Online',
  offline: 'Offline',
  searchPlaceholder: 'Search customer by name or phone...',
  addCustomer: 'Add Customer',
  addItem: 'Add Item',
  recordPayment: 'Record Payment',
  markPaidFull: 'Mark Paid',
  remindAllPending: 'Remind All Pending',
  sendOnWhatsApp: 'Send on WhatsApp',
  sendAndNext: 'Send & Next →',
  skip: 'Skip',
  done: 'Done',
  cancel: 'Cancel',
  save: 'Save',
  delete: 'Delete',
  close: 'Close',
  loading: 'Loading...',
  totalPendingLabel: 'Total Pending',
  customersLabel: 'Customers',
  pendingCustomers: 'Pending',
  paidCustomers: 'Paid',
  allCustomers: 'All',
  paidBadge: 'Paid',
  autoDeleteNote: (d) => `Cleared · auto-deletes on ${d}`,
  noCustomersYet: 'No customers yet',
  noCustomersHint: 'Tap "Add Customer" to record your first credit entry.',
  noMatches: 'No matching customers found.',
  dashboard: 'Ledger',
  settings: 'Settings',
  subscription: 'Subscription',
  aboutDev: 'About Developer',
  adminPanel: 'Admin',
  logout: 'Logout',
  language: 'Language',
  markItemPaid: 'Mark Paid',
  itemPaidBadge: 'Paid',
  editCustomer: 'Edit Customer',
  preExpiryBanner: (days, fee) =>
    `Plan expires in ${days} ${days === 1 ? 'day' : 'days'} — renew (₹${fee}/mo) to avoid interruption.`,
  renewNow: 'Renew',
  subTitle: 'Subscription & Plan',
  planStatus: 'Current Plan',
  statusTrial: 'Free Trial',
  statusActive: 'Active',
  statusExpired: 'Expired',
  lastPayment: 'Last Payment',
  freeTrialNoPayment: 'Free Trial (no payment yet)',
  validTill: 'Valid Till',
  expiredOn: 'Expired On',
  daysLeft: (n) => (n <= 0 ? 'Expires today' : `${n} ${n === 1 ? 'day' : 'days'} left`),
  overdueDays: (n) => `${n} ${n === 1 ? 'day' : 'days'} overdue`,
  recentPayments: 'Recent Payments',
  noPaymentsHistory: 'No recorded payments yet.',
  maintenanceFeeTitle: 'Server & Maintenance Fee',
  maintenanceFeeExplain: (fee) =>
    `The monthly fee (₹${fee}) covers cloud server hosting, automatic database backups, and ongoing app maintenance to keep your shop's ledger safe and fast.`,
  expiredModalTitle: 'Monthly Renewal Required',
  expiredModalBody: (fee) =>
    `To cover server hosting & app maintenance for this month, please pay ₹${fee} to continue using KiranaKhata.`,
  upiInstructions:
    '1. Tap Pay via UPI below. 2. Take a payment screenshot. 3. Send screenshot on WhatsApp so admin activates your plan.',
  payViaUpi: 'Pay via UPI',
  renewEarlyUpi: 'Pay / Renew Early via UPI',
  sendScreenshotWa: 'Send Screenshot on WhatsApp',
  recheckStatus: 'Refresh / Recheck Status',
  callHelpWa: 'Call / Help on WhatsApp',
  offlineQueueGraceNote: (n) =>
    `You have ${n} unsynced local ${n === 1 ? 'entry' : 'entries'}. Do NOT clear browser data — they will still sync safely to the cloud.`,
  upiNotConfigured: 'UPI ID not set yet. Tap "Help on WhatsApp" below to complete payment.',
  earlyRenewalNote: 'Renewing early adds +30 days on top of your current expiry date — no days are ever lost.',
  helpText: 'Need help with renewal or ledger sync? Message support directly on WhatsApp.',
  deleteCustomerTitle: 'Delete Customer?',
  deleteCustomerBody: (name) =>
    `Delete ${name} and all their items/payments permanently? This cannot be undone.`,
  deleteItemTitle: 'Delete Entry?',
  deleteItemBody: 'This will remove the entry and recalculate the customer balance.',
  confirmMarkPaidTitle: 'Mark Full Balance Paid?',
  confirmMarkPaidBody: (amount, name) =>
    `Record a payment of ${amount} from ${name}? Their account will be kept safely for 30 days before auto-cleanup.`,
  waBillHeader: 'Pending Bill',
  waBillGreeting: (customerName, shopName) =>
    `Namaste ${customerName},\nYour pending account details from *${shopName}*:`,
  waTotalPending: 'Total Pending',
  waBillFooter: 'Thank you! Please clear when convenient.',
  waPaymentProof: (shopName, phone, amount) =>
    `Hi, I paid ₹${amount} for KiranaKhata monthly renewal.\nShop: ${shopName}\nPhone: ${phone}\nAttaching payment screenshot.`,
  waHelpMsg: (shopName, phone) =>
    `Hi, I need help with my KiranaKhata account.\nShop: ${shopName}\nPhone: ${phone}`,
  waCustomerCheckMsg: (shopName, customerName, phone, amount) =>
    `Namaste ${shopName}, I am ${customerName}${phone ? ` (${phone})` : ''}. Checking my KiranaKhata balance (${amount}).`,
  sendSms: 'Send SMS',
  moreLanguages: 'More',
  chooseLanguage: 'Choose Language',
  checkBalanceLink: 'Check Balance',
};

const te: Dictionary = {
  appName: 'KiranaKhata',
  tagline: 'మీ దుకాణానికి సులభమైన బాకీ ఖాతా',
  savedToCloud: 'క్లౌడ్‌లో సేవ్ చేయబడింది',
  savedLocallyOffline: 'ఇంటర్నెట్ లేదు — ఫోన్‌లో సేవ్ అయింది. సింక్ చేయడానికి ఇంటర్నెట్ ఆన్ చేయండి.',
  noInternetPaymentBlocked:
    'ఇంటర్నెట్ లేదు — చెల్లింపు పూర్తి చేయడానికి దయచేసి ఇంటర్నెట్ ఆన్ చేయండి.',
  noInternetPaymentTitle: 'ఇంటర్నెట్ అవసరం',
  turnOnInternetRetry: 'దయచేసి మొబైల్ డేటా లేదా Wi-Fi ఆన్ చేసి మళ్ళీ ప్రయత్నించండి.',
  syncingNow: 'ఆఫ్‌లైన్ వివరాలు సింక్ అవుతున్నాయి...',
  syncPendingCount: (n) => `${n} ఆఫ్‌లైన్ ${n === 1 ? 'నమోదు' : 'నమోదులు'} సింక్ కావాల్సి ఉంది`,
  syncNowBtn: 'ఇప్పుడే సింక్ చేయండి',
  online: 'ఆన్‌లైన్',
  offline: 'ఆఫ్‌లైన్',
  searchPlaceholder: 'పేరు లేదా ఫోన్ నంబర్‌తో వెతకండి...',
  addCustomer: 'కస్టమర్ జోడించండి',
  addItem: 'సరుకు జోడించండి',
  recordPayment: 'చెల్లింపు నమోదు',
  markPaidFull: 'పూర్తిగా చెల్లించారు',
  remindAllPending: 'అందరికీ రిమైండర్ పంపండి',
  sendOnWhatsApp: 'WhatsApp‌లో పంపండి',
  sendAndNext: 'పంపి తదుపరి →',
  skip: 'దాటవేయి',
  done: 'పూర్తయింది',
  cancel: 'రద్దు',
  save: 'సేవ్ చేయండి',
  delete: 'తొలగించు',
  close: 'మూసివేయి',
  loading: 'లోడ్ అవుతోంది...',
  totalPendingLabel: 'మొత్తం బాకీ',
  customersLabel: 'కస్టమర్లు',
  pendingCustomers: 'బాకీ ఉన్నవారు',
  paidCustomers: 'చెల్లించినవారు',
  allCustomers: 'అందరూ',
  paidBadge: 'చెల్లించారు',
  autoDeleteNote: (d) => `క్లియర్ అయింది · ${d}న ఆటో-డిలీట్`,
  noCustomersYet: 'ఇంకా కస్టమర్లు లేరు',
  noCustomersHint: 'మొదటి బాకీ నమోదు చేయడానికి "కస్టమర్ జోడించండి" నొక్కండి.',
  noMatches: 'సరిపోయే కస్టమర్లు కనిపించలేదు.',
  dashboard: 'ఖాతా',
  settings: 'సెట్టింగ్స్',
  subscription: 'సబ్‌స్క్రిప్షన్',
  aboutDev: 'డెవలపర్ గురించి',
  adminPanel: 'అడ్మిన్',
  logout: 'లాగౌట్',
  language: 'భాష',
  markItemPaid: 'చెల్లించారు',
  itemPaidBadge: 'చెల్లించారు',
  editCustomer: 'వివరాలు మార్చండి',
  preExpiryBanner: (days, fee) =>
    `ప్లాన్ ${days} రోజుల్లో ముగుస్తుంది — అంతరాయం లేకుండా ఉండటానికి రీన్యూ చేయండి (₹${fee}/నెల).`,
  renewNow: 'రీన్యూ',
  subTitle: 'సబ్‌స్క్రిప్షన్ & ప్లాన్',
  planStatus: 'ప్రస్తుత ప్లాన్',
  statusTrial: 'ఉచిత ట్రయల్',
  statusActive: 'యాక్టివ్',
  statusExpired: 'గడువు ముగిసింది',
  lastPayment: 'చివరి చెల్లింపు',
  freeTrialNoPayment: 'ఉచిత ట్రయల్ (ఇంకా చెల్లింపు లేదు)',
  validTill: 'చెల్లుబాటు తేదీ',
  expiredOn: 'ముగిసిన తేదీ',
  daysLeft: (n) => (n <= 0 ? 'ఈరోజు ముగుస్తుంది' : `${n} రోజులు మిగిలి ఉన్నాయి`),
  overdueDays: (n) => `${n} రోజులు దాటింది`,
  recentPayments: 'ఇటీవలి చెల్లింపులు',
  noPaymentsHistory: 'ఇంకా చెల్లింపుల చరిత్ర లేదు.',
  maintenanceFeeTitle: 'సర్వర్ & మెయింటెనెన్స్ ఫీజు',
  maintenanceFeeExplain: (fee) =>
    `నెలవారీ ఫీజు (₹${fee}) మీ దుకాణపు ఖాతా సురక్షితంగా నడవడానికి క్లౌడ్ సర్వర్ హోస్టింగ్, డేటాబేస్ బ్యాకప్‌లు మరియు యాప్ మెయింటెనెన్స్ కోసం ఉపయోగించబడుతుంది.`,
  expiredModalTitle: 'నెలవారీ రీన్యూవల్ అవసరం',
  expiredModalBody: (fee) =>
    `ఈ నెల సర్వర్ హోస్టింగ్ & యాప్ మెయింటెనెన్స్ కోసం KiranaKhata కొనసాగించడానికి దయచేసి ₹${fee} చెల్లించండి.`,
  upiInstructions:
    '1. క్రింది Pay via UPI నొక్కండి. 2. చెల్లింపు స్క్రీన్‌షాట్ తీసుకోండి. 3. అడ్మిన్ ప్లాన్ యాక్టివేట్ చేయడానికి WhatsApp‌లో స్క్రీన్‌షాట్ పంపండి.',
  payViaUpi: 'UPI ద్వారా చెల్లించండి',
  renewEarlyUpi: 'ముందస్తు రీన్యూ (UPI)',
  sendScreenshotWa: 'WhatsApp‌లో స్క్రీన్‌షాట్ పంపండి',
  recheckStatus: 'స్టేటస్ మళ్ళీ చెక్ చేయండి',
  callHelpWa: 'సహాయం కోసం WhatsApp / కాల్',
  offlineQueueGraceNote: (n) =>
    `మీ ఫోన్‌లో ${n} ఆఫ్‌లైన్ నమోదులు ఉన్నాయి. బ్రౌజర్ డేటాను క్లియర్ చేయకండి — అవి సురక్షితంగా క్లౌడ్‌లోకి సింక్ అవుతాయి.`,
  upiNotConfigured: 'UPI ID ఇంకా సెట్ చేయబడలేదు. చెల్లింపు కోసం క్రింది WhatsApp సహాయం బటన్ నొక్కండి.',
  earlyRenewalNote: 'ముందుగా రీన్యూ చేస్తే మీ ప్రస్తుత గడువుపైనే +30 రోజులు కలుపుతాయి — ఒక్క రోజు కూడా వృథా కాదు.',
  helpText: 'రీన్యూవల్ లేదా సింక్ సహాయం కోసం నేరుగా WhatsApp‌లో మెసేజ్ చేయండి.',
  deleteCustomerTitle: 'కస్టమర్‌ని తొలగించాలా?',
  deleteCustomerBody: (name) =>
    `${name} మరియు వారి అన్ని బాకీ/చెల్లింపు వివరాలను శాశ్వతంగా తొలగించాలా?`,
  deleteItemTitle: 'నమోదును తొలగించాలా?',
  deleteItemBody: 'ఈ నమోదును తొలగించి మొత్తం బాకీ మళ్ళీ లెక్కించబడుతుంది.',
  confirmMarkPaidTitle: 'పూర్తి బాకీ చెల్లించినట్లు నమోదు చేయాలా?',
  confirmMarkPaidBody: (amount, name) =>
    `${name} నుండి ${amount} చెల్లింపు నమోదు చేయాలా? ఖాతా 30 రోజుల వరకు సురక్షితంగా ఉంటుంది.`,
  waBillHeader: 'బాకీ బిల్లు',
  waBillGreeting: (customerName, shopName) =>
    `నమస్కారం ${customerName},\n*${shopName}* నుండి మీ బాకీ వివరాలు:`,
  waTotalPending: 'మొత్తం బాకీ',
  waBillFooter: 'ధన్యవాదాలు! దయచేసి వీలైనప్పుడు చెల్లించండి.',
  waPaymentProof: (shopName, phone, amount) =>
    `నమస్కారం, KiranaKhata నెలవారీ రీన్యూవల్ కోసం ₹${amount} చెల్లించాను.\nదుకాణం: ${shopName}\nఫోన్: ${phone}\nస్క్రీన్‌షాట్ పంపుతున్నాను.`,
  waHelpMsg: (shopName, phone) =>
    `నమస్కారం, నా KiranaKhata ఖాతా గురించి సహాయం కావాలి.\nదుకాణం: ${shopName}\nఫోన్: ${phone}`,
  waCustomerCheckMsg: (shopName, customerName, phone, amount) =>
    `నమస్కారం ${shopName}, నేను ${customerName}${phone ? ` (${phone})` : ''}. నా KiranaKhata బాకీ వివరాలు చూశాను (${amount}).`,
  sendSms: 'SMS పంపండి',
  moreLanguages: 'మరిన్ని',
  chooseLanguage: 'భాషను ఎంచుకోండి',
  checkBalanceLink: 'బాకీ చూడండి',
};

const hi: Dictionary = {
  appName: 'KiranaKhata',
  tagline: 'आपकी दुकान का आसान उधार खाता',
  savedToCloud: 'क्लाउड में सेव हो गया',
  savedLocallyOffline: 'इंटरनेट नहीं है — लोकल में सेव किया गया। सिंक करने के लिए इंटरनेट चालू करें।',
  noInternetPaymentBlocked:
    'इंटरनेट नहीं है — भुगतान पूरा करने के लिए कृपया इंटरनेट चालू करें।',
  noInternetPaymentTitle: 'इंटरनेट आवश्यक है',
  turnOnInternetRetry: 'कृपया मोबाइल डेटा या Wi-Fi चालू करके फिर से प्रयास करें।',
  syncingNow: 'ऑफ़लाइन एंट्री सिंक हो रही हैं...',
  syncPendingCount: (n) => `${n} ऑफ़लाइन एंट्री सिंक होने बाकी हैं`,
  syncNowBtn: 'अभी सिंक करें',
  online: 'ऑनलाइन',
  offline: 'ऑफ़लाइन',
  searchPlaceholder: 'नाम या फोन नंबर से खोजें...',
  addCustomer: 'ग्राहक जोड़ें',
  addItem: 'सामान जोड़ें',
  recordPayment: 'भुगतान लिखें',
  markPaidFull: 'पूरा चुकता',
  remindAllPending: 'सभी को रिमाइंडर भेजें',
  sendOnWhatsApp: 'WhatsApp पर भेजें',
  sendAndNext: 'भेजें और अगला →',
  skip: 'छोड़ें',
  done: 'पूर्ण',
  cancel: 'रद्द करें',
  save: 'सेव करें',
  delete: 'हटाएँ',
  close: 'बंद करें',
  loading: 'लोड हो रहा है...',
  totalPendingLabel: 'कुल बकाया',
  customersLabel: 'ग्राहक',
  pendingCustomers: 'बकाया',
  paidCustomers: 'चुकता',
  allCustomers: 'सभी',
  paidBadge: 'चुकता',
  autoDeleteNote: (d) => `चुकता · ${d} को ऑटो-डिलीट`,
  noCustomersYet: 'अभी कोई ग्राहक नहीं है',
  noCustomersHint: 'पहली उधार एंट्री के लिए "ग्राहक जोड़ें" दबाएँ।',
  noMatches: 'कोई मिलता ग्राहक नहीं मिला।',
  dashboard: 'खाता',
  settings: 'सेटिंग्स',
  subscription: 'सब्सक्रिप्शन',
  aboutDev: 'डेवलपर परिचय',
  adminPanel: 'एडमिन',
  logout: 'लॉगआउट',
  language: 'भाषा',
  markItemPaid: 'चुकता करें',
  itemPaidBadge: 'चुकता',
  editCustomer: 'विवरण बदलें',
  preExpiryBanner: (days, fee) =>
    `प्लान ${days} दिन में समाप्त होगा — बिना रुकावट के लिए रिन्यू करें (₹${fee}/माह)।`,
  renewNow: 'रिन्यू',
  subTitle: 'सब्सक्रिप्शन और प्लान',
  planStatus: 'वर्तमान प्लान',
  statusTrial: 'फ्री ट्रायल',
  statusActive: 'सक्रिय',
  statusExpired: 'समाप्त',
  lastPayment: 'पिछला भुगतान',
  freeTrialNoPayment: 'फ्री ट्रायल (अभी कोई भुगतान नहीं)',
  validTill: 'वैध तिथि',
  expiredOn: 'समाप्त तिथि',
  daysLeft: (n) => (n <= 0 ? 'आज समाप्त' : `${n} दिन बाकी`),
  overdueDays: (n) => `${n} दिन अधिक`,
  recentPayments: 'हाल के भुगतान',
  noPaymentsHistory: 'अभी कोई भुगतान रिकॉर्ड नहीं है।',
  maintenanceFeeTitle: 'सर्वर और मेंटेनेंस शुल्क',
  maintenanceFeeExplain: (fee) =>
    `मासिक शुल्क (₹${fee}) क्लाउड सर्वर होस्टिंग, डेटाबेस बैकअप और ऐप मेंटेनेंस के लिए है ताकि आपकी दुकान का खाता सुरक्षित चलता रहे।`,
  expiredModalTitle: 'मासिक रिन्यूअल आवश्यक',
  expiredModalBody: (fee) =>
    `इस महीने की सर्वर होस्टिंग और ऐप मेंटेनेंस के लिए KiranaKhata जारी रखने हेतु कृपया ₹${fee} का भुगतान करें।`,
  upiInstructions:
    '1. नीचे Pay via UPI दबाएँ। 2. भुगतान का स्क्रीनशॉट लें। 3. प्लान चालू कराने के लिए WhatsApp पर स्क्रीनशॉट भेजें।',
  payViaUpi: 'UPI से भुगतान करें',
  renewEarlyUpi: 'समय से पहले रिन्यू (UPI)',
  sendScreenshotWa: 'WhatsApp पर स्क्रीनशॉट भेजें',
  recheckStatus: 'स्टेटस दोबारा जांचें',
  callHelpWa: 'सहायता के लिए WhatsApp / कॉल',
  offlineQueueGraceNote: (n) =>
    `आपकी ${n} ऑफ़लाइन एंट्री सेव हैं। ब्राउज़र डेटा साफ न करें — वे सुरक्षित रूप से क्लाउड पर सिंक हो जाएंगी।`,
  upiNotConfigured: 'UPI ID अभी सेट नहीं है। भुगतान के लिए नीचे WhatsApp सहायता दबाएँ।',
  earlyRenewalNote: 'जल्दी रिन्यू करने पर +30 दिन आपकी मौजूदा तिथि में जुड़ जाते हैं — कोई दिन बर्बाद नहीं होता।',
  helpText: 'रिन्यूअल या सिंक मदद के लिए सीधे WhatsApp पर संदेश भेजें।',
  deleteCustomerTitle: 'ग्राहक हटाएँ?',
  deleteCustomerBody: (name) =>
    `क्या ${name} और उनके सभी सामान/भुगतान स्थायी रूप से हटाना चाहते हैं?`,
  deleteItemTitle: 'एंट्री हटाएँ?',
  deleteItemBody: 'यह एंट्री हटाकर ग्राहक का बकाया फिर से जोड़ा जाएगा।',
  confirmMarkPaidTitle: 'पूरा बकाया चुकता करें?',
  confirmMarkPaidBody: (amount, name) =>
    `${name} से ${amount} का भुगतान दर्ज करें? उनका खाता 30 दिन सुरक्षित रहेगा।`,
  waBillHeader: 'बकाया बिल',
  waBillGreeting: (customerName, shopName) =>
    `नमस्ते ${customerName},\n*${shopName}* से आपका बकाया विवरण:`,
  waTotalPending: 'कुल बकाया',
  waBillFooter: 'धन्यवाद! कृपया सुविधा अनुसार भुगतान करें।',
  waPaymentProof: (shopName, phone, amount) =>
    `नमस्ते, मैंने KiranaKhata मासिक रिन्यूअल के लिए ₹${amount} का भुगतान किया है।\nदुकान: ${shopName}\nफोन: ${phone}\nस्क्रीनशॉट भेज रहा हूँ।`,
  waHelpMsg: (shopName, phone) =>
    `नमस्ते, मुझे अपने KiranaKhata खाते में मदद चाहिए।\nदुकान: ${shopName}\nफोन: ${phone}`,
  waCustomerCheckMsg: (shopName, customerName, phone, amount) =>
    `नमस्ते ${shopName}, मैं ${customerName}${phone ? ` (${phone})` : ''} हूँ। अपना KiranaKhata बकाया देख रहा/रही हूँ (${amount})।`,
  sendSms: 'SMS भेजें',
  moreLanguages: 'और भाषाएँ',
  chooseLanguage: 'भाषा चुनें',
  checkBalanceLink: 'बकाया देखें',
};

const makeRegionalDict = (overrides: Partial<Dictionary>): Dictionary => ({
  ...en,
  ...overrides,
});

const ta: Dictionary = makeRegionalDict({
  tagline: 'உங்கள் கடைக்கான எளிய கடன் கணக்கு',
  savedToCloud: 'கிளவுடில் சேமிக்கப்பட்டது',
  savedLocallyOffline: 'இணையம் இல்லை — போனில் சேமிக்கப்பட்டது. ஒத்திசைக்க இணையத்தை இயக்கவும்.',
  noInternetPaymentBlocked: 'இணையம் இல்லை — கட்டணத்தை பதிவு செய்ய இணையத்தை இயக்கவும்.',
  noInternetPaymentTitle: 'இணையம் தேவை',
  searchPlaceholder: 'பெயர் அல்லது போன் எண்ணால் தேடுங்கள்...',
  addCustomer: 'வாடிக்கையாளரை சேர்',
  addItem: 'பொருள் சேர்',
  recordPayment: 'கட்டணம் பதிவு',
  markPaidFull: 'செலுத்தப்பட்டது',
  markItemPaid: 'செலுத்தப்பட்டது',
  itemPaidBadge: 'செலுத்தப்பட்டது',
  sendOnWhatsApp: 'WhatsApp-இல் அனுப்பு',
  sendSms: 'SMS அனுப்பு',
  totalPendingLabel: 'மொத்த நிலுவை',
  paidBadge: 'செலுத்தப்பட்டது',
  settings: 'அமைப்புகள்',
  subscription: 'சந்தா',
  dashboard: 'கணக்கு',
  language: 'மொழி',
  moreLanguages: 'மேலும்',
  chooseLanguage: 'மொழியைத் தேர்வு செய்க',
  waBillHeader: 'நிலுவை பில்',
  waBillGreeting: (c, s) => `வணக்கம் ${c},\n*${s}* கடையின் உங்கள் நிலுவை விவரம்:`,
  waTotalPending: 'மொத்த நிலுவை',
  waBillFooter: 'நன்றி! வசதிப்படும் போது செலுத்தவும்.',
  waCustomerCheckMsg: (shopName, customerName, phone, amount) =>
    `வணக்கம் ${shopName}, நான் ${customerName}${phone ? ` (${phone})` : ''}. எனது KiranaKhata நிலுவையை பார்க்கிறேன் (${amount}).`,
  checkBalanceLink: 'நிலுவை பார்',
});

const kn: Dictionary = makeRegionalDict({
  tagline: 'ನಿಮ್ಮ ಅಂಗಡಿಗೆ ಸುಲಭ ಬಾಕಿ ಖಾತೆ',
  savedToCloud: 'ಕ್ಲೌಡ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ',
  savedLocallyOffline: 'ಇಂಟರ್ನೆಟ್ ಇಲ್ಲ — ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ. ಸಿಂಕ್ ಮಾಡಲು ಇಂಟರ್ನೆಟ್ ಆನ್ ಮಾಡಿ.',
  noInternetPaymentBlocked: 'ಇಂಟರ್ನೆಟ್ ಇಲ್ಲ — ಪಾವತಿ ದಾಖಲಿಸಲು ಇಂಟರ್ನೆಟ್ ಆನ್ ಮಾಡಿ.',
  noInternetPaymentTitle: 'ಇಂಟರ್ನೆಟ್ ಅಗತ್ಯ',
  searchPlaceholder: 'ಹೆಸರು ಅಥವಾ ಫೋನ್ ಸಂಖ್ಯೆಯಿಂದ ಹುಡುಕಿ...',
  addCustomer: 'ಗ್ರಾಹಕರನ್ನು ಸೇರಿಸಿ',
  addItem: 'ವಸ್ತು ಸೇರಿಸಿ',
  recordPayment: 'ಪಾವತಿ ದಾಖಲಿಸಿ',
  markPaidFull: 'ಪಾವತಿಯಾಗಿದೆ',
  markItemPaid: 'ಪಾವತಿಯಾಗಿದೆ',
  itemPaidBadge: 'ಪಾವತಿ',
  sendOnWhatsApp: 'WhatsApp ನಲ್ಲಿ ಕಳುಹಿಸಿ',
  sendSms: 'SMS ಕಳುಹಿಸಿ',
  totalPendingLabel: 'ಒಟ್ಟು ಬಾಕಿ',
  paidBadge: 'ಪಾವತಿ',
  settings: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
  subscription: 'ಚಂದಾದಾರಿಕೆ',
  dashboard: 'ಖಾತೆ',
  language: 'ಭಾಷೆ',
  moreLanguages: 'ಇನ್ನಷ್ಟು',
  chooseLanguage: 'ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ',
  waBillHeader: 'ಬಾಕಿ ಬಿಲ್',
  waBillGreeting: (c, s) => `ನಮಸ್ಕಾರ ${c},\n*${s}* ಅಂಗಡಿಯ ನಿಮ್ಮ ಬಾಕಿ ವಿವರಗಳು:`,
  waTotalPending: 'ಒಟ್ಟು ಬಾಕಿ',
  waBillFooter: 'ಧನ್ಯವಾದಗಳು! ದಯವಿಟ್ಟು ಅನುಕೂಲವಾದಾಗ ಪಾವತಿಸಿ.',
  waCustomerCheckMsg: (shopName, customerName, phone, amount) =>
    `ನಮಸ್ಕಾರ ${shopName}, ನಾನು ${customerName}${phone ? ` (${phone})` : ''}. ನನ್ನ KiranaKhata ಬಾಕಿಯನ್ನು ನೋಡುತ್ತಿದ್ದೇನೆ (${amount}).`,
  checkBalanceLink: 'ಬಾಕಿ ನೋಡಿ',
});

const mr: Dictionary = makeRegionalDict({
  tagline: 'तुमच्या दुकानाचे सोपे उधारी खाते',
  savedToCloud: 'क्लाउडमध्ये सेव्ह झाले',
  savedLocallyOffline: 'इंटरनेट नाही — लोकलमध्ये सेव्ह केले. सिंक करण्यासाठी इंटरनेट सुरू करा.',
  noInternetPaymentBlocked: 'इंटरनेट नाही — पेमेंट पूर्ण करण्यासाठी कृपया इंटरनेट सुरू करा.',
  noInternetPaymentTitle: 'इंटरनेट आवश्यक',
  searchPlaceholder: 'नाव किंवा फोन नंबरने शोधा...',
  addCustomer: 'ग्राहक जोडा',
  addItem: 'सामान जोडा',
  recordPayment: 'पेमेंट नोंदवा',
  markPaidFull: 'जमा झाले',
  markItemPaid: 'जमा झाले',
  itemPaidBadge: 'जमा',
  sendOnWhatsApp: 'WhatsApp वर पाठवा',
  sendSms: 'SMS पाठवा',
  totalPendingLabel: 'एकूण बाकी',
  paidBadge: 'जमा',
  settings: 'सेटिंग्ज',
  subscription: 'सबस्क्रिप्शन',
  dashboard: 'खाते',
  language: 'भाषा',
  moreLanguages: 'अधिक',
  chooseLanguage: 'भाषा निवडा',
  waBillHeader: 'बाकी बिल',
  waBillGreeting: (c, s) => `नमस्कार ${c},\n*${s}* दुकानातील तुमचा बाकी तपशील:`,
  waTotalPending: 'एकूण बाकी',
  waBillFooter: 'धन्यवाद! कृपया सोयीनुसार पेमेंट करा.',
  waCustomerCheckMsg: (shopName, customerName, phone, amount) =>
    `नमस्कार ${shopName}, मी ${customerName}${phone ? ` (${phone})` : ''}. माझी KiranaKhata बाकी तपासत आहे (${amount}).`,
  checkBalanceLink: 'बाकी तपासा',
});

const bn: Dictionary = makeRegionalDict({
  tagline: 'আপনার দোকানের সহজ বাকির খাতা',
  savedToCloud: 'ক্লাউডে সেভ হয়েছে',
  savedLocallyOffline: 'ইন্টারনেট নেই — ফোনে সেভ হয়েছে। সিঙ্ক করতে ইন্টারনেট চালু করুন।',
  noInternetPaymentBlocked: 'ইন্টারনেট নেই — পেমেন্ট করতে দয়া করে ইন্টারনেট চালু করুন।',
  noInternetPaymentTitle: 'ইন্টারনেট প্রয়োজন',
  searchPlaceholder: 'নাম বা ফোন নম্বর দিয়ে খুঁজুন...',
  addCustomer: 'কাস্টমার যোগ করুন',
  addItem: 'পণ্য যোগ করুন',
  recordPayment: 'পেমেন্ট লিখুন',
  markPaidFull: 'পরিশোধিত',
  markItemPaid: 'পরিশোধিত',
  itemPaidBadge: 'পরিশোধিত',
  sendOnWhatsApp: 'WhatsApp-এ পাঠান',
  sendSms: 'SMS পাঠান',
  totalPendingLabel: 'মোট বাকি',
  paidBadge: 'পরিশোধিত',
  settings: 'সেটিংস',
  subscription: 'সাবস্ক্রিপশন',
  dashboard: 'খাতা',
  language: 'ভাষা',
  moreLanguages: 'আরও',
  chooseLanguage: 'ভাষা বেছে নিন',
  waBillHeader: 'বাকির বিল',
  waBillGreeting: (c, s) => `নমস্কার ${c},\n*${s}* থেকে আপনার বাকির বিবরণ:`,
  waTotalPending: 'মোট বাকি',
  waBillFooter: 'ধন্যবাদ! সুবিধা মতো পরিশোধ করুন।',
  waCustomerCheckMsg: (shopName, customerName, phone, amount) =>
    `নমস্কার ${shopName}, আমি ${customerName}${phone ? ` (${phone})` : ''}। আমার KiranaKhata বাকি দেখছি (${amount})।`,
  checkBalanceLink: 'বাকি দেখুন',
});

const gu: Dictionary = makeRegionalDict({
  tagline: 'તમારી દુકાનનું સરળ ઉધાર ખાતું',
  savedToCloud: 'ક્લાઉડમાં સેવ થઈ ગયું',
  savedLocallyOffline: 'ઇન્ટરનેટ નથી — ફોનમાં સેવ થયું છે. સિંક કરવા ઇન્ટરનેટ ચાલુ કરો.',
  noInternetPaymentBlocked: 'ઇન્ટરનેટ નથી — ચુકવણી પૂર્ણ કરવા ઇન્ટરનેટ ચાલુ કરો.',
  noInternetPaymentTitle: 'ઇન્ટરનેટ જરૂરી છે',
  searchPlaceholder: 'નામ અથવા ફોન નંબરથી શોધો...',
  addCustomer: 'ગ્રાહક ઉમેરો',
  addItem: 'વસ્તુ ઉમેરો',
  recordPayment: 'ચુકવણી લખો',
  markPaidFull: 'ચૂકતે થયું',
  markItemPaid: 'ચૂકતે થયું',
  itemPaidBadge: 'ચૂકતે',
  sendOnWhatsApp: 'WhatsApp પર મોકલો',
  sendSms: 'SMS મોકલો',
  totalPendingLabel: 'કુલ બાકી',
  paidBadge: 'ચૂકતે',
  settings: 'સેટિંગ્સ',
  subscription: 'સબ્સ્ક્રિપ્શન',
  dashboard: 'ખાતું',
  language: 'ભાષા',
  moreLanguages: 'વધુ',
  chooseLanguage: 'ભાષા પસંદ કરો',
  waBillHeader: 'બાકી બિલ',
  waBillGreeting: (c, s) => `નમસ્તે ${c},\n*${s}* તરફથી તમારી બાકી વિગત:`,
  waTotalPending: 'કુલ બાકી',
  waBillFooter: 'આભાર! અનુકૂળતાએ ચુકવણી કરશો.',
  waCustomerCheckMsg: (shopName, customerName, phone, amount) =>
    `નમસ્તે ${shopName}, હું ${customerName}${phone ? ` (${phone})` : ''} છું. મારી KiranaKhata બાકી જોઈ રહ્યો/રહી છું (${amount}).`,
  checkBalanceLink: 'બાકી જુઓ',
});

const DICTIONARIES: Record<Language, Dictionary> = { en, te, hi, ta, kn, mr, bn, gu };

export function getDictionary(lang: Language = 'en'): Dictionary {
  return DICTIONARIES[lang] || en;
}

function formatSettlementProofLine(
  lang: Language,
  entry: SettlementHistoryEntry | null | undefined
): string {
  if (!entry) return '';
  const dt = new Date(entry.settledAt);
  if (Number.isNaN(dt.getTime())) return '';
  const locale = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const when = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    hour: 'numeric',
    minute: '2-digit',
  }).format(dt);
  if (lang === 'te') return `చివరి పూర్తి చెల్లింపు: ${formatINR(entry.amount)} (${when})`;
  if (lang === 'hi') return `पिछला पूरा भुगतान: ${formatINR(entry.amount)} (${when})`;
  return `Last Full Paid: ${formatINR(entry.amount)} on ${when}`;
}

export function buildWhatsAppBillMessage(params: {
  lang: Language;
  shopName: string;
  customerName: string;
  totalPending: number;
  transactions: TransactionRecord[];
  lastSettledAt?: string | null;
  lastSettlement?: SettlementHistoryEntry | null;
}): string {
  const t = getDictionary(params.lang);
  const cutoffMs = params.lastSettledAt ? new Date(params.lastSettledAt).getTime() : 0;

  // Strictly include ONLY entries added AFTER Customer.lastSettledAt
  const activeCycle = params.transactions.filter((tx) => {
    if (!cutoffMs) return true;
    const txMs = new Date(tx.createdAt || tx.date).getTime();
    return Number.isNaN(txMs) || txMs > cutoffMs;
  });

  const items = activeCycle
    .slice(0, 25)
    .map((tx) => {
      const sign = tx.type === 'payment' ? '−' : '+';
      const dateStr = formatDateWithWeekday(tx.date, params.lang);
      const displayName =
        tx.type === 'item'
          ? translateItemNameForLanguage(tx.itemName, params.lang)
          : tx.itemName;
      const qtyTag =
        tx.type === 'item' && tx.quantity && tx.quantity !== 1
          ? ` (${tx.quantity}×${formatINR(tx.unitPrice ?? tx.amount / tx.quantity)})`
          : '';
      return `• ${dateStr} | ${displayName}${qtyTag}: ${sign}${formatINR(tx.amount)}`;
    })
    .join('\n');

  const proofLine = formatSettlementProofLine(params.lang, params.lastSettlement);

  return [
    `*${t.waBillHeader}* — ${params.shopName}`,
    '',
    t.waBillGreeting(params.customerName, params.shopName),
    items ? `\n${items}\n` : '',
    `*${t.waTotalPending}: ${formatINR(params.totalPending)}*`,
    proofLine || '',
    '',
    t.waBillFooter,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
}

export function buildSmsBillMessage(params: {
  lang: Language;
  shopName: string;
  customerName: string;
  totalPending: number;
  transactions: TransactionRecord[];
  lastSettledAt?: string | null;
  lastSettlement?: SettlementHistoryEntry | null;
}): string {
  const t = getDictionary(params.lang);
  const plainGreeting = t.waBillGreeting(params.customerName, params.shopName).replace(/\*/g, '');
  const cutoffMs = params.lastSettledAt ? new Date(params.lastSettledAt).getTime() : 0;

  const activeCycle = params.transactions.filter((tx) => {
    if (!cutoffMs) return true;
    const txMs = new Date(tx.createdAt || tx.date).getTime();
    return Number.isNaN(txMs) || txMs > cutoffMs;
  });

  const recent = activeCycle
    .slice(0, 6)
    .map((tx) => {
      const sign = tx.type === 'payment' ? '-' : '+';
      const displayName =
        tx.type === 'item'
          ? translateItemNameForLanguage(tx.itemName, params.lang)
          : tx.itemName;
      const qtyTag =
        tx.type === 'item' && tx.quantity && tx.quantity !== 1
          ? ` (${tx.quantity}x${formatINR(tx.unitPrice ?? tx.amount / tx.quantity)})`
          : '';
      return `${formatDateWithWeekday(tx.date, params.lang)} ${displayName}${qtyTag}: ${sign}${formatINR(tx.amount)}`;
    })
    .join(', ');

  const proofLine = formatSettlementProofLine(params.lang, params.lastSettlement);

  return [
    `${t.waBillHeader} - ${params.shopName}`,
    plainGreeting,
    recent ? `Items: ${recent}` : '',
    `${t.waTotalPending}: ${formatINR(params.totalPending)}`,
    proofLine || '',
    t.waBillFooter,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildQuickListMessage(params: {
  lang: Language;
  shopName: string;
  customerName: string;
  items: { itemName: string; quantity: number; unitPrice: number; amount: number }[];
  previousPending: number;
  newGrandTotal: number;
  plain?: boolean;
}): string {
  const { lang, shopName, customerName, items, previousPending, newGrandTotal, plain = false } =
    params;
  const listTotal = Math.round(items.reduce((acc, i) => acc + i.amount, 0) * 100) / 100;
  const b = (s: string) => (plain ? s : `*${s}*`);

  const lines = items.map((i) => {
    const name = translateItemNameForLanguage(i.itemName, lang);
    const qtyTag = i.quantity !== 1 ? ` (${i.quantity}×${formatINR(i.unitPrice)})` : '';
    return `• ${name}${qtyTag}: ${formatINR(i.amount)}`;
  });

  if (lang === 'te') {
    return [
      `${b('కొత్త సరుకుల జాబితా')} — ${shopName}`,
      `నమస్కారం ${customerName},`,
      '',
      ...lines,
      '',
      `ఈ జాబితా మొత్తం: ${formatINR(listTotal)}`,
      `పాత బాకీ: ${formatINR(previousPending)}`,
      `${b(`కొత్త మొత్తం బాకీ: ${formatINR(newGrandTotal)}`)}`,
    ].join('\n');
  }
  if (lang === 'hi') {
    return [
      `${b('नए सामान की सूची')} — ${shopName}`,
      `नमस्ते ${customerName},`,
      '',
      ...lines,
      '',
      `इस सूची का कुल: ${formatINR(listTotal)}`,
      `पिछला बकाया: ${formatINR(previousPending)}`,
      `${b(`नया कुल बकाया: ${formatINR(newGrandTotal)}`)}`,
    ].join('\n');
  }

  return [
    `${b('New Items Added')} — ${shopName}`,
    `Namaste ${customerName},`,
    '',
    ...lines,
    '',
    `This List Total: ${formatINR(listTotal)}`,
    `Previous Pending: ${formatINR(previousPending)}`,
    `${b(`New Grand Total: ${formatINR(newGrandTotal)}`)}`,
  ].join('\n');
}
