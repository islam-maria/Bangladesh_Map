# বাংলাদেশ ইন্টারেক্টিভ ডিজিটাল ম্যাপ

Leaflet.js + OpenStreetMap-ভিত্তিক ইন্টারেক্টিভ GIS ম্যাপ। কোনো build ধাপ লাগে না।

## ফাইল
- `index.html` — মূল পেজ
- `css/style.css` — ডিজাইন, ডার্ক মোড, রেসপন্সিভ লেআউট
- `js/app.js` — সব ইন্টারঅ্যাক্টিভ লজিক
- `js/bd-districts.js` — ৬৪ জেলার সীমানা (geoBoundaries ADM2, সরলীকৃত) ও তথ্য
- `js/bd-divisions.js` — ৮ বিভাগের সীমানা (geoBoundaries ADM1)
- `js/bd-upazilas.js` — উপজেলার অবস্থান (geoBoundaries ADM3)
- `js/bd-rivers.js` — নদীর জ্যামিতি (OpenStreetMap, Overpass API)
- `js/bd-tourism.js` — পর্যটনকেন্দ্র (OpenStreetMap Nominatim দিয়ে geocode)
- `js/bd-meta.js` — বিভাগের বাংলা নাম
- `bangladesh-map-standalone.html` — সব CSS ও JS ভেতরে ঢোকানো একক ফাইল

## চালানো
1. `index.html` ডাবল-ক্লিক করে ব্রাউজারে খুলুন, অথবা লোকাল সার্ভার চালান:
   ```bash
   python3 -m http.server 8000
   ```
   তারপর `http://localhost:8000` খুলুন।
2. ইন্টারনেট লাগবে (Leaflet, টাইল, ফন্ট, রুট সার্ভিস)।

একক ফাইল চাইলে শুধু `bangladesh-map-standalone.html` খুললেই হবে।

## ডেটা উৎস
- সীমানা: geoBoundaries (CC BY 3.0 IGO), উৎস BBS/OCHA
- জনসংখ্যা, আয়তন, উপজেলা, সংসদীয় আসন: জনশুমারি ২০২২, উইকিপিডিয়ার "Districts of Bangladesh" তালিকা। সারির যোগফল সারণির নিজের মোটের সাথে মেলে না (জনসংখ্যায় প্রায় ১০ লাখ, উপজেলায় ১)।
- নদী: OpenStreetMap (© OpenStreetMap contributors)। শুধু OSM-এ পাওয়া নদী দেখানো হয়েছে।
- পর্যটনকেন্দ্র: OpenStreetMap Nominatim। যাচাইয়ে ঠিক না পাওয়া স্থান (জাফলং, মহাস্থানগড়, বিছানাকান্দি) পর্যটন তালিকায় নেই।
- টাইল: Esri World Street Map (API key লাগে না)।
- রুট: OSRM demo server (router.project-osrm.org), শুধু গাড়ির রুট।

## সীমাবদ্ধতা
- ভাষা টগল, হাসপাতাল, শিক্ষা প্রতিষ্ঠান, রেলস্টেশন, বিমানবন্দর, আবহাওয়া, দুর্যোগ এলাকা, জনসংখ্যা-কোরোপ্লেথ ও চার্ট এখনো নেই।
- "গুরুত্বপূর্ণ স্থান" তালিকার কিছু স্থানাঙ্ক আনুমানিক; পপআপে তা লেখা আছে।
- Nominatim ও Overpass সার্ভিসের ব্যবহার-নীতি মেনে ব্যবহার করুন।
