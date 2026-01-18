
import React, { useState, useEffect, useRef } from 'react';
import { ViewState, Language, Attraction, SiteData, HeroSlide, Booking, BookingStatus, AboutPHContent, CustomSection, CustomItem } from './types';
import { DEFAULT_SITE_DATA, VISA_DATA } from './constants';
import { db, storage } from './firebase';
import { 
  collection, 
  onSnapshot, 
  doc, 
  updateDoc, 
  setDoc, 
  deleteDoc, 
  query,
  getDocs,
  getDoc,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { 
  ref, 
  uploadBytes, 
  getDownloadURL 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

// --- Utilities ---

const convertToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

// --- Components ---

const SectionBanner: React.FC<{ image: string; title: string; subtitle: string; lang: Language }> = ({ image, title, subtitle, lang }) => (
  <div className="relative h-[50vh] md:h-[65vh] flex items-center justify-center overflow-hidden mb-16">
    <img src={image} className="absolute inset-0 w-full h-full object-cover scale-105" alt="" />
    <div className="absolute inset-0 bg-gradient-to-t from-blue-950 via-blue-950/40 to-transparent"></div>
    <div className="relative z-10 text-center container mx-auto px-4 mt-20">
      <h1 className="text-4xl md:text-7xl font-black text-white mb-6 drop-shadow-2xl">{title}</h1>
      <p className="text-white/90 text-sm md:text-2xl max-w-3xl mx-auto font-bold bg-black/20 backdrop-blur-sm p-4 rounded-2xl inline-block">{subtitle}</p>
    </div>
  </div>
);

const PHLogo = () => (
  <div className="flex items-center gap-2 cursor-pointer group">
    <div className="w-10 h-10 md:w-12 md:h-12 bg-white rounded-2xl flex items-center justify-center shadow-lg border border-gray-100 group-hover:scale-110 transition-transform">
      <div className="relative w-6 h-6 md:w-8 md:h-8">
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle cx="50" cy="50" r="45" fill="none" stroke="#0038A8" strokeWidth="2" />
          <circle cx="50" cy="50" r="15" fill="#FCD116" />
        </svg>
      </div>
    </div>
    <div className="flex flex-col">
      <span className="text-lg md:text-xl font-black text-blue-900 leading-none uppercase tracking-tighter">MABUHAY</span>
      <span className="text-[8px] md:text-[10px] font-bold text-red-600 tracking-[0.2em] uppercase">Philippines</span>
    </div>
  </div>
);

const PlanningBar: React.FC<{ lang: Language; onAction: () => void; isVisible: boolean }> = ({ lang, onAction, isVisible }) => {
  if (!isVisible) return null;
  return (
    <div className="fixed bottom-0 left-0 right-0 z-[140] bg-white/95 backdrop-blur-xl border-t border-blue-50 shadow-[0_-15px_40px_rgba(0,0,0,0.1)] p-4 md:p-6 animate-in slide-in-from-bottom duration-500">
      <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className={`flex items-center gap-4 ${lang === 'AR' ? 'flex-row' : 'flex-row-reverse'}`}>
          <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center text-2xl shadow-inner">🗺️</div>
          <div className={`flex flex-col ${lang === 'AR' ? 'text-right' : 'text-left'}`}>
            <h4 className="text-base md:text-lg font-black text-blue-900 leading-tight">
              {lang === 'AR' ? 'خطّط لرحلتك مع مستشار مابوهاي' : 'Plan your trip with Mabuhay Expert'}
            </h4>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">Customized Itineraries & Booking</p>
          </div>
        </div>
        <button onClick={onAction} className="w-full md:w-auto bg-red-600 text-white px-10 py-4 rounded-2xl font-black text-sm shadow-red-600/30 shadow-2xl hover:scale-105 active:scale-95 transition-all">
          {lang === 'AR' ? 'ابدأ التخطيط الآن' : 'Start Planning Now'}
        </button>
      </div>
    </div>
  );
};

// --- Admin Editor Modal ---

const AdminItemModal: React.FC<{ 
  item: any; 
  onSave: (data: any) => void; 
  onClose: () => void; 
  lang: Language;
  category: string;
}> = ({ item, onSave, onClose, lang, category }) => {
  const [formData, setFormData] = useState(item || {
    id: `item-${Date.now()}`,
    name: { AR: '', EN: '', PH: '' },
    description: { AR: '', EN: '', PH: '' },
    location: { AR: '', EN: '', PH: '' },
    title: { AR: '', EN: '', PH: '' }, 
    subtitle: { AR: '', EN: '', PH: '' }, 
    images: [''],
    image: '', 
    category: category.toUpperCase(),
    hidden: false
  });
  const [uploading, setUploading] = useState(false);

  const isHeroSlide = category === 'heroSlides';

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const base64 = await convertToBase64(file);
      if (isHeroSlide) {
        setFormData({ ...formData, image: base64 });
      } else {
        setFormData({ ...formData, images: [base64] });
      }
    } catch (err) {
      console.error(err);
      alert("Error processing image");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-blue-950/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-3xl rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h3 className="text-xl font-black text-blue-900">{item ? 'تعديل العنصر' : 'إضافة عنصر جديد'}</h3>
          <button onClick={onClose} className="text-gray-400 text-2xl">×</button>
        </div>
        
        <div className="p-8 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black text-gray-400 uppercase">الاسم/العنوان (عربي)</label>
              <input 
                value={isHeroSlide ? formData.title?.AR || '' : formData.name?.AR || ''} 
                onChange={e => {
                  if (isHeroSlide) setFormData({...formData, title: {...formData.title, AR: e.target.value}});
                  else setFormData({...formData, name: {...formData.name, AR: e.target.value}});
                }} 
                className="w-full p-4 bg-gray-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-900" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-gray-400 uppercase">Name/Title (EN)</label>
              <input 
                value={isHeroSlide ? formData.title?.EN || '' : formData.name?.EN || ''} 
                onChange={e => {
                  if (isHeroSlide) setFormData({...formData, title: {...formData.title, EN: e.target.value}});
                  else setFormData({...formData, name: {...formData.name, EN: e.target.value}});
                }} 
                className="w-full p-4 bg-gray-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-900" 
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-gray-400 uppercase">الوصف/العنوان الفرعي (عربي)</label>
            <textarea 
              value={isHeroSlide ? formData.subtitle?.AR || '' : formData.description?.AR || ''} 
              onChange={e => {
                if (isHeroSlide) setFormData({...formData, subtitle: {...formData.subtitle, AR: e.target.value}});
                else setFormData({...formData, description: {...formData.description, AR: e.target.value}});
              }} 
              className="w-full p-4 bg-gray-50 rounded-2xl h-24 outline-none focus:ring-2 focus:ring-blue-900" 
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-gray-400 uppercase">Description/Subtitle (EN)</label>
            <textarea 
              value={isHeroSlide ? formData.subtitle?.EN || '' : formData.description?.EN || ''} 
              onChange={e => {
                if (isHeroSlide) setFormData({...formData, subtitle: {...formData.subtitle, EN: e.target.value}});
                else setFormData({...formData, description: {...formData.description, EN: e.target.value}});
              }} 
              className="w-full p-4 bg-gray-50 rounded-2xl h-24 outline-none focus:ring-2 focus:ring-blue-900" 
            />
          </div>

          {!isHeroSlide && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase">الموقع (عربي)</label>
                <input value={formData.location?.AR || ''} onChange={e => setFormData({...formData, location: {...formData.location, AR: e.target.value}})} className="w-full p-4 bg-gray-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-900" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase">Location (EN)</label>
                <input value={formData.location?.EN || ''} onChange={e => setFormData({...formData, location: {...formData.location, EN: e.target.value}})} className="w-full p-4 bg-gray-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-900" />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-xs font-black text-gray-400 uppercase">الصورة (Base64)</label>
            <div className="flex items-center gap-4">
              <div className="w-32 h-32 bg-gray-100 rounded-2xl overflow-hidden border-2 border-dashed border-gray-200">
                {(isHeroSlide ? formData.image : formData.images?.[0]) && (
                  <img src={isHeroSlide ? formData.image : formData.images[0]} className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex flex-col gap-2 flex-1">
                <input type="file" onChange={handleFileUpload} className="hidden" id="file-upload" />
                <label htmlFor="file-upload" className="bg-blue-900 text-white px-6 py-3 rounded-xl cursor-pointer text-xs font-bold hover:bg-red-600 transition inline-block text-center">
                  {uploading ? 'جاري التحويل...' : 'رفع صورة (Base64)'}
                </label>
                <textarea 
                  value={isHeroSlide ? formData.image : formData.images?.[0] || ''} 
                  onChange={e => {
                    if (isHeroSlide) setFormData({...formData, image: e.target.value});
                    else setFormData({...formData, images: [e.target.value]});
                  }} 
                  placeholder="رابط الصورة أو كود Base64" 
                  className="w-full p-3 bg-gray-50 rounded-xl text-[8px] h-12 outline-none overflow-hidden" 
                />
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 border-t border-gray-100 bg-gray-50 flex gap-4">
          <button onClick={() => onSave(formData)} className="flex-1 bg-green-600 text-white py-4 rounded-2xl font-black shadow-xl hover:scale-105 transition">حفظ التغييرات</button>
          <button onClick={onClose} className="px-8 py-4 text-gray-400 font-bold">إلغاء</button>
        </div>
      </div>
    </div>
  );
};

// --- Custom Section Components ---

const CustomSectionsView: React.FC<{ sections: CustomSection[]; lang: Language }> = ({ sections, lang }) => (
  <div className="space-y-24 mt-12 pb-20">
    {sections.filter(s => !s.hidden).map((section) => (
      <div key={section.id} className="container mx-auto px-4">
        <div className="mb-12 text-center">
          <h2 className="text-2xl md:text-3xl font-black text-blue-900 mb-4">{section.title[lang]}</h2>
          <p className="text-gray-500 max-w-2xl mx-auto font-bold">{section.description[lang]}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {section.items.filter(i => !i.hidden).map((item) => (
            <div key={item.id} className="bg-white rounded-[3rem] overflow-hidden shadow-xl hover:shadow-2xl transition group border border-gray-100 flex flex-col h-full">
              <div className="h-64 relative overflow-hidden">
                <img src={item.images[0]} className="w-full h-full object-cover group-hover:scale-110 transition duration-700" alt="" />
              </div>
              <div className={`p-8 flex flex-col flex-grow ${lang === 'AR' ? 'text-right' : 'text-left'}`}>
                <h3 className="text-lg font-black text-blue-900 mb-3">{item.name[lang]}</h3>
                <p className="text-gray-400 text-sm mb-6 leading-relaxed line-clamp-3 flex-grow">{item.description[lang]}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

// --- View Components ---

const VisaInfoView: React.FC<{ lang: Language; onBook: () => void }> = ({ lang, onBook }) => (
  <div className="container mx-auto px-4 py-12 animate-in fade-in duration-700">
    <SectionBanner 
      image="https://images.unsplash.com/photo-1555620146-512038753177?q=80&w=2000" 
      title={lang === 'AR' ? 'دليل التأشيرة للفلبين' : 'Philippines Visa Guide'} 
      subtitle={lang === 'AR' ? 'كل ما تحتاج معرفته عن دخول الفلبين' : 'Everything you need to know about entering the Philippines'} 
      lang={lang} 
    />
    <div className="max-w-4xl mx-auto space-y-12 pb-20">
      {VISA_DATA.map((section, idx) => (
        <div key={idx} className="bg-white rounded-[3rem] p-8 md:p-12 shadow-xl border border-gray-50">
          <h2 className={`text-2xl font-black text-blue-900 mb-8 ${lang === 'AR' ? 'text-right' : 'text-left'}`}>
            {(section.category as any)[lang] || section.category.EN}
          </h2>
          <div className="grid gap-6">
            {section.items.map((item, iIdx) => (
              <div key={iIdx} className={`p-6 rounded-2xl bg-gray-50 hover:bg-blue-50 transition-colors ${lang === 'AR' ? 'text-right border-r-4 border-blue-900' : 'text-left border-l-4 border-blue-900'}`}>
                <h3 className="font-black text-blue-900 mb-2">{(item.title as any)[lang] || item.title.EN}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{(item.details as any)[lang] || item.details.EN}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="text-center pt-8">
        <button onClick={onBook} className="bg-red-600 text-white px-12 py-5 rounded-[2rem] font-black text-xl shadow-2xl hover:scale-105 transition">
          {lang === 'AR' ? 'تواصل معنا للمساعدة عبر الواتساب' : 'Contact us for help via WhatsApp'}
        </button>
      </div>
    </div>
  </div>
);

const AboutPHView: React.FC<{ data: AboutPHContent | undefined; lang: Language }> = ({ data, lang }) => {
  if (!data) return <div className="py-40 text-center font-black">جاري تحميل البيانات...</div>;
  
  return (
    <div className="animate-in fade-in duration-1000 bg-gray-50">
      <SectionBanner 
        image={data.image || "https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?q=80&w=2000"} 
        title={data.title?.[lang] || ''} 
        subtitle={data.description?.[lang] || ''} 
        lang={lang} 
      />

      <div className="container mx-auto px-4 -mt-32 relative z-20 pb-20">
        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Main Geography Section */}
          <div className="md:col-span-2 bg-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-blue-900/5 border border-white flex flex-col gap-8 transform hover:-translate-y-2 transition-transform duration-500">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center text-5xl">🏝️</div>
              <h3 className="text-2xl md:text-3xl font-black text-blue-900">{lang === 'AR' ? 'جغرافيا مذهلة' : 'Amazing Geography'}</h3>
            </div>
            <p className="text-gray-600 text-base md:text-lg leading-relaxed font-bold border-r-4 border-blue-900 pr-6">{data.sections?.geography?.[lang] || ''}</p>
            <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="h-40 rounded-3xl bg-gray-100 overflow-hidden"><img src="https://images.unsplash.com/photo-1544644181-1484b3fdfc62?q=80&w=800" className="w-full h-full object-cover" alt=""/></div>
                <div className="h-40 rounded-3xl bg-gray-100 overflow-hidden"><img src="https://images.unsplash.com/photo-1516690561799-46d8f74f9abf?q=80&w=800" className="w-full h-full object-cover" alt=""/></div>
            </div>
          </div>

          {/* People Section */}
          <div className="bg-red-600 text-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-red-900/20 flex flex-col justify-between transform hover:-translate-y-2 transition-transform duration-500">
            <div className="w-16 h-16 bg-white/20 rounded-3xl flex items-center justify-center text-4xl mb-8">💖</div>
            <div>
              <h3 className="text-2xl font-black mb-6">{lang === 'AR' ? 'شعب الابتسامات' : 'People of Smiles'}</h3>
              <p className="text-white/90 text-base leading-relaxed font-bold">{data.sections?.people?.[lang] || ''}</p>
            </div>
          </div>

          {/* Culture Section */}
          <div className="bg-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-blue-900/5 border border-white flex flex-col gap-6 transform hover:-translate-y-2 transition-transform duration-500">
            <div className="w-16 h-16 bg-yellow-50 rounded-2xl flex items-center justify-center text-4xl">🎭</div>
            <h3 className="text-xl font-black text-blue-900">{lang === 'AR' ? 'تراث حيّ' : 'Living Heritage'}</h3>
            <p className="text-gray-500 leading-relaxed font-bold text-sm">{data.sections?.culture?.[lang] || ''}</p>
          </div>

          {/* Modernity Section */}
          <div className="bg-blue-900 text-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-blue-900/20 flex flex-col gap-6 transform hover:-translate-y-2 transition-transform duration-500">
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center text-4xl">🏙️</div>
            <h3 className="text-xl font-black">{lang === 'AR' ? 'النهضة العمرانية' : 'Urban Renaissance'}</h3>
            <p className="text-white/80 leading-relaxed font-bold text-sm">{data.sections?.modernity?.[lang] || ''}</p>
          </div>

          {/* Climate Section */}
          <div className="bg-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-blue-900/5 border border-white flex flex-col gap-6 transform hover:-translate-y-2 transition-transform duration-500">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-4xl">☀️</div>
            <h3 className="text-xl font-black text-blue-900">{lang === 'AR' ? 'المناخ والطقس' : 'Climate & Weather'}</h3>
            <p className="text-gray-500 leading-relaxed font-bold text-sm">{data.sections?.climate?.[lang] || ''}</p>
          </div>
        </div>

        {/* Full Width Cuisine Section */}
        <div className="mt-16 bg-white rounded-[5rem] overflow-hidden shadow-2xl border border-gray-100 flex flex-col lg:flex-row transform hover:scale-[1.01] transition-transform duration-700">
           <div className="lg:w-1/2 h-80 lg:h-auto">
              <img src="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=1200" className="w-full h-full object-cover" alt="PH Cuisine"/>
           </div>
           <div className="lg:w-1/2 p-12 md:p-20 flex flex-col justify-center gap-8">
              <span className="bg-red-50 text-red-600 px-6 py-2 rounded-full text-[10px] font-black w-fit uppercase">FLAVORS OF PHILIPPINES</span>
              <h3 className="text-3xl md:text-4xl font-black text-blue-900 leading-tight">{lang === 'AR' ? 'مغامرة المذاق الفلبيني' : 'Philippine Taste Adventure'}</h3>
              <p className="text-gray-500 text-base md:text-lg leading-relaxed font-bold">{data.sections?.cuisine?.[lang] || ''}</p>
              <div className="flex gap-4">
                 <span className="p-4 bg-gray-50 rounded-2xl text-2xl">🍲</span>
                 <span className="p-4 bg-gray-50 rounded-2xl text-2xl">🍍</span>
                 <span className="p-4 bg-gray-50 rounded-2xl text-2xl">🍦</span>
              </div>
           </div>
        </div>

        {/* Travel Tips Section */}
        <div className="mt-16 bg-blue-950 p-12 md:p-20 rounded-[5rem] text-white shadow-2xl relative overflow-hidden">
           <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
           <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
              <div className="text-center md:text-right flex-1">
                 <h3 className="text-2xl md:text-3xl font-black mb-8">{lang === 'AR' ? 'نصائح ذكية للمسافر العربي' : 'Smart Tips for Arab Travelers'}</h3>
                 <p className="text-white/80 text-base md:text-lg leading-loose font-bold">{data.sections?.tips?.[lang] || ''}</p>
              </div>
              <div className="flex flex-col gap-4 w-full md:w-auto">
                 <div className="bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/20 flex items-center gap-4">
                    <span className="text-3xl">💱</span>
                    <div className="text-right">
                       <p className="text-[10px] text-white/50 font-black uppercase tracking-widest">Currency</p>
                       <p className="font-black text-sm">بيزو فلبيني (PHP)</p>
                    </div>
                 </div>
                 <div className="bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/20 flex items-center gap-4">
                    <span className="text-3xl">🗣️</span>
                    <div className="text-right">
                       <p className="text-[10px] text-white/50 font-black uppercase tracking-widest">Language</p>
                       <p className="font-black text-sm">الإنجليزية والتاغالوغ</p>
                    </div>
                 </div>
                 <div className="bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/20 flex items-center gap-4">
                    <span className="text-3xl">🕒</span>
                    <div className="text-right">
                       <p className="text-[10px] text-white/50 font-black uppercase tracking-widest">Timezone</p>
                       <p className="font-black text-sm">UTC +8</p>
                    </div>
                 </div>
              </div>
           </div>
        </div>

        {/* Call to Action Footer */}
        <div className="mt-20 text-center space-y-8">
           <h2 className="text-3xl md:text-5xl font-black text-blue-900">{lang === 'AR' ? 'الفلبين بانتظارك...' : 'The Philippines is waiting...'}</h2>
           <button onClick={() => window.scrollTo(0, 0)} className="bg-red-600 text-white px-12 py-5 rounded-full font-black text-xl shadow-2xl hover:scale-110 transition-transform duration-500">ابدأ رحلتك الآن</button>
        </div>
      </div>
    </div>
  );
};

// --- App Main ---

export default function App() {
  const [view, setView] = useState<ViewState>('HOME');
  const [history, setHistory] = useState<ViewState[]>(['HOME']);
  const [lang, setLang] = useState<Language>('AR');
  const [siteData, setSiteData] = useState<SiteData>(DEFAULT_SITE_DATA);
  const [userRole, setUserRole] = useState<'VISITOR' | 'ADMIN'>('VISITOR');
  const [editItem, setEditItem] = useState<any>(null);
  const [currentAdminTab, setCurrentAdminTab] = useState('bookings');
  const [portfolioData, setPortfolioData] = useState<{ imageBase64?: string }>({});
  const [bookings, setBookings] = useState<any[]>([]);
  const [isBookingSuccess, setIsBookingSuccess] = useState(false);
  const [customSections, setCustomSections] = useState<CustomSection[]>([]);

  // Real-time Firestore sync
  useEffect(() => {
    const categories = ['islands', 'manilaDistricts', 'shopping', 'restaurants', 'activities', 'heroSlides'];
    const unsubscribes = categories.map(cat => {
      const q = collection(db, cat);
      return onSnapshot(q, (snapshot) => {
        const items = snapshot.docs.map(d => ({ ...d.data(), id: d.id }));
        if (items.length > 0) {
          setSiteData(prev => ({ ...prev, [cat]: items }));
        }
      });
    });

    // Bookings Sync
    const bookingsUnsub = onSnapshot(query(collection(db, 'bookings'), orderBy('createdAt', 'desc')), (snapshot) => {
      const bks = snapshot.docs.map(d => ({ ...d.data(), id: d.id }));
      setBookings(bks);
    });

    // Custom Sections Sync
    const customUnsub = onSnapshot(collection(db, 'customSections'), (snapshot) => {
      const sects = snapshot.docs.map(d => ({ ...d.data(), id: d.id })) as CustomSection[];
      setCustomSections(sects);
      setSiteData(prev => ({ ...prev, customSections: sects }));
    });

    // About PH Sync
    const aboutPHUnsub = onSnapshot(doc(db, 'aboutPH', 'main'), (snap) => {
      if (snap.exists()) {
        const rawData = snap.data() as AboutPHContent;
        const safeData: AboutPHContent = {
          ...rawData,
          title: rawData.title || { AR: '', EN: '', PH: '' },
          description: rawData.description || { AR: '', EN: '', PH: '' },
          sections: {
            geography: rawData.sections?.geography || { AR: '', EN: '', PH: '' },
            people: rawData.sections?.people || { AR: '', EN: '', PH: '' },
            culture: rawData.sections?.culture || { AR: '', EN: '', PH: '' },
            modernity: rawData.sections?.modernity || { AR: '', EN: '', PH: '' },
            climate: rawData.sections?.climate || { AR: '', EN: '', PH: '' },
            cuisine: rawData.sections?.cuisine || { AR: '', EN: '', PH: '' },
            tips: rawData.sections?.tips || { AR: '', EN: '', PH: '' },
          }
        };
        setSiteData(prev => ({ ...prev, aboutPH: safeData }));
      } else {
        const initialAbout: AboutPHContent = {
          id: 'main',
          title: { AR: 'اكتشف سحر الفلبين', EN: 'Discover the Philippines Magic', PH: 'Tuklasin ang Pilipinas' },
          description: { AR: 'أرخبيل الابتسامات، الطبيعة البكر، ووجهة الأحلام لكل مسافر عربي.', EN: 'Archipelago of smiles, pristine nature, and the dream destination for every traveler.', PH: 'Arkipelago ng mga ngiti' },
          image: 'https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?q=80&w=2000',
          sections: {
            geography: { AR: 'تضم الفلبين أكثر من 7641 جزيرة، تقدم تنوعاً مذهلاً من الجبال البركانية الخضراء، الغابات الاستوائية المطيرة، وأطول الشواطئ الرملية البيضاء في العالم.', EN: 'The Philippines features over 7,641 islands, offering a breathtaking diversity of green volcanic mountains, tropical rainforests, and some of the world\'s longest white sand beaches.', PH: 'Higit sa 7,641 na isla.' },
            people: { AR: 'يُعرف الشعب الفلبيني بكونه "ألطف شعب في العالم"، حيث الضيافة الكريمة والابتسامة الصادقة هي لغة التواصل الأولى مع كل زائر.', EN: 'Filipinos are known as the "friendliest people in the world," where generous hospitality and sincere smiles are the first language with every visitor.', PH: 'Pinakamabait na tao.' },
            culture: { AR: 'مزيج ساحر من التأثيرات الآسيوية والإسبانية والأمريكية، يتجلى في المهرجانات الملونة (Fiestas) والتقاليد العائلية الدافئة والعمارة التاريخية.', EN: 'A charming mix of Asian, Spanish, and American influences, visible in colorful festivals (Fiestas), warm family traditions, and historical architecture.', PH: 'Kulturang Pinoy.' },
            modernity: { AR: 'مدن مثل مانيلا وBGC تنافس العواصم العالمية في الرقي والتطور العمراني، مع مراكز تسوق ضخمة وفنادق فاخرة وخدمات تكنولوجية متطورة.', EN: 'Cities like Manila and BGC rival global capitals in sophistication and urban development, featuring mega malls, luxury hotels, and advanced tech services.', PH: 'Modernisasyon.' },
            climate: { AR: 'تتمتع الفلبين بمناخ استوائي دافئ طوال العام (متوسط 27-32 درجة). الوقت المثالي للزيارة هو من نوفمبر إلى مايو حيث تسود الأجواء المشمسة والمنعشة.', EN: 'The Philippines enjoys a warm tropical climate year-round (avg 27-32°C). The ideal time to visit is from November to May for sunny, refreshing weather.', PH: 'Klima sa Pilipinas.' },
            cuisine: { AR: 'المطبخ الفلبيني هو "قدر صهر" للنكهات؛ من أطباق "الأدوبو" الشهيرة إلى الفواكه الاستوائية النادرة مثل المانجو الفلبيني الأغلى والأحلى عالمياً.', EN: 'Philippine cuisine is a melting pot of flavors; from the famous "Adobo" to rare tropical fruits like the world\'s sweetest and most expensive Philippine mangoes.', PH: 'Pagkaing Pinoy.' },
            tips: { AR: 'اللغة الإنجليزية هي اللغة الرسمية الثانية مما يجعل التواصل سهلاً جداً. الشعب الفلبيني يحترم الخصوصية ويقدر السياح العرب، وتتوفر الخيارات الحلال والمساجد في أغلب المدن الكبرى.', EN: 'English is the second official language, making communication very easy. Filipinos respect privacy and value Arab tourists, with Halal options and mosques available in most major cities.', PH: 'Mga tip para sa biyahero.' }
          }
        };
        setDoc(doc(db, 'aboutPH', 'main'), initialAbout);
      }
    });

    // Portfolio/main sync
    const portfolioUnsub = onSnapshot(doc(db, 'portfolio', 'main'), (snap) => {
      if (snap.exists()) {
        setPortfolioData(snap.data());
      }
    });

    return () => {
      unsubscribes.forEach(unsub => unsub());
      bookingsUnsub();
      customUnsub();
      aboutPHUnsub();
      portfolioUnsub();
    };
  }, []);

  const navigateTo = (newView: ViewState) => {
    setHistory(prev => [...prev, newView]);
    setView(newView);
    setIsBookingSuccess(false);
    window.scrollTo(0, 0);
  };

  const goBack = () => {
    if (history.length > 1) {
      const newHistory = [...history];
      newHistory.pop(); 
      const lastView = newHistory[newHistory.length - 1];
      setHistory(newHistory);
      setView(lastView);
      window.scrollTo(0, 0);
    } else {
      setView('HOME');
    }
  };

  const submitBooking = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const bookingData = {
      id: `book-${Date.now()}`,
      name: formData.get('name'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      travelDate: formData.get('travelDate'),
      travelersCount: formData.get('travelers'),
      packageType: formData.get('package'),
      specialRequests: formData.get('notes'),
      status: 'قيد الانتظار',
      createdAt: new Date().toISOString(),
      adminNotes: ""
    };

    try {
      await setDoc(doc(db, 'bookings', bookingData.id), bookingData);
      setIsBookingSuccess(true);
    } catch (err) {
      alert("خطأ في إرسال الطلب");
    }
  };

  const updateBookingStatus = async (id: string, status: string) => {
    await updateDoc(doc(db, 'bookings', id), { status });
  };

  const deleteBooking = async (id: string) => {
    if(confirm("حذف هذا الطلب؟")) {
      await deleteDoc(doc(db, 'bookings', id));
    }
  };

  const saveToFirebase = async (data: any) => {
    try {
      if (currentAdminTab === 'aboutPH') {
        await setDoc(doc(db, 'aboutPH', 'main'), data);
      } else if (currentAdminTab === 'customSections') {
        await setDoc(doc(db, 'customSections', data.id), data);
      } else {
        await setDoc(doc(db, currentAdminTab, data.id), data);
      }
      setEditItem(null);
    } catch (err) {
      console.error(err);
      alert("Error saving data to Firestore");
    }
  };

  const deleteFromFirebase = async (id: string) => {
    if (!confirm("هل أنت متأكد من الحذف نهائياً؟")) return;
    try {
      await deleteDoc(doc(db, currentAdminTab, id));
    } catch (err) {
      console.error(err);
      alert("Error deleting item");
    }
  };

  const toggleVisibility = async (item: any) => {
    try {
      await updateDoc(doc(db, currentAdminTab, item.id), { hidden: !item.hidden });
    } catch (err) {
      console.error(err);
    }
  };

  const handlePortfolioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const base64 = await convertToBase64(file);
      await setDoc(doc(db, 'portfolio', 'main'), { 
        imageBase64: base64,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      alert("تم رفع الصورة وتخزينها كـ Base64 بنجاح!");
    } catch (err) {
      console.error(err);
      alert("فشل رفع الصورة");
    }
  };

  const getActive = (list: any[] = []) => list.filter(i => !i.hidden);

  return (
    <div className={`min-h-screen ${lang === 'AR' ? "font-['Cairo']" : "font-sans"}`}>
      <nav className="sticky top-0 z-[100] bg-white/80 backdrop-blur-2xl border-b border-gray-100 shadow-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div onClick={() => navigateTo('HOME')}><PHLogo /></div>
          <div className="hidden lg:flex items-center gap-6">
            <button onClick={() => setLang(lang === 'AR' ? 'EN' : 'AR')} className="bg-blue-900 text-white px-4 py-2 rounded-xl text-[10px] font-black">{lang === 'AR' ? 'EN' : 'AR'}</button>
            <button onClick={() => navigateTo('HOME')} className="text-xs font-black text-gray-400 hover:text-blue-900 transition">الرئيسية</button>
            <button onClick={() => navigateTo('ISLANDS')} className="text-xs font-black text-gray-400 hover:text-blue-900 transition">الجزر</button>
            <button onClick={() => navigateTo('VISA_INFO')} className="text-xs font-black text-gray-400 hover:text-blue-900 transition">الفيزا</button>
            <button onClick={() => navigateTo('BOOKING')} className="bg-red-600 text-white px-6 py-3 rounded-2xl font-black text-xs shadow-xl hover:scale-105 active:scale-95 transition-all">احجز الآن</button>
            <button onClick={() => navigateTo('ADMIN_LOGIN')} className="text-[9px] font-black text-gray-300">ADMIN</button>
          </div>
        </div>
      </nav>

      <main className="min-h-[70vh] pb-32">
        {view !== 'HOME' && (
          <div className="container mx-auto px-4 pt-8">
            <button 
              onClick={goBack}
              className={`flex items-center gap-3 px-6 py-3 bg-white shadow-lg rounded-2xl border border-gray-100 text-blue-900 font-black text-sm hover:scale-105 active:scale-95 transition-all ${lang === 'AR' ? 'flex-row' : 'flex-row-reverse'}`}
            >
              <span>{lang === 'AR' ? 'العودة للخلف' : 'Back'}</span>
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                width="20" height="20" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="3" 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                className={lang === 'AR' ? '' : 'rotate-180'}
              >
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
            </button>
          </div>
        )}

        {view === 'HOME' && (
          <div className="animate-in fade-in duration-1000">
            <section className="h-[75vh] relative flex items-center justify-center overflow-hidden bg-blue-900">
              <img src={siteData.heroSlides[0]?.image} className="absolute inset-0 w-full h-full object-cover opacity-50" />
              <div className="relative z-10 text-center text-white px-4">
                {/* Reduced Font Sizes */}
                <h1 className="text-3xl md:text-5xl font-black mb-4 animate-in zoom-in duration-700">{siteData.heroSlides[0]?.title?.[lang] || ''}</h1>
                <p className="text-base md:text-lg font-bold mb-8 opacity-90 animate-in fade-in slide-in-from-bottom duration-1000 max-w-2xl mx-auto">{siteData.heroSlides[0]?.subtitle?.[lang] || ''}</p>
                <button onClick={() => navigateTo('BOOKING')} className="bg-red-600 px-10 py-4 rounded-3xl font-black text-lg shadow-2xl hover:scale-110 active:scale-95 transition-all">ابدأ المغامرة</button>
              </div>
            </section>
            
            <div className="container mx-auto px-4 py-16 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
              <button onClick={() => navigateTo('ISLANDS')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-50 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                <span className="text-3xl">🏝️</span>
                <span className="text-[9px] font-black text-blue-900 uppercase">استكشف الجزر</span>
              </button>
              <button onClick={() => navigateTo('MANILA')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-100 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                <span className="text-3xl">🏙️</span>
                <span className="text-[9px] font-black text-blue-900 uppercase">أحياء مانيلا</span>
              </button>
              <button onClick={() => navigateTo('RESTAURANTS')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-50 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                <span className="text-3xl">🍲</span>
                <span className="text-[9px] font-black text-blue-900 uppercase">مطاعم عربية</span>
              </button>
              <button onClick={() => navigateTo('ACTIVITIES')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-50 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                <span className="text-3xl">🎉</span>
                <span className="text-[9px] font-black text-blue-900 uppercase">الفعاليات</span>
              </button>
              <button onClick={() => navigateTo('SHOPPING')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-50 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                <span className="text-3xl">🛍️</span>
                <span className="text-[9px] font-black text-blue-900 uppercase">التسوق</span>
              </button>
              <button onClick={() => navigateTo('VISA_INFO')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-50 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                <span className="text-3xl">🛂</span>
                <span className="text-[9px] font-black text-blue-900 uppercase">دليل الفيزا</span>
              </button>
              <button onClick={() => navigateTo('ABOUT_PH')} className="bg-blue-50 p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-blue-100 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                <span className="text-3xl">🇵🇭</span>
                <span className="text-[9px] font-black text-blue-900 uppercase font-black">عن الفلبين</span>
              </button>
            </div>

            {/* Custom Sections Display */}
            {customSections.length > 0 && (
              <CustomSectionsView sections={customSections} lang={lang} />
            )}

            {portfolioData.imageBase64 && (
              <div className="container mx-auto px-4 py-16 text-center">
                <h3 className="text-xl font-black text-blue-900 mb-6">صورة الملف التعريفي</h3>
                <div className="max-w-4xl mx-auto rounded-[2.5rem] overflow-hidden shadow-xl border-4 border-white">
                  <img src={portfolioData.imageBase64} className="w-full h-auto object-cover" alt="Portfolio Main" />
                </div>
              </div>
            )}
          </div>
        )}

        {view === 'BOOKING' && (
          <div className="container mx-auto px-4 py-12 animate-in slide-in-from-bottom duration-500">
            {isBookingSuccess ? (
              <div className="max-w-2xl mx-auto text-center py-20">
                <span className="text-8xl mb-8 block animate-bounce">✅</span>
                <h2 className="text-3xl font-black text-blue-900 mb-4">تم إرسال طلبك بنجاح!</h2>
                <p className="text-gray-500 mb-10 text-base">سيتواصل معك مستشار مابوهاي عبر الواتساب قريباً لمراجعة برنامجك السياحي.</p>
                <button onClick={() => navigateTo('HOME')} className="bg-blue-900 text-white px-12 py-4 rounded-2xl font-black shadow-xl">العودة للرئيسية</button>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto bg-white rounded-[3.5rem] shadow-2xl overflow-hidden border border-gray-100">
                <div className="p-10 bg-blue-900 text-white text-center">
                  <h2 className="text-2xl font-black mb-2">احجز برنامجك السياحي</h2>
                  <p className="opacity-80 text-sm">املأ البيانات التالية وسنتكفل بالباقي</p>
                </div>
                <form onSubmit={submitBooking} className="p-10 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <input name="name" placeholder="الاسم الكامل" required className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition" />
                    <input name="phone" placeholder="رقم الجوال (واتساب)" required className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <input name="email" type="email" placeholder="البريد الإلكتروني" required className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition" />
                    <input name="travelDate" type="date" required className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <select name="travelers" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition">
                      <option value="1">مسافر واحد</option>
                      <option value="2">مسافرين (2)</option>
                      <option value="3+">عائلة (3 أو أكثر)</option>
                    </select>
                    <select name="package" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition">
                      <option value="islands">جولة الجزر</option>
                      <option value="manila">جولة مانيلا</option>
                      <option value="adventure">مغامرات شاملة</option>
                      <option value="custom">برنامج مخصص</option>
                    </select>
                  </div>
                  <textarea name="notes" placeholder="هل لديك أي ملاحظات أو طلبات خاصة؟" className="w-full p-4 bg-gray-50 rounded-2xl h-32 outline-none border focus:border-blue-900 transition" />
                  <button type="submit" className="w-full bg-red-600 text-white py-5 rounded-2xl font-black text-lg shadow-xl hover:scale-105 transition-all">إرسال الطلب الآن</button>
                </form>
              </div>
            )}
          </div>
        )}

        {view === 'ABOUT_PH' && <AboutPHView data={siteData.aboutPH} lang={lang} />}

        {(['ISLANDS', 'MANILA', 'SHOPPING', 'RESTAURANTS', 'ACTIVITIES'] as ViewState[]).includes(view) && view !== 'HOME' && (
          <div className="container mx-auto px-4 py-12 animate-in fade-in duration-700">
            <SectionBanner 
              image={view === 'ISLANDS' ? "https://images.unsplash.com/photo-1516690561799-46d8f74f9abf?q=80&w=2000" : "https://images.unsplash.com/photo-1512411993201-94943f721d37?q=80&w=2000"} 
              title={view === 'ISLANDS' ? "أجمل جزر الفلبين" : siteData.translations[`nav${view.charAt(0) + view.slice(1).toLowerCase()}`]?.[lang] || view} 
              subtitle="استمتع بسحر الفلبين" 
              lang={lang} 
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
              {getActive((siteData as any)[view === 'ISLANDS' ? 'islands' : view === 'MANILA' ? 'manilaDistricts' : view.toLowerCase()]).map((item: Attraction) => (
                <div key={item.id} className="bg-white rounded-[3rem] overflow-hidden shadow-xl hover:shadow-2xl transition group flex flex-col h-full border border-gray-100">
                  <div className="h-64 relative overflow-hidden">
                    <img src={item.images[0]} className="w-full h-full object-cover group-hover:scale-110 transition duration-700" alt="" />
                    {item.halal && <span className="absolute top-4 left-4 bg-green-500 text-white px-3 py-1 rounded-full text-[10px] font-black">HALAL</span>}
                  </div>
                  <div className={`p-8 flex flex-col flex-grow ${lang === 'AR' ? 'text-right' : 'text-left'}`}>
                    <h3 className="text-lg font-black text-blue-900 mb-4">{item.name?.[lang] || ''}</h3>
                    <p className="text-gray-500 text-sm mb-6 leading-relaxed line-clamp-3 flex-grow">{item.description?.[lang] || ''}</p>
                    <button onClick={() => navigateTo('BOOKING')} className="w-full bg-blue-900 text-white py-4 rounded-2xl font-black shadow-lg hover:bg-red-600 transition">إضافة إلى البرنامج</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'VISA_INFO' && <VisaInfoView lang={lang} onBook={() => navigateTo('BOOKING')} />}

        {view === 'ADMIN_LOGIN' && (
          <div className="max-w-md mx-auto py-32 px-4 animate-in slide-in-from-bottom duration-500">
            <div className="bg-white p-10 rounded-[3rem] shadow-2xl border border-gray-100">
              <h2 className="text-2xl font-black text-blue-900 mb-8 text-center">دخول الإدارة</h2>
              <form onSubmit={e => { e.preventDefault(); setUserRole('ADMIN'); navigateTo('ADMIN_DASHBOARD'); }} className="space-y-4">
                <input placeholder="البريد الإلكتروني" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-transparent focus:border-blue-900" required />
                <input type="password" placeholder="كلمة المرور" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-transparent focus:border-blue-900" required />
                <button type="submit" className="w-full bg-blue-900 text-white py-4 rounded-2xl font-black shadow-xl">دخول كمدير</button>
              </form>
            </div>
          </div>
        )}

        {view === 'ADMIN_DASHBOARD' && userRole === 'ADMIN' && (
          <div className="container mx-auto px-4 py-12 text-right animate-in fade-in duration-700">
            <div className="flex justify-between items-center mb-10">
              <h2 className="text-3xl font-black text-blue-900">لوحة التحكم</h2>
              <button onClick={() => { setUserRole('VISITOR'); navigateTo('HOME'); }} className="bg-red-600 text-white px-6 py-2 rounded-xl text-xs font-black shadow-lg">خروج</button>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-10 gap-2 mb-10 overflow-x-auto whitespace-nowrap">
              {[
                {id: 'bookings', label: 'الطلبات 📥'},
                {id: 'islands', label: 'الجزر'}, 
                {id: 'manilaDistricts', label: 'المدن'}, 
                {id: 'shopping', label: 'التسوق'}, 
                {id: 'restaurants', label: 'المطاعم'}, 
                {id: 'activities', label: 'الأنشطة'}, 
                {id: 'heroSlides', label: 'العرض'}, 
                {id: 'aboutPH', label: 'عن الفلبين 🇵🇭'},
                {id: 'customSections', label: 'محتوى مخصص ➕'},
                {id: 'settings', label: 'الإعدادات'}
              ].map(tab => (
                <button key={tab.id} onClick={() => setCurrentAdminTab(tab.id)} className={`p-4 rounded-xl text-[10px] font-black transition ${currentAdminTab === tab.id ? 'bg-blue-900 text-white shadow-lg' : 'bg-white text-gray-400 border border-gray-100'}`}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="bg-white p-8 rounded-[3rem] shadow-xl min-h-[500px] border border-gray-50">
              {currentAdminTab === 'bookings' ? (
                <div className="space-y-6">
                  <div className="flex justify-between items-center mb-8">
                    <h3 className="text-2xl font-black text-blue-900">إدارة طلبات الحجز</h3>
                    <span className="bg-blue-50 text-blue-600 px-4 py-2 rounded-full text-xs font-black">إجمالي الطلبات: {bookings.length}</span>
                  </div>
                  <div className="grid gap-6">
                    {bookings.map((book) => (
                      <div key={book.id} className="bg-gray-50 p-8 rounded-[2.5rem] border border-gray-200 flex flex-col md:flex-row gap-8 items-start relative group">
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center gap-3">
                            <h4 className="text-xl font-black text-blue-900">{book.name}</h4>
                            <span className={`px-4 py-1 rounded-full text-[10px] font-black ${
                              book.status === 'قيد الانتظار' ? 'bg-yellow-100 text-yellow-700' : 
                              book.status === 'تم التأكيد' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>{book.status}</span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-500 font-bold">
                            <span>📞 {book.phone}</span>
                            <span>📧 {book.email}</span>
                            <span>📅 {book.travelDate}</span>
                          </div>
                          <p className="bg-white p-4 rounded-2xl border border-gray-100 text-sm">
                            <span className="text-blue-900 block mb-1">البرنامج: {book.packageType} | المسافرين: {book.travelersCount}</span>
                            {book.specialRequests || 'لا توجد ملاحظات من العميل'}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2 w-full md:w-48">
                          <button onClick={() => updateBookingStatus(book.id, 'تم التأكيد')} className="bg-green-600 text-white py-3 rounded-xl text-[10px] font-black hover:scale-105 transition">تأكيد الطلب</button>
                          <button onClick={() => updateBookingStatus(book.id, 'ملغي')} className="bg-red-50 text-red-600 py-3 rounded-xl text-[10px] font-black hover:bg-red-100 transition">إلغاء الطلب</button>
                          <button onClick={() => deleteBooking(book.id)} className="bg-gray-200 text-gray-600 py-3 rounded-xl text-[10px] font-black hover:bg-red-500 hover:text-white transition mt-4">حذف الطلب نهائياً</button>
                        </div>
                      </div>
                    ))}
                    {bookings.length === 0 && <div className="text-center py-20 text-gray-300 font-black">لا توجد طلبات حجز حالياً</div>}
                  </div>
                </div>
              ) : currentAdminTab === 'customSections' ? (
                <div className="space-y-8">
                  <div className="flex justify-between items-center mb-8">
                    <h3 className="text-xl font-black text-blue-900">إدارة الأقسام والقوائم المخصصة</h3>
                    <button 
                      onClick={() => setEditItem({ id: `section-${Date.now()}`, title: { AR: '', EN: '', PH: '' }, description: { AR: '', EN: '', PH: '' }, items: [], hidden: false })} 
                      className="bg-green-600 text-white px-6 py-3 rounded-2xl font-black text-xs shadow-lg hover:scale-105 transition"
                    >
                      + إضافة قسم جديد
                    </button>
                  </div>
                  <div className="grid gap-8">
                    {customSections.map(section => (
                      <div key={section.id} className="bg-gray-50 p-8 rounded-[3rem] border border-gray-200 relative">
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <h4 className="text-xl font-black text-blue-900">{section.title[lang]}</h4>
                            <p className="text-sm text-gray-500">{section.description[lang]}</p>
                          </div>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => {
                                const newItem: CustomItem = { id: `item-${Date.now()}`, name: { AR: '', EN: '', PH: '' }, description: { AR: '', EN: '', PH: '' }, images: [''], hidden: false };
                                saveToFirebase({ ...section, items: [...section.items, newItem] });
                              }}
                              className="bg-blue-900 text-white px-4 py-2 rounded-xl text-[10px] font-black"
                            >
                              + إضافة عنصر للقائمة
                            </button>
                            <button onClick={() => setEditItem(section)} className="p-3 bg-blue-100 text-blue-600 rounded-xl">✏️</button>
                            <button onClick={() => deleteFromFirebase(section.id)} className="p-3 bg-red-100 text-red-600 rounded-xl">🗑️</button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {section.items.map((item, idx) => (
                            <div key={item.id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col gap-3">
                              <div className="flex justify-between items-start">
                                <img src={item.images[0] || 'https://via.placeholder.com/150'} className="w-12 h-12 rounded-lg object-cover" alt="" />
                                <div className="flex gap-1">
                                  <button onClick={() => {
                                    const updatedItems = [...section.items];
                                    const editedName = prompt("اسم العنصر (عربي):", item.name.AR);
                                    if (editedName) {
                                      updatedItems[idx].name.AR = editedName;
                                      saveToFirebase({ ...section, items: updatedItems });
                                    }
                                  }} className="p-2 bg-gray-50 rounded-lg text-xs">✏️</button>
                                  <button onClick={() => {
                                    const updatedItems = section.items.filter(i => i.id !== item.id);
                                    saveToFirebase({ ...section, items: updatedItems });
                                  }} className="p-2 bg-red-50 text-red-600 rounded-lg text-xs">🗑️</button>
                                </div>
                              </div>
                              <p className="text-xs font-black text-blue-900">{item.name[lang] || 'عنصر بدون اسم'}</p>
                              <p className="text-[10px] text-gray-400 line-clamp-2">{item.description[lang]}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : currentAdminTab === 'aboutPH' ? (
                <div className="max-w-5xl mx-auto py-10">
                   <h3 className="text-2xl font-black text-blue-900 mb-8">إدارة محتوى "عن الفلبين" المطور</h3>
                   {siteData.aboutPH && (
                     <div className="space-y-10">
                        {/* Header Inputs */}
                        <div className="bg-gray-50 p-8 rounded-[3rem] shadow-sm space-y-6">
                            <h4 className="font-black text-blue-900 uppercase text-xs tracking-widest border-b pb-4">الإعدادات الرئيسية</h4>
                            <div className="grid grid-cols-2 gap-6">
                               <div className="space-y-2">
                                 <label className="text-xs font-black text-gray-400">العنوان (عربي)</label>
                                 <input value={siteData.aboutPH.title?.AR || ''} onChange={e => setSiteData({...siteData, aboutPH: {...siteData.aboutPH!, title: {...siteData.aboutPH!.title, AR: e.target.value}}})} className="w-full p-4 bg-white rounded-xl outline-none shadow-sm" />
                               </div>
                               <div className="space-y-2">
                                 <label className="text-xs font-black text-gray-400">Title (EN)</label>
                                 <input value={siteData.aboutPH.title?.EN || ''} onChange={e => setSiteData({...siteData, aboutPH: {...siteData.aboutPH!, title: {...siteData.aboutPH!.title, EN: e.target.value}}})} className="w-full p-4 bg-white rounded-xl outline-none shadow-sm text-left" />
                               </div>
                            </div>
                        </div>

                        {/* Section Content Editor */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="bg-gray-50 p-6 rounded-3xl space-y-4">
                               <h4 className="font-black text-blue-900 text-xs">الجغرافيا</h4>
                               <textarea value={siteData.aboutPH.sections?.geography?.AR || ''} onChange={e => setSiteData({...siteData, aboutPH: {...siteData.aboutPH!, sections: {...siteData.aboutPH!.sections, geography: {...siteData.aboutPH!.sections.geography, AR: e.target.value}}}})} className="w-full p-4 bg-white rounded-xl h-24 text-xs outline-none shadow-sm" />
                            </div>
                            {/* ... (Keep other sections similar) ... */}
                        </div>

                        <button onClick={() => saveToFirebase(siteData.aboutPH)} className="w-full bg-green-600 text-white py-6 rounded-[2rem] font-black text-lg shadow-2xl hover:scale-105 transition-all">حفظ التغييرات 💾</button>
                     </div>
                   )}
                </div>
              ) : currentAdminTab === 'settings' ? (
                <div className="max-w-2xl mx-auto py-10">
                  <h3 className="text-xl font-black text-blue-900 mb-6">إعدادات الملف الشخصي</h3>
                  <div className="bg-gray-50 p-8 rounded-[2rem] border-2 border-dashed border-gray-200 text-center">
                    <input type="file" onChange={handlePortfolioUpload} className="hidden" id="portfolio-upload" />
                    <label htmlFor="portfolio-upload" className="bg-blue-900 text-white px-10 py-4 rounded-2xl cursor-pointer font-black shadow-xl hover:scale-105 transition inline-block mb-6">
                      اختر صورة لتحويلها وتخزينها كـ Base64
                    </label>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center mb-8">
                    <h3 className="text-xl font-black text-blue-900">إدارة {currentAdminTab}</h3>
                    <button onClick={() => setEditItem({})} className="bg-green-600 text-white px-6 py-3 rounded-2xl font-black text-xs shadow-lg hover:scale-105 transition">+ إضافة جديد</button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {((siteData as any)[currentAdminTab] || []).map((item: any) => (
                      <div key={item.id} className={`p-6 rounded-3xl border-2 flex flex-col gap-4 transition ${item.hidden ? 'bg-gray-50 border-gray-100 opacity-60' : 'bg-white border-blue-50 shadow-sm'}`}>
                        <div className="flex justify-between items-start">
                          <img src={currentAdminTab === 'heroSlides' ? item.image : item.images?.[0]} className="w-16 h-16 rounded-xl object-cover shadow-sm" />
                          <div className="flex gap-2">
                            <button onClick={() => setEditItem(item)} className="p-3 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition">✏️</button>
                            <button onClick={() => deleteFromFirebase(item.id)} className="p-3 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition">🗑️</button>
                            <button onClick={() => toggleVisibility(item)} className={`p-3 rounded-xl transition ${item.hidden ? 'bg-gray-200' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}>{item.hidden ? '👁️‍قيد الانتظار' : '👁️'}</button>
                          </div>
                        </div>
                        <div>
                          <h4 className="font-black text-blue-900 text-sm">{currentAdminTab === 'heroSlides' ? item.title?.[lang] || '' : item.name?.[lang] || ''}</h4>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      <PlanningBar lang={lang} onAction={() => navigateTo('BOOKING')} isVisible={view !== 'ADMIN_DASHBOARD' && view !== 'ADMIN_LOGIN' && view !== 'BOOKING'} />

      {editItem && (
        <AdminItemModal 
          item={Object.keys(editItem).length > 0 ? editItem : null} 
          category={currentAdminTab} 
          lang={lang} 
          onSave={saveToFirebase} 
          onClose={() => setEditItem(null)} 
        />
      )}
    </div>
  );
}
