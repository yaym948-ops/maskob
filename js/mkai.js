/* Maskob — marketing assistant (مساعد التسويق): four tools for the marketing department, one menu entry with chips.
   They carry the methods of Claude's marketing skills (ad-creative, ads, ads-performance-analytics, analytics, attribution)
   into the app; the writing and the judgement are done by Gemini through Firebase AI Logic (the same as the daily-closing
   reader in dsr.js: no server, no key in the app). Everything that can be counted is counted here, not by the model.
   - Ad writer (كاتب الإعلانات): a product or offer, a platform, a goal and an occasion → several variants, each on a
     different angle, in light Saudi dialect, within the platform's length limits, each with a test hypothesis that names
     the metric, the comparison and the expected direction. Phrases that read as machine-written are flagged. One tap
     puts a variant into the content plan as a draft.
   - Campaign review (مراجعة الحملات): every campaign of the period from Ads performance (mkocc.js adCalc) side by side,
     by platform, with what to stop and where the money could go, and the facts / hypotheses / missing data the method
     asks for; Gemini writes the decision memo and marks what is unknown as missing instead of estimating it.
   - Campaign planner (مخطط الحملة): goal, budget, dates, branches → channels and their share, phases, what to measure,
     and a test with a control branch; the shares are checked and turned into riyals and a daily budget here.
       mkPlans/{id}: {goal, budget, from, to, branches, occ, prod, note, plan, at, by}
   - Tracking and effect (التتبّع وقياس الأثر): tagged links (UTM) with a fixed naming rule and a QR code for posters,
     saved for reuse; and the control-branch finder: the branch whose daily sales moved most like the campaign's
     branches over the last 8 weeks, with the smallest lift a 14-day test could tell from noise.
       config/mkUtm: {base, links:[{id, url, source, medium, campaign, content, at}]} */

Object.assign(T,{
  bm_mkAi:['مساعد التسويق','Marketing assistant','মার্কেটিং সহকারী','مارکیٹنگ معاون'],
  tab_maWrite:['كاتب الإعلانات','Ad writer','বিজ্ঞাপন লেখক','اشتہار نویس'],tab_maReview:['مراجعة الحملات','Campaign review','ক্যাম্পেইন পর্যালোচনা','مہم کا جائزہ'],
  tab_maPlan:['مخطط الحملة','Campaign planner','ক্যাম্পেইন পরিকল্পনা','مہم کی منصوبہ بندی'],tab_maTrack:['التتبّع وقياس الأثر','Tracking and effect','ট্র্যাকিং ও প্রভাব','ٹریکنگ اور اثر'],
  ma_ai:['يكتب ويحلل بالذكاء الاصطناعي (Gemini). راجع النص قبل النشر.','Written and analysed by AI (Gemini). Check before publishing.','AI (Gemini) দিয়ে লেখা ও বিশ্লেষণ। প্রকাশের আগে দেখে নিন।','AI (Gemini) سے لکھا اور تجزیہ کیا گیا۔ شائع کرنے سے پہلے چیک کریں۔'],
  ma_busy:['يكتب…','Writing…','লিখছে…','لکھ رہا ہے…'],ma_fail:['ما قدر المساعد يرد الآن. جرّب بعد قليل.','The assistant could not answer now. Try again shortly.','সহকারী এখন উত্তর দিতে পারেনি। একটু পরে চেষ্টা করুন।','معاون ابھی جواب نہیں دے سکا۔ تھوڑی دیر بعد کوشش کریں۔'],
  ma_offline:['المساعد يعمل في النسخة المنشورة فقط (مع الإنترنت).','The assistant works only in the published app, online.','সহকারী শুধু প্রকাশিত অ্যাপে, অনলাইনে কাজ করে।','معاون صرف شائع شدہ ایپ میں، آن لائن کام کرتا ہے۔'],
  ma_copy:['نسخ','Copy','কপি','کاپی'],ma_copied:['نُسخ','Copied','কপি হয়েছে','کاپی ہو گیا'],ma_toPlan:['أضف لخطة المحتوى','Add to content plan','কনটেন্ট পরিকল্পনায় যোগ করুন','مواد کے منصوبے میں شامل کریں'],
  ma_prod:['المنتج أو العرض','Product or offer','পণ্য বা অফার','پروڈکٹ یا آفر'],ma_pick:['اختر من المنيو','Pick from the menu','মেনু থেকে বেছে নিন','مینو سے منتخب کریں'],ma_prodFree:['— اكتب بنفسك —','— type it —','— নিজে লিখুন —','— خود لکھیں —'],ma_offer:['تفاصيل العرض (السعر، الخصم، المدة)','Offer details (price, discount, period)','অফারের বিবরণ (দাম, ছাড়, সময়কাল)','آفر کی تفصیل (قیمت، رعایت، مدت)'],
  ma_offerPh:['مثال: قهوة اليوم بـ 9 ريال حتى نهاية الشهر','e.g. coffee of the day for 9 SAR until month end','যেমন: মাস শেষ পর্যন্ত আজকের কফি ৯ রিয়াল','مثلاً: مہینے کے آخر تک آج کی کافی 9 ریال'],
  ma_plat:['المنصة','Platform','প্ল্যাটফর্ম','پلیٹ فارم'],ma_goal:['الهدف','Goal','লক্ষ্য','ہدف'],ma_occ:['المناسبة','Occasion','উপলক্ষ','موقع'],ma_noOcc:['بدون','None','নেই','کوئی نہیں'],ma_n:['عدد النسخ','Variants','সংস্করণ','ورژن'],
  ma_note:['ملاحظات للكاتب (اختياري)','Notes for the writer (optional)','লেখকের জন্য নোট (ঐচ্ছিক)','لکھنے والے کے لیے نوٹ (اختیاری)'],ma_notePh:['مثال: الجمهور طلاب، ركّز على الصباح','e.g. students, focus on mornings','যেমন: শিক্ষার্থী, সকালের উপর জোর','مثلاً: طلبہ، صبح پر توجہ'],
  ma_write:['اكتب الإعلانات','Write the ads','বিজ্ঞাপন লিখুন','اشتہار لکھیں'],ma_needProd:['اكتب المنتج أو العرض أولاً.','Type the product or offer first.','আগে পণ্য বা অফার লিখুন।','پہلے پروڈکٹ یا آفر لکھیں۔'],
  ma_angle:['الزاوية','Angle','দৃষ্টিকোণ','زاویہ'],ma_hook:['الافتتاحية','Hook','শুরু','آغاز'],ma_head:['العنوان','Headline','শিরোনাম','سرخی'],ma_text:['النص','Text','লেখা','متن'],ma_cta:['زر الإجراء','Call to action','অ্যাকশন বোতাম','ایکشن بٹن'],
  ma_hyp:['فرضية الاختبار','Test hypothesis','পরীক্ষার অনুমান','ٹیسٹ کا مفروضہ'],ma_over:['أطول من حد المنصة ({n} حرفاً)','Longer than the platform limit ({n})','প্ল্যাটফর্মের সীমার চেয়ে লম্বা ({n})','پلیٹ فارم کی حد سے لمبا ({n})'],
  ma_tell:['فيها عبارة تبدو مكتوبة آلياً: «{x}»','Has a phrase that reads machine-written: «{x}»','যন্ত্রে লেখা মনে হয় এমন বাক্যাংশ: «{x}»','مشینی لگنے والا جملہ: «{x}»'],
  ma_g_visits:['زيارات للفرع','Branch visits','শাখায় আগমন','برانچ وزٹ'],ma_g_delivery:['طلبات التوصيل','Delivery orders','ডেলিভারি অর্ডার','ڈیلیوری آرڈرز'],ma_g_launch:['منتج جديد','New product','নতুন পণ্য','نئی پروڈکٹ'],
  ma_g_aware:['التعريف بالفرع','Awareness','পরিচিতি','تعارف'],ma_g_loyal:['عودة العملاء','Bring customers back','গ্রাহকদের ফিরিয়ে আনা','گاہکوں کی واپسی'],
  ma_p_instagram:['إنستغرام','Instagram','ইনস্টাগ্রাম','انسٹاگرام'],ma_p_tiktok:['تيك توك','TikTok','টিকটক','ٹک ٹاک'],ma_p_snapchat:['سناب شات','Snapchat','স্ন্যাপচ্যাট','اسنیپ چیٹ'],ma_p_google:['قوقل','Google','গুগল','گوگل'],ma_p_x:['إكس','X','এক্স','ایکس'],ma_p_whatsapp:['واتساب','WhatsApp','হোয়াটসঅ্যাপ','واٹس ایپ'],ma_p_qr:['ملصق QR في الفرع','QR poster in branch','শাখায় QR পোস্টার','برانچ میں QR پوسٹر'],
  ma_period:['الفترة','Period','সময়কাল','مدت'],ma_d30:['آخر 30 يوماً','Last 30 days','গত ৩০ দিন','پچھلے 30 دن'],ma_d90:['آخر 90 يوماً','Last 90 days','গত ৯০ দিন','پچھلے 90 دن'],ma_dAll:['الكل','All','সব','سب'],
  ma_rvNone:['لا توجد حملات في هذه الفترة. أضفها من «أداء الإعلانات».','No campaigns in this period. Add them in Ads performance.','এই সময়ে কোনো ক্যাম্পেইন নেই। বিজ্ঞাপন পারফরম্যান্সে যোগ করুন।','اس مدت میں کوئی مہم نہیں۔ اشتہار کی کارکردگی میں شامل کریں۔'],
  ma_spend:['الصرف','Spend','খরচ','خرچ'],ma_inc:['المبيعات الإضافية','Incremental sales','অতিরিক্ত বিক্রি','اضافی فروخت'],ma_iroas:['العائد الإضافي','Incremental ROAS','অতিরিক্ত ROAS','اضافی ROAS'],ma_claim:['ادعاء المنصات ÷ الواقع','Platform claims ÷ real','প্ল্যাটফর্মের দাবি ÷ বাস্তব','پلیٹ فارم کا دعویٰ ÷ حقیقت'],
  ma_byPlat:['حسب المنصة','By platform','প্ল্যাটফর্ম অনুযায়ী','پلیٹ فارم کے لحاظ سے'],ma_camp:['الحملات','Campaigns','ক্যাম্পেইন','مہمات'],ma_move:['تحريك الميزانية','Moving the budget','বাজেট সরানো','بجٹ کی منتقلی'],
  ma_moveL:['أوقف «{a}» ({s} ريال) وجرّب المبلغ في «{b}» (عائد إضافي {r}).','Stop «{a}» ({s} SAR) and try the money on «{b}» (incremental ROAS {r}).','«{a}» ({s} রিয়াল) বন্ধ করুন এবং টাকাটা «{b}»-এ চেষ্টা করুন (অতিরিক্ত ROAS {r})।','«{a}» ({s} ریال) روکیں اور رقم «{b}» پر آزمائیں (اضافی ROAS {r})۔'],
  ma_moveStop:['«{a}» ({s} ريال) لم تُظهر أثراً على المبيعات: أوقفها أو أعد اختبارها مع فرع مقارنة قبل صرف المزيد.','«{a}» ({s} SAR) showed no effect on sales: stop it, or retest it with a control branch before spending more.','«{a}» ({s} রিয়াল) বিক্রিতে কোনো প্রভাব দেখায়নি: বন্ধ করুন, বা আরও খরচের আগে তুলনা শাখা দিয়ে আবার পরীক্ষা করুন।','«{a}» ({s} ریال) نے فروخت پر کوئی اثر نہیں دکھایا: روکیں، یا مزید خرچ سے پہلے موازنہ برانچ کے ساتھ دوبارہ آزمائیں۔'],
  ma_moveNone:['لا توجد حملة واضحة للإيقاف أو للزيادة بعد.','No campaign is clearly worth stopping or scaling yet.','এখনও কোনো ক্যাম্পেইন স্পষ্টভাবে বন্ধ বা বাড়ানোর যোগ্য নয়।','ابھی کوئی مہم واضح طور پر روکنے یا بڑھانے کے قابل نہیں۔'],
  ma_facts:['الحقائق','Facts','তথ্য','حقائق'],ma_hyps:['فرضيات','Hypotheses','অনুমান','مفروضے'],ma_miss:['بيانات ناقصة','Missing data','অনুপস্থিত তথ্য','غائب ڈیٹا'],ma_dec:['القرارات','Decisions','সিদ্ধান্ত','فیصلے'],ma_next:['الاختبار التالي','Next test','পরের পরীক্ষা','اگلا ٹیسٹ'],
  ma_fSpend:['صُرف {s} ريال على {n} حملة، والمبيعات الإضافية المقاسة {i} ريال.','{s} SAR spent on {n} campaigns; measured incremental sales {i} SAR.','{n}টি ক্যাম্পেইনে {s} রিয়াল খরচ; পরিমাপকৃত অতিরিক্ত বিক্রি {i} রিয়াল।','{n} مہمات پر {s} ریال خرچ؛ ناپی گئی اضافی فروخت {i} ریال۔'],
  ma_fClaim:['المنصات تدّعي {c} تحويلاً، والفواتير الإضافية الفعلية {r}.','Platforms claim {c} conversions; real incremental invoices {r}.','প্ল্যাটফর্ম {c}টি রূপান্তর দাবি করে; প্রকৃত অতিরিক্ত ইনভয়েস {r}।','پلیٹ فارمز {c} کنورژن کا دعویٰ کرتے ہیں؛ اصل اضافی انوائسز {r}۔'],
  ma_mCtl:['{n} حملة بدون فرع مقارنة، فأثرها تقدير ضعيف.','{n} campaigns have no control branch: their effect is a weak estimate.','{n}টি ক্যাম্পেইনে তুলনা শাখা নেই: প্রভাবের অনুমান দুর্বল।','{n} مہمات میں موازنہ برانچ نہیں: اثر کا اندازہ کمزور ہے۔'],
  ma_mWin:['{n} حملة نافذة التحويل فيها غير معروفة.','{n} campaigns have an unknown conversion window.','{n}টি ক্যাম্পেইনের রূপান্তর সময়সীমা অজানা।','{n} مہمات کی کنورژن ونڈو نامعلوم ہے۔'],
  ma_mData:['{n} حملة بدون مبيعات كافية قبلها (14 يوماً على الأقل).','{n} campaigns lack 14 days of sales before them.','{n}টি ক্যাম্পেইনের আগে ১৪ দিনের বিক্রি নেই।','{n} مہمات سے پہلے 14 دن کی فروخت نہیں۔'],
  ma_mShort:['{n} حملة أقصر من 7 أيام: نتيجتها ضجيج.','{n} campaigns are shorter than 7 days: noise.','{n}টি ক্যাম্পেইন ৭ দিনের কম: ফল অনির্ভরযোগ্য।','{n} مہمات 7 دن سے کم ہیں: نتیجہ شور ہے۔'],
  ma_askRv:['اكتب مذكرة القرار','Write the decision memo','সিদ্ধান্ত নোট লিখুন','فیصلے کا نوٹ لکھیں'],ma_rvHint:['يقرأ المساعد الأرقام أعلاه فقط، وما لا يعرفه يكتبه كبيانات ناقصة.','The assistant reads only the figures above and lists what it cannot know as missing.','সহকারী শুধু উপরের সংখ্যা পড়ে, যা জানে না তা অনুপস্থিত হিসেবে লেখে।','معاون صرف اوپر کے اعداد پڑھتا ہے اور جو نہیں جانتا اسے غائب لکھتا ہے۔'],
  ma_budget:['الميزانية الكلية (ريال)','Total budget (SAR)','মোট বাজেট (রিয়াল)','کل بجٹ (ریال)'],ma_from:['من','From','থেকে','سے'],ma_to:['إلى','To','পর্যন্ত','تک'],ma_brs:['الفروع المستهدفة','Target branches','লক্ষ্য শাখা','ہدف برانچز'],ma_allBr:['كل الفروع','All branches','সব শাখা','تمام برانچز'],
  ma_plan:['خطط الحملة','Plan the campaign','ক্যাম্পেইন পরিকল্পনা করুন','مہم کی منصوبہ بندی کریں'],ma_needPlan:['اكتب الميزانية والتاريخين.','Enter the budget and both dates.','বাজেট ও দুটি তারিখ লিখুন।','بجٹ اور دونوں تاریخیں درج کریں۔'],
  ma_daily:['{d} يوماً · {x} ريال في اليوم','{d} days · {x} SAR a day','{d} দিন · দিনে {x} রিয়াল','{d} دن · روزانہ {x} ریال'],ma_thin:['الميزانية اليومية قليلة: الأفضل منصة أو اثنتان فقط حتى لا تتشتت.','A small daily budget: one or two platforms, not more.','দৈনিক বাজেট কম: এক বা দুটি প্ল্যাটফর্মই ভালো।','روزانہ بجٹ کم ہے: ایک یا دو پلیٹ فارم ہی بہتر ہیں۔'],
  ma_ctlSug:['فرع المقارنة المقترح: {b} (تشابه {r}).','Suggested control branch: {b} (similarity {r}).','প্রস্তাবিত তুলনা শাখা: {b} (সাদৃশ্য {r})।','تجویز کردہ موازنہ برانچ: {b} (مشابہت {r})۔'],
  ma_chan:['القنوات','Channels','চ্যানেল','چینلز'],ma_share:['النسبة','Share','অংশ','حصہ'],ma_obj:['هدف الإعلان','Objective','উদ্দেশ্য','مقصد'],ma_fmt:['الشكل','Format','ফরম্যাট','فارمیٹ'],ma_aud:['الجمهور','Audience','দর্শক','سامعین'],
  ma_phases:['المراحل','Phases','ধাপ','مراحل'],ma_kpis:['ما نقيسه','What to measure','যা পরিমাপ করব','کیا ناپیں گے'],ma_test:['تصميم الاختبار','Test design','পরীক্ষার নকশা','ٹیسٹ کا ڈیزائن'],ma_risks:['مخاطر','Risks','ঝুঁকি','خطرات'],
  ma_save:['احفظ الخطة','Save the plan','পরিকল্পনা সংরক্ষণ','منصوبہ محفوظ کریں'],ma_saved:['الخطط المحفوظة','Saved plans','সংরক্ষিত পরিকল্পনা','محفوظ منصوبے'],ma_del:['حذف','Delete','মুছুন','حذف'],ma_open:['فتح','Open','খুলুন','کھولیں'],
  ma_utmT:['رابط تتبّع (UTM)','Tracking link (UTM)','ট্র্যাকিং লিঙ্ক (UTM)','ٹریکنگ لنک (UTM)'],ma_base:['الرابط الأساسي','Base link','মূল লিঙ্ক','بنیادی لنک'],ma_basePh:['رابط المنيو أو صفحة الطلب','Menu or order page link','মেনু বা অর্ডার পেজের লিঙ্ক','مینو یا آرڈر پیج کا لنک'],
  ma_src:['المصدر','Source','উৎস','ذریعہ'],ma_paid:['إعلان ممول','Paid','পেইড বিজ্ঞাপন','ادا شدہ اشتہار'],ma_org:['منشور عادي','Organic','সাধারণ পোস্ট','عام پوسٹ'],ma_cmp:['اسم الحملة (إنجليزي)','Campaign name (English)','ক্যাম্পেইনের নাম (ইংরেজি)','مہم کا نام (انگریزی)'],
  ma_cmpPh:['مثال: national-day-2026','e.g. national-day-2026','যেমন: national-day-2026','مثلاً: national-day-2026'],ma_cnt:['النسخة (اختياري)','Variant (optional)','সংস্করণ (ঐচ্ছিক)','ورژن (اختیاری)'],ma_cntPh:['مثال: video-a','e.g. video-a','যেমন: video-a','مثلاً: video-a'],
  ma_utmRule:['القاعدة: حروف إنجليزية صغيرة وأرقام وشرطة فقط، بدون مسافات، ونفس الاسم في كل المنصات للحملة الواحدة.','Rule: lowercase English letters, digits and hyphens only, no spaces, the same name on every platform for one campaign.','নিয়ম: শুধু ছোট হাতের ইংরেজি অক্ষর, সংখ্যা ও হাইফেন, ফাঁকা নয়; একই ক্যাম্পেইনে সব প্ল্যাটফর্মে একই নাম।','اصول: صرف چھوٹے انگریزی حروف، ہندسے اور ہائفن، بغیر خالی جگہ؛ ایک مہم کے لیے ہر پلیٹ فارم پر ایک ہی نام۔'],
  ma_utmNote:['الرابط يقيس النقرات فقط. المبيعات الحقيقية تُقاس بمقارنة الفروع في «أداء الإعلانات».','A link counts clicks only. Real sales are measured by comparing branches in Ads performance.','লিঙ্ক শুধু ক্লিক গোনে। প্রকৃত বিক্রি বিজ্ঞাপন পারফরম্যান্সে শাখা তুলনা দিয়ে মাপা হয়।','لنک صرف کلکس گنتا ہے۔ اصل فروخت اشتہار کی کارکردگی میں برانچوں کے موازنے سے ناپی جاتی ہے۔'],
  ma_utmSave:['احفظ الرابط','Save the link','লিঙ্ক সংরক্ষণ','لنک محفوظ کریں'],ma_utmList:['الروابط المحفوظة','Saved links','সংরক্ষিত লিঙ্ক','محفوظ لنکس'],ma_needUrl:['اكتب رابطاً يبدأ بـ https://','Enter a link starting with https://','https:// দিয়ে শুরু হওয়া লিঙ্ক লিখুন','https:// سے شروع ہونے والا لنک درج کریں'],
  ma_qr:['رمز QR','QR code','QR কোড','QR کوڈ'],ma_ctlT:['اختيار فرع المقارنة','Choosing a control branch','তুলনা শাখা বাছাই','موازنہ برانچ کا انتخاب'],
  ma_ctlHint:['اختر الفروع التي ستُعلن لها. يرتّب النظام بقية الفروع حسب تشابه مبيعاتها اليومية معها في آخر 8 أسابيع؛ الأعلى تشابهاً هو أفضل فرع مقارنة.','Pick the branches the campaign targets. The other branches are ranked by how their daily sales moved with them over the last 8 weeks; the closest is the best control.','ক্যাম্পেইনের শাখাগুলো বেছে নিন। গত ৮ সপ্তাহে দৈনিক বিক্রি কতটা একসাথে চলেছে সেই অনুযায়ী বাকি শাখাগুলো সাজানো হয়; সবচেয়ে কাছেরটি সেরা তুলনা।','مہم والی برانچز منتخب کریں۔ باقی برانچز پچھلے 8 ہفتوں میں روزانہ فروخت کی مشابہت کے لحاظ سے ترتیب دی جاتی ہیں؛ سب سے قریبی بہترین موازنہ ہے۔'],
  ma_ctlNeed:['اختر فرعاً واحداً على الأقل، ويلزم فرع آخر بدون حملة للمقارنة.','Pick at least one branch, and keep another without the campaign to compare.','অন্তত একটি শাখা বেছে নিন, এবং তুলনার জন্য ক্যাম্পেইন ছাড়া আরেকটি শাখা রাখুন।','کم از کم ایک برانچ منتخب کریں، اور موازنے کے لیے مہم کے بغیر ایک اور برانچ رکھیں۔'],
  ma_sim:['التشابه','Similarity','সাদৃশ্য','مشابہت'],ma_avg:['متوسط المبيعات اليومية','Average daily sales','গড় দৈনিক বিক্রি','اوسط روزانہ فروخت'],ma_mde:['أقل أثر يُلاحظ في 14 يوماً','Smallest lift visible in 14 days','১৪ দিনে দৃশ্যমান সবচেয়ে ছোট প্রভাব','14 دن میں نظر آنے والا کم سے کم اثر'],
  ma_ctlNo:['لا توجد مبيعات كافية لآخر 8 أسابيع.','Not enough sales in the last 8 weeks.','গত ৮ সপ্তাহে যথেষ্ট বিক্রি নেই।','پچھلے 8 ہفتوں میں کافی فروخت نہیں۔'],ma_perDay:['{x} في اليوم','{x} a day','দিনে {x}','روزانہ {x}'],ma_best:['الأفضل','Best','সেরা','بہترین']
});

/* ---------- shared ---------- */
const MA_PLAT={instagram:{h:40,x:125},tiktok:{h:0,x:100},snapchat:{h:34,x:0},google:{h:30,x:90},x:{h:0,x:280},whatsapp:{h:0,x:700}};
const MA_GOALS=['visits','delivery','launch','aware','loyal'];
const MA_SRC=['instagram','tiktok','snapchat','google','x','whatsapp','qr'];
const MA_TELL=/(ليس مجرد|ليست مجرد|لا تُنسى|لا تنسى|ارتقِ|ارتق ب|عالم من|رحلة من|تجربة فريدة|أكثر من مجرد|ليس فقط .{0,20} بل)/;
const maBranches=()=>S.allBranches||S.branches||[];
const maProducts=()=>[...(S.products||[])].filter(p=>p&&p.name).sort((a,c)=>String(a.name).localeCompare(String(c.name),'ar'));
const maOccs=()=>typeof occList==='function'?occList(dayKey(Date.now()),addDays(dayKey(Date.now()),75)):[];
const maSel=(id,v,opts)=>`<select class="field" id="${id}" data-in="ma" data-f="${id}">${opts.map(([k,l])=>`<option value="${esc(k)}" ${String(v)===String(k)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
const maInp=(id,v,ph,extra)=>`<input class="field" id="${id}" data-in="ma" data-f="${id}" value="${esc(v??'')}" placeholder="${esc(ph||'')}" ${extra||'dir="auto"'}>`;
const maLbl=(l,h)=>`<label><span class="hint">${esc(l)}</span>${h}</label>`;
const maF=()=>S.maF||(S.maF={plat:'instagram',goal:'visits',n:'3',prod:'',offer:'',occ:'',note:'',rvP:'30',pGoal:'visits',pBudget:'',pFrom:dayKey(Date.now()),pTo:addDays(dayKey(Date.now()),13),pBr:[],pOcc:'',pProd:'',pNote:'',uSrc:'instagram',uPaid:'1',uCmp:'',uCnt:'',uBase:'',cBr:[]});
const maList=(arr)=>arr&&arr.length?`<ul style="margin:4px 0;padding-inline-start:20px">${arr.map(x=>`<li style="margin:3px 0">${esc(String(x))}</li>`).join('')}</ul>`:'<p class="hint">—</p>';

/* Gemini, answering in JSON; tries the fast model, then the fuller one */
async function maAsk(prompt,temp){
  if(typeof aiModel!=='function'||!S.fb||!window.FIREBASE_CONFIG)throw new Error('offline');
  await aiModel();const {ai,AIx}=await aiModelP;let last=null;
  for(const name of AI_MODELS){if(aiDead[name])continue;
    try{const md=ai.getGenerativeModel(AIx,{model:name,generationConfig:{responseMimeType:'application/json',temperature:temp==null?.8:temp}});
      const res=await Promise.race([md.generateContent([prompt]),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),45000))]);
      const txt=String(res.response.text()||'').trim().replace(/^```(json)?|```$/g,'');return JSON.parse(txt)}
    catch(e){last=e;if(/404|not found/i.test(String(e&&e.message)))aiDead[name]=true}}
  throw last||new Error('ai')}
async function maRun(key,fn){if(S.maBusy)return;S.maBusy=key;render();
  try{await fn()}catch(e){toast(t(String(e&&e.message)==='offline'?'ma_offline':'ma_fail'))}S.maBusy=null;render()}
const maBtn=(act,key,label)=>`<button class="btn btn-sun" data-act="${act}" ${S.maBusy?'disabled':''}>${esc(S.maBusy===key?t('ma_busy'):label)}</button>`;
const maBrand=()=>((S.company||{}).name)||'مسكوب';

/* ---------- 1. ad writer (method of the ad-creative skill) ---------- */
function maWritePrompt(f){const L=MA_PLAT[f.plat]||{h:0,x:0},occ=maOccs().find(o=>o.key===f.occ);
  return`You write paid-social and search ad copy for «${maBrand()}», a Saudi coffee chain (coffee, tea, desserts). Write ${+f.n||3} variants.
Product or offer: ${f.prod}
Offer details (use only these facts; never invent prices, discounts, awards, ratings or dates): ${f.offer||'none given'}
Platform: ${f.plat}. Goal: ${f.goal}. ${occ?'Occasion: '+occ.name+' on '+occ.date+'.':''} ${f.note?'Notes from the marketer: '+f.note:''}
Rules:
- Light Saudi dialect (عامية سعودية خفيفة), warm and short, the way a good local café talks on social media. No formal MSA filler.
- Each variant takes a different angle (for example: taste and craving, value for money, the occasion, the daily routine, something new, convenience/delivery). Name the angle.
- The hook is what the first 2-3 seconds or first line says; make it concrete (a moment, a craving, a number from the offer), never a question like «هل تبحث عن…».
- No machine-written tells: never «ليس مجرد… بل», «أكثر من مجرد», «تجربة لا تُنسى», «رحلة», «عالم من», «ارتقِ», no stacked adjectives, at most one emoji.
- No fake urgency unless the offer has an end date. No claims the offer does not state.
- Limits: headline ${L.h?'at most '+L.h+' characters':'not used (leave empty)'}; text ${L.x?'at most '+L.x+' characters':'not used (leave empty)'}.
- A test hypothesis per variant that names the metric, what it is compared with, and the expected direction, e.g. «نسبة النقر أعلى من نسخة السعر لأن الافتتاحية لحظة صباحية».
Answer JSON only: {"variants":[{"angle":string,"hook":string,"headline":string,"text":string,"cta":string,"hashtags":[string],"hypothesis":string}]}`}
function maWriteView(){const f=maF(),P=maProducts(),O=maOccs(),out=S.maW;
  const form=`<div class="box"><div class="sl-grid hr-grid">
    ${maLbl(t('ma_pick'),maSel('prodPick',P.some(p=>p.name===f.prod)?f.prod:'',[['',t('ma_prodFree')],...P.map(p=>[p.name,p.name+(p.price?' — '+p.price:'')])]))}
    ${maLbl(t('ma_prod'),maInp('prod',f.prod,''))}
    ${maLbl(t('ma_plat'),maSel('plat',f.plat,Object.keys(MA_PLAT).map(k=>[k,t('ma_p_'+k)])))}
    ${maLbl(t('ma_goal'),maSel('goal',f.goal,MA_GOALS.map(k=>[k,t('ma_g_'+k)])))}
    ${maLbl(t('ma_occ'),maSel('occ',f.occ,[['',t('ma_noOcc')],...O.map(o=>[o.key,o.name+' · '+dateLabel(o.date)])]))}
    ${maLbl(t('ma_n'),maSel('n',f.n,[['2','2'],['3','3'],['4','4'],['5','5']]))}</div>
    ${maLbl(t('ma_offer'),maInp('offer',f.offer,t('ma_offerPh')))}${maLbl(t('ma_note'),maInp('note',f.note,t('ma_notePh')))}
    <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">${maBtn('maWrite','w',t('ma_write'))}<span class="hint">${esc(t('ma_ai'))}</span></div></div>`;
  const L=out?MA_PLAT[out.plat]||{}:{};
  const cards=out&&out.items&&out.items.length?out.items.map((v,i)=>{const W=[];
    if(L.h&&v.headline&&v.headline.length>L.h)W.push(t('ma_over',{n:L.h})+' — '+t('ma_head'));
    if(L.x&&v.text&&v.text.length>L.x)W.push(t('ma_over',{n:L.x})+' — '+t('ma_text'));
    const tell=[v.hook,v.headline,v.text].join(' ').match(MA_TELL);if(tell)W.push(t('ma_tell',{x:tell[0]}));
    const row=(l,x,n)=>x?`<div style="margin:6px 0"><span class="hint">${esc(l)}${n?` <span class="num">(${x.length}/${n})</span>`:''}</span><div style="white-space:pre-wrap">${esc(x)}</div></div>`:'';
    return`<div class="box" style="margin-top:10px"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${i+1}. ${esc(v.angle||'')}</b>
      <span class="row" style="gap:6px"><button class="btn btn-navy rp-btn" data-act="maCopy" data-i="${i}">${t('ma_copy')}</button><button class="btn btn-sun rp-btn" data-act="maToPlan" data-i="${i}">${t('ma_toPlan')}</button></span></div>
      ${row(t('ma_hook'),v.hook)}${row(t('ma_head'),v.headline,L.h)}${row(t('ma_text'),v.text,L.x)}${row(t('ma_cta'),v.cta)}
      ${(v.hashtags||[]).length?`<div class="hint" dir="auto">${esc(v.hashtags.map(h=>'#'+String(h).replace(/^#/,'')).join(' '))}</div>`:''}
      ${v.hypothesis?`<div class="note-bar" style="margin-top:6px"><b>${esc(t('ma_hyp'))}:</b> ${esc(v.hypothesis)}</div>`:''}
      ${W.map(w=>`<div class="eos-warn" style="margin-top:4px">${esc(w)}</div>`).join('')}</div>`}).join(''):'';
  return`<h2>${t('tab_maWrite')}</h2>${form}${cards}`}
const maVarText=v=>[v.hook,v.headline,v.text,v.cta,(v.hashtags||[]).map(h=>'#'+String(h).replace(/^#/,'')).join(' ')].filter(Boolean).join('\n');

/* ---------- 2. campaign review (method of the ads and ads-performance-analytics skills) ---------- */
function maReviewData(){const f=maF(),today=dayKey(Date.now()),from=f.rvP==='all'?'0000':addDays(today,-(+f.rvP||30));
  const C=(typeof adList==='function'?adList():[]).filter(a=>String(a.to||'')>=from).map(a=>({a,m:adCalc(a)}));
  const P={};C.forEach(({a,m})=>{const p=P[a.platform]||(P[a.platform]={spend:0,inc:0,conv:0,incI:0,n:0});p.spend+=+a.spend||0;p.inc+=m.noData?0:m.inc;p.conv+=+a.conv||0;p.incI+=m.noData?0:Math.max(0,m.incI);p.n++});
  const spend=C.reduce((s0,x)=>s0+(+x.a.spend||0),0),inc=C.reduce((s0,x)=>s0+(x.m.noData?0:x.m.inc),0),conv=C.reduce((s0,x)=>s0+(+x.a.conv||0),0),incI=C.reduce((s0,x)=>s0+(x.m.noData?0:Math.max(0,x.m.incI)),0);
  const stop=C.filter(x=>x.m.verdict==='stop').sort((a,c)=>(+c.a.spend||0)-(+a.a.spend||0)),best=C.filter(x=>x.m.verdict==='scale').sort((a,c)=>(c.m.iroas||0)-(a.m.iroas||0));
  const moves=stop.slice(0,3).map(x=>best[0]?t('ma_moveL',{a:x.a.name,s:sar(x.a.spend),b:best[0].a.name,r:sar2(best[0].m.iroas)}):t('ma_moveStop',{a:x.a.name,s:sar(x.a.spend)}));
  const cnt=fn=>C.filter(fn).length;
  const miss=[[cnt(x=>!x.a.control),'ma_mCtl'],[cnt(x=>!x.a.win||x.a.win==='unk'),'ma_mWin'],[cnt(x=>x.m.noData),'ma_mData'],[cnt(x=>x.m.days&&x.m.days<7),'ma_mShort']].filter(x=>x[0]).map(([n,k])=>t(k,{n}));
  const facts=C.length?[t('ma_fSpend',{s:sar(spend),n:C.length,i:sar(Math.round(inc))}),...(conv?[t('ma_fClaim',{c:sar(conv),r:sar(Math.round(incI))})]:[])]:[];
  return{C,P,spend,inc,conv,incI,moves,miss,facts}}
function maReviewView(){const f=maF(),D=maReviewData(),out=S.maR;
  const chips=`<div class="filters" style="margin:6px 0 10px">${[['30','ma_d30'],['90','ma_d90'],['all','ma_dAll']].map(([k,l])=>`<button class="chip" aria-pressed="${f.rvP===k}" data-act="maRvP" data-k="${k}">${esc(t(l))}</button>`).join('')}</div>`;
  if(!D.C.length)return`<h2>${t('tab_maReview')}</h2>${chips}<div class="empty">${esc(t('ma_rvNone'))}</div>`;
  const plat=`<div class="rp-sec"><h3>${t('ma_byPlat')}</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>${t('ma_plat')}</th><th>${t('ma_spend')}</th><th>${t('ma_inc')}</th><th>${t('ma_iroas')}</th><th>${t('ma_claim')}</th></tr></thead><tbody>
    ${Object.entries(D.P).sort((a,c)=>c[1].spend-a[1].spend).map(([k,p])=>`<tr><td>${esc(t('ad_p_'+k))}</td><td class="num">${sar(p.spend)}</td><td class="num">${sar(Math.round(p.inc))}</td><td class="num">${p.spend?sar2(p.inc/p.spend):'—'}</td><td class="num">${p.conv&&p.incI?sar2(p.conv/p.incI)+'×':'—'}</td></tr>`).join('')}</tbody></table></div></div>`;
  const camps=`<div class="rp-sec"><h3>${t('ma_camp')}</h3><div class="list">${D.C.map(({a,m})=>`<button class="oc" data-act="adOpen" data-id="${esc(a.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(a.name||'')} <span class="tag">${esc(t('ad_p_'+a.platform))}</span></span>
    <span class="s">${esc(t('ma_spend'))} ${sar(a.spend)} · ${esc(t('ma_inc'))} ${m.noData?'—':sar(Math.round(m.inc))} · ${esc(t('ma_iroas'))} ${m.iroas==null||m.noData?'—':sar2(m.iroas)}${m.W.length?' · ⚠ '+m.W.length:''}</span></span>
    <span class="side"><span class="pill ${m.verdict==='scale'?'ms-done':m.verdict==='stop'?'li-expired':'ms-progress'}">${esc(t('ad_v_'+m.verdict))}</span></span></button>`).join('')}</div></div>`;
  const local=`<div class="rp-sec"><h3>${t('ma_move')}</h3>${D.moves.length?maList(D.moves):`<p class="hint">${esc(t('ma_moveNone'))}</p>`}
    <h3>${t('ma_facts')}</h3>${maList(D.facts)}<h3>${t('ma_miss')}</h3>${maList(D.miss)}</div>`;
  const memo=`<div class="rp-sec"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">${t('ma_dec')}</h3>${S.role==='marketing'?maBtn('maReview','r',t('ma_askRv')):''}</div>
    ${out?`<div class="box" style="margin-top:6px"><b>${t('ma_dec')}</b>${maList((out.decisions||[]).map(d=>typeof d==='string'?d:[d.campaign,d.action,d.why].filter(Boolean).join(' — ')))}
      <b>${t('ma_facts')}</b>${maList(out.facts)}<b>${t('ma_hyps')}</b>${maList(out.hypotheses)}<b>${t('ma_miss')}</b>${maList(out.missing)}
      ${out.next_test?`<b>${t('ma_next')}</b><p>${esc(out.next_test)}</p>`:''}<p class="hint">${esc(when(out.at))}</p></div>`:`<p class="hint">${esc(t('ma_rvHint'))}</p>`}</div>`;
  return`<h2>${t('tab_maReview')}</h2>${chips}<div class="stats">${kpi(t('ma_spend'),sar(D.spend)+' '+t('sar'))}${kpi(t('ma_inc'),sar(Math.round(D.inc))+' '+t('sar'))}${kpi(t('ma_iroas'),D.spend?sar2(D.inc/D.spend):'—')}${kpi(t('ma_claim'),D.conv&&D.incI?sar2(D.conv/D.incI)+'×':'—')}</div>${plat}${local}${camps}${memo}`}
function maReviewPrompt(D){const rows=D.C.map(({a,m})=>({campaign:a.name,platform:a.platform,from:a.from,to:a.to,days:m.days,spend_sar:+a.spend||0,control_branch:a.control||'MISSING',
    conversion_window:a.win&&a.win!=='unk'?a.win:'MISSING',platform_conversions:+a.conv||0,incremental_sales_sar:m.noData?'MISSING':Math.round(m.inc),lift_pct:m.noData?'MISSING':m.lift,
    incremental_roas:m.noData||m.iroas==null?'MISSING':Math.round(m.iroas*100)/100,frequency:m.freq?Math.round(m.freq*10)/10:'MISSING',warnings:m.W.map(w=>w[1]),rule_verdict:m.verdict}));
  return`You are a paid-media lead reviewing all campaigns of a Saudi coffee chain for the marketing manager. Method:
- Platform dashboards over-claim (different conversion windows, view-through, every platform claims the same sale). The chain's own sales and the incremental sales computed from them are the truth; platform conversions are not.
- Evidence strength: a control branch (geo holdout) is strong; before/after alone is weak; under 7 days or a lift of a few percent is noise. Do not scale on noise.
- Decide per campaign: scale, keep, stop, or test first, and say where stopped money should go. Kill decisions need the same evidence bar as scale decisions.
- Separate facts (numbers given), hypotheses (what might explain them, to be tested) and missing data. Anything marked MISSING stays missing: never estimate it.
Campaigns (JSON): ${JSON.stringify(rows)}
Answer in Arabic, short sentences, JSON only: {"decisions":[{"campaign":string,"action":"زيادة"|"إبقاء"|"إيقاف"|"اختبار أولاً","why":string}],"facts":[string],"hypotheses":[string],"missing":[string],"next_test":string}`}

/* ---------- 3. campaign planner (method of the ads skill) ---------- */
function maPlanCalc(f){const days=isDay(f.pFrom)&&isDay(f.pTo)&&f.pTo>=f.pFrom?dayDiff(f.pFrom,f.pTo)+1:0,budget=num(f.pBudget)||0;return{days,budget,daily:days?budget/days:0}}
function maPlanView(){const f=maF(),B=maBranches(),O=maOccs(),P=maProducts(),c=maPlanCalc(f),out=S.maP,ctl=maCtlRank(f.pBr||[])[0];
  const form=`<div class="box"><div class="sl-grid hr-grid">
    ${maLbl(t('ma_goal'),maSel('pGoal',f.pGoal,MA_GOALS.map(k=>[k,t('ma_g_'+k)])))}${maLbl(t('ma_budget'),maInp('pBudget',f.pBudget,'','dir="ltr" inputmode="decimal"'))}
    ${maLbl(t('ma_from'),`<input class="field" type="date" id="pFrom" data-in="ma" data-f="pFrom" value="${esc(f.pFrom)}">`)}${maLbl(t('ma_to'),`<input class="field" type="date" id="pTo" data-in="ma" data-f="pTo" value="${esc(f.pTo)}">`)}
    ${maLbl(t('ma_occ'),maSel('pOcc',f.pOcc,[['',t('ma_noOcc')],...O.map(o=>[o.key,o.name+' · '+dateLabel(o.date)])]))}
    ${maLbl(t('ma_prod'),maSel('pProd',f.pProd,[['','—'],...P.map(p=>[p.name,p.name])]))}</div>
    <div style="margin-top:8px"><span class="hint">${t('ma_brs')}</span><div class="filters" style="margin-top:4px">${B.map(b=>`<button class="chip" aria-pressed="${(f.pBr||[]).includes(b)}" data-act="maBr" data-f="pBr" data-k="${esc(b)}">${esc(b)}</button>`).join('')}</div>
      <p class="hint">${(f.pBr||[]).length?'':esc(t('ma_allBr'))}</p></div>
    ${maLbl(t('ma_note'),maInp('pNote',f.pNote,t('ma_notePh')))}
    ${c.days?`<p class="hint">${esc(t('ma_daily',{d:c.days,x:sar(c.daily)}))}</p>`:''}${c.days&&c.budget&&c.daily<150?`<div class="note-bar">${esc(t('ma_thin'))}</div>`:''}
    ${ctl&&(f.pBr||[]).length?`<p class="hint">${esc(t('ma_ctlSug',{b:ctl.b,r:sar2(ctl.r)}))}</p>`:''}
    <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">${maBtn('maPlan','p',t('ma_plan'))}<span class="hint">${esc(t('ma_ai'))}</span></div></div>`;
  return`<h2>${t('tab_maPlan')}</h2>${form}${out?maPlanCard(out,true):''}${maSavedPlans()}`}
function maPlanCard(o,live){const p=o.plan||{},ch=(p.channels||[]),tot=ch.reduce((s0,x)=>s0+(+x.share||0),0)||100,days=o.days||1;
  return`<div class="box" style="margin-top:10px">${p.summary?`<p><b>${esc(p.summary)}</b></p>`:''}
    <div class="rp-sec"><h3>${t('ma_chan')}</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>${t('ma_plat')}</th><th>${t('ma_share')}</th><th>${t('ma_spend')}</th><th>${t('ma_obj')}</th><th>${t('ma_fmt')}</th></tr></thead><tbody>
      ${ch.map(x=>{const sh=(+x.share||0)/tot,amt=(o.budget||0)*sh;return`<tr><td>${esc(x.platform||'')}</td><td class="num">${Math.round(sh*100)}%</td><td class="num">${sar(amt)}<div class="hint">${esc(t('ma_perDay',{x:sar(amt/days)}))}</div></td><td>${esc(x.objective||'')}</td><td>${esc(x.format||'')}<div class="hint">${esc([x.audience,x.why].filter(Boolean).join(' — '))}</div></td></tr>`}).join('')}</tbody></table></div></div>
    <div class="rp-sec"><h3>${t('ma_phases')}</h3>${maList((p.phases||[]).map(x=>typeof x==='string'?x:[x.name,x.days,x.focus].filter(Boolean).join(' — ')))}</div>
    <div class="rp-sec"><h3>${t('ma_kpis')}</h3>${maList((p.kpis||[]).map(x=>typeof x==='string'?x:[x.metric,x.target].filter(Boolean).join(' — ')))}</div>
    <div class="rp-sec"><h3>${t('ma_test')}</h3><p>${esc(p.test||'')}</p></div>
    <div class="rp-sec"><h3>${t('ma_risks')}</h3>${maList(p.risks)}<h3>${t('ma_miss')}</h3>${maList(p.missing)}</div>
    ${live&&S.role==='marketing'?`<div class="row"><button class="btn btn-navy" data-act="maPlanSave" ${S.busy?'disabled':''}>${t('ma_save')}</button></div>`:''}</div>`}
function maSavedPlans(){const L=[...(S.mkPlans||[])].sort((a,c)=>String(c.at).localeCompare(String(a.at)));if(!L.length)return'';
  return`<div class="rp-sec"><h3>${t('ma_saved')}</h3><div class="list">${L.map(x=>`<div class="oc"><span style="flex:1;min-width:0"><span class="t">${esc((x.plan&&x.plan.summary)||t('ma_g_'+x.goal))}</span>
    <span class="s">${esc(dateLabel(x.from))} ← ${esc(dateLabel(x.to))} · ${sar(x.budget)} ${t('sar')}${(x.branches||[]).length?' · '+esc(x.branches.join('، ')):''}</span></span>
    <span class="side row" style="gap:6px"><button class="btn btn-navy rp-btn" data-act="maPlanOpen" data-id="${esc(x.id)}">${t('ma_open')}</button>${S.role==='marketing'?`<button class="btn btn-bad rp-btn" data-act="maPlanDel" data-id="${esc(x.id)}">${S.confirm==='maPlanDel'+x.id?t('li_delConfirm'):t('ma_del')}</button>`:''}</span></div>`).join('')}</div></div>`}
function maPlanPrompt(f,c){const occ=maOccs().find(o=>o.key===f.pOcc),ctl=maCtlRank(f.pBr||[])[0];
  return`You plan a paid campaign for «${maBrand()}», a Saudi coffee chain. Facts:
goal=${f.pGoal}; total_budget_sar=${c.budget}; days=${c.days} (${f.pFrom} to ${f.pTo}); daily_budget_sar=${Math.round(c.daily)}; target_branches=${(f.pBr||[]).length?f.pBr.join(', '):'all'};
${occ?'occasion='+occ.name+' on '+occ.date+';':''} ${f.pProd?'hero_product='+f.pProd+';':''} ${ctl&&(f.pBr||[]).length?'suggested_control_branch='+ctl.b+';':''} notes=${f.pNote||'none'}
Method:
- Pick channels for the goal and the Saudi audience (Snapchat and TikTok reach young locals; Instagram for food visuals; Google Maps/Search for "near me" intent and visits; WhatsApp for returning customers). Do not spread a small daily budget: under about 150 SAR a day use one or two channels; each paid channel needs enough daily spend to learn.
- Give shares in percent that add up to 100.
- Plan phases (e.g. teaser, launch, reminder) that fit the dates.
- What to measure must be the chain's own sales and invoices in the target branches against a control branch, not platform conversions; add one leading metric per channel.
- A test: keep one comparable branch without the campaign (control), at least 14 days, and say what result would mean scale or stop.
- List risks and the data that is missing; never invent figures.
Answer in Arabic, JSON only: {"summary":string,"channels":[{"platform":string,"share":number,"objective":string,"format":string,"audience":string,"why":string}],"phases":[{"name":string,"days":string,"focus":string}],"kpis":[{"metric":string,"target":string}],"test":string,"risks":[string],"missing":[string]}`}

/* ---------- 4. tracking links and the control-branch finder (analytics and attribution skills) ---------- */
const maSlug=s=>String(s||'').toLowerCase().trim().replace(/[\s_]+/g,'-').replace(/[^a-z0-9-]/g,'').replace(/-+/g,'-').replace(/^-|-$/g,'');
const maMedium=(src,paid)=>src==='qr'?'qr':src==='whatsapp'?'messaging':src==='google'?(paid?'cpc':'organic'):(paid?'paid_social':'social');
function maUtm(f){const base=String(f.uBase||'').trim();if(!/^https?:\/\/[^\s]+\.[^\s]+/.test(base))return'';
  const cmp=maSlug(f.uCmp)||'campaign-'+dayKey(Date.now()).replace(/-/g,''),p=[['utm_source',f.uSrc==='qr'?'poster':f.uSrc],['utm_medium',maMedium(f.uSrc,f.uPaid==='1')],['utm_campaign',cmp]];
  const cnt=maSlug(f.uCnt);if(cnt)p.push(['utm_content',cnt]);
  try{const u=new URL(base);p.forEach(([k,v])=>u.searchParams.set(k,v));return u.toString()}catch(e){return''}}
/* daily sales of a set of branches over the last 8 weeks, then each other branch ranked by the correlation of its days */
function maCtlRank(target){const B=maBranches();if(!target||!target.length||typeof adDays!=='function')return[];
  const to=addDays(dayKey(Date.now()),-1),from=addDays(to,-55),T=adDays(target,from,to),R=[];
  for(const b of B){if(target.includes(b))continue;const C=adDays([b],from,to),D=Object.keys(T).filter(d=>C[d]&&T[d].s>0&&C[d].s>0);if(D.length<14)continue;
    const x=D.map(d=>T[d].s),y=D.map(d=>C[d].s),mx=x.reduce((a,v)=>a+v,0)/x.length,my=y.reduce((a,v)=>a+v,0)/y.length;
    let sxy=0,sxx=0,syy=0;x.forEach((v,i)=>{sxy+=(v-mx)*(y[i]-my);sxx+=(v-mx)**2;syy+=(y[i]-my)**2});const r=sxx&&syy?sxy/Math.sqrt(sxx*syy):0;
    /* the day-to-day noise of target ÷ control: two standard errors over 14 days is the smallest lift worth reading */
    const q=D.map((d,i)=>x[i]/y[i]),mq=q.reduce((a,v)=>a+v,0)/q.length,sd=Math.sqrt(q.reduce((a,v)=>a+(v-mq)**2,0)/Math.max(1,q.length-1));
    R.push({b,r,avg:my,days:D.length,mde:mq?2*sd/mq/Math.sqrt(14)*100:null})}
  return R.sort((a,c)=>c.r-a.r)}
function maQrSvg(m){const n=m.length,s=4,q=4,w=(n+q*2)*s;let p='';m.forEach((row,y)=>row.forEach((on,x)=>{if(on)p+=`M${(x+q)*s},${(y+q)*s}h${s}v${s}h-${s}z`}));
  return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${w}" width="180" height="180" role="img" aria-label="QR"><rect width="${w}" height="${w}" fill="#fff"/><path d="${p}" fill="#000"/></svg>`}
function maTrackView(){const f=maF(),cfg=S.mkUtm||{},url=maUtm(Object.assign({},f,{uBase:f.uBase||cfg.base||''})),B=maBranches(),R=maCtlRank(f.cBr||[]),links=[...(cfg.links||[])].reverse();
  if(url&&f.uSrc==='qr'&&S.maQrFor!==url&&typeof qrMatrix==='function'){S.maQrFor=url;S.maQr='';qrMatrix(url).then(m=>{if(S.maQrFor===url){S.maQr=maQrSvg(m);render()}}).catch(()=>{})}
  const utm=`<div class="box"><h3 style="margin-top:0">${t('ma_utmT')}</h3><div class="sl-grid hr-grid">
    ${maLbl(t('ma_base'),maInp('uBase',f.uBase||cfg.base||'',t('ma_basePh'),'dir="ltr" inputmode="url"'))}
    ${maLbl(t('ma_src'),maSel('uSrc',f.uSrc,MA_SRC.map(k=>[k,t('ma_p_'+k)])))}
    ${f.uSrc==='qr'||f.uSrc==='whatsapp'?'':maLbl(t('ma_paid'),maSel('uPaid',f.uPaid,[['1',t('ma_paid')],['0',t('ma_org')]]))}
    ${maLbl(t('ma_cmp'),maInp('uCmp',f.uCmp,t('ma_cmpPh'),'dir="ltr"'))}${maLbl(t('ma_cnt'),maInp('uCnt',f.uCnt,t('ma_cntPh'),'dir="ltr"'))}</div>
    <p class="hint">${esc(t('ma_utmRule'))}</p>
    ${url?`<div class="box" style="margin-top:6px;word-break:break-all" dir="ltr">${esc(url)}</div><div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn btn-navy rp-btn" data-act="maUtmCopy">${t('ma_copy')}</button>${S.role==='marketing'?`<button class="btn btn-sun rp-btn" data-act="maUtmSave" ${S.busy?'disabled':''}>${t('ma_utmSave')}</button>`:''}</div>
      ${f.uSrc==='qr'&&S.maQr&&S.maQrFor===url?`<div style="margin-top:10px"><span class="hint">${t('ma_qr')}</span><div>${S.maQr}</div></div>`:''}`:`<p class="hint">${esc(t('ma_needUrl'))}</p>`}
    <p class="hint">${esc(t('ma_utmNote'))}</p>
    ${links.length?`<details style="margin-top:6px"><summary>${t('ma_utmList')} (${links.length})</summary><div class="list">${links.map(l=>`<div class="oc"><span style="flex:1;min-width:0"><span class="t" dir="ltr">${esc(l.campaign)} · ${esc(l.source)} / ${esc(l.medium)}${l.content?' · '+esc(l.content):''}</span><span class="s" dir="ltr" style="word-break:break-all">${esc(l.url)}</span></span>
      <span class="side row" style="gap:6px"><button class="btn btn-navy rp-btn" data-act="maUtmCopy" data-id="${esc(l.id)}">${t('ma_copy')}</button>${S.role==='marketing'?`<button class="btn btn-bad rp-btn" data-act="maUtmDel" data-id="${esc(l.id)}">${t('ma_del')}</button>`:''}</span></div>`).join('')}</div></details>`:''}</div>`;
  const ctl=`<div class="box" style="margin-top:12px"><h3 style="margin-top:0">${t('ma_ctlT')}</h3><p class="hint">${esc(t('ma_ctlHint'))}</p>
    <div class="filters">${B.map(b=>`<button class="chip" aria-pressed="${(f.cBr||[]).includes(b)}" data-act="maBr" data-f="cBr" data-k="${esc(b)}">${esc(b)}</button>`).join('')}</div>
    ${!(f.cBr||[]).length||B.length<2?`<p class="hint">${esc(t('ma_ctlNeed'))}</p>`:!R.length?`<p class="hint">${esc(t('ma_ctlNo'))}</p>`:
      `<div class="tbl-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>${t('ad_control')}</th><th>${t('ma_sim')}</th><th>${t('ma_avg')}</th><th>${t('ma_mde')}</th></tr></thead><tbody>
      ${R.map((x,i)=>`<tr><td>${esc(x.b)}${i===0?` <span class="pill ms-done">${t('ma_best')}</span>`:''}</td><td class="num">${sar2(x.r)}</td><td class="num">${sar(x.avg)}</td><td class="num">${x.mde==null?'—':'±'+sar2(x.mde)+'%'}</td></tr>`).join('')}</tbody></table></div>`}</div>`;
  return`<h2>${t('tab_maTrack')}</h2>${utm}${ctl}`}

/* ---------- actions ---------- */
async function maPutUtm(data){if(S.fb)await db.doc('config/mkUtm').set(data);else{MEMSET('mkUtm',data);maLoadDemo();render()}}
Object.assign(A,{
  maWrite(){const f=maF();if(!String(f.prod||'').trim()){toast(t('ma_needProd'));return}
    maRun('w',async()=>{const j=await maAsk(maWritePrompt(f),.9);const items=(j&&j.variants||[]).filter(v=>v&&(v.text||v.headline||v.hook));if(!items.length)throw new Error('empty');
      S.maW={plat:f.plat,items,at:nowIso()};LS.set('mk.maW',S.maW)})},
  maCopy(el){const v=S.maW&&S.maW.items[+el.dataset.i];if(!v)return;navigator.clipboard.writeText(maVarText(v)).then(()=>toast(t('ma_copied'))).catch(()=>toast(t('saveFail')))},
  maToPlan(el){const v=S.maW&&S.maW.items[+el.dataset.i];if(!v||typeof ctNewDraft!=='function')return;const ch=S.maW.plat==='whatsapp'?'whatsapp':S.maW.plat;
    S.ctOpen='new';S.hrDraft=Object.assign(ctNewDraft(),{title:(v.headline||v.hook||v.angle||'').slice(0,60),channel:CT_CH.includes(ch)?ch:'other',kind:'ad',status:'idea',caption:maVarText(v)});S.tab='content';render()},
  maRvP(el){maF().rvP=el.dataset.k;render()},
  maReview(){const D=maReviewData();if(!D.C.length)return;maRun('r',async()=>{const j=await maAsk(maReviewPrompt(D),.3);S.maR=Object.assign({},j,{at:nowIso()});LS.set('mk.maR',S.maR)})},
  maBr(el){const f=maF(),k=el.dataset.f,b=el.dataset.k;f[k]=(f[k]||[]).includes(b)?f[k].filter(x=>x!==b):[...(f[k]||[]),b];render()},
  maPlan(){const f=maF(),c=maPlanCalc(f);if(!c.days||!c.budget){toast(t('ma_needPlan'));return}
    maRun('p',async()=>{const j=await maAsk(maPlanPrompt(f,c),.5);if(!j||!Array.isArray(j.channels))throw new Error('empty');
      S.maP={goal:f.pGoal,budget:c.budget,days:c.days,from:f.pFrom,to:f.pTo,branches:[...(f.pBr||[])],occ:f.pOcc,prod:f.pProd,note:f.pNote,plan:j}})},
  maPlanSave(){const o=S.maP;if(!o)return;const id=hrId('MP'),data=Object.assign({},o,{at:nowIso(),by:S.userName||roleL(S.realRole||S.role)});
    guard(async()=>{await X.put('mkPlans',id,data)},()=>t('st_saved'))},
  maPlanOpen(el){const x=(S.mkPlans||[]).find(p=>p.id===el.dataset.id);if(!x)return;S.maP=Object.assign({},x,{days:x.days||(isDay(x.from)&&isDay(x.to)?dayDiff(x.from,x.to)+1:1)});render();window.scrollTo&&window.scrollTo(0,0)},
  maPlanDel(el){const id=el.dataset.id;if(S.confirm!=='maPlanDel'+id){S.confirm='maPlanDel'+id;render();return}guard(async()=>{await X.del('mkPlans',id);S.confirm=null},()=>t('li_deleted'))},
  maUtmCopy(el){const cfg=S.mkUtm||{},f=maF(),l=el.dataset.id?(cfg.links||[]).find(x=>x.id===el.dataset.id):null,url=l?l.url:maUtm(Object.assign({},f,{uBase:f.uBase||cfg.base||''}));if(!url)return;
    navigator.clipboard.writeText(url).then(()=>toast(t('ma_copied'))).catch(()=>toast(t('saveFail')))},
  maUtmSave(){const cfg=S.mkUtm||{},f=maF(),base=String(f.uBase||cfg.base||'').trim(),url=maUtm(Object.assign({},f,{uBase:base}));if(!url){toast(t('ma_needUrl'));return}
    const u=new URL(url),l={id:'U'+Date.now().toString(36),url,source:u.searchParams.get('utm_source'),medium:u.searchParams.get('utm_medium'),campaign:u.searchParams.get('utm_campaign'),content:u.searchParams.get('utm_content')||'',at:nowIso()};
    guard(async()=>{await maPutUtm({base,links:[...(cfg.links||[]).filter(x=>x.url!==url),l].slice(-200)})},()=>t('st_saved'))},
  maUtmDel(el){const cfg=S.mkUtm||{};guard(async()=>{await maPutUtm(Object.assign({},cfg,{links:(cfg.links||[]).filter(x=>x.id!==el.dataset.id)}))},()=>t('li_deleted'))}
});
{const set=ev=>{const el=ev.target;if(!el||!el.dataset||el.dataset.in!=='ma')return;const f=maF(),k=el.dataset.f;
  if(k==='prodPick'){if(el.value)f.prod=el.value;render();return}
  f[k]=el.value;if(ev.type==='change'&&['plat','uSrc','uPaid','pFrom','pTo','pBudget','uBase','uCmp','uCnt'].includes(k))render()};
  document.addEventListener('input',set);document.addEventListener('change',set)}

/* ---------- data and pages ---------- */
function maLoadDemo(){const mk=S.role==='marketing';S.mkPlans=mk?MEM('mkPlans'):[];const u=MEM('mkUtm');S.mkUtm=mk&&u&&!Array.isArray(u)?u:{};
  if(mk&&!S.maW)S.maW=LS.get('mk.maW',null);if(mk&&!S.maR)S.maR=LS.get('mk.maR',null)}
function maStart(u,onErr){if(S.role!=='marketing')return;if(!S.maW)S.maW=LS.get('mk.maW',null);if(!S.maR)S.maR=LS.get('mk.maR',null);
  u.push(db.collection('mkPlans').onSnapshot(s=>{S.mkPlans=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  u.push(db.doc('config/mkUtm').onSnapshot(s=>{S.mkUtm=s.exists?s.data():{};render()},onErr))}
EXT.tabs.push({k:'maWrite',l:'tab_maWrite',roles:['marketing'],view:maWriteView},{k:'maReview',l:'tab_maReview',roles:['marketing'],view:maReviewView},
  {k:'maPlan',l:'tab_maPlan',roles:['marketing'],view:maPlanView},{k:'maTrack',l:'tab_maTrack',roles:['marketing'],view:maTrackView});
LINE_ICONS.spark=LINE_ICONS.spark||'<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>';
if(typeof NAV_ICON!=='undefined')Object.assign(NAV_ICON,{maWrite:'spark',maReview:'spark',maPlan:'spark',maTrack:'spark'});
