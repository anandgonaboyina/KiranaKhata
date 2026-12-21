import type { Language } from '@/types';

export interface AuthDict {
  shopkeeperTab: string;
  customerTab: string;
  loginTitle: string;
  loginSubtitle: string;
  customerLoginTitle: string;
  customerLoginSubtitle: string;
  phoneOrEmailLabel: string;
  phoneOrEmailPlaceholder: string;
  mobileOnlyLabel: string;
  mobileOnlyPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  confirmPasswordLabel: string;
  confirmPasswordPlaceholder: string;
  passwordMismatch: string;
  forgotPasswordLink: string;
  loginButton: string;
  checkBalanceButton: string;
  notRegisteredCustomer: string;
  newShopkeeper: string;
  registerFreeLink: string;
  registerTitle: string;
  registerSubtitle: string;
  shopNameLabel: string;
  shopNamePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  preferredLanguageLabel: string;
  sendOtpButton: string;
  alreadyHaveAccount: string;
  loginLink: string;
  verifyTitle: string;
  verifySubtitle: string;
  otpLabel: string;
  verifyButton: string;
  resendOtp: string;
  resendOtpIn: (s: number) => string;
  setupPhoneTitle: string;
  setupPhoneSubtitle: string;
  setupPhoneHint: string;
  saveAndOpenLedger: string;
  useDifferentAccount: string;
  resetTitle: string;
  resetSubtitleRequest: string;
  resetSubtitleVerify: string;
  sendResetOtp: string;
  newPasswordLabel: string;
  updatePasswordBtn: string;
  backToLogin: string;
}

const en: AuthDict = {
  shopkeeperTab: 'Shopkeeper',
  customerTab: 'Customer Balance',
  loginTitle: 'Welcome back',
  loginSubtitle: 'Log in with your 10-digit mobile number or registered email.',
  customerLoginTitle: 'Check Your Pending Balance',
  customerLoginSubtitle: 'No password needed. Enter the mobile number you gave at the shop.',
  phoneOrEmailLabel: 'Phone Number or Email',
  phoneOrEmailPlaceholder: 'e.g., 9876543210 or shop@gmail.com',
  mobileOnlyLabel: 'Registered Mobile Number',
  mobileOnlyPlaceholder: 'Enter 10-digit mobile number',
  passwordLabel: 'Password',
  passwordPlaceholder: 'Enter your password',
  confirmPasswordLabel: 'Confirm Password',
  confirmPasswordPlaceholder: 'Re-enter your password',
  passwordMismatch: 'Passwords do not match',
  forgotPasswordLink: 'Forgot password?',
  loginButton: 'Login to Shop',
  checkBalanceButton: 'View My Balance',
  notRegisteredCustomer:
    'This mobile number is not registered as a customer with any shopkeeper yet.',
  newShopkeeper: 'New shopkeeper?',
  registerFreeLink: 'Register free',
  registerTitle: 'Create Shop Account',
  registerSubtitle: 'Start with a 30-day free trial. Verify your email with a 6-digit OTP.',
  shopNameLabel: 'Shop Name',
  shopNamePlaceholder: 'e.g., Sri Lakshmi Kirana Store',
  emailLabel: 'Email Address',
  emailPlaceholder: 'you@gmail.com',
  preferredLanguageLabel: 'Preferred Language',
  sendOtpButton: 'Send Verification OTP',
  alreadyHaveAccount: 'Already have an account?',
  loginLink: 'Login',
  verifyTitle: 'Verify Email',
  verifySubtitle: 'Enter the 6-digit OTP sent to your email address. Valid for 10 minutes.',
  otpLabel: '6-Digit OTP',
  verifyButton: 'Verify & Continue',
  resendOtp: 'Resend OTP',
  resendOtpIn: (s) => `Resend OTP in ${s}s`,
  setupPhoneTitle: 'Add Mobile Number',
  setupPhoneSubtitle: 'Required one-time step. Used for fast login and account identification.',
  setupPhoneHint: 'You can enter with or without +91.',
  saveAndOpenLedger: 'Save & Open My Ledger',
  useDifferentAccount: 'Use a different account',
  resetTitle: 'Reset Password',
  resetSubtitleRequest: 'Enter your registered email to receive a 6-digit reset OTP.',
  resetSubtitleVerify:
    'Enter the OTP from your email and choose a new password. All old sessions will be logged out.',
  sendResetOtp: 'Send Reset OTP',
  newPasswordLabel: 'New Password',
  updatePasswordBtn: 'Update Password',
  backToLogin: 'Back to Login',
};

const te: AuthDict = {
  shopkeeperTab: 'దుకాణం యజమాని',
  customerTab: 'కస్టమర్ బాకీ',
  loginTitle: 'స్వాగతం',
  loginSubtitle: 'మీ 10 అంకెల మొబైల్ నంబర్ లేదా ఇమెయిల్‌తో లాగిన్ అవ్వండి.',
  customerLoginTitle: 'మీ బాకీ చూసుకోండి',
  customerLoginSubtitle: 'పాస్‌వర్డ్ అవసరం లేదు. దుకాణంలో ఇచ్చిన మొబైల్ నంబర్ నమోదు చేయండి.',
  phoneOrEmailLabel: 'మొబైల్ నంబర్ లేదా ఇమెయిల్',
  phoneOrEmailPlaceholder: 'ఉదా: 9876543210 లేదా shop@gmail.com',
  mobileOnlyLabel: 'నమోదైన మొబైల్ నంబర్',
  mobileOnlyPlaceholder: '10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి',
  passwordLabel: 'పాస్‌వర్డ్',
  passwordPlaceholder: 'మీ పాస్‌వర్డ్ నమోదు చేయండి',
  confirmPasswordLabel: 'పాస్‌వర్డ్ నిర్ధారించండి',
  confirmPasswordPlaceholder: 'పాస్‌వర్డ్ మళ్ళీ నమోదు చేయండి',
  passwordMismatch: 'పాస్‌వర్డ్‌లు సరిపోలడం లేదు',
  forgotPasswordLink: 'పాస్‌వర్డ్ మర్చిపోయారా?',
  loginButton: 'దుకాణంలో లాగిన్',
  checkBalanceButton: 'నా బాకీ చూడండి',
  notRegisteredCustomer: 'ఈ నంబర్ ఏ దుకాణం యజమాని వద్ద కస్టమర్‌గా నమోదు కాలేదు.',
  newShopkeeper: 'కొత్త దుకాణమా?',
  registerFreeLink: 'ఉచితంగా నమోదు',
  registerTitle: 'దుకాణం ఖాతా తెరవండి',
  registerSubtitle: '30 రోజుల ఉచిత ట్రయల్. 6 అంకెల OTPతో ఇమెయిల్ ధృవీకరించండి.',
  shopNameLabel: 'దుకాణం పేరు',
  shopNamePlaceholder: 'ఉదా: శ్రీ లక్ష్మీ కిరాణా స్టోర్',
  emailLabel: 'ఇమెయిల్ చిరునామా',
  emailPlaceholder: 'you@gmail.com',
  preferredLanguageLabel: 'భాష ఎంచుకోండి',
  sendOtpButton: 'OTP పంపండి',
  alreadyHaveAccount: 'ఇప్పటికే ఖాతా ఉందా?',
  loginLink: 'లాగిన్',
  verifyTitle: 'ఇమెయిల్ ధృవీకరించండి',
  verifySubtitle: 'మీ ఇమెయిల్‌కు వచ్చిన 6 అంకెల OTP నమోదు చేయండి (10 నిమిషాలు చెల్లుబాటు).',
  otpLabel: '6 అంకెల OTP',
  verifyButton: 'ధృవీకరించి కొనసాగండి',
  resendOtp: 'OTP మళ్ళీ పంపండి',
  resendOtpIn: (s) => `${s}సె తర్వాత OTP మళ్ళీ పంపండి`,
  setupPhoneTitle: 'మొబైల్ నంబర్ జోడించండి',
  setupPhoneSubtitle: 'ఒకసారి చేయాల్సిన ముఖ్యమైన దశ. సులభ లాగిన్ కోసం ఉపయోగపడుతుంది.',
  setupPhoneHint: '+91 తో లేదా లేకుండా నమోదు చేయవచ్చు.',
  saveAndOpenLedger: 'సేవ్ చేసి ఖాతా తెరవండి',
  useDifferentAccount: 'వేరే ఖాతా ఉపయోగించండి',
  resetTitle: 'పాస్‌వర్డ్ రీసెట్',
  resetSubtitleRequest: '6 అంకెల OTP పొందడానికి మీ నమోదైన ఇమెయిల్ నమోదు చేయండి.',
  resetSubtitleVerify: 'OTP మరియు కొత్త పాస్‌వర్డ్ నమోదు చేయండి.',
  sendResetOtp: 'రీసెట్ OTP పంపండి',
  newPasswordLabel: 'కొత్త పాస్‌వర్డ్',
  updatePasswordBtn: 'పాస్‌వర్డ్ మార్చండి',
  backToLogin: 'లాగిన్‌కు తిరిగి వెళ్ళండి',
};

const hi: AuthDict = {
  shopkeeperTab: 'दुकानदार',
  customerTab: 'ग्राहक बकाया',
  loginTitle: 'स्वागत है',
  loginSubtitle: 'अपने 10 अंकों के मोबाइल नंबर या ईमेल से लॉगिन करें।',
  customerLoginTitle: 'अपना बकाया देखें',
  customerLoginSubtitle: 'पासवर्ड की ज़रूरत नहीं। दुकान पर दिया हुआ मोबाइल नंबर डालें।',
  phoneOrEmailLabel: 'मोबाइल नंबर या ईमेल',
  phoneOrEmailPlaceholder: 'जैसे: 9876543210 या shop@gmail.com',
  mobileOnlyLabel: 'पंजीकृत मोबाइल नंबर',
  mobileOnlyPlaceholder: '10 अंकों का मोबाइल नंबर डालें',
  passwordLabel: 'पासवर्ड',
  passwordPlaceholder: 'अपना पासवर्ड डालें',
  confirmPasswordLabel: 'पासवर्ड की पुष्टि करें',
  confirmPasswordPlaceholder: 'पासवर्ड दोबारा डालें',
  passwordMismatch: 'पासवर्ड मेल नहीं खा रहे हैं',
  forgotPasswordLink: 'पासवर्ड भूल गए?',
  loginButton: 'दुकान में लॉगिन करें',
  checkBalanceButton: 'मेरा बकाया देखें',
  notRegisteredCustomer: 'यह मोबाइल नंबर अभी किसी भी दुकानदार के पास ग्राहक के रूप में दर्ज नहीं है।',
  newShopkeeper: 'नई दुकान है?',
  registerFreeLink: 'मुफ़्त रजिस्टर करें',
  registerTitle: 'दुकान खाता बनाएँ',
  registerSubtitle: '30 दिन का फ्री ट्रायल। 6 अंकों के OTP से ईमेल सत्यापित करें।',
  shopNameLabel: 'दुकान का नाम',
  shopNamePlaceholder: 'जैसे: श्री लक्ष्मी किराना स्टोर',
  emailLabel: 'ईमेल पता',
  emailPlaceholder: 'you@gmail.com',
  preferredLanguageLabel: 'पसंदीदा भाषा',
  sendOtpButton: 'सत्यापन OTP भेजें',
  alreadyHaveAccount: 'पहले से खाता है?',
  loginLink: 'लॉगिन',
  verifyTitle: 'ईमेल सत्यापित करें',
  verifySubtitle: 'आपके ईमेल पर भेजा गया 6 अंकों का OTP दर्ज करें (10 मिनट वैध)।',
  otpLabel: '6 अंकों का OTP',
  verifyButton: 'सत्यापित करें और आगे बढ़ें',
  resendOtp: 'OTP दोबारा भेजें',
  resendOtpIn: (s) => `${s} सेकंड बाद OTP भेजें`,
  setupPhoneTitle: 'मोबाइल नंबर जोड़ें',
  setupPhoneSubtitle: 'एक बार का ज़रूरी कदम। तेज़ लॉगिन के लिए उपयोग होता है।',
  setupPhoneHint: '+91 के साथ या बिना डाल सकते हैं।',
  saveAndOpenLedger: 'सेव करें और खाता खोलें',
  useDifferentAccount: 'दूसरा खाता उपयोग करें',
  resetTitle: 'पासवर्ड रीसेट करें',
  resetSubtitleRequest: '6 अंकों का रीसेट OTP पाने के लिए अपना ईमेल डालें।',
  resetSubtitleVerify: 'OTP और नया पासवर्ड डालें।',
  sendResetOtp: 'रीसेट OTP भेजें',
  newPasswordLabel: 'नया पासवर्ड',
  updatePasswordBtn: 'पासवर्ड बदलें',
  backToLogin: 'लॉगिन पर वापस जाएँ',
};

const partial = (ov: Partial<AuthDict>): AuthDict => ({ ...en, ...ov });

const ta = partial({
  shopkeeperTab: 'கடைக்காரர்',
  customerTab: 'வாடிக்கையாளர் நிலுவை',
  loginTitle: 'வருக',
  phoneOrEmailLabel: 'மொபைல் எண் அல்லது மின்னஞ்சல்',
  mobileOnlyLabel: 'பதிவு செய்த மொபைல் எண்',
  passwordLabel: 'கடவுச்சொல்',
  confirmPasswordLabel: 'கடவுச்சொல்லை உறுதிப்படுத்துக',
  loginButton: 'உள்நுழைக',
  checkBalanceButton: 'நிலுவை பார்க்கவும்',
  notRegisteredCustomer: 'இந்த எண் எந்தக் கடையிலும் வாடிக்கையாளராகப் பதிவு செய்யப்படவில்லை.',
  registerTitle: 'கடை கணக்கைத் தொடங்குங்கள்',
  shopNameLabel: 'கடை பெயர்',
  preferredLanguageLabel: 'மொழி',
});

const kn = partial({
  shopkeeperTab: 'ಅಂಗಡಿಯವರು',
  customerTab: 'ಗ್ರಾಹಕರ ಬಾಕಿ',
  loginTitle: 'ಸ್ವಾಗತ',
  phoneOrEmailLabel: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಅಥವಾ ಇಮೇಲ್',
  mobileOnlyLabel: 'ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
  passwordLabel: 'ಪಾಸ್‌ವರ್ಡ್',
  confirmPasswordLabel: 'ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ',
  loginButton: 'ಲಾಗಿನ್ ಮಾಡಿ',
  checkBalanceButton: 'ನನ್ನ ಬಾಕಿ ನೋಡಿ',
  notRegisteredCustomer: 'ಈ ಸಂಖ್ಯೆ ಯಾವುದೇ ಅಂಗಡಿಯವರ ಬಳಿ ಗ್ರಾಹಕರಾಗಿ ನೋಂದಾಯಿಸಲ್ಪಟ್ಟಿಲ್ಲ.',
  registerTitle: 'ಅಂಗಡಿ ಖಾತೆ ತೆರೆಯಿರಿ',
  shopNameLabel: 'ಅಂಗಡಿ ಹೆಸರು',
  preferredLanguageLabel: 'ಭಾಷೆ',
});

const mr = partial({
  shopkeeperTab: 'दुकानदार',
  customerTab: 'ग्राहक बाकी',
  loginTitle: 'स्वागत आहे',
  phoneOrEmailLabel: 'मोबाईल नंबर किंवा ईमेल',
  mobileOnlyLabel: 'नोंदणीकृत मोबाईल नंबर',
  passwordLabel: 'पासवर्ड',
  confirmPasswordLabel: 'पासवर्ड पुन्हा टाका',
  loginButton: 'लॉगिन करा',
  checkBalanceButton: 'माझी बाकी पहा',
  notRegisteredCustomer: 'हा मोबाईल नंबर कोणत्याही दुकानदाराकडे ग्राहक म्हणून नोंदणीकृत नाही.',
  registerTitle: 'दुकान खाते उघडा',
  shopNameLabel: 'दुकानाचे नाव',
  preferredLanguageLabel: 'भाषा',
});

const bn = partial({
  shopkeeperTab: 'দোকানদার',
  customerTab: 'কাস্টমার বাকি',
  loginTitle: 'স্বাগতম',
  phoneOrEmailLabel: 'মোবাইল নম্বর বা ইমেল',
  mobileOnlyLabel: 'নিবন্ধিত মোবাইল নম্বর',
  passwordLabel: 'পাসওয়ার্ড',
  confirmPasswordLabel: 'পাসওয়ার্ড নিশ্চিত করুন',
  loginButton: 'লগইন করুন',
  checkBalanceButton: 'আমার বাকি দেখুন',
  notRegisteredCustomer: 'এই নম্বরটি কোনো দোকানদারের কাছে কাস্টমার হিসেবে নিবন্ধিত নয়।',
  registerTitle: 'দোকানের অ্যাকাউন্ট খুলুন',
  shopNameLabel: 'দোকানের নাম',
  preferredLanguageLabel: 'ভাষা',
});

const gu = partial({
  shopkeeperTab: 'દુકાનદાર',
  customerTab: 'ગ્રાહક બાકી',
  loginTitle: 'સ્વાગત છે',
  phoneOrEmailLabel: 'મોબાઇલ નંબર અથવા ઇમેઇલ',
  mobileOnlyLabel: 'નોંધાયેલ મોબાઇલ નંબર',
  passwordLabel: 'પાસવર્ડ',
  confirmPasswordLabel: 'પાસવર્ડ ફરી લખો',
  loginButton: 'લોગિન કરો',
  checkBalanceButton: 'મારી બાકી જુઓ',
  notRegisteredCustomer: 'આ નંબર કોઈ પણ દુકાનદાર પાસે ગ્રાહક તરીકે નોંધાયેલ નથી.',
  registerTitle: 'દુકાન ખાતું બનાવો',
  shopNameLabel: 'દુકાનનું નામ',
  preferredLanguageLabel: 'ભાષા',
});

const MAP: Record<Language, AuthDict> = { en, te, hi, ta, kn, mr, bn, gu };

export function getAuthDict(lang: Language = 'en'): AuthDict {
  return MAP[lang] || en;
}
