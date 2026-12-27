// 1.4.35 v387 ratio align (buildAss pehle se aspect dims deta tha, server ab Quran par bhi use karta hai); 1.4.34 v385 translation lines ayat ke hisaab se chhote pages recitation sync; 1.4.33 v383 translation font preview jaisa (Urdu Nastaliq 500, Roman/English Archivo 600); 1.4.32 v381 Wahiduddin bina credit, paged readable translation, cloud size preview jaisa (44:48 fix); 1.4.31 v380 Arabic translation stack cloud: Urdu/Roman/English tarjuma Arabic ke neeche, toggles+size+words-per-line+posY
// 1.4.29 v354 minimal fade Roman Urdu cloud: alpha 0 se naram fade 600ms, movement na honay ke barabar, ek dam show nahi; Arabic waisa hi
// 1.4.28 Simple Aesthetic Roman Urdu cloud par bhi (exact start, alpha 0.7 se, 0.30-0.55s smooth, halki movement cycle, blur nahi; Studio halka pop bhi); Arabic waisa hi
// 1.4.27 Reference Style cloud par bhi (script rang wala lafz + chhote caps + HUGE keyword + neeche jama alfaaz); Arabic waisa hi
// 1.4.26 Studio aam video Urdu alfaaz Arabic nahi (V2 code/page lazmi), Roman captions cloud par
// 1.4.25 Roman Urdu MAZA: har lafz alag simt se (left/right/neeche/pop), keyword slide+pop, preview jaisa; Arabic waisa hi
// 1.4.24 Arabic gap tight (.22->.07) + Bold ON/OFF (arBold, default ON)
// 1.4.15 caption overlay fix: sequential fade, purani line agli se pehle fade out mukammal (crossfade khatam) Arabic+Roman+Studio
// Lafzo Server Export — captions JSON -> ASS subtitles
// Client (index.html drawCaptions) ka server-side mirror:
//  - v310 SUKOON: har lafz bolne se 0.18s pehle halka ubharta hai,
//    naram fade (chhota .55s / script .65s / keyword .8s) + halki
//    upar slide (\move) + soft scale + halka blur saaf hota hua;
//    purani line .45s fade-out se ghulti hai — preview/offline jaisa
//  - keyword/accent lafz rang wala, baaki safed (template ke mutabiq)
//  - layouts: phrase (default), stacked, twoline, duo, quran
// v319 Premium styles: gradient/rainbow har harf ke rang se, glow
// rang wala shadow, deep shadow, Dollar Hours outline $ peeche.
// KNOWN DIFFERENCES: typewriter/karaoke sweep nahi, underline nahi.
"use strict";

const { mapFont } = require("./fonts");
const fs = require("fs");
const path = require("path");

const CONNECTORS = { jo: 1, keh: 1, ke: 1, aur: 1, albatta: 1, par: 1, mein: 1, hai: 1, hain: 1, to: 1, ka: 1, ki: 1, ne: 1, se: 1, bhi: 1, hi: 1, or: 1, phir: 1, jab: 1, tab: 1, agar: 1, magar: 1, lekin: 1, ek: 1, is: 1, us: 1, ye: 1, wo: 1, liye: 1, allah: 1 };
const VERB_NEXT = { kar: 1, kare: 1, rakha: 1, rakho: 1, hai: 1, ho: 1, tha: 1, thi: 1, gaya: 1, gayi: 1, deta: 1, deti: 1, liya: 1, diya: 1, raha: 1, rahi: 1 };
const VERB_ONLY = { kar: 1, kare: 1, rakha: 1, rakho: 1, kiya: 1, diya: 1, liya: 1, gaya: 1, gayi: 1 };
const URDU_WORDS = {jo:"جو",keh:"کہ",ke:"کے",albatta:"البتہ",aur:"اور",or:"اور",lekin:"لیکن",magar:"مگر",phir:"پھر",jab:"جب",tab:"تب",agar:"اگر",kyun:"کیوں",kya:"کیا",nahi:"نہیں",bhi:"بھی",hi:"ہی",to:"تو",se:"سے",par:"پر",mein:"میں",ka:"کا",ki:"کی",ko:"کو",ne:"نے",hai:"ہے",hain:"ہیں",tha:"تھا",thi:"تھی",ek:"ایک",is:"اس",us:"اس",ye:"یہ",wo:"وہ",yeh:"یہ",woh:"وہ",liye:"لیے",allah:"اللہ",rab:"رب",dil:"دل",mohabbat:"محبت",sukoon:"سکون",yaqeen:"یقین",sabr:"صبر",shukr:"شکر",dua:"دعا",iman:"ایمان",noor:"نور",rehmat:"رحمت",maghfirat:"مغفرت",jannat:"جنت",duniya:"دنیا",aakhirat:"آخرت",zindagi:"زندگی",mout:"موت",haq:"حق",sach:"سچ",bharosa:"بھروسا",umeed:"امید",khauf:"خوف",taqwa:"تقویٰ",namaz:"نماز",quran:"قرآن",ayat:"آیت",surah:"سورہ",banda:"بندہ",insaan:"انسان",log:"لوگ",waqt:"وقت",din:"دن",raat:"رات",subah:"صبح",shaam:"شام",aaj:"آج",kal:"کل",hamesha:"ہمیشہ",kabhi:"کبھی",sab:"سب",har:"ہر",kuch:"کچھ",bohat:"بہت",zyada:"زیادہ",kam:"کم",acha:"اچھا",bura:"برا",bara:"بڑا",chota:"چھوٹا",naya:"نیا",purana:"پرانا",pehla:"پہلا",aakhri:"آخری",sath:"ساتھ",bina:"بنا",waja:"وجہ",tarah:"طرح",jaisa:"جیسا",aisa:"ایسا",waisa:"ویسا",mera:"میرا",tera:"تیرا",uska:"اس کا",hamara:"ہمارا",tumhara:"تمہارا",apna:"اپنا",khud:"خود",sirf:"صرف",bas:"بس",ab:"اب",zaroor:"ضرور",shayad:"شاید",bilkul:"بالکل"};
function urduWord(t){const k=String(t||"").toLowerCase().replace(/[^a-z]/g,"");return URDU_WORDS[k]||null;}
const SCRIPT_FONTS = { "Great Vibes": 1, Allura: 1, "Pinyon Script": 1, "Alex Brush": 1, "Dancing Script": 1, Sacramento: 1, Parisienne: 1, Caveat: 1, Kalam: 1, "Shadows Into Light": 1, Pacifico: 1 };
const CONDENSED_FONTS = { Anton: 1, "Bebas Neue": 1, Oswald: 1, "Barlow Condensed": 1, "Archivo Black": 1, "Archivo Narrow": 1 };

/* v346: katay Roman lafz sahi spelling par — client jaisa nizam:
   dictionary auto-skeleton + triple vowel collapse + fuzzy + fallback */
const ROMAN_FIX={"achhi":"achi","kmao":"kamao","kmo":"kamao","gai":"ge","min":"mein","hm":"hum","tm":"tum","yh":"ye","wh":"wo","ase":"ise","asai":"ise","asi":"isi","an":"in","mjhe":"mujhe","mjhai":"mujhe","mira":"mera","mir":"mera","miri":"meri","mire":"mere","mirai":"mere","tmhara":"tumhara","tmhra":"tumhara","tmhari":"tumhari","tmhri":"tumhari","hmara":"hamara","hmari":"hamari","hmri":"hamari","kia":"kya","kion":"kyun","kise":"kaise","kisai":"kaise","kb":"kab","khan":"kahan","kon":"kaun","ks":"kis","ktna":"kitna","ktn":"kitna","ktni":"kitni","he":"hai","hin":"hain","th":"tha","thai":"the","hog":"hoga","nhin":"nahi","nh":"na","mt":"mat","aor":"aur","y":"ya","likn":"lekin","mgr":"magar","agr":"agar","jb":"jab","tb":"tab","kl":"kal","yhan":"yahan","yhn":"yahan","whan":"wahan","whn":"wahan","k":"ka","kai":"ke","nai":"ne","tk":"tak","liai":"liye","sath":"saath","sth":"saath","phle":"pehle","phlai":"pehle","andr":"andar","bahr":"bahar","bhr":"bahar","aopr":"upar","niche":"neeche","nichai":"neeche","smne":"samne","samnai":"samne","pichhe":"peechay","pichhai":"peechay","krna":"karna","krn":"karna","kr":"kar","kre":"kare","krai":"kare","krin":"karein","rha":"raha","rhi":"rahi","rhe":"rahe","rhai":"rahe","gia":"gaya","gi":"gaya","gii":"gayi","giai":"gaye","aaie":"aaye","aaiai":"aaye","aaia":"aaya","aai":"aaya","dikho":"dekho","sno":"suno","btao":"batao","bto":"batao","btaia":"bataya","btia":"bataya","smjho":"samjho","chahie":"chahiye","chhie":"chahiye","chahiai":"chahiye","chhta":"chahta","chhti":"chahti","mle":"mile","mlai":"mile","mla":"mila","hafz":"hafiz","hfz":"hafiz","sahb":"sahab","shb":"sahab","bhaii":"bhai","bhii":"bhai","bnda":"banda","lrka":"larka","lrk":"larka","lrki":"larki","bcha":"bacha","bat":"baat","bt":"baat","dn":"din","rat":"raat","rt":"raat","wqt":"waqt","pisa":"paisa","pise":"paise","pisai":"paise","widio":"video","mobail":"mobile","mobil":"mobile","chinl":"channel","achha":"acha","achh":"acha","chhot":"chhota","nia":"naya","ni":"naya","prana":"purana","prna":"purana","shih":"sahi","ghlt":"ghalat","aasan":"asan","aasn":"asan","mshkl":"mushkil","jldi":"jaldi","dir":"der","bht":"bahut","ziada":"zyada","zida":"zyada","sb":"sab","koii":"koi","kchh":"kuch","aik":"ek","tin":"teen","chr":"char","panch":"paanch","pnch":"paanch","ds":"das","hzar":"hazar","hzr":"hazar","kror":"crore","alla":"Allah","anshaalla":"InshaAllah","anshalla":"InshaAllah","mashaalla":"MashaAllah","mshaalla":"MashaAllah","alslam":"assalam","alslm":"assalam","alikm":"alaikum","shkria":"shukriya","zndgi":"zindagi","mhbt":"mohabbat","dnia":"duniya","dni":"duniya","pakstan":"Pakistan","pkstan":"Pakistan","shhr":"shohar","pani":"pani","pni":"paani","chaie":"chai","chie":"chai","chaiai":"chai","rko":"ruku","shroa":"shuru","khtm":"khatam","antzar":"intezar","antzr":"intezar","koshsh":"koshish","mhnt":"mehnat","kamiabi":"kaamyabi","kmiabi":"kaamyabi","nkami":"nakami","zror":"zaroor","lzmi":"lazmi","khas":"khaas","khs":"khaas","triqa":"tareeqa","sikho":"seekho","kmana":"kamana","kmna":"kamana","kmaii":"kamai","kmii":"kamai","ghlti":"ghalti","btin":"baatein","krte":"karte","krtai":"karte","krti":"karti","krta":"karta","krt":"karta","hot":"hota","hotai":"hote","aat":"aata","jta":"jata","jti":"jati","dita":"deta","dit":"deta","lita":"leta","lit":"leta","khta":"kehta","khti":"kehti","kha":"kaha","khe":"kahe","rhta":"rehta","rhti":"rehti","bna":"bana","bni":"bani","bnao":"banao","bno":"banao","lgta":"lagta","lgt":"lagta","lgti":"lagti","chhte":"chahte","chahtai":"chahte","skta":"sakta","skt":"sakta","skti":"sakti","skte":"sakte","sktai":"sakte","pre":"pare","prai":"pare","pra":"para","wla":"wala","wli":"wali","wle":"wale","walai":"wale","jisa":"jaisa","jisi":"jaisi","atna":"itna","atn":"itna","atni":"itni","jtna":"jitna","jtn":"jitna","bs":"bas","srf":"sirf","kbhi":"kabhi","hmisha":"hamesha","shaid":"shayad","shid":"shayad","wqai":"waqai","balkl":"bilkul","blkl":"bilkul","tqriba":"taqreeban","tqrib":"taqreeban","asl":"asal","mtlb":"matlab","wja":"wajah","baton":"baaton","bton":"baaton","j":"ja","dai":"de","dikhin":"dekhein","snin":"sunein","btaiin":"bataein","btiin":"bataein","jaiin":"jaein","jiin":"jaein","aaiin":"aaein","rkho":"rakho","rkha":"rakha","rkh":"rakha","chlo":"chalo","chla":"chala","chl":"chala","chli":"chali","bnd":"band","khla":"khula","khl":"khula","grm":"garam","thnda":"thanda","thnd":"thanda","khosh":"khush","nraz":"naraz","prishan":"pareshan","prishn":"pareshan","msila":"masla","hl":"hal","swal":"sawal","sol":"sawal","jwab":"jawab","job":"jawab","khbr":"khabar","khani":"kahani","khni":"kahani","nam":"naam","nm":"naam","sal":"saal","sl":"saal","mhina":"mahina","hfta":"hafta","sbh":"subah","sham":"shaam","shm":"shaam","dophr":"dopahar","man":"maa","bap":"baap","bp":"baap","waldin":"walidain","wldin":"walidain","bhn":"behan","bita":"beta","bit":"beta","biti":"beti","wald":"walid","wld":"walid","walda":"walida","wlda":"walida","shohr":"shohar","bioi":"biwi","bche":"bachay","bchai":"bachay","bchon":"bachon","mhrban":"meharban","mhrbn":"meharban","nhait":"nihayat","nhit":"nihayat","szawar":"sazawar","szwar":"sazawar","prordgar":"parwardigar","prordgr":"parwardigar","khda":"khuda","khd":"khuda","tarif":"tareef","trh":"tarah","rhm":"reham","rhmt":"rehmat","qiamt":"qayamat","malk":"maalik","hakm":"haakim","abadt":"ibadat","abdt":"ibadat","mdd":"madad","mngte":"mangte","mangtai":"mangte","sidha":"seedha","sidh":"seedha","rsta":"rasta","dkha":"dikha","anaam":"inaam","anam":"inaam","frmaia":"farmaya","frmia":"farmaya","ghzb":"ghazab","gmraa":"gumrah","gmra":"gumrah","nazl":"naazil","nzl":"naazil","ktab":"kitaab","ktb":"kitaab","hdait":"hidayat","hdit":"hidayat","mtqi":"muttaqi","aiman":"imaan","aimn":"imaan","ghib":"ghaib","nmaz":"namaz","nmz":"namaz","rzq":"rizq","khrch":"kharch","aakhrt":"aakhirat","yqin":"yaqeen","kamiab":"kamyab","kmiab":"kamyab","kafr":"kaafir","azab":"azaab","azb":"azaab","drdnak":"dardnaak","drdnk":"dardnaak","mnafq":"munafiq","mnfq":"munafiq","fsad":"fasaad","fsd":"fasaad","zmin":"zameen","aasmn":"aasman","aslah":"islaah","aslh":"islaah","krne":"karne","krnai":"karne","bai":"be","wqof":"waqoof","jnte":"jante","jantai":"jante","momn":"momin","shitan":"shaitan","shitn":"shaitan","akile":"akele","akilai":"akele","mzaq":"mazaaq","mzq":"mazaaq","arate":"urate","arte":"urate","aratai":"urate","mhlt":"mohlat","srkshi":"sarkashi","bhtkte":"bhatakte","bhtktai":"bhatakte","gmrahi":"gumrahi","gmrhi":"gumrahi","khridi":"khareedi","tjart":"tijarat","tjrt":"tijarat","nfa":"nafa","jlaii":"jalai","jlii":"jalai","andhira":"andhera","andhir":"andhera","bhre":"behre","bhrai":"behre","gonge":"goonge","gongai":"goonge","andhai":"andhe","waps":"wapas","wps":"wapas","barsh":"barish","brsh":"barish","bjli":"bijli","mot":"maut","qrib":"qareeb","aankhin":"aankhein","achkne":"uchakne","achknai":"uchakne","chmk":"chamak","chlte":"chalte","chltai":"chalte","khre":"khare","khrai":"khare","taqt":"taaqat","tqt":"taaqat","smaat":"samaat","smat":"samaat","bsart":"basarat","bsrt":"basarat","qadr":"qaadir","qdr":"qaadir","pida":"paida","pid":"paida","bcho":"bacho","bchhona":"bichhauna","bchhon":"bichhauna","chht":"chhat","brsaia":"barsaya","brsia":"barsaya","shrik":"shareek","thhrao":"thehrao","thhro":"thehrao","shk":"shak","bnde":"bande","bndai":"bande","msl":"misal","mddgar":"madadgar","mddgr":"madadgar","bla":"bala","sche":"sachche","schai":"sachche","aindhn":"eendhan","ansan":"insaan","ansn":"insaan","pthr":"patthar","tiar":"tayyar","bagh":"baagh","bgh":"baagh","nhrin":"nehrin","bhti":"behti","pakiza":"pakeeza","pkiza":"pakeeza","bioian":"biwiyan","bioin":"biwiyan","rhin":"rahen","msal":"misal","bian":"bayan","bin":"bayan","shrmata":"sharmata","shrmta":"sharmata","mchhr":"machhar","fasq":"faasiq","tortai":"torte","qta":"qata","jornai":"jorne","mrda":"murda","znda":"zinda","lotaie":"lotaye","lotie":"lotaye","lotaiai":"lotaye","tmam":"tamaam","tmm":"tamaam","frshton":"farishton","khlifa":"khalifa","khon":"khoon","bhaie":"bahaye","bhie":"bahaye","bhaiai":"bahaye","tsbih":"tasbeeh","tqdis":"taqdees","skhaie":"sikhaye","skhie":"sikhaye","skhaiai":"sikhaye","pish":"pesh","sjda":"sajda","ablis":"iblees","ankar":"inkaar","ankr":"inkaar","tkbr":"takabbur","drkht":"darakht","zalm":"zaalim","phsla":"phisla","phsl":"phisla","nkala":"nikala","nkla":"nikala","dshmn":"dushman","thkana":"thikana","thkna":"thikana","mdt":"muddat","klmat":"kalimaat","klmt":"kalimaat","toba":"tauba","qbol":"qabool","atr":"utar","piroi":"pairvi","khof":"khauf","ghm":"gham","jhtlaia":"jhutlaya","jhtlia":"jhutlaya","nshanian":"nishaniyan","nshnian":"nishaniyan","dozkh":"dozakh","asraiil":"israel","asriil":"israel","namt":"naimat","yad":"yaad","yd":"yaad","pora":"poora","por":"poora","dro":"daro","hq":"haq","batl":"baatil","btl":"baatil","mlao":"milao","mlo":"milao","chhpao":"chhupao","chhpo":"chhupao","zkoa":"zakat","rkoa":"ruku","niki":"neki","bhol":"bhool","aql":"aqal","sbr":"sabr","bhari":"bhaari","bhri":"bhaari","aajzi":"aajizi","ajzi":"aajizi","mlaqat":"mulaqaat","mlqat":"mulaqaat","fzilt":"fazeelat","bdla":"badla","sfarsh":"sifarish","sfrsh":"sifarish","njat":"nijaat","njt":"nijaat","fraon":"firaun","skht":"sakht","biton":"beton","aorton":"aurton","aazmaish":"azmaish","aazmish":"azmaish","smndr":"samandar","ghrq":"gharq","mosi":"musa","chalis":"chalees","chlis":"chalees","ratin":"raatein","rtin":"raatein","bchhra":"bachhra","bchhr":"bachhra","maf":"maaf","shkr":"shukr","frqan":"furqan","frqn":"furqan","qom":"qaum","janon":"jaanon","jnon":"jaanon","qtl":"qatal","badl":"badal","bdl":"badal","saia":"saya","sia":"saya","sloi":"salwa","nafrmani":"nafarmani","nfrmani":"nafarmani","bsti":"basti","dakhl":"daakhil","dkhl":"daakhil","drwaze":"darwaze","droze":"darwaze","drwazai":"darwaze","gnaa":"gunah","bkhsh":"bakhsh","pias":"pyaas","pis":"pyaas","chtan":"chataan","chtn":"chataan","chshme":"chashme","chshmai":"chashme","qbile":"qabeelay","qbilai":"qabeelay","khne":"khane","khanai":"khane","pine":"peene","pinai":"peene","pio":"piyo","khrabi":"kharaabi","khrbi":"kharaabi","philao":"phailao","philo":"phailao","sbzi":"sabzi","kkri":"kakri","lhsn":"lehsun","dal":"daal","piaz":"pyaaz","piz":"pyaaz","adni":"adna","bhtr":"behtar","zlt":"zillat","msknt":"maskanat","qhr":"qahar","pighmbron":"paighambaron","hd":"had","gzr":"guzar","yhodi":"yahudi","nsari":"nasara","nsri":"nasara","sabi":"saabi","sbi":"saabi","aml":"amal","salh":"saaleh","ajr":"ajar","phar":"pahaar","athaia":"uthaya","athia":"uthaya","mzboti":"mazbooti","pkro":"pakro","ziadti":"zyadti","zidti":"zyadti","bndr":"bandar","zlil":"zaleel","nsiht":"naseehat","gaie":"gaaye","gaiai":"gaaye","zbh":"zabah","pnaa":"panah","pna":"panah","jahl":"jaahil","jhl":"jaahil","amr":"umar","jwan":"jawaan","jon":"jawaan","borhi":"boorhi","drmiani":"darmiyani","drmini":"darmiyani","rng":"rang","zrd":"zard","dikhne":"dekhne","dikhnai":"dekhne","wlon":"walon","chlati":"chalaati","chlti":"chalaati","khiti":"kheti","dagh":"daagh","dgh":"daagh","mshaba":"mushaba","mshba":"mushaba","nqsan":"nuqsan","nqsn":"nuqsan","dlon":"dilon","mhr":"mehar","kanon":"kaanon","prda":"parda","lmba":"lamba","lmb":"lamba","aoncha":"ooncha","aonch":"ooncha","nicha":"neecha","nich":"neecha","nrm":"naram","roshn":"roshan","tarik":"taareek","trik":"taareek","scha":"sachcha","jhota":"jhoota","nik":"nek","bd":"bad","pak":"paak","pk":"paak","napak":"napaak","npak":"napaak","hlal":"halaal","hll":"halaal","hram":"haraam","hrm":"haraam","wajb":"waajib","wjb":"waajib","frz":"farz","snt":"sunnat","daa":"dua","da":"dua","zkr":"zikr","tlaot":"tilawat","tlot":"tilawat","qraan":"quran","hdis":"hadees","rsol":"rasool","nbi":"nabi","shaba":"sahaba","amt":"ummat","aslam":"islam","aslm":"islam","mslman":"musalman","mslmn":"musalman","msjd":"masjid","azan":"azaan","azn":"azaan","hj":"hajj","amra":"umrah","jhad":"jihad","jhd":"jihad","shhid":"shaheed","aalm":"aalim","astad":"ustaad","astd":"ustaad","shagrd":"shaagird","shgrd":"shaagird","nfrt":"nafrat","ghsa":"ghussa","khoshi":"khushi","skh":"sukh","aarm":"aaram","tklif":"takleef","bimri":"bimari","sht":"sehat","alaj":"ilaaj","alj":"ilaaj","dwa":"dawa","shfa":"shifa","shf":"shifa","qbr":"qabar","hshr":"hashar","jhnm":"jahannum","pl":"pul","srat":"siraat","srt":"siraat","mizan":"meezan","mizn":"meezan","hsab":"hisaab","hsb":"hisaab","aamal":"aamaal","aaml":"aamaal","swab":"sawaab","sob":"sawaab","mafi":"maafi","astghfar":"astaghfaar","astghfr":"astaghfaar","mghfrt":"maghfirat","fzl":"fazal","krm":"karam","ansaf":"insaaf","ansf":"insaaf","adl":"adal","wada":"waada","amant":"amanat","amnt":"amanat","khiant":"khayanat","khint":"khayanat","sdqa":"sadqa","khirat":"khairaat","khirt":"khairaat","mal":"maal","dolt":"daulat","ghrbt":"ghurbat","amir":"ameer","ghrib":"ghareeb","mskin":"miskeen","ytim":"yateem","bioa":"bewa","mzlom":"mazloom","badshaa":"badshah","bdshaa":"badshah","hkomt":"hukumat","gon":"gaon","drwaza":"darwaza","droza":"darwaza","diwar":"deewar","dior":"deewar","sorj":"sooraj","chand":"chaand","chnd":"chaand","stare":"sitaare","stre":"sitaare","starai":"sitaare","mti":"mitti","phol":"phool","nhr":"nehar","dria":"darya","dri":"darya","wadi":"waadi","wdi":"waadi","mnzl":"manzil","sfr":"safar","msafr":"musafir","msfr":"musafir","sathi":"saathi","sthi":"saathi","bzrg":"buzurg","borha":"boorha","borh":"boorha","aort":"aurat","mrd":"mard","jmaat":"jamaat","jmat":"jamaat","groa":"giroh","jhanon":"jahanon","jhnon":"jahanon","sre":"sare","sarai":"sare","jhan":"jahan","jhn":"jahan","tiri":"teri","tira":"tera","tire":"tere","tirai":"tere","tjhi":"tujhi","tjh":"tujh","tjhe":"tujhe","tjhai":"tujhe","hmin":"hamein","tmhin":"tumhein","anhin":"unhein","anhon":"unhon","jn":"jin","jnhin":"jinhein","js":"jis","jse":"jise","jsai":"jise","jski":"jiski","jska":"jiska","jsk":"jiska","jske":"jiske","jskai":"jiske","aski":"iski","aska":"iska","ask":"iska","aske":"iske","askai":"iske","anki":"unki","anka":"unka","ank":"unka","anke":"unke","ankai":"unke","apn":"apna","apnai":"apne","khod":"khud","ksi":"kisi","sbhi":"sabhi","dosra":"doosra","dosr":"doosra","dosri":"doosri","dosre":"doosre","dosrai":"doosre","phla":"pehla","phli":"pehli","agl":"agla","pchhla":"pichhla","pchhl":"pichhla","kron":"karoon","hoii":"hui","hoie":"hue","hoiai":"hue","honai":"hone","rhna":"rehna","rhn":"rehna","rhte":"rehte","rhtai":"rehte","jna":"jana","jte":"jate","jatai":"jate","aaii":"aayi","aan":"aana","aatai":"aate","dia":"diya","die":"diye","diai":"diye","dina":"dena","dite":"dete","ditai":"dete","lina":"lena","lin":"lena","lite":"lete","litai":"lete","khi":"kahi","khtai":"kehte","sni":"suni","snna":"sunna","snn":"sunna","snte":"sunte","sntai":"sunte","dikhi":"dekhi","dikhe":"dekhe","dikhai":"dekhe","dikhna":"dekhna","dikhn":"dekhna","dikhte":"dekhte","dikhtai":"dekhte","chle":"chale","chlai":"chale","chlna":"chalna","chln":"chalna","khaia":"khaya","khia":"khaya","khaii":"khai","khii":"khai","khatai":"khate","pia":"piya","pi":"piya","pite":"peete","pitai":"peete","mnga":"manga","mngna":"mangna","mnge":"mange","mangai":"mange","chha":"chaha","chhe":"chahe","chaaai":"chahe","chhna":"chahna","ske":"sake","skai":"sake","skna":"sakna","skn":"sakna","prha":"parha","prh":"parha","prhi":"parhi","prhna":"parhna","prhn":"parhna","prhte":"parhte","prhtai":"parhte","lkha":"likha","lkhi":"likhi","lkhna":"likhna","lkhn":"likhna","smjha":"samjha","smjhi":"samjhi","smjhna":"samajhna","smjhn":"samajhna","jnta":"janta","jnti":"janti","mni":"mani","mnte":"mante","mantai":"mante","dra":"dara","drte":"darte","drtai":"darte","drn":"darna","bchtai":"bachte","bchna":"bachna","bchn":"bachna","mli":"mili","mlte":"milte","mltai":"milte","mlna":"milna","mln":"milna","bne":"bane","bnai":"bane","bnna":"banna","bnn":"banna","bnate":"banate","bnte":"banate","bnatai":"banate","bnaia":"banaya","bnia":"banaya","bnaii":"banai","bnii":"banai","rkhi":"rakhi","rkhte":"rakhte","rkhtai":"rakhte","rkhna":"rakhna","rkhn":"rakhna","chhor":"chhora","chhortai":"chhorte","chhorn":"chhorna","pkra":"pakra","pkr":"pakra","pkrte":"pakarte","pkrtai":"pakarte","pkrn":"pakarna","mra":"mara","mrte":"marte","martai":"marte","mrna":"marna","lra":"lara","lr":"lara","lrte":"larte","lrtai":"larte","jita":"jeeta","hra":"hara","hrte":"harte","hartai":"harte","roia":"roya","roi":"roya","rotai":"rote","hnsa":"hansa","hns":"hansa","hnste":"hanste","hnstai":"hanste","soia":"soya","soi":"soya","sotai":"sote","jgte":"jagte","jagtai":"jagte","atha":"utha","ath":"utha","athte":"uthte","athtai":"uthte","bitha":"baitha","bith":"baitha","bithe":"baithe","bithai":"baithe","khra":"khara","gra":"gira","gr":"gira","grte":"girte","grtai":"girte","graia":"giraya","gria":"giraya","laia":"laya","laii":"lai","lii":"lai","late":"laate","lte":"laate","latai":"laate","bhija":"bheja","bhij":"bheja","bhiji":"bheji","bhijte":"bhejte","bhijtai":"bhejte","blaia":"bulaya","blia":"bulaya","blate":"bulate","blte":"bulate","blatai":"bulate","dkhaia":"dikhaya","dkhia":"dikhaya","dkhate":"dikhate","dkhte":"dikhate","dkhatai":"dikhate","btate":"batate","btte":"batate","btatai":"batate","skhaia":"sikhaya","skhia":"sikhaya","skhate":"sikhate","skhte":"sikhate","skhatai":"sikhate","prhaia":"parhaya","prhia":"parhaya","smjhaia":"samjhaya","smjhia":"samjhaya","bchaia":"bachaya","bchia":"bachaya","bchate":"bachate","bchatai":"bachate","gmrahon":"gumrahon","gmrhon":"gumrahon","mkhloqat":"makhlooqat","mkhloqt":"makhlooqat","mkhloq":"makhlooq","rste":"raste","rastai":"raste","rstai":"raste","sidhe":"seedhe","sidhai":"seedhe","sidhi":"seedhi","anaamat":"inaamaat","anamat":"inaamaat","namtin":"naimatein","rhmtin":"rehmatein","bkhshsh":"bakhshish","gnahon":"gunahon","gnhon":"gunahon","ktabin":"kitaabein","ktbin":"kitaabein","aaiat":"aayaat","sora":"surah","shriat":"shariat","shrk":"shirk","mshrk":"mushrik","mshrkin":"mushrikeen","kafron":"kaafiron","kfron":"kaafiron","mnafqin":"munafiqeen","mnfqin":"munafiqeen","momnin":"momineen","mslmanon":"musalmanon","mslmnon":"musalmanon","yhod":"yahood","pighmbr":"paighambar","rsolon":"rasoolon","anbia":"anbiya","anbi":"anbiya","frshta":"farishta","frshte":"farishte","frshtai":"farishte","shiatin":"shayateen","shitin":"shayateen","jnat":"jinnat","ansanon":"insaanon","ansnon":"insaanon","aadm":"aadam","abrahim":"ibraheem","abrhim":"ibraheem","asmaail":"ismaeel","asmail":"ismaeel","ashaq":"ishaaq","yaqob":"yaqoob","yosf":"yusuf","aisi":"eesa","mhmd":"muhammad","noh":"nooh","hod":"hood","lot":"loot","shaib":"shoaib","aiob":"ayyoob","yons":"yunus","zkria":"zakariya","zkri":"zakariya","yhii":"yahya","mrim":"maryam","qaron":"qaroon","qron":"qaroon","haman":"hamaan","hman":"hamaan","smri":"samri","jbraiil":"jibraeel","jbriil":"jibraeel","mikaiil":"meekaeel","mikiil":"meekaeel","asrafil":"israfeel","asrfil":"israfeel","azraiil":"izraeel","azriil":"izraeel","rzwan":"rizwan","rzon":"rizwan","hwaiin":"hawaein","stara":"sitara","stra":"sitara","chshma":"chashma","pharon":"pahaaron","phron":"pahaaron","wadian":"wadiyan","wdian":"wadiyan","midan":"maidan","midn":"maidan","jngl":"jangal","drkhton":"darakhton","baghat":"baghaat","bghat":"baghaat","khit":"khet","fsl":"fasal","anaj":"anaaj","anj":"anaaj","gndm":"gandum","khjor":"khajoor","khjorin":"khajoorein","angor":"angoor","ziton":"zaitoon","anjir":"anjeer","anar":"anaar","anr":"anaar","dodh":"doodh","shhd":"shehad","mchhli":"machhli","janor":"janwar","jnor":"janwar","janoron":"janwaron","jnoron":"janwaron","bkri":"bakri","bhir":"bher","aont":"oont","ghor":"ghora","gdha":"gadha","gdh":"gadha","kta":"kutta","kt":"kutta","bli":"billi","prnda":"parinda","prnde":"parinde","prndai":"parinde","mkhi":"makkhi","chionti":"cheenti","jsm":"jism","roh":"rooh","dmagh":"dimagh","dmgh":"dimagh","kan":"kaan","kn":"kaan","nak":"naak","nk":"naak","zban":"zuban","zbn":"zuban","hath":"haath","hth":"haath","hathon":"haathon","hthon":"haathon","pon":"paon","sr":"sar","chhra":"chehra","grdn":"gardan","sina":"seena","pit":"pait","pith":"peeth","hdi":"haddi","hdian":"haddiyan","hdin":"haddiyan","jld":"jild","bal":"baal","pidaish":"paidaish","pidish":"paidaish","brhapa":"burhapa","brhpa":"burhapa","jwani":"jawani","joni":"jawani","bchpn":"bachpan","drd":"dard","nind":"neend","khob":"khwab","bhok":"bhook","thkn":"thakan","kmzori":"kamzori","chhotai":"chhote","achhai":"achhe","bdi":"badi","schi":"sachchi","jhoti":"jhooti","jhote":"jhoote","jhotai":"jhoote","saf":"saaf","sf":"saaf","gnda":"ganda","gnd":"ganda","thndi":"thandi","mitha":"meetha","mith":"meetha","krwa":"karwa","nmkin":"namkeen","khoshbo":"khushboo","bdbo":"badboo","khobsort":"khoobsurat","bdsort":"badsurat","ajib":"ajeeb","mhtaj":"mohtaj","mhtj":"mohtaj","aajz":"aajiz","ajz":"aajiz","taqtor":"taqatwar","tqtor":"taqatwar","kmzor":"kamzor","aqlmnd":"aqalmand","dna":"dana","hkim":"hakeem","rhim":"raheem","rhmn":"rehman","krim":"kareem","ghfor":"ghafoor","shkor":"shakoor","alim":"aleem","smia":"samee","bsir":"baseer","qdir":"qadeer","ltif":"lateef","khbir":"khabir","hlim":"haleem","azim":"azeem","kbir":"kabeer","sghir":"sagheer","aol":"awwal","aakhr":"aakhir","zahr":"zahir","zhr":"zahir","batn":"batin","btn":"batin","rza":"raza","rz":"raza","amid":"umeed","yas":"yaas","ys":"yaas","hsd":"hasad","ghror":"ghuroor","shrm":"sharm","hia":"haya","ghirt":"ghairat","hmt":"himmat","hosla":"hausla","arada":"irada","arda":"irada","nit":"niyat","akhlas":"ikhlaas","akhls":"ikhlaas","ria":"riya","ri":"riya","tqoi":"taqwa","prhizgari":"parhezgari","prhizgri":"parhezgari","fth":"fatah","shkst":"shikast","jng":"jang","amn":"aman","jhalt":"jahalat","jhlt":"jahalat","hkmt":"hikmat","danaii":"danai","dnaii":"danai","fkr":"fikr","khial":"khayal","fida":"faida","zrr":"zarar","bazar":"bazaar","bzar":"bazaar","khrid":"kharid","frokht":"faroakht","qrz":"qarz","sod":"sood","rshot":"rishwat","dka":"daka","zkhm":"zakhm","qiam":"qayam","tshhd":"tashahhud","slam":"salam","slm":"salam","drod":"durood","zmana":"zamana","zmna":"zamana","zmane":"zamanay","zmne":"zamanay","zmanai":"zamanay","ghri":"ghari","lmha":"lamha","prson":"parson","mqam":"maqam","mqm":"maqam","gli":"gali","srk":"sarak","kmra":"kamra","dkan":"dukaan","dkn":"dukaan","mdrsa":"madrasa","mktb":"maktab","mrdon":"mardon","prosi":"parosi","mhman":"mehman","mhmn":"mehman","ghlam":"ghulam","ghlm":"ghulam","aaq":"aaqa","wzir":"wazeer","spahi":"sipahi","sphi":"sipahi","lshkr":"lashkar","foj":"fauj","srdar":"sardar","srdr":"sardar","qzi":"qazi","gwaa":"gawah","goa":"gawah","gwahi":"gawahi","gohi":"gawahi","whi":"wahi","alham":"ilhaam","alhm":"ilhaam","bshart":"basharat","bshrt":"basharat","khoshkhbri":"khushkhabri","drana":"darana","tnbia":"tanbeeh","waz":"waaz","khtba":"khutba","qsa":"qissa","nshani":"nishani","nshni":"nishani","majza":"mojza","kramt":"karamat","krmt":"karamat","brkt":"barakat","brktin":"barkatein","lant":"laanat","qrb":"qurb","dori":"doori","wsal":"wisaal","wsl":"wisaal","hjr":"hijr","jdaii":"judai","jdii":"judai","athad":"ittehad","athd":"ittehad","akhtlaf":"ikhtilaf","akhtlf":"ikhtilaf","atfaq":"ittefaq","atfq":"ittefaq","tfrqa":"tafriqa","mlt":"millat","mzhb":"mazhab","aqida":"aqeeda","tohid":"tauheed","rsalt":"risalat","rslt":"risalat","nbot":"nabuwwat","wlait":"wilayat","wlit":"wilayat","khlaft":"khilafat","khlft":"khilafat","amamt":"imamat","ammt":"imamat","qiadt":"qayadat","qidt":"qayadat","sltnt":"saltanat","bdshahi":"badshahi","ghlami":"ghulami","ghlmi":"ghulami","aazdi":"aazadi","msawat":"musawaat","mswat":"musawaat","smd":"samad","kfo":"kufu","tbark":"tabarak","tbrk":"tabarak","khlq":"khalq","hiat":"hayat","hit":"hayat","aziz":"azeez","tbqat":"tabqaat","tbqt":"tabqaat","tfaot":"tafawut","tfot":"tafawut","khlqt":"khilqat","nzr":"nazar","dobra":"dobara","thk":"thak","hmd":"hamd","staish":"sataish","stish":"sataish","aala":"aalaa","aal":"aalaa","jhtlana":"jhutlana","jhtlna":"jhutlana","jhtlate":"jhutlate","jhtlte":"jhutlate","jhtlatai":"jhutlate","tkzib":"takzeeb","qlm":"qalam","trazo":"tarazu","trzo":"tarazu","wzn":"wazan","kmi":"kami","bhosa":"bhoosa","bhos":"bhoosa","khoshbodar":"khushboodar","khoshbodr":"khushboodar","rihan":"reehan","rihn":"reehan","mshrq":"mashriq","mghrb":"maghrib","mshrqin":"mashriqain","mghrbin":"maghribain","monga":"moonga","mong":"moonga","kshti":"kashti","jhaz":"jahaz","jhz":"jahaz","fna":"fana","fn":"fana","bqi":"baqi","jlal":"jalal","jll":"jalal","akram":"ikram","akrm":"ikram","azmt":"azmat","qdrt":"qudrat","qot":"quwwat","tirh":"tirha","draie":"darae","drie":"darae","draiai":"darae","aolad":"aulaad","aold":"aulaad","hlak":"halak","hlk":"halak","zint":"zeenat","bnjr":"banjar","ashb":"ashab","rqim":"raqeem","nojwan":"naujawan","nojon":"naujawan","gnti":"ginti","mzbot":"mazboot","rb":"rab","mabod":"mabood","pkarna":"pukarna","bndhna":"bandhna","nashkri":"nashukri","nshkri":"nashukri","kfran":"kufran","kfrn":"kufran","mhrbani":"meharbani","mhrbni":"meharbani","rhmdl":"rehamdil","sngdl":"sangdil","adalt":"adalat","adlt":"adalat","stm":"sitam","stmgr":"sitamgar","jbr":"jabar","zbrdsti":"zabardasti","bhadr":"bahadur","bhdr":"bahadur","bzdl":"buzdil","drpok":"darpok","ndr":"nidar","khofzda":"khaufzada","prishani":"pareshani","prishni":"pareshani","ghmgin":"ghamgeen","khoshhal":"khushhaal","khoshhl":"khushhaal","bdhal":"badhaal","bdhl":"badhaal","maldar":"maaldar","mldar":"maaldar","doltmnd":"daulatmand","ndar":"nadar","mhtaji":"mohtaji","mhtji":"mohtaji","aflas":"iflaas","afls":"iflaas","fqa":"faqa","lbas":"libaas","lbs":"libaas","kpre":"kapre","kprai":"kapre","jote":"joote","jotai":"joote","zior":"zewar","sone":"sonay","sonai":"sonay","chndi":"chandi","hira":"heera","hir":"heera","yaqot":"yaqoot","yqot":"yaqoot","zmrd":"zumurrud","loa":"loha","tnba":"tanba","pitl":"peetal","rit":"ret","knkr":"kankar","knwan":"kunwan","tlab":"talaab","jhil":"jheel","nla":"nala","aabshr":"aabshar","brf":"barf","aole":"olay","aolai":"olay","dhnd":"dhund","shbnm":"shabnam","aos":"os","grmi":"garmi","srdi":"sardi","mosm":"mausam","bhar":"bahar","khzan":"khizan","khzn":"khizan","brsat":"barsaat","brst":"barsaat","tofan":"toofan","tofn":"toofan","zlzla":"zalzala","silab":"sailaab","silb":"sailaab","qht":"qehat","wba":"waba","wb":"waba","mriz":"mareez","tbib":"tabeeb","tndrsti":"tandurusti","mshqt":"mashaqqat","aasni":"aasani","dshwari":"dushwari","dshori":"dushwari","raht":"rahat","skon":"sukoon","chin":"chain","atminan":"itminan","atminn":"itminan","aztrab":"iztiraab","aztrb":"iztiraab","whm":"weham","gman":"gumaan","gmn":"gumaan","tdbir":"tadbeer","shaor":"shaoor","ahsas":"ehsaas","ahss":"ehsaas","jzba":"jazba","jzbat":"jazbaat","jzbt":"jazbaat","adaot":"adawat","adot":"adawat","dshmni":"dushmani","rfaqt":"rafagat","rfqt":"rafagat","hmraa":"hamrah","tnha":"tanha","tna":"tanha","akila":"akela","akil":"akela","shhzada":"shehzada","shhzda":"shehzada","shhzadi":"shehzadi","shhzdi":"shehzadi","drbar":"darbaar","drbr":"darbaar","mhl":"mehal","qlaa":"qila","qsba":"qasba","mhla":"mohalla","mndr":"mandir","grja":"girja","qbrstan":"qabristan","qbrstn":"qabristan","shra":"sehra","rigstan":"registaan","rigstn":"registaan","trf":"taraf","janb":"janib","jnb":"janib","smt":"simt","shmal":"shumaal","shml":"shumaal","jnob":"junoob","aagai":"aage","daiin":"daaein","diin":"daaein","baiin":"baaein","biin":"baaein","nzdik":"nazdeek","fasla":"faasla","fsla":"faasla","knara":"kinara","knra":"kinara","srhd":"sarhad","khrki":"khirki","frsh":"farsh","braamda":"baramda","sirhi":"seerhi","znjir":"zanzeer","tla":"tala","chbi":"chabi","kaghz":"kaghaz","kghz":"kaghaz","dwat":"dawaat","dot":"dawaat","pigham":"paigham","pighm":"paigham","atlaa":"itlaa","atla":"itlaa","aalan":"elaan","aaln":"elaan","aaoz":"aawaz","sda":"sada","sd":"sada","khmoshi":"khamoshi","skot":"sakoot","gftgo":"guftagu","bhs":"behas","mnazra":"munazra","mnzra":"munazra","dlail":"dalaail","sbot":"saboot","shhadt":"shahadat","shhdt":"shahadat","qsm":"qasam","hlf":"halaf","maahda":"muahida","mahda":"muahida","shrt":"shart","fisla":"faisla","ajazt":"ijazat","ajzt":"ijazat","mmanat":"mumaniat","mmnat":"mumaniat","qid":"qaid","rhaii":"rihai","rhii":"rihai","khlasi":"khalasi","khlsi":"khalasi","frar":"faraar","frr":"faraar","hfazt":"hifazat","hfzt":"hifazat","ngrani":"nigrani","ngrni":"nigrani","khdmt":"khidmat","taaon":"taawun","taon":"taawun","shrakt":"shirakat","shrkt":"shirakat","hsa":"hissa","nsib":"naseeb","qsmt":"qismat","tqdir":"taqdeer","bdqsmti":"badqismati","mqabla":"muqabla","mqbla":"muqabla","msabqt":"musabaqat","msbqt":"musabaqat","tmasha":"tamasha","tmsha":"tamasha","jshn":"jashan","aid":"eid","thwar":"tehwaar","shdi":"shadi","nkah":"nikah","nkh":"nikah","tlaq":"talaaq","tlq":"talaaq","adt":"iddat","wrast":"wirasat","wrst":"wirasat","jaiidad":"jaidad","jiidad":"jaidad","khzana":"khazana","khzna":"khazana","adhar":"udhaar","adhr":"udhaar","mzdori":"mazdoori","ajrt":"ujrat","tnkhwaa":"tankhwah","tnkhoa":"tankhwah","jza":"jaza","jz":"jaza","sza":"saza","sz":"saza","antqam":"inteqam","antqm":"inteqam","drgzr":"darguzar","shfqt":"shafqat","anait":"inayat","anit":"inayat","at":"ata","nfaq":"nifaaq","nfq":"nifaaq","prhiz":"parhez","bndgi":"bandagi","ataat":"itaat","atat":"itaat","frmanbrdari":"farmanbardari","frmnbrdari":"farmanbardari","bghaot":"baghawat","bghot":"baghawat","anksari":"inkisari","anksri":"inkisari","hmit":"hamiyat","qnaat":"qanaat","qnat":"qanaat","hrs":"hirs","lalch":"lalach","llch":"lalach","bghz":"bughz","kina":"keena","alft":"ulfat","ans":"uns","didar":"deedar","didr":"deedar","nzara":"nazara","nzra":"nazara","mnzr":"manzar","shkl":"shakal","rop":"roop","hsn":"husn","jmal":"jamaal","jml":"jamaal","kmal":"kamaal","kml":"kamaal","wqar":"waqar","wqr":"waqar","azt":"izzat","rswaii":"ruswai","rsoii":"ruswai","bdnami":"badnami","bdnmi":"badnami","shhrt":"shohrat","namori":"namwari","nmori":"namwari","gmnami":"gumnami","gmnmi":"gumnami","phchan":"pehchan","phchn":"pehchan","marft":"marifat","bsirt":"baseerat","frast":"farasat","frst":"farasat","zhant":"zahaanat","zhnt":"zahaanat","wjdan":"wijdan","wjdn":"wijdan","tabir":"tabeer","tfsir":"tafseer","taoil":"taweel","toil":"taweel","shrh":"sharh","wzaht":"wazahat","wzht":"wazahat","tfsil":"tafseel","khlasa":"khulasa","khlsa":"khulasa","ntija":"nateeja","anjam":"anjaam","anjm":"anjaam","aaghz":"aaghaz","abtda":"ibtida","abtd":"ibtida","antha":"intiha","anta":"intiha","wst":"wasat","drmian":"darmiyan","drmin":"darmiyan","mqsd":"maqsad","hdf":"hadaf","mnsha":"mansha","mnsh":"mansha","azm":"azam","jdojhd":"jaddojahad","tlb":"talab","jstjo":"justuju","tlash":"talaash","tlsh":"talaash","thqiq":"tehqeeq","tjrba":"tajurba","mshahda":"mushahida","mshhda":"mushahida","maaina":"muaina","maina":"muaina","janch":"jaanch","jnch":"jaanch","prkh":"parakh","amthan":"imtihan","amthn":"imtihan","abtla":"ibtila","abtl":"ibtila","msibt":"museebat","aaft":"afat","khir":"khair","sdaqt":"sadaqat","sdqt":"sadaqat","diant":"diyanat","dint":"diyanat","bddianti":"baddiyanati","bddinti":"baddiyanati","tshdd":"tashaddud","slamti":"salamti","slmti":"salamti","ahtiat":"ehtiyat","ahtit":"ehtiyat","ghflt":"ghaflat","laprwaii":"laparwahi","lprwaii":"laparwahi","azit":"aziyat","msrt":"musarrat","shdmani":"shadmani","adasi":"udasi","adsi":"udasi","maiosi":"mayusi","miosi":"mayusi","naamidi":"naumeedi","namidi":"naumeedi","toqa":"tawaqqu","brdasht":"bardasht","brdsht":"bardasht","thml":"tahammul","astqamt":"istiqamat","astqmt":"istiqamat","sbat":"sabaat","sbt":"sabaat","qrar":"qaraar","qrr":"qaraar","wsosa":"waswasa","aatmad":"aitmaad","aatmd":"aitmaad","bhrosa":"bharosa","tokl":"tawakkul","tslim":"tasleem","qbolit":"qabooliyat","rd":"rad","aqrar":"iqraar","aqrr":"iqraar","aatraf":"aitraaf","aatrf":"aitraaf","azhar":"izhaar","azhr":"izhaar","thrir":"tehreer","tqrir":"taqreer","klam":"kalaam","klm":"kalaam","alfaz":"alfaaz","alfz":"alfaaz","lfz":"lafz","jmla":"jumla","abart":"ibaarat","mzmon":"mazmoon","rsala":"risala","rsla":"risala","akhbar":"akhbaar","akhbr":"akhbaar","jrida":"jareeda","niaz":"niyaz","niz":"niyaz","hmsr":"hamsar","chiz":"cheez","taka":"taake","tka":"taake","kji":"kaji","prhizgaron":"parhezgaron","prhizgron":"parhezgaron","prhizgar":"parhezgar","prhizgr":"parhezgar","raa":"raah","dkhati":"dikhati","dkhti":"dikhati","yhi":"yehi","pane":"paane","pne":"paane","panai":"paane","bkhshne":"bakhshne","bkhshnai":"bakhshne","laie":"laaye","laiai":"laaye","kie":"kiye","kiai":"kiye","thik":"theek","kipshn":"caption","askol":"school","fon":"phone","tsoir":"tasveer","gana":"gaana","flm":"film","w":"o","nhaiit":"nihayat","szaoar":"sazawar","ibadt":"ibadat","mangty":"mangte","sedha":"seedha","rasth":"rasta","inam":"inaam","frmaya":"farmaya","gmrah":"gumrah","hdayt":"hidayat","qaim":"qaim","akhart":"aakhirat","iqin":"yaqeen","asman":"aasman","krny":"karne","walo":"wale","janty":"jante","akily":"akele","araty":"urate","bhtkty":"bhatakte","jlai":"jalai","roshni":"roshni","bhry":"behre","gongy":"goonge","andhy":"andhe","wapsi":"wapsi","grj":"garaj","dr":"dar","ankhin":"aankhein","achkny":"uchakne","chlty":"chalte","khry":"khare","logo":"logo","bchona":"bichhauna","brsaya":"barsaya","bndy":"bande","sort":"surat","schy":"sachche","indhn":"eendhan","insan":"insaan","jnt":"jannat","biwian":"biwiyan","ahd":"ehad","torty":"torte","hkm":"hukum","jorny":"jorne","kfr":"kufr","lotay":"lotaye","alm":"aalim","bhay":"bahaye","skhay":"sikhaye","khao":"khao","pairvi":"pairvi","khf":"khauf","jhthlaya":"jhutlaya","asrail":"israel","iad":"yaad","haq":"haq","zkat":"zakat","aajizi":"aajizi","aurton":"aurton","azmaish":"azmaish","maaf":"maaf","sloa":"salwa","drwazy":"darwaze","gnah":"gunah","ankhon":"aankhon","prd":"parda","brha":"bara","chhota":"chhota","oncha":"ooncha","wajib":"waajib","qran":"quran","hdith":"hadees","din":"deen","roza":"roza","haj":"hajj","khshi":"khushi","dkh":"dukh","aram":"aaraam","bimari":"bimari","amal":"aamaal","hsan":"ehsaan","zlm":"zulm","jhot":"jhoot","khianat":"khayanat","itim":"yateem","biwa":"bewa","mzloom":"mazloom","badshah":"badshah","hkumt":"hukumat","mlk":"mulk","gaon":"gaon","ghr":"ghar","stary":"sitaare","hawa":"hawa","mitti":"mitti","phl":"phal","pahad":"pahaar","dost":"dost","bhai":"bhai","biwi":"biwi","aurt":"aurat","admi":"aadmi","log":"log","groh":"giroh","krty":"karte","hota":"hota","hoti":"hoti","hoty":"hote","ata":"aata","ati":"aati","jata":"jata","jati":"jati","chahty":"chahte","skty":"sakte","abhi":"abhi","waqai":"waqai","tqriban":"taqreeban","logon":"logon","dikh":"dekh","son":"sun","bol":"bol","rin":"rahen","krlo":"kar lo","krdo":"kar do","dikhain":"dekhein","sonain":"sunein","btaein":"bataein","kholo":"kholo","naraz":"naraz","msla":"masla","hal":"hal","mohabbat":"mohabbat","mohbbat":"mohabbat","rehman":"rehman","raheem":"raheem","rheem":"raheem","rahman":"rehman","bismillah":"bismillah","bsm":"bism","alhamd":"alhamd","hamd":"hamd","sirat":"siraat","mustaqeem":"mustaqeem","mstaqim":"mustaqeem","maghdoob":"maghdoob","mghdoob":"maghdoob","zaaleen":"zaaleen","zalin":"zaaleen","daleen":"zaaleen"};
const ROMAN_VOCAB=["Allah","InshaAllah","MashaAllah","Pakistan","aa","aabshar","aadam","aadmi","aaein","aag","aage","aaghaz","aaj","aajiz","aajizi","aakhir","aakhirat","aakhri","aalaa","aalim","aamaal","aana","aandhi","aankh","aankhein","aankhon","aao","aap","aaqa","aaram","aas","aasani","aasman","aata","aate","aati","aawaz","aaya","aayaat","aayat","aaye","aayi","aazadi","ab","abhi","acha","achhe","achi","adal","adalat","adawat","adna","afat","agar","agla","ahad","ahl","ahsan","aib","aitmaad","aitraaf","ajar","ajeeb","akela","akele","akhbaar","alaikum","aleem","alfaaz","amal","aman","amanat","ameer","anaaj","anaar","anbiya","andar","andhe","andhera","angoor","anjaam","anjeer","apna","apne","apni","aqal","aqalmand","aqeeda","asa","asal","asan","ashab","assalam","astaghfaar","ata","aulaad","aur","aurat","aurton","awwal","ayyoob","azaab","azaan","azam","azeem","azeez","aziyat","azmaish","azmat","baad","baaein","baagh","baal","baap","baari","baat","baatein","baatil","baaton","bacha","bachate","bachay","bachaya","bachhra","bachna","bacho","bachon","bachpan","bachte","bad","badal","badboo","baddiyanati","badhaal","badi","badla","badnami","badqismati","badshah","badshahi","badsurat","baghaat","baghawat","bahadur","bahar","bahaye","bahut","baitha","baithe","bakhsh","bakhshish","bakhshne","bakri","bala","ban","bana","banai","banao","banate","banaya","band","banda","bandagi","bandar","bande","bandhna","bane","bani","banjar","banna","baqi","bara","barakat","baramda","bardasht","bare","barf","bari","barish","barkatein","barsaat","barsaya","bas","basarat","baseer","baseerat","basharat","basti","bataein","batao","batate","bataya","batin","bayan","bazaar","be","behan","behas","behre","behtar","behti","beta","beti","beton","bewa","bhaari","bhai","bharosa","bhatakte","bheja","bheji","bhejte","bher","bhi","bhook","bhool","bhoosa","bichhauna","bijli","bilkul","billi","bimari","biwi","biwiyan","bol","bolo","boorha","boorhi","bughz","bulate","bulaya","bura","bure","burhapa","buri","buzdil","buzurg","caption","chaand","chabi","chaha","chahe","chahiye","chahna","chahta","chahte","chahti","chai","chain","chala","chalaati","chale","chalees","chali","chalna","chalo","chalte","chamak","chandi","channel","char","chashma","chashme","chataan","cheenti","cheez","chehra","chhat","chhora","chhori","chhorna","chhorte","chhota","chhote","chhoti","chhupao","chori","crore","daaein","daagh","daakhil","daal","daka","dalaail","daleel","dana","danai","dar","dara","darae","darakht","darakhton","darana","darbaar","dard","dardnaak","darguzar","darmiyan","darmiyani","darna","daro","darpok","darte","darwaza","darwaze","darya","das","daulat","daulatmand","daur","dawa","dawaat","de","deedar","deen","deewar","dekh","dekha","dekhe","dekhein","dekhi","dekhna","dekhne","dekho","dekhte","dena","der","deta","dete","dhund","di","dikha","dikhate","dikhati","dikhaya","dil","dilon","dimagh","din","diya","diyanat","diye","do","dobara","doodh","door","doori","doosra","doosre","doosri","dopahar","dost","dosti","dosto","dozakh","dua","dukaan","dukh","duniya","durood","dushman","dushmani","dushwari","eendhan","eesa","ehad","ehsaan","ehsaas","ehtiyat","eid","ek","elaan","faasiq","faasla","faida","faisla","fana","faqa","faraar","farasat","farishta","farishte","farishton","farmanbardari","farmaya","faroakht","farsh","farz","fasaad","fasal","fatah","fauj","fazal","fazeelat","fikr","film","firaun","fisq","furqan","gaana","gaaye","gadha","gali","ganda","gandum","gaon","garaj","garam","gardan","garmi","gawah","gawahi","gaya","gaye","gayi","ge","ghaar","ghaflat","ghafoor","ghaib","ghairat","ghalat","ghalti","gham","ghamgeen","ghar","ghareeb","ghari","gharq","ghazab","ghora","ghulam","ghulami","ghurbat","ghuroor","ghussa","ginti","gira","giraya","girja","giroh","girte","goonge","gosht","guftagu","gumaan","gumnami","gumrah","gumrahi","gumrahon","gunah","gunahon","guzar","haakim","haar","haath","haathon","had","hadaf","haddi","haddiyan","hadees","hafiz","hafta","hai","hain","hajj","hakeem","hal","halaal","halaf","halak","haleem","hamaan","hamara","hamari","hamd","hamein","hamesha","hamiyat","hamrah","hamsar","hansa","hanste","haq","har","hara","haraam","harte","hasad","hashar","hausla","hawaein","hawwa","haya","hayat","hazar","heera","hi","hidayat","hifazat","hijr","hikmat","himmat","hirs","hisaab","hissa","ho","hoga","hogi","hona","hone","hood","hota","hote","hoti","hua","hue","hui","huin","hukum","hukumat","hum","hun","husn","ibaarat","ibadat","iblees","ibraheem","ibrat","ibtida","ibtila","iddat","iflaas","ijazat","ikhlaas","ikhtilaf","ikram","ilaaj","ilhaam","ilm","imaan","imamat","imtihan","in","inaam","inaamaat","inayat","inkaar","inkisari","insaaf","insaan","insaanon","inteqam","intezar","intiha","iqraar","irada","is","ise","ishaaq","ishq","isi","iska","iske","iski","islaah","islam","ismaeel","israel","israfeel","istiqamat","itaat","itlaa","itminan","itna","itni","ittefaq","ittehad","izhaar","izraeel","iztiraab","izzat","ja","jaahil","jaanch","jaanon","jab","jabar","jaddojahad","jaein","jaga","jagah","jagte","jahalat","jahan","jahannum","jahanon","jahaz","jaidad","jaisa","jaisi","jalai","jalal","jaldi","jamaal","jamaat","jana","jang","jangal","janib","jannat","janta","jante","janti","janwar","janwaron","jao","jareeda","jashan","jata","jate","jati","jawaan","jawab","jawani","jaza","jazba","jazbaat","jeet","jeeta","jheel","jhoot","jhoota","jhoote","jhooti","jhutlana","jhutlate","jhutlaya","jibraeel","jihad","jild","jin","jinhein","jinnat","jis","jise","jiska","jiske","jiski","jism","jitna","jo","joote","jorne","judai","jumla","junoob","justuju","ka","kaafir","kaafiron","kaam","kaamyabi","kaan","kaanon","kab","kabeer","kabhi","kaghaz","kaha","kahan","kahani","kahe","kahi","kaho","kaise","kaji","kakri","kal","kalaam","kalimaat","kam","kamaal","kamai","kamana","kamao","kami","kamra","kamyab","kamzor","kamzori","kankar","kapre","kar","karam","karamat","kare","kareem","karein","karna","karne","karo","karoon","karta","karte","karti","karwa","kashti","kaun","ke","keena","kehna","kehta","kehte","kehti","khaas","khabar","khabir","khai","khair","khairaat","khajoor","khajoorein","khalasi","khalifa","khalq","khamoshi","khana","khane","khao","khara","kharaabi","kharch","khare","khareedi","kharid","khat","khatam","khate","khauf","khaufzada","khaya","khayal","khayanat","khazana","khel","khet","kheti","khidmat","khilafat","khilqat","khirki","khizan","khoj","kholo","khoobsurat","khoon","khud","khuda","khula","khulasa","khush","khushboo","khushboodar","khushhaal","khushi","khushkhabri","khutba","khwab","ki","kinara","kis","kisi","kitaab","kitaabein","kitna","kitni","kiye","ko","kohar","koi","koshish","kuch","kufr","kufran","kufu","kunwan","kutta","kya","kyun","laanat","laate","laaye","lafz","lagta","lagti","lai","lakh","lalach","lamba","lamha","laparwahi","lara","larka","larki","larte","lashkar","lateef","laya","lazmi","le","lehsun","lekin","lena","leta","lete","li","libaas","likha","likhi","likhna","liya","liye","log","logo","logon","loha","loot","lotaye","maa","maaf","maafi","maal","maaldar","maalik","mabood","machhar","machhli","madad","madadgar","madrasa","magar","maghfirat","maghrib","maghribain","mahina","maidan","makhlooq","makhlooqat","makkhi","maktab","mana","mandir","manga","mange","mangna","mangte","mani","mann","mansha","mante","manzar","manzil","maqam","maqsad","mara","mard","mardon","mareez","marifat","marna","marte","maryam","mashaqqat","mashriq","mashriqain","masjid","maskanat","masla","mat","matlab","mausam","maut","mayusi","mazaaq","mazboot","mazbooti","mazdoori","mazhab","mazloom","mazmoon","meekaeel","meetha","meezan","mehal","mehar","meharban","meharbani","mehman","mehnat","mein","mela","mera","mere","meri","mil","mila","milao","mile","mili","millat","milna","milte","misal","miskeen","mitti","mobile","mohabbat","mohalla","mohlat","mohtaj","mohtaji","mojza","momin","momineen","moonga","moti","muahida","muaina","muddat","muhammad","mujhe","mulaqaat","mulk","mumaniat","munafiq","munafiqeen","munazra","munh","muqabla","murda","musa","musabaqat","musafir","musalman","musalmanon","musarrat","musawaat","museebat","mushaba","mushahida","mushkil","mushrik","mushrikeen","muttaqi","na","naak","naam","naazil","nabi","nabuwwat","nadar","nafa","nafarmani","nafrat","nahi","naimat","naimatein","nakami","nala","namaz","namkeen","namwari","napaak","naram","naraz","nasara","naseeb","naseehat","nashukri","nateeja","naujawan","naumeedi","naya","nazar","nazara","nazdeek","ne","neecha","neeche","neend","nehar","nehrin","nek","neki","nidar","nifaaq","nigrani","nihayat","nijaat","nikah","nikala","nishani","nishaniyan","niyat","niyaz","nooh","nuqsan","o","olay","ooncha","oont","os","paak","paanch","paane","paani","pahaar","pahaaron","paida","paidaish","paigham","paighambar","paighambaron","pairvi","paisa","paise","pait","pakarna","pakarte","pakeeza","pakra","pakro","panah","paon","par","para","parakh","parda","pare","pareshan","pareshani","parha","parhaya","parhez","parhezgar","parhezgari","parhezgaron","parhi","parhna","parhte","parinda","parinde","parosi","parson","parwardigar","patthar","peechay","peene","peetal","peete","peeth","pehchan","pehla","pehle","pehli","pesh","phailao","phal","phir","phisla","phone","phool","pichhla","piya","piyo","poora","pukarna","pul","purana","pyaas","pyaaz","qaadir","qabar","qabeelay","qabool","qabooliyat","qabristan","qadeer","qahar","qaid","qaim","qalam","qanaat","qaraar","qareeb","qaroon","qarz","qasam","qasba","qata","qatal","qaum","qayadat","qayam","qayamat","qazi","qeemat","qehat","qila","qismat","qissa","qudrat","quran","qurb","quwwat","raah","raat","raatein","rab","rad","rafagat","raha","rahat","rahe","raheem","rahen","rahi","rakha","rakhi","rakhna","rakho","rakhte","rang","raqeem","rasool","rasoolon","rasta","raste","raza","reehan","registaan","reh","reham","rehamdil","rehman","rehmat","rehmatein","rehna","rehta","rehte","rehti","ret","rihai","risala","risalat","rishwat","riya","rizq","rizwan","rooh","roop","roshan","roshni","rote","roti","roya","roza","ruko","ruku","ruswai","saabi","saaf","saal","saaleh","saath","saathi","sab","sabaat","sabhi","saboot","sabr","sabzi","sach","sachcha","sachche","sachchi","sada","sadaqat","sadqa","saee","safar","sagheer","sahab","sahaba","sahi","sailaab","sajda","sake","sakht","sakna","sakoot","sakta","sakte","sakti","salam","salamti","saltanat","salwa","samaat","samad","samajh","samajhna","samandar","samee","samjha","samjhaya","samjhi","samjho","samne","samri","sana","sangdil","sar","sarak","sardar","sardi","sare","sarhad","sarkashi","sataish","sawaab","sawal","saya","saza","sazawar","school","se","seedha","seedhe","seedhi","seekho","seena","seerhi","sehan","sehat","sehra","shaagird","shaam","shabnam","shadi","shadmani","shafqat","shahadat","shaheed","shaitan","shak","shakal","shakoor","shan","shaoor","shar","shareek","sharh","shariat","sharm","sharmata","shart","shayad","shayateen","shehad","shehar","shehzada","shehzadi","shifa","shikast","shirakat","shirk","shoaib","shohar","shohrat","shor","shuba","shukr","shukriya","shumaal","shuru","sifarish","sikhate","sikhaya","sikhaye","simt","sipahi","siraat","sirf","sitaare","sitam","sitamgar","sitara","so","soch","sonay","sood","sooraj","soorat","sote","soya","subah","sukh","sukoon","sulh","sun","suna","sunein","suni","sunna","sunnat","suno","sunte","surah","surat","taake","taaqat","taareek","taawun","tab","tabarak","tabeeb","tabeer","tabqaat","tadbeer","tafawut","tafriqa","tafseel","tafseer","tahammul","tajurba","tak","takabbur","takleef","takzeeb","tala","talaab","talaaq","talaash","talab","tamaam","tamasha","tanba","tanbeeh","tandurusti","tanha","tankhwah","taqatwar","taqdeer","taqdees","taqreeban","taqreer","taqwa","taraf","tarah","tarazu","tareef","tareeqa","tasbeeh","tashaddud","tashahhud","tasleem","tasveer","tauba","tauheed","tawakkul","tawaqqu","taweel","tayyar","teen","tehqeeq","tehreer","tehwaar","tera","tere","teri","tha","thak","thakan","thanda","thandi","the","theek","thehrao","thi","thikana","thora","tijarat","tilawat","tirha","to","toli","toofan","torte","tujh","tujhe","tujhi","tum","tumhara","tumhari","tumhein","uchakne","udasi","udhaar","ujrat","ulfat","umar","umeed","ummat","umrah","unhein","unhon","unka","unke","unki","uns","upar","urate","ustaad","utar","utha","uthaya","uthte","video","waada","waadi","waajib","waaz","waba","wadiyan","wahan","wahi","wajah","wala","wale","wali","walid","walida","walidain","walon","wapas","waqai","waqar","waqoof","waqt","wasat","waswasa","wazahat","wazan","wazeer","weham","wijdan","wilayat","wirasat","wisaal","wo","ya","yaad","yaas","yahan","yahood","yahudi","yahya","yaqeen","yaqoob","yaqoot","yateem","ye","yehi","yunus","yusuf","zaalim","zabah","zabardasti","zaf","zahaanat","zahir","zaitoon","zakariya","zakat","zakhm","zaleel","zalzala","zamana","zamanay","zameen","zanzeer","zarar","zard","zaroor","zeenat","zewar","zikr","zillat","zinda","zindagi","zuban","zulm","zumurrud","zyada","zyadti"];
const ROMAN_VOCAB_SET={};ROMAN_VOCAB.forEach(function(w){ROMAN_VOCAB_SET[w]=1});
const ROMAN_CONS={};
ROMAN_VOCAB.forEach(function(w){var c=w.replace(/[aeiou]/g,"");if(c.length>=3){(ROMAN_CONS[c]=ROMAN_CONS[c]||[]).push(w);}});
function fixRomanWord(t){
  const m=String(t||"").match(/^([^A-Za-z]*)([A-Za-z']+)([^A-Za-z]*)$/);if(!m)return t;
  let core=m[2].toLowerCase();
  core=core.replace(/([aeiou])\1{2,}/g,"$1$1");
  if(ROMAN_FIX[core])return m[1]+ROMAN_FIX[core]+m[3];
  if(ROMAN_VOCAB_SET[core])return m[1]+core+m[3];
  if(/[^aeiou]{2,}/.test(core)||!/[aeiou]/.test(core)){
    const cons=core.replace(/[aeiou]/g,"");
    let cands=(ROMAN_CONS[cons]||[]).filter(function(w){return w.charAt(0)===core.charAt(0)&&w.length>=core.length&&w.length-core.length<=3;});
    if(cands.length>1){const endV=core.match(/[aeiou]+$/);if(endV)cands=cands.filter(function(w){return w.slice(-endV[0].length)===endV[0];});}
    if(cands.length===1)return m[1]+cands[0]+m[3];
    if(/[^aeiou]{3,}/.test(core)&&!/^(sch|str|spr|scr|spl|chr|thr|phr)/.test(core)){
      let fixed=core.replace(/([^aeiou])([^aeiou])([^aeiou])/g,"$1a$2$3");
      fixed=fixed.replace(/([^aeiou])([^aeiou])([^aeiou])/g,"$1a$2$3");
      if(fixed!==core)return m[1]+fixed+m[3];
    }
  }
  return m[1]+core+m[3];
}
function clean(w) { return (w.text || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function hexToAss(hex, alpha01) {
  // #RRGGBB -> ASS &HAABBGGRR& (alpha 00 = opaque)
  const m = /^#([0-9a-f]{6})$/i.exec(hex || "#ffffff");
  const n = m ? parseInt(m[1], 16) : 0xffffff;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const a = alpha01 == null ? 0 : Math.round((1 - alpha01) * 255);
  const h = (x) => x.toString(16).toUpperCase().padStart(2, "0");
  return "&H" + h(a) + h(b) + h(g) + h(r) + "&";
}

function assTime(sec) {
  sec = Math.max(0, sec);
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60;
  const s = Math.floor(sec) % 60, cs = Math.floor((sec - Math.floor(sec)) * 100);
  const p = (x) => String(x).padStart(2, "0");
  return h + ":" + p(m) + ":" + p(s) + "." + p(cs);
}

function escAss(text) {
  return String(text).replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}");
}

function applyCase(text, style, forceCase) {
  if (forceCase === "upper") return text.toUpperCase();
  if (forceCase === "title") return text.split(/\s+/).map((p) => p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : p).join(" ");
  if (style.upper) return text.toUpperCase();
  if (style.low) return text.toLowerCase();
  return text;
}

// Conservative text-width estimate (px). Thora zyada estimate karta hai
// taaki lafz kabhi overlap na karein — spacing halki si zyada ho sakti hai,
// overlap nahi. Visual test se verify kiya jata hai.
function charFactor(font, ch) {
  const isUpper = ch >= "A" && ch <= "Z";
  const isDigit = ch >= "0" && ch <= "9";
  /* v345: asal ink naap kar factor — Playfair uppercase ~0.44px/harf,
     purana 0.66 estimate lafzon ko 55-160px phaila deta tha */
  if (/Playfair|Cormorant|DM Serif|Cinzel|Georgia/.test(font || "")) return isUpper ? 0.47 : 0.42;
  if (SCRIPT_FONTS[font]) return isUpper ? 0.52 : 0.46;
  if (font === "Archivo Black") return isUpper ? 0.68 : 0.56;
  if (CONDENSED_FONTS[font]) return isUpper ? 0.46 : 0.42;
  if (isDigit) return 0.54;
  return isUpper ? 0.58 : 0.48;
}
function estimateWidth(text, px, font) {
  let w = 0;
  for (const ch of String(text)) {
    const cp = ch.codePointAt(0);
    if (cp >= 0x064b && cp <= 0x065f || cp === 0x0670 || cp >= 0x06d6 && cp <= 0x06ed) continue; // tashkeel
    if (cp >= 0x0600 && cp <= 0x06ff) { w += 0.22 * px; continue; } /* v345 Nastaliq ink */
    w += charFactor(font, ch) * px;
  }
  return w; /* v345 estimate asal ink ke qareeb, lafz phailen nahi */
}

// Ek line ko center mein lagao: har lafz ka center-x nikalo.
function layoutLine(words, px, font, gap, W, cx) {
  const items = words.map((w) => ({ w, width: estimateWidth(w.text, px, font) }));
  let total = items.reduce((a, it) => a + it.width, 0) + gap * Math.max(0, items.length - 1);
  let x = (cx == null ? W / 2 : cx) - total / 2;
  return items.map((it) => {
    const cx = x + it.width / 2;
    x += it.width + gap;
    return { word: it.w, cx, width: it.width };
  });
}

function keyIndex(words) {
  let best = words.length - 1, bestScore = -1;
  words.forEach((w, i) => {
    const len = clean(w).length;
    const score = len + (w.imp ? 3 : 0) + (i === words.length - 1 ? 1 : 0);
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

// Client groups() ka simplified mirror.
function groupWords(words, style) {
  const isQuran = style.layout === "quran" || style.anim === "reference" || style.capAnim === "reference"; /* v352 */
  const g = isQuran ? (style.art ? 7 : 18) : Math.max(1, style.wordsPerLine || style.g || 3);
  const gapLimit = isQuran ? 0.85 : (style.clone ? 0.65 : 0.45);
  const charLimit = isQuran ? (style.art ? 52 : 96) : (style.clone ? 64 : 36);
  const STARTERS = { albatta: 1, aur: 1, lekin: 1, magar: 1, jab: 1, agar: 1, phir: 1, verily: 1, indeed: 1, but: 1, then: 1 };
  const out = [];
  let cur = [];
  words.forEach((w, i) => {
    if (isQuran && cur.length >= 8) {
      const cw = clean(w);
      if (STARTERS[cw] || w.end - cur[0].start > 5.6) {
        out.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
        cur = [];
      }
    }
    cur.push(w);
    const next = words[i + 1];
    const gap = next ? next.start - w.end : 0;
    const chars = cur.map((x) => x.text).join(" ").length;
    const punct = /[.!?…]$/.test(w.text) && (!isQuran || cur.length >= 7);
    const lastQ = isQuran ? clean(w) : "";
    const quranSplit = isQuran && (cur.length >= g || chars >= charLimit ||
      (gap > gapLimit && cur.length >= 5) || punct ||
      (cur.length >= 9 && /^(hai|hain|tha|thi|gaya|gayi)$/.test(lastQ) && gap > 0.1 && w.end - cur[0].start > 3.6));
    if (!next || (isQuran ? quranSplit :
      (cur.length >= g || gap > gapLimit || punct || (cur.length >= 2 && chars >= charLimit)))) {
      out.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
      cur = [];
    }
  });
  if (cur.length) out.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
  return out;
}

function activeWords(words, style) {
  if (style.mode === "important") {
    const imp = words.filter((w) => w.imp);
    return imp.length ? imp : words;
  }
  return words;
}

// ---- event builder -------------------------------------------------------
function makeEvent(W, o) {
  // o: {start,end,word,px,font,italic,weight,color,x,yCenter,fadeMs,alpha,outline,shadow}
  // v310 sukoon: fadeOutMs, dy (halki slide), scaleFrom, blurFrom, colorTo
  const tags = [];
  // v330 Sukoon Motion: centre anchor (\an5) — lafz apne centre se
  // bara hota hai, jagah nahi hilti. Baaki animations \an8 waisi.
  tags.push(o.anchorMid ? "\\an5" : "\\an8");
  const yTop = o.yCenter - o.px * 0.5;
  const yAnchor = o.anchorMid ? o.yCenter : yTop;
  /* v347 Arabic transform: motion mein lafz ki position bhi line
     centre se scale ho — pehle sirf glyph apne centre se barta tha,
     line ki chaudai taqreeban waisi rehti thi (335->339px naapa),
     transform nazar hi nahi aata tha. Ab poori line 90%->100%
     centre se phailti hai, preview jaisi. */
  if (o.dy || o.dx) tags.push("\\move(" + Math.round(o.x + (o.dx || 0)) + "," + Math.round(yAnchor + (o.dy || 0)) + "," +
    Math.round(o.x) + "," + Math.round(yAnchor) + ",0," + Math.round(o.fadeMs || 550) + ")");
  else if (o.scaleFrom && o.scaleFrom !== 1 && o.motionCenterX != null) {
    const sx = o.motionCenterX + (o.x - o.motionCenterX) * o.scaleFrom;
    const sy = (o.motionCenterY == null ? yAnchor : o.motionCenterY + (yAnchor - o.motionCenterY) * o.scaleFrom);
    tags.push("\\move(" + Math.round(sx) + "," + Math.round(sy) + "," +
      Math.round(o.x) + "," + Math.round(yAnchor) + ",0," + Math.round(o.scaleMs || o.fadeMs || 550) + ")");
  }
  else tags.push("\\pos(" + Math.round(o.x) + "," + Math.round(yAnchor) + ")");
  /* v353 alphaFrom ho to fad-in nahi (warna alpha 0 se shuru hoga,
     purana andaaz aate hi 0.6 tha); fade-out waisa hi */
  if (o.fadeMs > 0 || o.fadeOutMs > 0)
    tags.push("\\fad(" + Math.round(o.alphaFrom != null ? 0 : (o.fadeMs || 0)) + "," + Math.round(o.fadeOutMs || 0) + ")");
  tags.push("\\fn" + mapFont(o.font));
  tags.push("\\fs" + Math.round(o.px));
  if (o.weight >= 700) tags.push("\\b1");
  if (o.italic) tags.push("\\i1");
  tags.push("\\1c" + hexToAss(o.color, o.alpha == null ? 1 : o.alpha));
  if (o.colorTo) tags.push("\\t(0,350,\\1c" + hexToAss(o.colorTo, o.alpha == null ? 1 : o.alpha) + ")");
  /* v353 Asli Purana: lafz aate hi alpha 0.6 (ASS mein 1a 40% transparent), phir poora saaf */
  if (o.alphaFrom != null && o.alphaFrom < 1) {
    const aHex = Math.round((1 - o.alphaFrom) * 255).toString(16).toUpperCase().padStart(2, "0");
    tags.push("\\1a&H" + aHex + "&");
    tags.push("\\t(0," + Math.round(o.fadeMs || 200) + ",\\1a&H00&)");
  }
  if (o.scaleFrom && o.scaleFrom !== 1) {
    const sc0 = Math.round(o.scaleFrom * 1000) / 10;
    tags.push("\\fscx" + sc0 + "\\fscy" + sc0);
    tags.push("\\t(0," + Math.round(o.scaleMs || o.fadeMs || 550) + ",\\fscx100\\fscy100)");
  }
  const r1 = (x) => Math.round((x || 0) * 10) / 10;
  tags.push("\\bord" + r1(o.outline));
  if (o.outline) tags.push("\\3c" + hexToAss(o.outlineColor || "#000000", o.outlineAlpha == null ? 0.72 : o.outlineAlpha));
  if (o.blurFrom) {
    tags.push("\\blur" + r1(o.blurFrom));
    tags.push("\\t(0," + Math.round(o.fadeMs || 550) + ",\\blur0)");
  } else if (o.blur) tags.push("\\blur" + r1(o.blur));
  tags.push("\\shad" + r1(o.shadow));
  if (o.shadow) tags.push("\\4c" + hexToAss(o.shadowColor || "#000000", o.shadowAlpha == null ? 0.55 : o.shadowAlpha));
  const evEnd = o.motionEnd && o.end > o.motionEnd ? o.motionEnd : o.end;
  return "Dialogue: " + (o.layer || 0) + "," + assTime(o.start) + "," + assTime(evEnd) + ",Lafzo,,0,0,0,,{" + tags.join("") + "}" + (o.richText || escAss(o.word));
}

// Outline/shadow client ke mutabiq: stroke toggle / contrast / quran.
function strokeFor(style, px, font) {
  const isScript = !!SCRIPT_FONTS[font];
  if (style.contrast) {
    return { bord: Math.max(1.2, px * (isScript ? 0.075 : 0.15)), alpha: 0.9, shad: Math.max(1, px * 0.07) };
  }
  if (style.layout === "quran") {
    return { bord: 0, alpha: 0.72, shad: Math.max(1, px * 0.045) };
  }
  const wantStroke = style.stroke;
  return {
    bord: wantStroke ? Math.max(1.2, px * (isScript ? 0.035 : 0.07)) : 0,
    alpha: 0.72,
    shad: style.shadow === false ? 0 : Math.max(1, px * 0.04),
  };
}

// v310 SUKOON animation — client preview/offline ke wohi number:
// chhota .55s, script .65s, keyword .8s, bolne se .18s pehle shuru,
// purani line .45s fade-out. capAnim: slide=Sukoon (default),
// fade=sirf fade, pop=Halka Pop.
// v330 Sukoon Motion ke number client jaisay: scale 94%->100% line ke
// end tak, fade 420ms capped (line ka 30% se zyada nahi).
function motionAnim(grp, grpEnd, wordStart) {
  const gs = grp ? grp.start : (wordStart || 0);
  const ge = grp ? grp.end : gs + 2;
  // v334 overlay fix: fade out agli line shuru honay se pehle
  // mukammal (grpEnd = agli start - 0.03), crossfade khatam.
  const lineEnd = Math.min(ge + 0.42, grpEnd && grpEnd > gs ? grpEnd : ge + 0.42);
  const dur = Math.max(0.2, lineEnd - gs);
  const fade = Math.round(Math.min(350, Math.max(120, dur * 300)));
  const startAt = Math.max(0, wordStart == null ? gs : wordStart);
  const p = Math.max(0, Math.min(1, (startAt - gs) / dur));
  return {
    pre: 0, fadeMs: fade,
    fadeOutMs: 220, motionEnd: lineEnd,
    dy: 0, scaleFrom: 0.90 + 0.10 * p /* v341 */,
    scaleMs: Math.max(50, Math.round((lineEnd - startAt) * 1000)),
    blurFrom: 0, anchorMid: true,
  };
}
/* v350 client acsWordDir ka mirror */
function wordDir(i, kind, mode) {
  if (mode === "fade") return { dx: 0, dy: 0, sc: 1 };
  const amp = mode === "slide" ? 0.65 : mode === "mix" ? 1.2 : 1;
  if (kind === "key") return { dx: (i % 2 ? 34 : -34) * amp, dy: 26 * amp, sc: 0.88 };
  if (mode === "pop") return { dx: 0, dy: 14, sc: kind === "script" ? 0.82 : 0.86 };
  if (mode === "slideup") return { dx: 0, dy: kind === "script" ? 56 : 42, sc: 0.96 };
  const cyc = [[-54,10],[54,10],[0,38],[-42,24],[42,24]];
  const d = cyc[((i % 5) + 5) % 5];
  if (kind === "script") return { dx: d[0] * 1.15 * amp, dy: (d[1] + 8) * amp, sc: 0.90 };
  return { dx: d[0] * amp, dy: d[1] * amp, sc: 0.92 };
}
function sukoonAnim(style, kind, px, grp, grpEnd, wordStart, wi) {
  // v330: Quran layout par user ki capAnim choice, baaki layouts par
  // style ki apni anim — preview jaisa hi faisla.
  let mode = style.layout === "quran"
    ? (style.capAnim || "slide")
    : (style.anim || "slide");
  const rawMode = mode;
  if (mode === "mix") mode = ["motion", "slideup", "fade", "pop"][(((grp && grp._gi) || 0) % 4 + 4) % 4]; /* v343 Mix Motion */
  /* v353 ASLI PURANA cloud mirror — client acsOrigP/Small/Key jaisa:
     exact start (pre 0), alpha 0.6 se, dur 0.16-0.38s, blur nahi.
     ASS mein p 0.6 se shuru hota hai is liye harkat ka bacha hua
     40% hi dikhta hai — dx/dy/scale usi hisaab se. */
  const mul0 = style.fadeMul == null ? 1 : +style.fadeMul;
  if (style.layout === "quran" && (style.capAnim === "orig" || style.anim === "orig")) {
    /* v354 minimal fade: alpha 0 se, ~600ms, halki rise sirf */
    const fadeMs = Math.round(620 * mul0);
    if (kind === "key") return { pre: 0, fadeMs, fadeOutMs: 220, dx: 0, dy: 6, scaleFrom: 0.99, blurFrom: 0, alphaFrom: 0 };
    return { pre: 0, fadeMs, fadeOutMs: 220, dx: 0, dy: kind === "script" ? 6 : 4, scaleFrom: 1, blurFrom: 0, alphaFrom: 0 };
  }
  /* v353 Studio purana pop (pehla animState): 0.16s, alpha tez,
     pop scale .72 se easeOutBack, bounce .62, slide dx .22*px,
     rise dy .32*px scale .96, fade sirf alpha. Arabic par nahi
     (arabic layout alag path hai). */
  const ORIG_ANIMS = { pop: 1, bounce: 1, slide: 1, rise: 1, fade: 1, stacked: 1, glow: 1, wave: 1, karaoke: 1, type: 1, box: 1, orig: 1 };
  if (style.layout !== "quran" && ORIG_ANIMS[mode]) {
    if (mode === "orig") return { pre: 0, fadeMs: 550, fadeOutMs: 220, dx: 0, dy: 0.03 * px, scaleFrom: 0.99, blurFrom: 0, alphaFrom: 0 }; /* v354 minimal fade Studio */
    const fadeMs = 160;
    const d = mode === "bounce" ? { dx: 0, dy: -0.05 * px, sc: 0.95 }
      : mode === "slide" ? { dx: 0.06 * px, dy: 0, sc: 1 }
      : mode === "rise" ? { dx: 0, dy: 0.10 * px, sc: 0.98 }
      : mode === "fade" ? { dx: 0, dy: 0, sc: 1 }
      : { dx: 0, dy: 0, sc: 0.93 };
    return { pre: 0, fadeMs, fadeOutMs: 220, dx: d.dx, dy: d.dy, scaleFrom: d.sc, blurFrom: 0, alphaFrom: 0.35 };
  }
  const mul = style.fadeMul == null ? 1 : +style.fadeMul;
  const base = kind === "key" ? 500 : kind === "script" ? 480 : 420; /* v350 */
  const fadeMs = Math.round(base * mul);
  if (fadeMs < 20) return { pre: 0, fadeMs: 0, fadeOutMs: 220, dx: 0, dy: 0, scaleFrom: 1, blurFrom: 0 };
  /* v350: motion/slide/mix sab mein per-word directional harkat;
     sirf quran layout par (Roman), baaki layouts purane naram andaaz par */
  const isQ = style.layout === "quran";
  const dirMode = rawMode === "mix" && mode !== "fade" ? "mix" : mode;
  const d = isQ ? wordDir(wi || 0, kind, dirMode)
    : { dx: 0, dy: mode === "fade" ? 0 : mode === "slideup" ? 38 : 7, sc: mode === "pop" ? 0.965 : 0.99 };
  const blurFrom = kind === "key" ? 2.2 : kind === "script" ? 2 : 1.2;
  return { pre: 0.16, fadeMs, fadeOutMs: 220, dx: d.dx, dy: d.dy, scaleFrom: d.sc, blurFrom };
}

// ---- layouts -------------------------------------------------------------
function buildPhraseEvents(W, H, grp, grpEnd, style, base) {
  const evs = [];
  const px0 = base;
  const font = style.font;
  const gap = px0 * 0.4;
  // shrink: line 92% se zyada chaudi na ho
  let px = px0;
  let line = layoutLine(grp.words.map((w) => ({ text: applyCase(w.text, style, null) })), px, font, gap, W);
  let total = line.reduce((a, it) => a + it.width, 0) + gap * Math.max(0, line.length - 1);
  while (px > 20 && total > W * 0.92) {
    px -= 3;
    line = layoutLine(grp.words.map((w) => ({ text: applyCase(w.text, style, null) })), px, font, gap, W);
    total = line.reduce((a, it) => a + it.width, 0) + gap * Math.max(0, line.length - 1);
  }
  const cy = H * style.posY;
  const isDuo = style.layout === "duo";
  const ki = isDuo ? (style.dm === "first" ? 0 : keyIndex(grp.words)) : -1;
  grp.words.forEach((w, i) => {
    const isKey = i === ki;
    const wFont = isKey ? style.font2 : font;
    let wPx = isKey ? px * (SCRIPT_FONTS[wFont] ? 1.55 : 1.3) : px;
    const st = strokeFor(style, wPx, wFont);
    const an = sukoonAnim(style, isKey ? "key" : "phrase", wPx, grp, grpEnd, w.start);
    evs.push(makeEvent(W, {
      start: Math.max(0, w.start - an.pre), end: grpEnd,
      word: applyCase(w.text, style, null),
      px: wPx, font: wFont, italic: isKey ? (SCRIPT_FONTS[wFont] || false) : style.italic,
      weight: isKey ? null : style.weight,
      color: isKey ? style.accent : style.color,
      x: line[i].cx, yCenter: cy, fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs,
      dy: an.dy, scaleFrom: an.scaleFrom, scaleMs: an.scaleMs, anchorMid: an.anchorMid, motionEnd: an.motionEnd, blurFrom: an.blurFrom, alphaFrom: an.alphaFrom,
      outline: st.bord, outlineAlpha: st.alpha, shadow: style.shadow === false ? 0 : st.shad,
    }));
  });
  return evs;
}

// v319 Premium: har harf ka rang — Rainbow palette ya gradient ke do
// rangon ke beech interpolation (ASS mein asal gradient nahi hota).
const RAINBOW = ["#ff5c39", "#ffb703", "#ffe600", "#2ee66b", "#00c2ff", "#7c5cff", "#ff4fd8"];
function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
function letterRichText(text, style) {
  const chars = String(text).split("");
  if (!chars.length) return null;
  if (style.rainbow)
    return chars.map((ch, i) => "{\\1c" + hexToAss(RAINBOW[i % RAINBOW.length]) + "}" + escAss(ch)).join("");
  if (style.grad && style.grad.length >= 2)
    return chars.map((ch, i) => "{\\1c" + hexToAss(lerpColor(style.grad[0], style.grad[style.grad.length - 1], chars.length < 2 ? 0 : i / (chars.length - 1))) + "}" + escAss(ch)).join("");
  return null;
}

function buildStackedEvents(W, H, grp, grpEnd, style, base) {
  const evs = [];
  const ki = keyIndex(grp.words);
  const pre = grp.words.slice(0, ki), key = grp.words[ki], post = grp.words.slice(ki + 1);
  const smallFont = style.dm === "small" ? style.font2 : style.font;
  const keyFont = style.dm === "hook" ? style.font2 : style.font;
  let keyPx = base * (style.sig ? 1.42 : 1.5);
  let smallPx = base * (style.sig ? 0.52 : 0.5);
  const cy = H * style.posY;
  const gapK = keyPx * 0.4, gapS = smallPx * 0.4;
  // shrink key
  let keyLine = layoutLine([{ text: applyCase(key.text, style, style.sig ? "upper" : null) }], keyPx, keyFont, 0, W);
  while (keyPx > 20 && keyLine[0].width > W * 0.92) {
    keyPx -= 3;
    keyLine = layoutLine([{ text: applyCase(key.text, style, style.sig ? "upper" : null) }], keyPx, keyFont, 0, W);
  }
  function smallLine(list) {
    let px = smallPx;
    let ln = layoutLine(list.map((w) => ({ text: applyCase(w.text, style, style.sig ? "title" : null) })), px, smallFont, gapS, W);
    let tot = ln.reduce((a, it) => a + it.width, 0) + gapS * Math.max(0, ln.length - 1);
    while (px > 14 && tot > W * 0.92) {
      px -= 2;
      ln = layoutLine(list.map((w) => ({ text: applyCase(w.text, style, style.sig ? "title" : null) })), px, smallFont, gapS, W);
      tot = ln.reduce((a, it) => a + it.width, 0) + gapS * Math.max(0, ln.length - 1);
    }
    return { line: ln, px };
  }
  const preL = pre.length ? smallLine(pre) : null;
  const postL = post.length ? smallLine(post) : null;
  const preH = pre.length ? (preL.px * 1.34) : 0;
  const postH = post.length ? (postL.px * 1.34) : 0;
  const keyH = keyPx * 1.14;
  const totalH = preH + keyH + postH;
  let y = cy - totalH / 2;
  function emit(list, ln, px, font, color, isKeyLine) {
    list.forEach((w, i) => {
      const st = strokeFor(style, px, font);
      const an = sukoonAnim(style, isKeyLine ? "key" : "small", px, grp, grpEnd, w.start);
      const word = applyCase(w.text, style, isKeyLine ? (style.sig ? "upper" : null) : (style.sig ? "title" : null));
      const yC = y + (isKeyLine ? keyH / 2 : (list === pre ? preH / 2 : postH / 2));
      // v319 Dollar Hours: keyword ke peeche bare outline $ nishan
      if (isKeyLine && style.bgSym) {
        evs.push(makeEvent(W, {
          start: Math.max(0, w.start - an.pre), end: grpEnd,
          word: style.bgSym + "   " + style.bgSym + "   " + style.bgSym,
          px: px * 1.45, font: "Archivo", italic: false, weight: 900,
          color: "#7dd3fc", alpha: 0, x: ln[i].cx, yCenter: yC,
          fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs, dy: an.dy,
          outline: Math.max(2, px * 0.03), outlineColor: "#7dd3fc", outlineAlpha: 0.45,
          shadow: 0, layer: 0,
        }));
      }
      const premKey = isKeyLine && style.prem;
      evs.push(makeEvent(W, {
        start: Math.max(0, w.start - an.pre), end: grpEnd,
        word, richText: premKey ? letterRichText(word, style) : null,
        px, font, italic: premKey ? !!style.italic : false,
        weight: premKey ? (style.weight || 900) : (isKeyLine ? null : 600),
        color, x: ln[i].cx, yCenter: yC,
        fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs, dy: an.dy,
        scaleFrom: an.scaleFrom, scaleMs: an.scaleMs, anchorMid: an.anchorMid, motionEnd: an.motionEnd, blurFrom: an.blurFrom, alphaFrom: an.alphaFrom,
        outline: st.bord, outlineAlpha: st.alpha,
        shadow: style.shadow === false ? 0
          : premKey && style.glow ? Math.max(2, px * 0.09)
          : premKey && style.deepShadow ? Math.max(2, px * 0.07)
          : premKey && style.min ? Math.max(1, px * 0.025)
          : st.shad,
        shadowColor: premKey && style.glow ? style.accent : "#000000",
        shadowAlpha: premKey && style.glow ? 0.85
          : premKey && style.deepShadow ? 0.95 : undefined,
        layer: premKey ? 1 : 0,
      }));
    });
  }
  if (pre.length) { emit(pre, preL.line, preL.px, smallFont, style.color, false); y += preH; }
  emit([key], keyLine, keyPx, keyFont, style.accent, true);
  y += keyH;
  if (post.length) emit(post, postL.line, postL.px, smallFont, style.color, false);
  return evs;
}

function buildTwolineEvents(W, H, grp, grpEnd, style, base) {
  const evs = [];
  const split = grp.words.length === 1 ? 1 : Math.ceil(grp.words.length / 2);
  let l1 = grp.words.slice(0, split), l2 = grp.words.slice(split);
  if (!l2.length) { l2 = l1; l1 = []; }
  let px = base;
  const f2 = style.dm === "line2" ? style.font2 : style.font;
  const cy = H * style.posY;
  function build(pxv) {
    const a = l1.length ? layoutLine(l1.map((w) => ({ text: applyCase(w.text, style, null) })), pxv * (style.l1s || 0.75), style.font, pxv * (style.l1s || 0.75) * 0.4, W) : [];
    const b = layoutLine(l2.map((w) => ({ text: applyCase(w.text, style, null) })), pxv * (style.l2s || 1.05), f2, pxv * (style.l2s || 1.05) * 0.4, W);
    const wA = a.reduce((s, it) => s + it.width, 0);
    const wB = b.reduce((s, it) => s + it.width, 0);
    return { a, b, wA, wB };
  }
  let built = build(px);
  while (px > 20 && (built.wA > W * 0.92 || built.wB > W * 0.92)) { px -= 3; built = build(px); }
  const h1 = l1.length ? px * (style.l1s || 0.75) * 1.24 : 0;
  const h2 = px * (style.l2s || 1.05) * 1.24;
  const y2 = cy - (h1 + h2) / 2;
  function emit(list, ln, pxv, font, color, yCenter) {
    list.forEach((w, i) => {
      const st = strokeFor(style, pxv, font);
      const an = sukoonAnim(style, "phrase", pxv, grp, grpEnd, w.start);
      evs.push(makeEvent(W, {
        start: Math.max(0, w.start - an.pre), end: grpEnd, word: applyCase(w.text, style, null),
        px: pxv, font, italic: style.italic, weight: style.weight, color,
        x: ln[i].cx, yCenter, fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs,
        dx: an.dx, dy: an.dy, scaleFrom: an.scaleFrom, scaleMs: an.scaleMs, anchorMid: an.anchorMid, motionEnd: an.motionEnd, blurFrom: an.blurFrom, alphaFrom: an.alphaFrom,
        outline: st.bord, outlineAlpha: st.alpha, shadow: style.shadow === false ? 0 : st.shad,
      }));
    });
  }
  if (l1.length) emit(l1, built.a, px * (style.l1s || 0.75), style.font, style.color, y2 + h1 / 2);
  emit(l2, built.b, px * (style.l2s || 1.05), f2, style.accent, y2 + h1 + h2 / 2);
  return evs;
}


// v282: V2 glyph ki asal ink width font file se naapo. Pehle width
// andazay se thi (asal ink se takreeban aadhi) — lafz ek doosre par
// charhte thay. Minimal TTF parser: cmap + hmtx + glyf bbox.
const _v2FontCache = {};
function v2Font(file) {
  if (_v2FontCache[file]) return _v2FontCache[file];
  const b = fs.readFileSync(file);
  const u16 = (o) => b.readUInt16BE(o), i16 = (o) => b.readInt16BE(o);
  const u32 = (o) => b.readUInt32BE(o);
  const tables = {};
  const n = u16(4);
  for (let i = 0; i < n; i++) {
    const o = 12 + i * 16;
    tables[b.toString("ascii", o, o + 4)] = { off: u32(o + 8), len: u32(o + 12) };
  }
  const upem = u16(tables.head.off + 18);
  const locFmt = i16(tables.head.off + 50);
  const numGlyphs = u16(tables.maxp.off + 4);
  const numH = u16(tables.hhea.off + 34);
  // cmap: unicode subtable (format 12 pehle, warna 4)
  let cmapOff = 0, cmapFmt = 0;
  const nSub = u16(tables.cmap.off + 2);
  for (let i = 0; i < nSub; i++) {
    const o = tables.cmap.off + 4 + i * 8;
    const sub = tables.cmap.off + u32(o + 4);
    const fmt = u16(sub);
    if (fmt === 12) { cmapOff = sub; cmapFmt = 12; break; }
    if (fmt === 4 && !cmapOff) { cmapOff = sub; cmapFmt = 4; }
  }
  function glyphId(cp) {
    if (cmapFmt === 12) {
      const ng = u32(cmapOff + 12);
      let lo = 0, hi = ng - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1, o = cmapOff + 16 + mid * 12;
        const a = u32(o), z = u32(o + 4);
        if (cp < a) hi = mid - 1;
        else if (cp > z) lo = mid + 1;
        else return u32(o + 8) + (cp - a);
      }
      return 0;
    }
    if (cmapFmt === 4 && cp <= 0xffff) {
      const segX2 = u16(cmapOff + 6), seg = segX2 / 2;
      const endOff = cmapOff + 14, startOff = endOff + segX2 + 2;
      const deltaOff = startOff + segX2, rangeOff = deltaOff + segX2;
      for (let i = 0; i < seg; i++) {
        if (cp <= u16(endOff + i * 2)) {
          const start = u16(startOff + i * 2);
          if (cp < start) return 0;
          const ro = u16(rangeOff + i * 2);
          if (!ro) return (cp + i16(deltaOff + i * 2)) & 0xffff;
          const go = rangeOff + i * 2 + ro + (cp - start) * 2;
          const gid = u16(go);
          return gid ? (gid + i16(deltaOff + i * 2)) & 0xffff : 0;
        }
      }
    }
    return 0;
  }
  function glyphOff(gid) {
    if (gid >= numGlyphs) return 0;
    return locFmt === 0 ? u16(tables.loca.off + gid * 2) * 2 : u32(tables.loca.off + gid * 4);
  }
  const font = {
    metrics(code, px) {
      // code_v2 aam taur par ek glyph hai; zyada hon to jod do
      let adv = 0, xMin = Infinity, xMax = -Infinity, pen = 0;
      for (const ch of String(code)) {
        const gid = glyphId(ch.codePointAt(0));
        const a = u16(tables.hmtx.off + Math.min(gid, numH - 1) * 4);
        const go = glyphOff(gid), go2 = glyphOff(gid + 1);
        if (go2 > go) {
          const gx0 = i16(tables.glyf.off + go + 2), gx1 = i16(tables.glyf.off + go + 6);
          xMin = Math.min(xMin, pen + gx0); xMax = Math.max(xMax, pen + gx1);
        }
        pen += a; adv = pen;
      }
      const sc = px / upem;
      if (!isFinite(xMin)) { xMin = 0; xMax = adv; }
      return {
        ink: (xMax - xMin) * sc,
        adv: adv * sc,
        // ASS center (advance center) se ink center ka farq
        shift: ((xMin + xMax) / 2 - adv / 2) * sc,
      };
    },
  };
  _v2FontCache[file] = font;
  return font;
}
function v2WordMetrics(meta, w, px) {
  try {
    if (meta && meta._v2FontsDir) {
      const f = path.join(meta._v2FontsDir, "p" + w.page + ".ttf");
      if (fs.existsSync(f)) return v2Font(f).metrics(w.code, px);
    }
  } catch (e) { /* neeche conservative estimate */ }
  const est = estimateWidth(w.text, px, "UthmanicHafs") * 0.8;
  return { ink: est, adv: est, shift: 0 };
}
// v282: line ayat par tootti hai (marker ayat ke saath), har ayat ke
// andar barabar chunks max 5 — agli ayat ka lafz pehle kabhi nahi.
function arabicChunks(words, perLine) {
  perLine = Math.max(1, Math.min(10, Math.round(perLine || 5))); // v289 words 1-10
  const segs = []; let seg = [];
  words.forEach((w, i) => { seg.push(i); if (w.endMark) { segs.push(seg); seg = []; } });
  if (seg.length) segs.push(seg);
  const chunks = [];
  segs.forEach((sg) => {
    const nc = Math.ceil(sg.length / perLine), bs = Math.floor(sg.length / nc), rm = sg.length % nc;
    let at = 0;
    for (let c = 0; c < nc; c++) { const sz = bs + (c < rm ? 1 : 0); chunks.push(sg.slice(at, at + sz)); at += sz; }
  });
  return chunks;
}

// v265 Arabic LINE-BY-LINE (cloud export): ek line 4-5 lafz barabar size,
// full center 50% (horizontal+vertical), White default ya Sunehra,
// King Fahad Complex V2 glyph font (code_v2 + page lazmi).
// v283: asal ink width, natural gap (overlap nahi), line ayat par
// tootti hai; maujooda line ke saare lafz ek saath dikhte hain,
// sirf bola jane wala highlight hota hai — koi khaali waqfa nahi.
function buildArabicLineEvents(W, H, grp, grpEnd, style, meta) {
  const evs = [];
  const words = grp.words;
  if (words.some((w) => !w.code || !w.page))
    throw new Error("King Fahad Complex V2 glyph nahi mila — dobara Analyze karo");
  const eff = words.map((w, i) => (w.endMark && i > 0 ? Math.max(w.start, words[i - 1].end) : w.start));
  const chunks = arabicChunks(words, style.wordsPerLine); // v286
  chunks.forEach((chunk, ci) => {
    const line = chunk.map((i) => words[i]);
    let px = 92 * (Math.max(0.5, Math.min(1.5, style.sizeMul || 0.78)) / 0.78); // v285 default scale kam + size slider
    const layout = () => {
      const gap = px * 0.07; // v348 gap tight (pehle .22, user: gap zyada)
      const ms = line.map((w) => v2WordMetrics(meta, w, px));
      // v285: slot font ki asal ADVANCE width par (preview jaisa).
      // Pehle ink*0.62 tha — cloud text preview se aadha chhota aata tha.
      const widths = ms.map((m) => Math.max(m.adv, m.ink) + px * 0.06); // v286 highlight size wahi
      const total = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, line.length - 1);
      return { gap, ms, widths, total };
    };
    let lay = layout();
    while (px > 24 && lay.total > W * 0.86) { px -= 2; lay = layout(); } // v289 10 lafz fit
    const centers = [];
    let x = (W + lay.total) / 2;
    line.forEach((w, i) => { x -= lay.widths[i]; centers.push(x + lay.widths[i] / 2); x -= lay.gap; });
    const nextChunk = chunks[ci + 1];
    const lineEndRaw = nextChunk ? eff[nextChunk[0]] : grpEnd;
    /* v334 overlay fix: purani Arabic line agli se pehle fade out
       mukammal, dono ek sath kabhi nahi */
    const lineEnd = nextChunk ? lineEndRaw - 0.12 : grpEnd;
    const lineStart = eff[chunk[0]];
    line.forEach((w, ai) => {
      const start = eff[chunk[ai]];
      if (lineEnd <= lineStart) return;
      const activeEnd = ai + 1 < line.length ? eff[chunk[ai + 1]] : lineEndRaw;
      const gold = style.arColor === "gold";
      // v330 Arabic Sukoon Motion: poori line 94%->100%, fade in/out
      // line par; har segment ka initial scale uniform line progress
      // par — saare lafz barabar size, highlight sirf rang.
      const _animArC = (style.capAnim === "mix" || style.anim === "mix") ? ["motion","slideup","fade","pop"][((ci % 4) + 4) % 4] : (style.capAnim || style.anim);
      const motionAr = _animArC === "motion";
      const chunkEndAr = words[chunk[chunk.length - 1]].end;
      const mEndAr = nextChunk ? Math.min(chunkEndAr + 0.42, lineEnd) : chunkEndAr + 0.42;
      const mDurAr = Math.max(0.2, mEndAr - lineStart);
      const mFadeAr = Math.round(Math.min(350, Math.max(120, mDurAr * 300)));
      const emit = (s, e, on, isFirst, isLast) => {
        if (e <= s) return;
        const evStart = isFirst ? s + 0.02 : s;
        const mScaleFrom = motionAr
          ? 0.90 + 0.10 * Math.max(0, Math.min(1, (evStart - lineStart) / mDurAr)) : 1;
        const mScaleMs = motionAr ? Math.max(50, Math.round((mEndAr - evStart) * 1000)) : 0;
        const mFadeIn = motionAr ? mFadeAr : 400;
        const mFadeOut = 220;
        const drawPx = px; // v286 highlight sirf rang, bara/upar jump nahi
        const m = v2WordMetrics(meta, w, drawPx);
        // v285: libass V2 glyph ko ASS fontsize ke ~0.475 guna render
        // karta hai (p519 par naapa: fs116 -> ink 31/77/82/65/55px).
        // Preview jaisa size chahiye to fontsize bara rakho.
        const fs = drawPx / 0.475;
        const cxA = centers[ai] - m.shift;
        const cyA = H * Math.max(0, Math.min(1, style.posY == null ? 0.5 : style.posY)) + fs * 0.07;
        if (!gold) {
          // v288 White: peeche naram gehra drop-shadow layer (kala
          // glyph, blur, halka neeche) — ASS ka apna shadow sakht
          // hota hai, ye layer usay soft perfect banati hai.
          evs.push(makeEvent(W, {
            start: evStart, end: e, layer: 0,
            fadeMs: isFirst ? mFadeIn : 0, fadeOutMs: isLast ? mFadeOut : 0,
            scaleFrom: mScaleFrom, scaleMs: mScaleMs, anchorMid: motionAr, motionEnd: motionAr && isLast ? mEndAr : null,
            motionCenterX: motionAr ? W / 2 : null, motionCenterY: motionAr ? cyA : null,
            word: w.code,
            px: fs,
            font: "QCF2" + w.page, italic: false, weight: 400,
            color: "#000000", alpha: 0.55,
            x: cxA, yCenter: cyA + px * 0.045, dy: isFirst && _animArC === "slideup" ? 46 : isFirst && _animArC === "pop" ? 10 : 0,
            outline: 0, blur: Math.max(2, px * 0.07),
            shadow: 0,
          }));
        }
        evs.push(makeEvent(W, {
          start: evStart, end: e, layer: 1,
          fadeMs: isFirst ? mFadeIn : 0, fadeOutMs: isLast ? mFadeOut : 0,
          scaleFrom: mScaleFrom, scaleMs: mScaleMs, anchorMid: motionAr, motionEnd: motionAr && isLast ? mEndAr : null,
            motionCenterX: motionAr ? W / 2 : null, motionCenterY: motionAr ? cyA : null,
          word: w.code,
          px: fs,
          font: "QCF2" + w.page, italic: false, weight: 400,
          // v288 White full white: saare lafz pure white, highlight
          // bhi white (jump nahi). Sunehra waisa hi.
          /* v310: sunehra rang naram ghule (safed->sunehra->safed) */
          color: gold && on ? "#FFFFFF" : (gold && s >= activeEnd && start < activeEnd ? "#FFD97A" : "#FFFFFF"),
          colorTo: gold && on ? "#FFD97A" : (gold && s >= activeEnd && start < activeEnd ? "#FFFFFF" : null),
          alpha: 1,
          // ink center slot center par — advance center ka farq hatao
          x: cxA, yCenter: cyA, dy: isFirst && _animArC === "slideup" ? 46 : isFirst && _animArC === "pop" ? 10 : 0,
          // v348 Bold: usi rang ki outline se V2 glyph mota (default ON)
          outline: style.arBold === false ? 0 : Math.max(1.2, px * 0.021),
          outlineColor: gold && (on || (s >= activeEnd && start < activeEnd)) ? "#FFD97A" : "#FFFFFF",
          outlineAlpha: 1, blur: 0,
          shadow: gold ? Math.max(1, px * 0.035) : Math.max(1.5, px * 0.04),
          shadowAlpha: gold ? 0.72 : 0.92,
        }));
      };
      const segs = [
        [lineStart, Math.min(start, lineEnd), false],
        [start, Math.min(activeEnd, lineEnd), true],
        [Math.max(start, activeEnd), lineEnd, false],
      ].filter((sg) => sg[1] > sg[0]);
      segs.forEach((sg, si) => emit(sg[0], sg[1], sg[2], si === 0, si === segs.length - 1));
    });
  });
  return evs;
}

/* v380 Arabic translation stack (cloud): Arabic line ke neeche Urdu
   script + Roman Urdu + English tarjuma, teeno alag on/off, size,
   words-per-line aur up/down position client se.
   Payload contract (client isi shape mein bhejega):
     style.translation = {
       urdu, roman, english,   // boolean toggles
       size,                   // scale, 1 = default, clamp 0.5..2
       wordsPerLine,           // har line max lafz, clamp 2..12, default 6
       posY,                   // poori stack ke CENTRE ki jagah (H ka
                               // hissa 0..1); null = Arabic ke neeche
                               // auto (stack top Arabic centre + 0.055H)
       color }                 // "#RRGGBB", default safed
     meta.translations = [ { urdu, roman, english, start?, end? }, ... ]
       ayat-wise, ayat wali tarteeb mein. start/end na hon to waqt
       Arabic lafzon ke endMark (ayat boundary) se banta hai, endMark
       bhi na ho to groups se; ginti ayat ke barabar honi chahiye.
   Har line apna Dialogue, \an5 + \pos exact centre — MarginV par
   bharosa nahi (libass \an5 par MarginV ignore karta hai).
   Lambi ayat: pehle uniform auto-shrink (chaudai + stack unchai),
   phir width-wrap, aakhir mein stack screen ke andar clamp. */
/* pxMul/lh preview parity ke liye naap kar rakhe hain (44:48 case,
   2026-12-27): libass mein Nastaliq fs76 par glyph sirf ~64px aur
   Poppins/Archivo fs54 par ~40px banta tha, jabke preview canvas
   par Urdu 62px font ~90px glyph aur English 54px ~50px glyph deta
   hai — export mein translation chhoti lagti thi. Ab cloud glyph
   preview jaisa bara hai, aur lh is tarah hai ke line-height px
   preview ke barabar rahe (Urdu 54*2*1.12=121 = 62*1.95,
   Roman/English 54*1.15*1.2=75 = 54*1.38). */
const TR_BLOCKS = [
  { key: "urdu", font: "Noto Nastaliq Urdu", weight: 500, pxMul: 2.8, lh: 0.8, alpha: 1 },
  { key: "roman", font: "Archivo", weight: 700, pxMul: 1.6, lh: 0.94, alpha: 0.96 },
  { key: "english", font: "Archivo", weight: 700, pxMul: 1.6, lh: 0.94, alpha: 0.92 },
];
function trCleanText(t) {
  return String(t == null ? "" : t).slice(0, 1500)
    .replace(/\u060C/g, " ") /* Arabic comma U+060C: libass bidi line ulta kar deta hai */
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "") /* bidi control chars */
    .replace(/\s+/g, " ").trim();
}
function trWrap(text, perLine) {
  const ws = text.split(" ").filter(Boolean);
  if (!ws.length) return [];
  const nc = Math.ceil(ws.length / perLine), bs = Math.floor(ws.length / nc), rm = ws.length % nc;
  const lines = []; let at = 0;
  for (let c = 0; c < nc; c++) { const sz = bs + (c < rm ? 1 : 0); lines.push(ws.slice(at, at + sz).join(" ")); at += sz; }
  return lines;
}
function trEstWidth(text, px, block) {
  /* Nastaliq estimate tang hai — safety factor taaki line bahar na jaye */
  return estimateWidth(text, px, block.font) * (block.key === "urdu" ? 0.55 : 0.8); /* v385 asal libass width naap kar */
}
function trWrapWidth(text, px, block, maxW) {
  const lines = []; let cur = "";
  text.split(" ").filter(Boolean).forEach((w) => {
    const cand = cur ? cur + " " + w : w;
    if (cur && trEstWidth(cand, px, block) > maxW) { lines.push(cur); cur = w; }
    else cur = cand;
  });
  if (cur) lines.push(cur);
  return lines;
}
function trWrapFit(text, px, block, maxW, perLine) {
  /* v381: line screen ki safe width bhare, words-per-line had hai —
     fixed chunks se tang column nahi banta */
  const lines = []; let cur = "", curN = 0;
  text.split(" ").filter(Boolean).forEach((w) => {
    const cand = cur ? cur + " " + w : w;
    if (cur && (curN >= perLine || trEstWidth(cand, px, block) > maxW)) { lines.push(cur); cur = w; curN = 1; }
    else { cur = cand; curN++; }
  });
  if (cur) lines.push(cur);
  return lines;
}
function buildTranslationEvents(W, H, style, meta, words, groups) {
  const tr = style.translation || {};
  const list = Array.isArray(meta.translations) ? meta.translations : [];
  if (!list.length || !(tr.urdu || tr.roman || tr.english)) return [];
  const size = clamp(+tr.size || 1, 0.5, 2);
  const perLine = clamp(Math.round(+tr.wordsPerLine || 6), 2, 12);
  const color = /^#[0-9a-f]{6}$/i.test(tr.color || "") ? tr.color : "#ffffff";
  const basePx = Math.min(W * 0.05, 54) * size; /* v387 ratio: preview jaisa absolute base har ratio mein (16:9 par H wala hisaab chhota kar deta tha) */
  /* ayat timing: endMark boundaries, warna groups */
  const segs = []; let cur = null;
  (words || []).forEach((w) => {
    if (!cur) cur = { start: w.start, end: w.end };
    cur.end = Math.max(cur.end, w.end);
    if (w.endMark) { segs.push(cur); cur = null; }
  });
  if (cur) segs.push(cur);
  const timing = (words || []).some((w) => w.endMark)
    ? segs
    : (groups || []).map((g) => ({ start: +g.start || 0, end: +g.end || 0 }));
  const evs = [];
  list.forEach((entry, i) => {
    if (!entry) return;
    const seg = timing[i];
    const start = entry.start != null ? +entry.start : (seg ? seg.start : null);
    if (start == null || !isFinite(start)) return; /* waqt nahi mila — ye ayat skip */
    let end;
    if (entry.end != null) end = +entry.end;
    else if (timing[i + 1]) end = Math.max(start + 0.2, timing[i + 1].start - 0.12); /* sequential, overlap nahi */
    else if (seg && +meta.duration > seg.end) end = +meta.duration;
    else end = (seg ? seg.end : start + 2) + 0.42;
    if (!(end > start)) return;
    const maxW = W * 0.90;
    const blocks = TR_BLOCKS.filter((b) => tr[b.key]).map((b) => {
      const text = trCleanText(entry[b.key]);
      return text ? Object.assign({}, b, { text }) : null;
    }).filter(Boolean);
    if (!blocks.length) return;
    /* posY auto ho to stack Arabic ke neeche wali jagah mein hi fit
       ho — warna screen-clamp stack ko upar dhakel kar Arabic par
       charha deta hai (lambi ayat par naapa). posY user de to
       jagah usi ki marzi, sirf screen clamp lagta hai. */
    const arY0 = clamp(style.posY == null ? 0.5 : style.posY, 0, 1);
    const maxStackH = tr.posY == null
      ? Math.max(H * 0.18, Math.min(H * 0.56, H * 0.965 - (arY0 * H + H * 0.055)))
      : H * 0.56;
    /* v381: readable floor — is se neeche shrink nahi, lambi ayat
       recitation ke waqt ke hisab se pages mein aage barhti hai */
    const layoutAt = (s) => blocks.map((b) =>
      Object.assign({}, b, { lines: trWrapFit(b.text, basePx * b.pxMul * s, b, maxW, perLine) }));
    const slicePage = (lay, pages, page, scaleCur) => lay.map((b) => {
      /* v385 client jaisa: lafzon ke barabar hisse, dono translations
         saath aage barhti hain, line repeat/ruki nahi rehti */
      if (pages <= 1) return b;
      const ws = b.text.split(" ").filter(Boolean), nw = ws.length;
      let st = Math.floor(page * nw / pages), en = Math.floor((page + 1) * nw / pages);
      if (en <= st && nw) en = Math.min(nw, st + 1);
      return Object.assign({}, b, {
        lines: trWrapFit(ws.slice(st, en).join(" "), basePx * b.pxMul * scaleCur, b, maxW, perLine),
      });
    });
    const stackH = (bs, s) => bs.reduce((h, b, bi) =>
      h + b.lines.length * basePx * b.pxMul * s * b.lh + (bi && b.lines.length ? basePx * 0.37 * s : 0), 0);
    let lpb = blocks.length >= 3 ? 2 : (blocks.length === 2 ? 3 : 5);
    /* v385 client jaisa: page ayat ke lafzon se bhi bandha hai —
       lambi ayat (13:17) mein har page ~14 lafz, Arabic progress
       ke saath chhota hissa; chhoti ayat (88:1) ek page poori. */
    const maxWords = Math.max(...blocks.map((b) => b.text.split(" ").filter(Boolean).length));
    const chunkWords = blocks.length >= 2 ? 14 : 22;
    if (blocks.length >= 2 && maxWords > chunkWords) lpb = 1; /* lambi ayat: 1 line har translation */
    const pageCount = (lay, lp) => maxWords <= chunkWords ? 1
      : Math.ceil(maxWords / (blocks.length >= 2 ? 9 : 16)); /* client jaisa hisaab */
    const fits = (s, lp) => {
      const lay = layoutAt(s);
      const pg = pageCount(lay, lp);
      for (let i = 0; i < pg; i++) if (stackH(slicePage(lay, pg, i, s), s) > maxStackH) return false;
      return true;
    };
    let scale = 1, guard = 0;
    while (!fits(scale, lpb) && scale > 0.55 && guard++ < 40) scale *= 0.95;
    guard = 0;
    while (!fits(scale, lpb) && lpb > 1 && guard++ < 6) lpb--;
    const lay = layoutAt(scale);
    const pages = pageCount(lay, lpb);
    const arY = clamp(style.posY == null ? 0.5 : style.posY, 0, 1);
    for (let page = 0; page < pages; page++) {
      const show = slicePage(lay, pages, page, scale);
      const h = stackH(show, scale), half = h / 2;
      /* default: stack ka TOP Arabic line ke neeche — centre fix karne
         se lambi stack Arabic par charh jati thi */
      let cy = tr.posY == null ? arY * H + H * 0.055 + half : clamp(+tr.posY, 0, 1) * H;
      const lo = H * 0.045 + half, hi = H * 0.965 - half;
      cy = lo > hi ? H / 2 : clamp(cy, lo, hi); /* stack hamesha screen ke andar */
      const pStart = start + (end - start) * page / pages;
      const pEnd = page === pages - 1 ? end : start + (end - start) * (page + 1) / pages - 0.12;
      if (!(pEnd > pStart)) continue;
      let y = cy - half;
      show.forEach((b, bi) => {
        if (!b.lines.length) return;
        const px = basePx * b.pxMul * scale;
        if (bi) y += basePx * 0.37 * scale;
        b.lines.forEach((ln) => {
          const lhPx = px * b.lh;
          evs.push(makeEvent(W, {
            start: pStart, end: pEnd, layer: 2, word: ln, px, font: b.font, weight: b.weight, italic: false,
            color, alpha: b.alpha, x: W / 2, yCenter: y + lhPx / 2, anchorMid: true,
            fadeMs: pages > 1 ? 250 : 400, fadeOutMs: 220, outline: 0,
            shadow: Math.max(1, px * 0.045), shadowAlpha: 0.85,
          }));
          y += lhPx;
        });
      });
    }
  });
  return evs;
}

/* v345: Roman Urdu block words-per-line ke hisaab se chhote blocks mein —
   pehle poora scene (14-15 lafz) ek block tha, post line screen se bahar
   phail jati thi aur alfaaz ki tarteeb bigar jati thi. Ab har block
   max wordsPerLine lafz, keyword beech mein, pehle wale oopar, baad
   wale neeche — asal jumle wali tarteeb. */
function buildQuranEvents(W, H, grp, grpEnd, style, gi, meta) {
  if (grp.words.length && grp.words.filter((w) => w.code && w.page).length >= Math.ceil(grp.words.length / 2)) /* v351 */
    return buildQuranBlock(W, H, grp, grpEnd, style, gi, meta);
  const per = Math.max(1, Math.min(10, Math.round(style.wordsPerLine || 5)));
  const ws = grp.words;
  if (ws.length <= per) return buildQuranBlock(W, H, grp, grpEnd, style, gi, meta);
  const nc = Math.ceil(ws.length / per), bs = Math.floor(ws.length / nc), rm = ws.length % nc;
  const evs = []; let at = 0;
  for (let c = 0; c < nc; c++) {
    const sz = bs + (c < rm ? 1 : 0);
    const chunk = ws.slice(at, at + sz); at += sz;
    const sub = { words: chunk, start: chunk[0].start, end: chunk[chunk.length - 1].end };
    const nextStart = at < ws.length ? ws[at].start : null;
    const subEnd = nextStart ? Math.max(sub.start + 0.2, nextStart - 0.12) : grpEnd;
    evs.push(...buildQuranBlock(W, H, sub, subEnd, style, gi + c, meta));
  }
  return evs;
}
function buildQuranBlock(W, H, grp, grpEnd, style, gi, meta) {
  grp._gi = gi;
  const words = grp.words;
  if (words.length && words.filter((w) => w.code && w.page).length >= Math.ceil(words.length / 2)) /* v351 */
    return buildArabicLineEvents(W, H, grp, grpEnd, style, meta);
  const evs = [];
  const lay = style.qLayers || {};
  const L = { main: lay.main !== false, small: lay.small !== false, urdu: lay.urdu !== false };
  const qScale = style.sizeMul * (style.aspect === "16:9" ? 0.74 : 1);
  let topPx = W * (style.qt || 0.045) * qScale;
  const postPx0 = W * (style.qb || 0.036) * qScale;
  let scriptPx = W * (style.qs || 0.175) * qScale;
  const gapTop = W * 0.045 * qScale * 0.34; /* v345 tight gap */
  const paletteQ = style.qcyc || ["#FB3238", "#FF8604", "#F5A9C6"];
  const accentQ = style.quranCycle === false ? style.accent : paletteQ[gi % paletteQ.length];
  // keyword: client scoring ka mirror
  let kiQ = -1, bestQ = -1e9;
  words.forEach((w, i) => {
    const c = clean(w), len = c.length;
    if (len < 4 || VERB_ONLY[c]) return; // v350 preview jaisa keyword (Allah bhi bara ban sakta hai)
    let score = Math.min(len, 7) + (len >= 6 ? 1 : 0) - Math.abs(i - (words.length - 1) / 2) * 0.22 + (c === "allah" ? 1.5 : 0) + (w.imp ? 3 : 0);
    if (words[i + 1] && VERB_NEXT[clean(words[i + 1])]) score += 2;
    if (score > bestQ) { bestQ = score; kiQ = i; }
  });
  if (kiQ < 0) kiQ = words.length - 1;
  /* v345: pre = keyword se pehle wale, post = baad wale — asal tarteeb.
     Script lafz sirf pre mein se, idhar udhar displacement khatam. */
  let preWords = words.slice(0, kiQ), postWords = words.slice(kiQ + 1);
  let scriptWord = null;
  const scriptFirst = { jo: 1, keh: 1, albatta: 1 };
  preWords.forEach((w) => { if (!scriptWord && scriptFirst[clean(w)]) scriptWord = w; });
  if (!scriptWord) preWords.forEach((w) => {
    const c = clean(w);
    if (!scriptWord && CONNECTORS[c] && c !== "allah" && c !== "hai" && c !== "tha" && c !== "thi") scriptWord = w;
  });
  // v295 layers: small band ho to sirf Urdu lafz upar; urdu band ho to
  // script lafz chhota Roman ban kar line mein rehta hai
  preWords = preWords.filter((w) => L.small || (L.urdu && w === scriptWord));
  if (!L.small) postWords = [];
  const smallFont = style.font3 || "Archivo";
  const cxQ = W / 2; /* v345 full centre, qx offset se line left phailti thi */
  const smallCase = style.art ? "title" : "upper";
  const smallWeight = style.weight3 || 800;
  // keyword size: width -> qkw, cap qk
  let keyPx = W * 0.2 * qScale;
  const keyText = applyCase(words[kiQ].text, style, "upper");
  let keyW = estimateWidth(keyText, keyPx, style.font) * (style.qkx || 1);
  if (keyW > 0) keyPx = clamp(keyPx * (W * (style.qkw || 0.85) / keyW), W * 0.10 * qScale, W * (style.qk || 0.262) * qScale);
  keyW = estimateWidth(keyText, keyPx, style.font) * (style.qkx || 1);
  while (keyPx > 24 && keyW > W * 0.92) {
    keyPx -= 4;
    keyW = estimateWidth(keyText, keyPx, style.font) * (style.qkx || 1);
  }
  // top line shrink (script size)
  let preW = preWords.reduce((s, w) => s + estimateWidth(w === scriptWord ? applyCase(w.text, style, "title") : applyCase(w.text, style, smallCase), w === scriptWord ? scriptPx : topPx, w === scriptWord ? (style.font2 || "Great Vibes") : smallFont), 0) + gapTop * Math.max(0, preWords.length - 1);
  while (preWords.length > 1 && preW > W * 0.92 && (scriptPx > topPx * 1.6 || topPx > 24)) {
    if (scriptPx > topPx * 1.6) scriptPx -= 4; else topPx -= 2;
    preW = preWords.reduce((s, w) => s + estimateWidth(w === scriptWord ? applyCase(w.text, style, "title") : applyCase(w.text, style, smallCase), w === scriptWord ? scriptPx : topPx, w === scriptWord ? (style.font2 || "Great Vibes") : smallFont), 0) + gapTop * Math.max(0, preWords.length - 1);
  }
  // post lines: wrap
  let postPx = postPx0;
  function buildPost(pxv) {
    const lines = [[]];
    const gapQ = pxv * 0.30; /* v345 tight */
    postWords.forEach((w) => {
      const it = { text: applyCase(w.text, style, smallCase) };
      const cur = lines[lines.length - 1];
      const curW = cur.reduce((s, x) => s + estimateWidth(x.text, pxv, smallFont), 0) + gapQ * Math.max(0, cur.length);
      if (cur.length && curW + estimateWidth(it.text, pxv, smallFont) + gapQ > W * 0.94) lines.push([it]);
      else cur.push(it);
    });
    return { lines: postWords.length ? lines : [], gap: gapQ };
  }
  let bpQ = buildPost(postPx);
  while (bpQ.lines.length > 1 && postPx > 30) { postPx -= 2; bpQ = buildPost(postPx); }
  while (bpQ.lines.length > 2 && postPx > 16) { postPx -= 2; bpQ = buildPost(postPx); }
  // positions
  const cyQ = clamp(style.posY == null ? 0.465 : style.posY, 0.25, 0.8) * H;
  const keyCap = keyPx * (style.qcap || 0.72);
  const topCenterY = L.main ? cyQ - keyCap / 2 - W * 0.058 * qScale - topPx * 0.36 : cyQ - W * 0.05 * qScale;
  const postFirstCenterY = L.main ? cyQ + keyCap / 2 + W * 0.052 * qScale : cyQ + W * 0.055 * qScale;
  // top line events (per word, apni size/font)
  if (preWords.length) {
    // top line layout: har lafz ki apni width (script bara, baaki chhote)
    const items = preWords.map((w) => {
      const isScript = w === scriptWord && (style.art || L.urdu);
      const uw = isScript && !style.art ? urduWord(w.text) : null;
      const px = isScript ? (uw ? scriptPx * (style.art ? 0.55 : 0.58) : scriptPx) : topPx; /* v343 Urdu slot tang, lafz phailen nahi */
      const font = isScript ? (uw ? "Noto Nastaliq Urdu" : (style.font2 || "Great Vibes")) : smallFont;
      const text = uw || (isScript ? applyCase(w.text, style, "title") : applyCase(w.text, style, smallCase));
      return { w, px, font, text, width: estimateWidth(text, px, font) };
    });
    let total = items.reduce((a, it) => a + it.width, 0) + gapTop * Math.max(0, items.length - 1);
    let x = cxQ - total / 2;
    items.forEach((it, _wi) => {
      const cx = x + it.width / 2;
      x += it.width + gapTop;
      const isScript = it.w === scriptWord && (style.art || L.urdu);
      const st = strokeFor(style, it.px, it.font);
      const an = sukoonAnim(style, isScript ? "script" : "small", it.px, grp, grpEnd, it.w.start, _wi);
      evs.push(makeEvent(W, {
        start: Math.max(0, it.w.start - an.pre), end: grpEnd,
        word: it.text, px: it.px, font: it.font, italic: false,
        weight: isScript ? (!style.art && urduWord(it.w.text) ? 500 : (style.sw || null)) : smallWeight,
        color: isScript ? accentQ : (style.art ? "#ffffff" : (style.color || "#ffffff")),
        x: cx, yCenter: topCenterY - (isScript ? scriptPx * 0.13 : 0),
        fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs, dx: an.dx, dy: an.dy,
        scaleFrom: an.scaleFrom, scaleMs: an.scaleMs, anchorMid: an.anchorMid, motionEnd: an.motionEnd, blurFrom: an.blurFrom, alphaFrom: an.alphaFrom,
        outline: 0, shadow: st.shad,
      }));
    });
    // v303 art: Urdu layer script ke oopar chhota sa
    if (style.art && L.urdu && scriptWord && urduWord(scriptWord.text)) {
      const anU = sukoonAnim(style, "script", scriptPx * 0.55, grp, grpEnd, scriptWord.start, preWords.indexOf(scriptWord));
      evs.push(makeEvent(W, {
        start: Math.max(0, scriptWord.start - anU.pre), end: grpEnd,
        word: urduWord(scriptWord.text), px: scriptPx * 0.55, font: "Noto Nastaliq Urdu", italic: false,
        weight: 500, color: accentQ, x: cxQ, yCenter: topCenterY - scriptPx * 0.62,
        fadeMs: anU.fadeMs, fadeOutMs: anU.fadeOutMs, dx: anU.dx, dy: anU.dy,
        scaleFrom: anU.scaleFrom, scaleMs: anU.scaleMs, anchorMid: anU.anchorMid, motionEnd: anU.motionEnd, blurFrom: anU.blurFrom, alphaFrom: anU.alphaFrom,
        outline: 0, shadow: Math.max(1, scriptPx * 0.04),
      }));
    }
  }
  // keyword event (v295 main layer)
  const anK = sukoonAnim(style, "key", keyPx, grp, grpEnd, words[kiQ].start, gi);
  if (L.main) evs.push(makeEvent(W, {
    start: Math.max(0, words[kiQ].start - anK.pre), end: grpEnd,
    word: keyText, px: keyPx, font: style.font, italic: false,
    weight: style.weight, color: style.color || "#ffffff",
    x: cxQ, yCenter: cyQ, fadeMs: anK.fadeMs, fadeOutMs: anK.fadeOutMs,
    dx: anK.dx, dy: anK.dy, scaleFrom: anK.scaleFrom, scaleMs: anK.scaleMs, anchorMid: anK.anchorMid, motionEnd: anK.motionEnd, blurFrom: anK.blurFrom, alpha: 1, alphaFrom: anK.alphaFrom, /* v343 keyword saaf safed */
    outline: 0, shadow: Math.max(1, keyPx * 0.045),
  }));
  // post lines events
  bpQ.lines.forEach((lineQ, li) => {
    const ln = layoutLine(lineQ, postPx, smallFont, bpQ.gap, W, cxQ);
    const yCenter = postFirstCenterY + li * postPx * 1.36;
    lineQ.forEach((it, i) => {
      // postWords mein tartib se word object (lines wrap hone par bhi sahi)
      const wObj = postWords[bpQ.lines.slice(0, li).reduce((a, l) => a + l.length, 0) + i];
      const st = strokeFor(style, postPx, smallFont);
      const an = sukoonAnim(style, "small", postPx, grp, grpEnd, wObj.start, (style.capAnim === "orig" || style.anim === "orig") ? i : kiQ + 1 + i); /* v353 orig cycle line number se */
      evs.push(makeEvent(W, {
        start: Math.max(0, wObj.start - an.pre), end: grpEnd,
        word: it.text, px: postPx, font: smallFont, italic: false,
        weight: smallWeight, color: style.art ? "#ffffff" : (style.color || "#ffffff"),
        x: ln[i].cx, yCenter, fadeMs: an.fadeMs, fadeOutMs: an.fadeOutMs,
        dy: an.dy, scaleFrom: an.scaleFrom, scaleMs: an.scaleMs, anchorMid: an.anchorMid, motionEnd: an.motionEnd, blurFrom: an.blurFrom, alphaFrom: an.alphaFrom,
        outline: 0, shadow: st.shad,
      }));
    });
  });
  return evs;
}


/* v352 REFERENCE STYLE cloud — client acsDrawReference ka mirror:
   oopar chhote safed caps + ek rang wala script lafz, beech HUGE
   safed keyword, neeche chhote caps keyword ke left se wrap.
   Har lafz apne waqt par fade+halki rise, jama rehta hai. */
const REF_SCRIPT_COLORS = ["#FF3B30", "#FF8604", "#FF5CA8", "#F4C96A"];
function buildReferenceEvents(W, H, grp, grpEnd, style, gi) {
  const words = grp.words.map((w) => ({
    text: String(w.text || "").replace(/[.,!?;:"'،۔؟…()\[\]{}]/g, ""),
    start: w.start, end: w.end, imp: w.imp,
  })).filter((w) => w.text);
  if (!words.length) return [];
  const eff = (style.layout === "quran" ? (style.sizeMul || 1) / 0.78 : (style.sizeMul || 1)) *
    (style.aspect === "16:9" ? 0.74 : 1);
  let ki = -1, best = -1e9;
  words.forEach((w, i) => {
    const c = clean(w), len = c.length;
    if (len < 4 || VERB_ONLY[c]) return;
    let score = Math.min(len, 7) + (len >= 6 ? 1 : 0) - Math.abs(i - (words.length - 1) / 2) * 0.22 +
      (c === "allah" ? 1.5 : 0) + (w.imp ? 3 : 0);
    if (words[i + 1] && VERB_NEXT[clean(words[i + 1])]) score += 2;
    if (score > best) { best = score; ki = i; }
  });
  if (ki < 0) ki = words.length - 1;
  const lay = style.qLayers || {};
  const showSmall = style.layout !== "quran" || lay.small !== false;
  const pre = showSmall ? words.slice(0, ki) : [];
  const post = showSmall ? words.slice(ki + 1) : [];
  let si = -1, sBest = -1;
  pre.forEach((w, i) => {
    const c = clean(w);
    if (CONNECTORS[c] || c.length < 3) return;
    const sc = Math.min(c.length, 7) - i * 0.3;
    if (sc > sBest) { sBest = sc; si = i; }
  });
  /* script sirf maani wala lafz */
  const scriptCol = REF_SCRIPT_COLORS[((gi % 4) + 4) % 4];
  let smallPx = W * 0.035 * eff, scriptPx = W * 0.080 * eff;
  const postPx = W * 0.031 * eff;
  let keyPx = W * 0.155 * eff;
  const keyText = words[ki].text.toUpperCase();
  let keyW = estimateWidth(keyText, keyPx, "Anton");
  if (keyW > W * 0.72) { keyPx *= W * 0.72 / keyW; keyW = estimateWidth(keyText, keyPx, "Anton"); }
  const textOf = (w, kind) => kind === "script"
    ? w.text.charAt(0).toUpperCase() + w.text.slice(1).toLowerCase()
    : w.text.toUpperCase();
  const fontOf = (kind) => kind === "script" ? "Great Vibes" : kind === "key" ? "Anton" : "Archivo";
  function preItems(sp, scp) {
    return pre.map((w, i) => {
      const kind = i === si ? "script" : "small";
      const px = kind === "script" ? scp : sp;
      return { w, kind, px, text: textOf(w, kind), width: estimateWidth(textOf(w, kind), px, fontOf(kind)) };
    });
  }
  let gap = smallPx * 0.5, items = preItems(smallPx, scriptPx);
  let preW = items.reduce((a, it) => a + it.width, 0) + gap * Math.max(0, items.length - 1);
  if (preW > W * 0.92 && preW > 0) {
    const f = W * 0.92 / preW; smallPx *= f; scriptPx *= f; gap *= f;
    items = preItems(smallPx, scriptPx);
    preW = items.reduce((a, it) => a + it.width, 0) + gap * Math.max(0, items.length - 1);
  }
  const leftX = Math.max(W * 0.07, W / 2 - keyW / 2);
  const wrapW = Math.min(W * 0.86, W - leftX - W * 0.06);
  const postGap = postPx * 0.5;
  const postLines = [[]];
  post.forEach((w) => {
    const it = { w, kind: "post", px: postPx, text: textOf(w, "post"), width: estimateWidth(textOf(w, "post"), postPx, "Archivo") };
    const cur = postLines[postLines.length - 1];
    const curW = cur.reduce((a, x) => a + x.width, 0) + postGap * Math.max(0, cur.length);
    if (cur.length && curW + it.width > wrapW) postLines.push([it]); else cur.push(it);
  });
  const lines = post.length ? postLines : [];
  const preH = pre.length ? (si >= 0 ? scriptPx * 0.92 : smallPx * 1.3) : 0;
  const keyH = keyPx * 0.96, postH = lines.length * postPx * 1.5;
  const gapPK = pre.length ? smallPx * 0.35 : 0, gapKP = lines.length ? postPx * 0.55 : 0;
  const totalH = preH + gapPK + keyH + gapKP + postH;
  let cy = clamp(style.posY == null ? 0.45 : style.posY, 0.05, 0.95) * H;
  cy = Math.max(totalH / 2 + H * 0.07, Math.min(H - totalH / 2 - H * 0.05, cy));
  const top = cy - totalH / 2;
  const evs = [];
  function push(w, kind, px, text, x, yCenter) {
    evs.push(makeEvent(W, {
      start: Math.max(0, w.start - 0.03), end: grpEnd,
      word: text, px, font: fontOf(kind), italic: false,
      weight: kind === "post" || kind === "small" ? 800 : null,
      color: kind === "script" ? scriptCol : "#FFFFFF",
      x, yCenter, fadeMs: kind === "key" ? 360 : 280, fadeOutMs: 220,
      dy: 10, scaleFrom: kind === "key" ? 0.96 : 1, scaleMs: 360,
      anchorMid: kind === "key", blurFrom: 0, outline: 0,
      shadow: kind === "script" ? px * 0.10 : Math.min(14, px * 0.09),
      shadowColor: kind === "script" ? scriptCol : "#000000",
      shadowAlpha: kind === "script" ? 0.55 : 0.85,
    }));
  }
  let scriptCx = null;
  if (pre.length) {
    let x = W / 2 - preW / 2;
    const preCy = top + preH / 2;
    items.forEach((it) => {
      const cx = x + it.width / 2;
      if (it.kind === "script") scriptCx = cx;
      push(it.w, it.kind, it.px, it.text, cx,
        it.kind === "script" ? preCy + scriptPx * 0.04 : preCy + smallPx * 0.18);
      x += it.width + gap;
    });
    if (style.layout === "quran" && lay.urdu !== false && si >= 0 && urduWord(pre[si].text)) {
      evs.push(makeEvent(W, {
        start: Math.max(0, pre[si].start - 0.03), end: grpEnd,
        word: urduWord(pre[si].text), px: 52 * eff, font: "Noto Nastaliq Urdu",
        weight: 500, color: scriptCol, x: scriptCx == null ? W / 2 : scriptCx,
        yCenter: top - 30 * eff, fadeMs: 280, fadeOutMs: 220, dy: 10,
        outline: 0, shadow: 8, shadowAlpha: 0.8,
      }));
    }
  }
  push(words[ki], "key", keyPx, keyText, W / 2, top + preH + gapPK + keyH / 2);
  let py = top + preH + gapPK + keyH + gapKP + postPx * 0.75;
  lines.forEach((line) => {
    let x = leftX;
    line.forEach((it) => {
      /* makeEvent centre anchor hai — left align ke liye cx do */
      push(it.w, "post", postPx, it.text, x + it.width / 2, py);
      x += it.width + postGap;
    });
    py += postPx * 1.5;
  });
  return evs;
}

// ---- main ----------------------------------------------------------------
function buildAss(meta) {
  const style = Object.assign({
    layout: "phrase", font: "Anton", font2: "Poppins", font3: "Archivo",
    weight: 900, weight3: 800, size: 1, sizeMul: 1,
    color: "#ffffff", accent: "#ff1f2c", posY: 0.78,
    upper: false, low: false, italic: false,
    stroke: true, shadow: true, contrast: false,
    wordsPerLine: 5, mode: "full", quranCycle: true,
  }, meta.style || {});
  const settings = Object.assign({ aspect: "9:16", quality: "1080" }, meta.settings || {});
  let W, H;
  if (settings.aspect === "16:9") { W = settings.quality === "720" ? 1280 : 1920; H = settings.quality === "720" ? 720 : 1080; }
  else if (settings.aspect === "1:1") { W = settings.quality === "720" ? 720 : 1080; H = W; }
  else { W = settings.quality === "720" ? 720 : 1080; H = settings.quality === "720" ? 1280 : 1920; }
  style.aspect = settings.aspect;
  const words = (meta.words || []).filter((w) => w && w.text).map((w) => ({
    text: fixRomanWord(String(w.text)), code: w.code || "", page: +w.page || 0, endMark: !!w.endMark,
    start: +w.start || 0, end: (+w.end || 0) > (+w.start || 0) ? +w.end : (+w.start || 0) + 0.3, imp: !!w.imp,
  }));
  /* v275 Arabic: sirf Arabic V2 line — Roman/small/script layout band */
  if (words.length && words.filter((w) => w.code && w.page).length >= Math.ceil(words.length / 2)) { /* v351 asal V2 Arabic hi */
    style.arabic = true; style.layout = "quran"; if (!meta.style || meta.style.posY == null) style.posY = 0.5; // v285 position slider
    style.upper = false; style.mode = "full";
  }
  const active = activeWords(words, style);
  const groups = (meta.groups && meta.groups.length)
    ? meta.groups.map((g) => ({ words: (g.words||[]).map((w)=>Object.assign({},w,{text:fixRomanWord(String(w.text||""))})), start: g.start, end: g.end })) /* v343 groups bhi */
    : groupWords(active, style);
  const base = W * 0.082 * (style.size || 1) * style.sizeMul * (style.mode === "important" ? 1.18 : 1) * (settings.aspect === "16:9" ? 0.74 : 1);
  const events = [];
  groups.forEach((grp, gi) => { grp._gi = gi; /* v343 Mix */
    if (!grp.words || !grp.words.length) return;
    const next = groups[gi + 1];
    const hold = style.layout === "quran" ? 30 : 0.35;
    /* v334 overlay fix: purani line agli shuru honay se pehle
       khatam (fade out 220ms usi ke andar), crossfade nahi */
    const grpEnd = next ? Math.max(grp.start + 0.2, next.start - 0.12) : grp.end + hold;
    let evs = [];
    const _isArGrp = grp.words.length && grp.words.filter((w) => w.code && w.page).length >= Math.ceil(grp.words.length / 2);
    if (!_isArGrp && (style.anim === "reference" || style.capAnim === "reference") &&
        !(style.layout === "quran" && style.qLayers && style.qLayers.main === false))
      evs = buildReferenceEvents(W, H, grp, grpEnd, style, gi); /* v352 */
    else if (style.layout === "stacked") evs = buildStackedEvents(W, H, grp, grpEnd, style, base);
    else if (style.layout === "twoline") evs = buildTwolineEvents(W, H, grp, grpEnd, style, base);
    else if (style.layout === "quran") evs = buildQuranEvents(W, H, grp, grpEnd, style, gi, meta);
    else evs = buildPhraseEvents(W, H, grp, grpEnd, style, base); // phrase + duo
    events.push(...evs);
  });
  /* v380 Arabic translation stack — sirf asal V2 Arabic par, Arabic
     events bilkul waisay hi; toggles/list na hon to kuch nahi banta */
  if (words.length && words.filter((w) => w.code && w.page).length >= Math.ceil(words.length / 2))
    events.push(...buildTranslationEvents(W, H, style, meta, words, groups));
  // v250 Quran cloud: header (Surah+ayat) + watermark, poori duration
  (meta.overlayTexts || []).forEach((o) => {
    if (!o || !o.text) return;
    events.push(makeEvent(W, {
      start: 0, end: Math.max(1, +meta.duration || 3600), word: String(o.text).slice(0, 80),
      px: Math.max(14, +o.size || 30), font: o.font || "Archivo", weight: o.weight || 700, italic: !!o.italic,
      color: o.color || "#ffffff", alpha: o.opacity == null ? 0.92 : Math.max(0, Math.min(1, +o.opacity)),
      x: W / 2, yCenter: Math.max(20, Math.min(H - 20, +o.y || 96)), fadeMs: 0, outline: 0, shadow: 2,
    }));
  });
  events.sort((a, b) => {
    const ta = a.match(/Dialogue: 0,(\d+:\d\d:\d\d\.\d\d)/);
    const tb = b.match(/Dialogue: 0,(\d+:\d\d:\d\d\.\d\d)/);
    return (ta ? ta[1] : "").localeCompare(tb ? tb[1] : "");
  });
  const head = [
    "[Script Info]",
    "Title: Lafzo Server Export",
    "ScriptType: v4.00+",
    "PlayResX: " + W,
    "PlayResY: " + H,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "YCbCr Matrix: TV.709",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: Lafzo," + mapFont(style.font) + "," + Math.round(base) + ",&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,8,0,0,0,1",
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];
  return { ass: head.join("\n") + "\n" + events.join("\n") + "\n", width: W, height: H, groups: groups.length, events: events.length };
}

module.exports = { buildAss, buildTranslationEvents, groupWords, keyIndex, hexToAss, assTime };
