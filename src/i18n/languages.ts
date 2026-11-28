import { LanguageOption } from '../types/wastewise';

// English + all 22 scheduled Indian languages (Eighth Schedule of the Constitution of India)
// Only English (default), Tamil, and Hindi are active in this MVP; the other 20 are marked Coming Soon.
export const ALL_LANGUAGES: LanguageOption[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', supported: true },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', supported: true },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', supported: true },
  { code: 'as', englishName: 'Assamese', nativeName: 'অসমীয়া', supported: false },
  { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', supported: false },
  { code: 'brx', englishName: 'Bodo', nativeName: 'बड़ो', supported: false },
  { code: 'doi', englishName: 'Dogri', nativeName: 'डोगरी', supported: false },
  { code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી', supported: false },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', supported: false },
  { code: 'ks', englishName: 'Kashmiri', nativeName: 'कॉशुर / کٲشُر', supported: false },
  { code: 'kok', englishName: 'Konkani', nativeName: 'कोंकणी', supported: false },
  { code: 'mai', englishName: 'Maithili', nativeName: 'मैथिली', supported: false },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', supported: false },
  { code: 'mni', englishName: 'Manipuri (Meitei)', nativeName: 'মৈতৈলোন্', supported: false },
  { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', supported: false },
  { code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली', supported: false },
  { code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', supported: false },
  { code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', supported: false },
  { code: 'sa', englishName: 'Sanskrit', nativeName: 'संस्कृतम्', supported: false },
  { code: 'sat', englishName: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', supported: false },
  { code: 'sd', englishName: 'Sindhi', nativeName: 'سنڌي / सिन्धी', supported: false },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', supported: false },
  { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', supported: false },
];
