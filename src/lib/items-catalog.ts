import type { Language } from '@/types';

export type CatalogCategoryId =
  | 'all'
  | 'grains'
  | 'oils'
  | 'spices'
  | 'snacks'
  | 'cleaning'
  | 'drinks'
  | 'dairy'
  | 'personal';

export interface CatalogCategory {
  id: CatalogCategoryId;
  icon: string;
  en: string;
  te: string;
  hi: string;
}

export interface CatalogItem {
  id: string;
  category: Exclude<CatalogCategoryId, 'all'>;
  icon: string;
  en: string;
  te: string;
  hi: string;
  aliases: string[];
}

export const QUICK_UNIT_CHIPS = ['250g', '500g', '1kg', '1L', '1pkt'] as const;

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  { id: 'all', icon: '🧺', en: 'All', te: 'అన్నీ', hi: 'सभी' },
  { id: 'grains', icon: '🍚', en: 'Grains & Dal', te: 'బియ్యం & పప్పులు', hi: 'अनाज & दाल' },
  { id: 'oils', icon: '🛢️', en: 'Oils & Ghee', te: 'నూనె & నెయ్యి', hi: 'तेल & घी' },
  { id: 'spices', icon: '🌶️', en: 'Powders & Spices', te: 'పొడులు & మసాలాలు', hi: 'मसाले & पाउडर' },
  { id: 'snacks', icon: '📦', en: 'Packets & Snacks', te: 'ప్యాకెట్లు & స్నాక్స్', hi: 'पैकेट & स्नैक्स' },
  { id: 'cleaning', icon: '🧼', en: 'Soaps & Cleaning', te: 'సబ్బులు & క్లీనింగ్', hi: 'साबुन & सफाई' },
  { id: 'drinks', icon: '🥤', en: 'Drinks', te: 'కూల్ డ్రింక్స్', hi: 'पेय / ड्रिंक्स' },
  { id: 'dairy', icon: '🥛', en: 'Dairy & Eggs', te: 'పాలు & గుడ్లు', hi: 'दूध & अंडे' },
  { id: 'personal', icon: '🪥', en: 'Personal Care', te: 'పర్సనల్ కేర్', hi: 'पर्सनल केयर' },
];

export const KIRANA_CATALOG: CatalogItem[] = [
  // Grains & Dal (18)
  { id: 'rice', category: 'grains', icon: '🍚', en: 'Rice', te: 'బియ్యం', hi: 'चावल', aliases: ['biyyam', 'chawal', 'rice', 'sona masoori'] },
  { id: 'toor_dal', category: 'grains', icon: '🥣', en: 'Toor Dal', te: 'కందిపప్పు', hi: 'तुअर दाल', aliases: ['kandipappu', 'pappu', 'toor', 'arhar', 'dal', 'daal'] },
  { id: 'moong_dal', category: 'grains', icon: '🥣', en: 'Moong Dal', te: 'పెసరపప్పు', hi: 'मूंग दाल', aliases: ['pesarapappu', 'moong', 'mung'] },
  { id: 'urad_dal', category: 'grains', icon: '🥣', en: 'Urad Dal', te: 'మినపప్పు', hi: 'उड़द दाल', aliases: ['minapappu', 'minapa', 'urad'] },
  { id: 'chana_dal', category: 'grains', icon: '🥣', en: 'Chana Dal', te: 'శనగపప్పు', hi: 'चना दाल', aliases: ['senagapappu', 'chana', 'gram dal'] },
  { id: 'roasted_chana', category: 'grains', icon: '🥜', en: 'Roasted Chana', te: 'పుట్నాలు', hi: 'भुना चना', aliases: ['putnalu', 'pottukadalai', 'daliya'] },
  { id: 'peanuts', category: 'grains', icon: '🥜', en: 'Peanuts', te: 'వేరుశనగ / పల్లీలు', hi: 'मूंगफली', aliases: ['pallilu', 'palli', 'groundnut', 'moongfali'] },
  { id: 'atta', category: 'grains', icon: '🌾', en: 'Wheat Flour', te: 'గోధుమపిండి', hi: 'आटा', aliases: ['godhumapindi', 'atta', 'aata', 'wheat'] },
  { id: 'maida', category: 'grains', icon: '🌾', en: 'Maida', te: 'మైదా', hi: 'मैदा', aliases: ['maida', 'refined flour'] },
  { id: 'besan', category: 'grains', icon: '🌾', en: 'Besan', te: 'శనగపిండి', hi: 'बेसन', aliases: ['senagapindi', 'besan', 'gram flour'] },
  { id: 'rice_flour', category: 'grains', icon: '🌾', en: 'Rice Flour', te: 'బియ్యప్పిండి', hi: 'चावल का आटा', aliases: ['biyyappindi', 'chawal atta'] },
  { id: 'rava', category: 'grains', icon: '🌾', en: 'Rava / Sooji', te: 'రవ్వ', hi: 'सूजी / रवा', aliases: ['ravva', 'suji', 'sooji', 'upma rava'] },
  { id: 'idli_rava', category: 'grains', icon: '🍚', en: 'Idli Rava', te: 'ఇడ్లీ రవ్వ', hi: 'इडली रवा', aliases: ['idli ravva'] },
  { id: 'poha', category: 'grains', icon: '🍚', en: 'Poha', te: 'అటుకులు', hi: 'पोहा', aliases: ['atukulu', 'aval', 'poha', 'chivda'] },
  { id: 'ragi_flour', category: 'grains', icon: '🌾', en: 'Ragi Flour', te: 'రాగిపిండి', hi: 'रागी आटा', aliases: ['ragipindi', 'ragi', 'nachni'] },
  { id: 'jowar_flour', category: 'grains', icon: '🌾', en: 'Jowar Flour', te: 'జొన్నపిండి', hi: 'ज्वार आटा', aliases: ['jonnapindi', 'jowar'] },
  { id: 'vermicelli', category: 'grains', icon: '🍜', en: 'Semiya', te: 'సేమియా', hi: 'सेवई', aliases: ['semiya', 'sewai', 'vermicelli'] },
  { id: 'sago', category: 'grains', icon: '⚪', en: 'Sabudana', te: 'సగ్గుబియ్యం', hi: 'साबूदाना', aliases: ['saggubiyyam', 'sago', 'sabudana'] },

  // Oils & Ghee (7)
  { id: 'cooking_oil', category: 'oils', icon: '🛢️', en: 'Cooking Oil', te: 'వంట నూనె', hi: 'खाना बनाने का तेल', aliases: ['nune', 'noone', 'tel', 'oil', 'sunflower'] },
  { id: 'groundnut_oil', category: 'oils', icon: '🛢️', en: 'Groundnut Oil', te: 'వేరుశనగ నూనె', hi: 'मूंगफली तेल', aliases: ['palli nune', 'peanut oil'] },
  { id: 'mustard_oil', category: 'oils', icon: '🛢️', en: 'Mustard Oil', te: 'ఆవాల నూనె', hi: 'सरसों का तेल', aliases: ['sarson tel', 'aavala nune'] },
  { id: 'sesame_oil', category: 'oils', icon: '🛢️', en: 'Sesame Oil', te: 'నువ్వుల నూనె', hi: 'तिल का तेल', aliases: ['nuvvula nune', 'gingelly', 'til tel'] },
  { id: 'coconut_oil', category: 'oils', icon: '🥥', en: 'Coconut Oil', te: 'కొబ్బరి నూనె', hi: 'नारियल तेल', aliases: ['kobbari nune', 'nariyal tel'] },
  { id: 'ghee', category: 'oils', icon: '🧈', en: 'Ghee', te: 'నెయ్యి', hi: 'घी', aliases: ['neyyi', 'ghee', 'desi ghee'] },
  { id: 'vanaspati', category: 'oils', icon: '🧈', en: 'Dalda / Vanaspati', te: 'డాల్డా', hi: 'डालडा / वनस्पति', aliases: ['dalda', 'vanaspati'] },

  // Powders & Spices (21)
  { id: 'sugar', category: 'spices', icon: '🧂', en: 'Sugar', te: 'చక్కెర / పంచదార', hi: 'चीनी', aliases: ['chakkera', 'panchadara', 'cheeni', 'chini', 'sugar', 'shakkar'] },
  { id: 'jaggery', category: 'spices', icon: '🟫', en: 'Jaggery', te: 'బెల్లం', hi: 'गुड़', aliases: ['bellam', 'gud', 'jaggery'] },
  { id: 'salt', category: 'spices', icon: '🧂', en: 'Salt', te: 'ఉప్పు', hi: 'नमक', aliases: ['uppu', 'namak', 'salt'] },
  { id: 'rock_salt', category: 'spices', icon: '🧂', en: 'Rock Salt', te: 'కల్లుప్పు', hi: 'सेंधा नमक', aliases: ['kalluppu', 'sendha namak'] },
  { id: 'chilli_powder', category: 'spices', icon: '🌶️', en: 'Chilli Powder', te: 'కారం', hi: 'लाल मिर्च पाउडर', aliases: ['karam', 'kaaram', 'mirch', 'mirchi', 'red chilli'] },
  { id: 'turmeric', category: 'spices', icon: '🟡', en: 'Turmeric Powder', te: 'పసుపు', hi: 'हल्दी', aliases: ['pasupu', 'haldi', 'turmeric'] },
  { id: 'coriander_powder', category: 'spices', icon: '🌿', en: 'Coriander Powder', te: 'ధనియాల పొడి', hi: 'धनिया पाउडर', aliases: ['dhaniyala podi', 'dhaniya', 'dhania'] },
  { id: 'cumin', category: 'spices', icon: '🌿', en: 'Cumin / Jeera', te: 'జీలకర్ర', hi: 'जीरा', aliases: ['jeelakarra', 'jeera', 'jira'] },
  { id: 'mustard_seeds', category: 'spices', icon: '🌿', en: 'Mustard Seeds', te: 'ఆవాలు', hi: 'राई / सरसों', aliases: ['aavalu', 'rai', 'sarson'] },
  { id: 'fenugreek', category: 'spices', icon: '🌿', en: 'Fenugreek / Methi', te: 'మెంతులు', hi: 'मेथी दाना', aliases: ['menthulu', 'methi'] },
  { id: 'pepper', category: 'spices', icon: '⚫', en: 'Black Pepper', te: 'మిరియాలు', hi: 'काली मिर्च', aliases: ['miriyalu', 'kali mirch'] },
  { id: 'garam_masala', category: 'spices', icon: '🌶️', en: 'Garam Masala', te: 'గరం మసాలా', hi: 'गरम मसाला', aliases: ['garam masala', 'masala'] },
  { id: 'chicken_masala', category: 'spices', icon: '🍗', en: 'Chicken Masala', te: 'చికెన్ మసాలా', hi: 'चिकन मसाला', aliases: ['chicken masala'] },
  { id: 'sambar_powder', category: 'spices', icon: '🥣', en: 'Sambar Powder', te: 'సాంబార్ పొడి', hi: 'सांभर पाउडर', aliases: ['sambar podi', 'rasam podi'] },
  { id: 'tamarind', category: 'spices', icon: '🟤', en: 'Tamarind', te: 'చింతపండు', hi: 'इमली', aliases: ['chintapandu', 'imli', 'tamarind'] },
  { id: 'ginger_garlic_paste', category: 'spices', icon: '🧄', en: 'Ginger Garlic Paste', te: 'అల్లం వెల్లుల్లి పేస్ట్', hi: 'अदरक लहसुन पेस्ट', aliases: ['allam vellulli', 'ginger garlic'] },
  { id: 'cardamom', category: 'spices', icon: '🌿', en: 'Cardamom / Elaichi', te: 'యాలకులు', hi: 'इलायची', aliases: ['yalukulu', 'elaichi'] },
  { id: 'cloves', category: 'spices', icon: '🌿', en: 'Cloves', te: 'లవంగాలు', hi: 'लौंग', aliases: ['lavangalu', 'laung'] },
  { id: 'tea_powder', category: 'spices', icon: '🍵', en: 'Tea Powder', te: 'టీ పొడి', hi: 'चायपत्ती', aliases: ['tea podi', 'chai', 'chaipatti', 'tea'] },
  { id: 'coffee_powder', category: 'spices', icon: '☕', en: 'Coffee Powder', te: 'కాఫీ పొడి', hi: 'कॉफी पाउडर', aliases: ['coffee podi', 'coffee'] },
  { id: 'baking_soda', category: 'spices', icon: '🧂', en: 'Cooking Soda', te: 'వంట సోడా', hi: 'मीठा सोडा', aliases: ['vanta soda', 'soda', 'baking soda'] },

  // Packets & Snacks (16)
  { id: 'biscuits', category: 'snacks', icon: '🍪', en: 'Biscuit Packet', te: 'బిస్కెట్ ప్యాకెట్', hi: 'बिस्किट पैकेट', aliases: ['biscuit', 'biscuits', 'bisket'] },
  { id: 'cream_biscuits', category: 'snacks', icon: '🍪', en: 'Cream Biscuits', te: 'క్రీమ్ బిస్కెట్', hi: 'क्रीम बिस्किट', aliases: ['cream biscuit'] },
  { id: 'noodles', category: 'snacks', icon: '🍜', en: 'Noodles Packet', te: 'నూడుల్స్ ప్యాకెట్', hi: 'नूडल्स पैकेट', aliases: ['noodles', 'maggi', 'instant noodles'] },
  { id: 'chips', category: 'snacks', icon: '🥔', en: 'Chips Packet', te: 'చిప్స్ ప్యాకెట్', hi: 'चिप्स पैकेट', aliases: ['chips', 'wafer', 'lays'] },
  { id: 'mixture', category: 'snacks', icon: '📦', en: 'Mixture / Namkeen', te: 'మిక్చర్', hi: 'मिक्चर / नमकीन', aliases: ['mixture', 'namkeen', 'sev', 'bhujia'] },
  { id: 'murukulu', category: 'snacks', icon: '🥨', en: 'Murukku / Chakli', te: 'మురుకులు / చక్లి', hi: 'चकली / मुरुक्कू', aliases: ['murukulu', 'chakli'] },
  { id: 'rusk', category: 'snacks', icon: '🍞', en: 'Rusk Packet', te: 'రస్క్ ప్యాకెట్', hi: 'रस्क / टोस्ट', aliases: ['rusk', 'toast'] },
  { id: 'bread', category: 'snacks', icon: '🍞', en: 'Bread', te: 'బ్రెడ్', hi: 'ब्रेड', aliases: ['bread', 'pav'] },
  { id: 'bun', category: 'snacks', icon: '🥐', en: 'Bun', te: 'బన్', hi: 'बन', aliases: ['bun', 'cream bun'] },
  { id: 'cake', category: 'snacks', icon: '🧁', en: 'Cup Cake', te: 'కేక్', hi: 'केक', aliases: ['cake', 'plum cake'] },
  { id: 'chocolate', category: 'snacks', icon: '🍫', en: 'Chocolate', te: 'చాక్లెట్', hi: 'चॉकलेट', aliases: ['chocolate', 'choco', 'dairy milk'] },
  { id: 'candy', category: 'snacks', icon: '🍬', en: 'Toffee / Candy', te: 'చాక్లెట్ / టాఫీ', hi: 'टॉफी / कैंडी', aliases: ['toffee', 'candy', 'mint'] },
  { id: 'popcorn', category: 'snacks', icon: '🍿', en: 'Popcorn', te: 'పాప్‌కార్న్', hi: 'पॉपकॉर्न', aliases: ['popcorn', 'corn'] },
  { id: 'papad', category: 'snacks', icon: '📦', en: 'Papad / Appadam', te: 'అప్పడం', hi: 'पापड़', aliases: ['appadam', 'papad'] },
  { id: 'pickle', category: 'snacks', icon: '🫙', en: 'Pickle Packet', te: 'పచ్చడి', hi: 'अचार', aliases: ['pachadi', 'achar', 'pickle'] },
  { id: 'ketchup', category: 'snacks', icon: '🍅', en: 'Tomato Sauce', te: 'టమాటా సాస్', hi: 'टमाटर सॉस', aliases: ['sauce', 'ketchup', 'jam'] },

  // Soaps & Cleaning (13)
  { id: 'bath_soap', category: 'cleaning', icon: '🧼', en: 'Bath Soap', te: 'స్నానం సబ్బు', hi: 'नहाने का साबुन', aliases: ['sabbu', 'snanam sabbu', 'soap', 'sabun'] },
  { id: 'washing_soap', category: 'cleaning', icon: '🧼', en: 'Washing Soap', te: 'బట్టల సబ్బు', hi: 'कपड़े का साबुन', aliases: ['battala sabbu', 'detergent bar', 'washing soap'] },
  { id: 'detergent_powder', category: 'cleaning', icon: '🧺', en: 'Detergent Powder', te: 'సర్ఫ్ / వాషింగ్ పౌడర్', hi: 'सर्फ / डिटर्जेंट', aliases: ['surf', 'washing powder', 'detergent'] },
  { id: 'liquid_detergent', category: 'cleaning', icon: '🧴', en: 'Liquid Detergent', te: 'లిక్విడ్ వాష్', hi: 'लिक्विड डिटर्जेंट', aliases: ['liquid wash', 'fabric wash'] },
  { id: 'dishwash_bar', category: 'cleaning', icon: '🧽', en: 'Dishwash Bar', te: 'గిన్నెల సబ్బు', hi: 'बर्तन साबुन', aliases: ['ginnela sabbu', 'vim', 'dish bar'] },
  { id: 'dishwash_liquid', category: 'cleaning', icon: '🧴', en: 'Dishwash Liquid', te: 'గిన్నెల లిక్విడ్', hi: 'बर्तन लिक्विड', aliases: ['dish liquid', 'vim liquid'] },
  { id: 'scrub_pad', category: 'cleaning', icon: '🧽', en: 'Scrub Pad', te: 'పీచు / స్క్రబర్', hi: 'स्क्रबर / जूना', aliases: ['pechu', 'scrubber', 'scrub'] },
  { id: 'floor_cleaner', category: 'cleaning', icon: '🧹', en: 'Floor Cleaner', te: 'ఫినాయిల్ / ఫ్లోర్ క్లీనర్', hi: 'फिनाइल / फ्लोर क्लीनर', aliases: ['phenyle', 'phenyl', 'lizol', 'floor'] },
  { id: 'toilet_cleaner', category: 'cleaning', icon: '🧴', en: 'Toilet Cleaner', te: 'టాయిలెట్ క్లీనర్', hi: 'टॉयलेट क्लीनर', aliases: ['harpic', 'toilet cleaner'] },
  { id: 'agarbatti', category: 'cleaning', icon: '🪔', en: 'Agarbatti', te: 'అగరుబత్తి', hi: 'अगरबत्ती', aliases: ['agarbatti', 'incense'] },
  { id: 'matchbox', category: 'cleaning', icon: '🔥', en: 'Matchbox', te: 'అగ్గిపెట్టె', hi: 'माचिस', aliases: ['aggipette', 'machis', 'matchbox'] },
  { id: 'camphor', category: 'cleaning', icon: '🪔', en: 'Camphor / Kapoor', te: 'కర్పూరం', hi: 'कपूर', aliases: ['karpuram', 'kapoor', 'camphor'] },
  { id: 'mosquito_coil', category: 'cleaning', icon: '🌀', en: 'Mosquito Coil', te: 'దోమల కాయిల్', hi: 'मच्छर कॉइल', aliases: ['domala coil', 'goodknight', 'coil', 'allout'] },

  // Drinks (8)
  { id: 'cool_drink', category: 'drinks', icon: '🥤', en: 'Cool Drink', te: 'కూల్ డ్రింక్', hi: 'कोल्ड ड्रिंक', aliases: ['cool drink', 'cold drink', 'soft drink', 'soda'] },
  { id: 'juice', category: 'drinks', icon: '🧃', en: 'Fruit Juice', te: 'జ్యూస్', hi: 'जूस', aliases: ['juice', 'mango drink', 'frooti', 'maaza'] },
  { id: 'water_bottle', category: 'drinks', icon: '💧', en: 'Water Bottle', te: 'వాటర్ బాటిల్', hi: 'पानी की बोतल', aliases: ['water', 'bottle', 'pani', 'neellu'] },
  { id: 'soda', category: 'drinks', icon: '🥤', en: 'Soda Bottle', te: 'సోడా', hi: 'सोडा', aliases: ['soda', 'kinley'] },
  { id: 'lassi', category: 'drinks', icon: '🥛', en: 'Lassi / Buttermilk', te: 'మజ్జిగ / లస్సీ', hi: 'लस्सी / छाछ', aliases: ['majjiga', 'lassi', 'chaas', 'buttermilk'] },
  { id: 'energy_drink', category: 'drinks', icon: '⚡', en: 'Glucose / Health Drink', te: 'గ్లూకోజ్ / హెల్త్ డ్రింక్', hi: 'ग्लूकोज़ / हेल्थ ड्रिंक', aliases: ['glucose', 'glucon', 'boost', 'horlicks'] },
  { id: 'rose_syrup', category: 'drinks', icon: '🍷', en: 'Sharbat / Syrup', te: 'షర్బత్', hi: 'शरबत', aliases: ['sharbat', 'syrup', 'nannari'] },
  { id: 'coconut_water', category: 'drinks', icon: '🥥', en: 'Coconut Water', te: 'కొబ్బరి నీళ్లు', hi: 'नारियल पानी', aliases: ['kobbari neellu', 'nariyal pani'] },

  // Dairy & Eggs (8)
  { id: 'milk', category: 'dairy', icon: '🥛', en: 'Milk', te: 'పాలు', hi: 'दूध', aliases: ['paalu', 'palu', 'doodh', 'milk'] },
  { id: 'curd', category: 'dairy', icon: '🥣', en: 'Curd / Dahi', te: 'పెరుగు', hi: 'दही', aliases: ['perugu', 'dahi', 'curd'] },
  { id: 'eggs', category: 'dairy', icon: '🥚', en: 'Eggs', te: 'గుడ్లు', hi: 'अंडे', aliases: ['gudlu', 'guddu', 'ande', 'anda', 'egg', 'eggs'] },
  { id: 'paneer', category: 'dairy', icon: '🧀', en: 'Paneer', te: 'పనీర్', hi: 'पनीर', aliases: ['paneer', 'panir'] },
  { id: 'butter', category: 'dairy', icon: '🧈', en: 'Butter', te: 'వెన్న / బటర్', hi: 'मक्खन / बटर', aliases: ['venna', 'butter', 'makkhan'] },
  { id: 'cheese', category: 'dairy', icon: '🧀', en: 'Cheese', te: 'చీజ్', hi: 'चीज़', aliases: ['cheese'] },
  { id: 'milk_powder', category: 'dairy', icon: '🥛', en: 'Milk Powder', te: 'పాల పొడి', hi: 'दूध पाउडर', aliases: ['pala podi', 'milk powder'] },
  { id: 'condensed_milk', category: 'dairy', icon: '🥫', en: 'Condensed Milk', te: 'మిల్క్‌మెయిడ్', hi: 'कंडेंस्ड मिल्क', aliases: ['milkmaid'] },

  // Personal Care (11)
  { id: 'toothpaste', category: 'personal', icon: '🪥', en: 'Toothpaste', te: 'పేస్ట్', hi: 'टूथपेस्ट', aliases: ['paste', 'toothpaste', 'colgate', 'manjan'] },
  { id: 'toothbrush', category: 'personal', icon: '🪥', en: 'Toothbrush', te: 'టూత్‌బ్రష్', hi: 'टूथब्रश', aliases: ['brush', 'toothbrush'] },
  { id: 'shampoo', category: 'personal', icon: '🧴', en: 'Shampoo', te: 'షాంపూ', hi: 'शैंपू', aliases: ['shampoo', 'sachet'] },
  { id: 'hair_oil', category: 'personal', icon: '🧴', en: 'Hair Oil', te: 'తల నూనె', hi: 'बालों का तेल', aliases: ['tala nune', 'hair oil', 'parachute'] },
  { id: 'face_wash', category: 'personal', icon: '🧴', en: 'Face Wash', te: 'ఫేస్ వాష్', hi: 'फेस वॉश', aliases: ['face wash', 'facewash'] },
  { id: 'face_cream', category: 'personal', icon: '🧴', en: 'Face Cream', te: 'క్రీమ్', hi: 'क्रीम', aliases: ['cream', 'lotion'] },
  { id: 'talcum_powder', category: 'personal', icon: '🧴', en: 'Talcum Powder', te: 'పౌడర్', hi: 'पाउडर', aliases: ['powder', 'ponds', 'talc'] },
  { id: 'razor', category: 'personal', icon: '🪒', en: 'Shaving Blade / Razor', te: 'బ్లేడ్ / రేజర్', hi: 'ब्लेड / रेज़र', aliases: ['blade', 'razor', 'shaving'] },
  { id: 'tissue', category: 'personal', icon: '🧻', en: 'Tissue / Napkin', te: 'టిష్యూ', hi: 'टिश्यू', aliases: ['tissue', 'napkin'] },
  { id: 'sanitary_pad', category: 'personal', icon: '📦', en: 'Sanitary Pads', te: 'ప్యాడ్లు', hi: 'सैनिटरी पैड', aliases: ['pads', 'napkins', 'whisper', 'stayfree'] },
  { id: 'bandaid', category: 'personal', icon: '🩹', en: 'Band-Aid', te: 'బ్యాండేజ్', hi: 'बैंड-एड', aliases: ['bandaid', 'bandage', 'plaster'] },
];

export function getCatalogLabel(item: CatalogItem, lang: Language): string {
  if (lang === 'te') return item.te;
  if (lang === 'hi') return item.hi;
  return item.en;
}

export function getCategoryLabel(cat: CatalogCategory, lang: Language): string {
  if (lang === 'te') return cat.te;
  if (lang === 'hi') return cat.hi;
  return cat.en;
}

export interface AutocompleteSuggestion {
  key: string;
  label: string;
  secondary?: string;
  icon: string;
  isCustom: boolean;
  isRecent: boolean;
  lastPrice?: number;
  catalogId?: string;
}

/**
 * In-memory autocomplete capped at top 6 suggestions.
 * Priority: recently used -> starts with query -> contains query.
 */
export function searchKiranaItems(params: {
  query: string;
  language: Language;
  customItems: string[];
  recentKeys: string[];
  lastPrices: Record<string, number>;
  limit?: number;
}): AutocompleteSuggestion[] {
  const { query, language, customItems, recentKeys, lastPrices, limit = 6 } = params;
  const q = query.trim().toLowerCase();
  const recentRank = new Map<string, number>();
  recentKeys.forEach((k, idx) => recentRank.set(k.toLowerCase(), idx));

  const scored: { item: AutocompleteSuggestion; bucket: number; recentIdx: number }[] = [];

  for (const c of KIRANA_CATALOG) {
    const primary = getCatalogLabel(c, language);
    const searchable = [c.en, c.te, c.hi, ...c.aliases].map((s) => s.toLowerCase());
    const recentIdx = recentRank.has(c.id)
      ? recentRank.get(c.id)!
      : recentRank.has(c.en.toLowerCase())
        ? recentRank.get(c.en.toLowerCase())!
        : 9999;

    if (!q) {
      if (recentIdx < 9999 || scored.length < 12) {
        scored.push({
          item: {
            key: c.id,
            label: primary,
            secondary: language === 'en' ? undefined : c.en,
            icon: c.icon,
            isCustom: false,
            isRecent: recentIdx < 9999,
            lastPrice: lastPrices[c.id] ?? lastPrices[c.en.toLowerCase()],
            catalogId: c.id,
          },
          bucket: recentIdx < 9999 ? 0 : 3,
          recentIdx,
        });
      }
      continue;
    }

    const startsWith = searchable.some((s) => s.startsWith(q));
    const contains = !startsWith && searchable.some((s) => s.includes(q));
    if (!startsWith && !contains) continue;

    const bucket = recentIdx < 9999 ? 0 : startsWith ? 1 : 2;
    scored.push({
      item: {
        key: c.id,
        label: primary,
        secondary: language === 'en' ? undefined : c.en,
        icon: c.icon,
        isCustom: false,
        isRecent: recentIdx < 9999,
        lastPrice: lastPrices[c.id] ?? lastPrices[c.en.toLowerCase()],
        catalogId: c.id,
      },
      bucket,
      recentIdx,
    });
  }

  // Merge locally remembered custom items
  for (const custom of customItems) {
    const clean = custom.trim();
    if (!clean) continue;
    const low = clean.toLowerCase();
    const recentIdx = recentRank.has(low) ? recentRank.get(low)! : 9999;
    if (q) {
      const startsWith = low.startsWith(q);
      const contains = !startsWith && low.includes(q);
      if (!startsWith && !contains) continue;
      scored.push({
        item: {
          key: `custom_${low}`,
          label: clean,
          icon: '📝',
          isCustom: true,
          isRecent: recentIdx < 9999,
          lastPrice: lastPrices[low],
        },
        bucket: recentIdx < 9999 ? 0 : startsWith ? 1 : 2,
        recentIdx,
      });
    } else {
      scored.push({
        item: {
          key: `custom_${low}`,
          label: clean,
          icon: '📝',
          isCustom: true,
          isRecent: true,
          lastPrice: lastPrices[low],
        },
        bucket: 0,
        recentIdx,
      });
    }
  }

  scored.sort((a, b) => {
    if (a.bucket !== b.bucket) return a.bucket - b.bucket;
    if (a.recentIdx !== b.recentIdx) return a.recentIdx - b.recentIdx;
    return a.item.label.localeCompare(b.item.label);
  });

  return scored.slice(0, limit).map((s) => s.item);
}

const UNIT_SUFFIX_REGEX = /\s+(\d+(?:\.\d+)?(?:g|kg|ml|l|L|pkt|pcs|pc|dz))$/i;

/**
 * Auto-translates known catalog items into preferred language (en/te/hi)
 * while preserving optional unit suffixes (e.g., "Rice 1kg" -> "బియ్యం 1kg").
 * Custom non-catalog items stay as originally typed.
 */
export function translateItemNameForLanguage(rawName: string, lang: Language): string {
  const trimmed = rawName.trim();
  if (!trimmed) return rawName;

  const unitMatch = trimmed.match(UNIT_SUFFIX_REGEX);
  const baseName = unitMatch ? trimmed.slice(0, unitMatch.index).trim() : trimmed;
  const suffix = unitMatch ? ` ${unitMatch[1]}` : '';
  const low = baseName.toLowerCase();

  const match = KIRANA_CATALOG.find(
    (c) =>
      c.id === low ||
      c.en.toLowerCase() === low ||
      c.te.toLowerCase() === low ||
      c.hi.toLowerCase() === low ||
      c.aliases.some((a) => a.toLowerCase() === low)
  );

  if (!match) return trimmed;
  return `${getCatalogLabel(match, lang)}${suffix}`;
}
