/* Maskob — finance assistant (المساعد المالي): three tools for the finance department, one menu entry with chips.
   Everything is counted here from the department's own records; nothing is sent anywhere.
   - Unusual spending (المصروفات الغريبة): possible duplicates (expenses, supplier invoices, and the same bill entered as
     both), amounts far above what the same type usually costs, types whose month jumped against the 3 months before,
     suppliers whose month jumped, VAT that is not 15% of the amount, no VAT on a bill from a supplier with a VAT number,
     and large expenses without a reference. A finding marked as checked stays checked (config/finance.anomOk).
   - VAT return worksheet (ورقة إقرار الضريبة): the quarter (or month) laid out in the boxes of the ZATCA VAT return:
     standard-rated sales and their VAT from the daily sales (VAT included when the settings say so) and other income;
     standard-rated purchases and their VAT from expenses, supplier invoices and delivery-app invoices; purchases with no
     VAT; corrections and the credit carried forward typed here; net VAT due. Gaps to check before filing are listed.
   - Decision simulator (محاكي القرارات): the average month of the last three full months (income statement figures,
     company or one branch), then a change of price, customers, food cost, wages, rent, a new monthly cost and a one-off
     investment: the month after, the break-even sales, the payback, and how many customers a price rise can lose before
     it earns less than today. Presets: price +5%, rent +10%, one more employee, a new branch like the average one. */

Object.assign(T,{
  bm_fiAi:['المساعد المالي','Finance assistant','আর্থিক সহকারী','مالیاتی معاون'],
  tab_fiAnom:['المصروفات الغريبة','Unusual spending','অস্বাভাবিক খরচ','غیر معمولی اخراجات'],
  tab_fiVat:['ورقة إقرار الضريبة','VAT return worksheet','ভ্যাট রিটার্ন ওয়ার্কশিট','VAT ریٹرن ورک شیٹ'],
  tab_fiSim:['محاكي القرارات','Decision simulator','সিদ্ধান্ত সিমুলেটর','فیصلہ سمیلیٹر'],
  fa_hint:['يفحص النظام سجلات المالية ويعرض ما يستحق نظرة ثانية. ليس كل تنبيه خطأ: افتح السجل، وإذا كان سليماً علّمه «تمت المراجعة».','The system checks the finance records and shows what deserves a second look. Not every flag is a mistake: open the record and mark it checked when it is fine.','সিস্টেম আর্থিক রেকর্ড পরীক্ষা করে দ্বিতীয়বার দেখার মতো বিষয় দেখায়। প্রতিটি সতর্কতা ভুল নয়: রেকর্ড খুলুন, ঠিক থাকলে «যাচাই হয়েছে» চিহ্নিত করুন।','نظام مالیاتی ریکارڈ چیک کر کے وہ دکھاتا ہے جو دوبارہ دیکھنے کے لائق ہو۔ ہر انتباہ غلطی نہیں: ریکارڈ کھولیں اور درست ہو تو «جانچ ہو گئی» لگائیں۔'],
  fa_month:['الشهر','Month','মাস','مہینہ'],fa_none:['لا شيء غريب في هذا الشهر.','Nothing unusual this month.','এই মাসে অস্বাভাবিক কিছু নেই।','اس مہینے کچھ غیر معمولی نہیں۔'],
  fa_ok:['تمت المراجعة','Checked','যাচাই হয়েছে','جانچ ہو گئی'],fa_undo:['إلغاء','Undo','বাতিল','واپس'],fa_showOk:['إظهار ما تمت مراجعته ({n})','Show checked ({n})','যাচাই করা দেখান ({n})','جانچے ہوئے دکھائیں ({n})'],
  fa_open:['فتح','Open','খুলুন','کھولیں'],
  fa_k_dupExp:['مصروف مكرر محتمل','Possible duplicate expense','সম্ভাব্য দ্বিগুণ খরচ','ممکنہ دوہرا خرچ'],
  fa_k_dupInv:['فاتورة مورد مكررة محتملة','Possible duplicate supplier invoice','সম্ভাব্য দ্বিগুণ সরবরাহকারী চালান','ممکنہ دوہرا سپلائر انوائس'],
  fa_k_both:['مسجّلة مصروفاً وفاتورة مورد','Entered as an expense and a supplier invoice','খরচ ও সরবরাহকারী চালান দুটোতেই','خرچ اور سپلائر انوائس دونوں میں درج'],
  fa_k_big:['مبلغ أعلى بكثير من المعتاد','Far above the usual amount','স্বাভাবিকের চেয়ে অনেক বেশি','معمول سے بہت زیادہ'],
  fa_k_cat:['ارتفاع نوع مصروف هذا الشهر','A spending type jumped this month','এই মাসে একটি খরচের ধরন বেড়েছে','اس مہینے ایک خرچ کی قسم بڑھ گئی'],
  fa_k_sup:['ارتفاع مشتريات مورد هذا الشهر','A supplier jumped this month','এই মাসে একটি সরবরাহকারী বেড়েছে','اس مہینے ایک سپلائر کی خریداری بڑھ گئی'],
  fa_k_vat:['الضريبة لا تساوي 15% من المبلغ','VAT is not 15% of the amount','ভ্যাট পরিমাণের ১৫% নয়','VAT رقم کا 15% نہیں'],
  fa_k_noVat:['بدون ضريبة من مورد مسجّل في الضريبة','No VAT from a VAT-registered supplier','ভ্যাট-নিবন্ধিত সরবরাহকারী থেকে ভ্যাট নেই','VAT رجسٹرڈ سپلائر سے VAT نہیں'],
  fa_k_noRef:['مصروف كبير بدون مرجع','Large expense without a reference','রেফারেন্স ছাড়া বড় খরচ','حوالہ کے بغیر بڑا خرچ'],
  fa_d_dup:['نفس المبلغ {a} ونفس الجهة خلال {d} أيام: {x}','Same amount {a} and same payee within {d} days: {x}','{d} দিনের মধ্যে একই পরিমাণ {a} ও একই প্রাপক: {x}','{d} دن میں ایک ہی رقم {a} اور ایک ہی وصول کنندہ: {x}'],
  fa_d_big:['{a} مقابل {m} عادةً لنفس النوع ({x} ضعف)','{a} against a usual {m} for the same type ({x}×)','{a}, একই ধরনের সাধারণ {m} ({x}×)','{a} جبکہ اسی قسم کا معمول {m} ({x}×)'],
  fa_d_jump:['{a} هذا الشهر مقابل متوسط {m} في الأشهر الثلاثة السابقة (+{p}%)','{a} this month against an average {m} in the 3 months before (+{p}%)','এই মাসে {a}, আগের ৩ মাসের গড় {m} (+{p}%)','اس مہینے {a} جبکہ پچھلے 3 مہینوں کی اوسط {m} (+{p}%)'],
  fa_d_vat:['المبلغ {a} والضريبة {v}، والمتوقع {e}','Amount {a}, VAT {v}, expected {e}','পরিমাণ {a}, ভ্যাট {v}, প্রত্যাশিত {e}','رقم {a}، VAT {v}، متوقع {e}'],
  fa_d_noVat:['{s} رقمه الضريبي {n}: ضريبة قابلة للاسترداد حوالي {e} قد تكون ضائعة','{s} has VAT number {n}: about {e} of reclaimable VAT may be missing','{s}-এর ভ্যাট নম্বর {n}: প্রায় {e} ফেরতযোগ্য ভ্যাট বাদ পড়তে পারে','{s} کا VAT نمبر {n}: تقریباً {e} قابل واپسی VAT رہ سکتا ہے'],
  fa_d_noRef:['{a} بدون رقم مرجع أو فاتورة','{a} with no reference or invoice number','{a}, রেফারেন্স বা চালান নম্বর নেই','{a} بغیر حوالہ یا انوائس نمبر'],
  fv_period:['الفترة','Period','সময়কাল','مدت'],fv_q:['ربع سنوي','Quarterly','ত্রৈমাসিক','سہ ماہی'],fv_m:['شهري','Monthly','মাসিক','ماہانہ'],
  fv_hint:['الأرقام مرتبة بنفس خانات إقرار ضريبة القيمة المضافة في بوابة هيئة الزكاة والضريبة والجمارك. راجعها قبل التقديم؛ التقديم يكون من البوابة نفسها.','The figures follow the boxes of the VAT return on the ZATCA portal. Check them before filing; filing is done on the portal itself.','সংখ্যাগুলো ZATCA পোর্টালের ভ্যাট রিটার্নের ঘর অনুযায়ী। জমার আগে যাচাই করুন; জমা পোর্টালেই হয়।','اعداد ZATCA پورٹل پر VAT ریٹرن کے خانوں کے مطابق ہیں۔ جمع کرانے سے پہلے چیک کریں؛ جمع پورٹل پر ہی ہوتا ہے۔'],
  fv_box:['الخانة','Box','ঘর','خانہ'],fv_amt:['المبلغ (بدون ضريبة)','Amount (excl. VAT)','পরিমাণ (ভ্যাট ছাড়া)','رقم (VAT کے بغیر)'],fv_adj:['التعديلات','Adjustments','সমন্বয়','ایڈجسٹمنٹ'],fv_vat:['الضريبة','VAT','ভ্যাট','VAT'],
  fv_b1:['المبيعات الخاضعة للنسبة الأساسية','Standard rated sales','স্ট্যান্ডার্ড হারের বিক্রি','معیاری شرح کی فروخت'],fv_b2:['المبيعات للمواطنين (خدمات صحية/تعليمية)','Sales to citizens (health/education)','নাগরিকদের কাছে বিক্রি (স্বাস্থ্য/শিক্ষা)','شہریوں کو فروخت (صحت/تعلیم)'],
  fv_b3:['المبيعات المحلية الخاضعة للنسبة الصفرية','Zero rated domestic sales','শূন্য হারের দেশীয় বিক্রি','صفر شرح کی مقامی فروخت'],fv_b4:['الصادرات','Exports','রপ্তানি','برآمدات'],fv_b5:['المبيعات المعفاة','Exempt sales','অব্যাহতিপ্রাপ্ত বিক্রি','مستثنیٰ فروخت'],
  fv_b6:['إجمالي المبيعات','Total sales','মোট বিক্রি','کل فروخت'],fv_b7:['المشتريات الخاضعة للنسبة الأساسية','Standard rated domestic purchases','স্ট্যান্ডার্ড হারের দেশীয় ক্রয়','معیاری شرح کی مقامی خریداری'],
  fv_b8:['الاستيراد الخاضع للضريبة المدفوعة في الجمارك','Imports with VAT paid at customs','কাস্টমসে ভ্যাট দেওয়া আমদানি','کسٹمز پر VAT ادا شدہ درآمدات'],fv_b9:['الاستيراد الخاضع للاحتساب العكسي','Imports under reverse charge','রিভার্স চার্জের আমদানি','ریورس چارج والی درآمدات'],
  fv_b10:['المشتريات الخاضعة للنسبة الصفرية','Zero rated purchases','শূন্য হারের ক্রয়','صفر شرح کی خریداری'],fv_b11:['المشتريات المعفاة','Exempt purchases','অব্যাহতিপ্রাপ্ত ক্রয়','مستثنیٰ خریداری'],fv_b12:['إجمالي المشتريات','Total purchases','মোট ক্রয়','کل خریداری'],
  fv_b13:['إجمالي ضريبة الفترة الحالية','Total VAT due for the period','এই সময়ের মোট ভ্যাট','اس مدت کا کل VAT'],fv_b14:['تصحيحات من فترات سابقة (بين ±5000 ريال)','Corrections from earlier periods (within ±5,000 SAR)','আগের সময়ের সংশোধন (±৫০০০ রিয়ালের মধ্যে)','پچھلی مدتوں کی اصلاحات (±5000 ریال کے اندر)'],
  fv_b15:['الرصيد الدائن المرحّل من الفترات السابقة','VAT credit carried forward','আগের সময় থেকে বহন করা ভ্যাট ক্রেডিট','پچھلی مدتوں سے آگے لایا گیا VAT کریڈٹ'],fv_b16:['صافي الضريبة المستحقة','Net VAT due','নিট প্রদেয় ভ্যাট','خالص واجب الادا VAT'],
  fv_pay:['تدفع للهيئة','To pay','পরিশোধ করতে হবে','ادا کرنا ہے'],fv_refund:['رصيد لك (يُرحَّل أو يُسترد)','In your favour (carry forward or reclaim)','আপনার পক্ষে (বহন বা ফেরত)','آپ کے حق میں (آگے لے جائیں یا واپس لیں)'],
  fv_src:['من أين جاءت الأرقام','Where the figures come from','সংখ্যাগুলো কোথা থেকে','اعداد کہاں سے آئے'],fv_sSales:['المبيعات اليومية للفروع','Daily branch sales','শাখার দৈনিক বিক্রি','برانچوں کی روزانہ فروخت'],
  fv_sInc:['إيرادات أخرى','Other income','অন্যান্য আয়','دیگر آمدنی'],fv_sExp:['المصروفات','Expenses','খরচ','اخراجات'],fv_sSup:['فواتير الموردين','Supplier invoices','সরবরাহকারী চালান','سپلائر انوائسز'],fv_sApp:['فواتير تطبيقات التوصيل (العمولة)','Delivery-app invoices (commission)','ডেলিভারি অ্যাপ চালান (কমিশন)','ڈیلیوری ایپ انوائسز (کمیشن)'],
  fv_sNoVat:['منها بدون ضريبة','of which without VAT','এর মধ্যে ভ্যাট ছাড়া','جن میں VAT کے بغیر'],
  fv_check:['قبل التقديم','Before filing','জমার আগে','جمع کرانے سے پہلے'],
  fv_c_days:['{n} يوماً في الفترة بدون مبيعات مسجلة لفرع {b}.','{n} days of the period have no recorded sales for {b}.','{b}-এর জন্য এই সময়ে {n} দিনের বিক্রি নথিভুক্ত নেই।','{b} کے لیے اس مدت میں {n} دن کی فروخت درج نہیں۔'],
  fv_c_noVat:['{n} مصروفاً بضريبة صفر بقيمة {a}: تأكد أنها فعلاً بدون ضريبة (رسوم حكومية، رواتب، إيجار سكني) وليست ضريبة لم تُسجل.','{n} expenses with zero VAT worth {a}: make sure they truly carry none (government fees, wages, residential rent) and are not missing VAT.','শূন্য ভ্যাটসহ {n}টি খরচ, মোট {a}: নিশ্চিত হোন সত্যিই ভ্যাট নেই।','صفر VAT والے {n} اخراجات، مالیت {a}: یقین کریں کہ واقعی VAT نہیں۔'],
  fv_c_vatOff:['{n} سجلاً ضريبته لا تساوي 15%: راجعها في «المصروفات الغريبة».','{n} records have VAT that is not 15%: see Unusual spending.','{n}টি রেকর্ডে ভ্যাট ১৫% নয়: অস্বাভাবিক খরচ দেখুন।','{n} ریکارڈز میں VAT 15% نہیں: غیر معمولی اخراجات دیکھیں۔'],
  fv_c_assets:['الأصول الثابتة المشتراة في الفترة لا تُسجَّل ضريبتها هنا: أضف ضريبتها يدوياً إلى الخانة 7 إن وجدت.','Fixed assets bought in the period carry no VAT here: add their VAT to box 7 by hand if any.','এই সময়ে কেনা স্থায়ী সম্পদের ভ্যাট এখানে নেই: থাকলে ঘর ৭-এ হাতে যোগ করুন।','اس مدت میں خریدے گئے مستقل اثاثوں کا VAT یہاں نہیں: ہو تو خانہ 7 میں خود شامل کریں۔'],
  fv_c_sales:['المبيعات تُعتبر شاملة الضريبة حسب إعدادات المالية.','Sales are taken as VAT-inclusive, as the finance settings say.','আর্থিক সেটিংস অনুযায়ী বিক্রি ভ্যাটসহ ধরা হয়েছে।','مالیاتی ترتیبات کے مطابق فروخت VAT سمیت مانی گئی۔'],
  fv_c_salesEx:['المبيعات تُعتبر بدون ضريبة حسب إعدادات المالية، فأضيفت الضريبة 15% عليها.','Sales are taken as VAT-exclusive, as the finance settings say, so 15% VAT is added.','আর্থিক সেটিংস অনুযায়ী বিক্রি ভ্যাট ছাড়া, তাই ১৫% যোগ হয়েছে।','مالیاتی ترتیبات کے مطابق فروخت VAT کے بغیر، اس لیے 15% شامل کیا گیا۔'],
  fv_c_open:['الفترة لم تنتهِ بعد: الأرقام حتى اليوم.','The period has not ended: figures up to today.','সময়কাল শেষ হয়নি: আজ পর্যন্ত সংখ্যা।','مدت ختم نہیں ہوئی: آج تک کے اعداد۔'],
  fs_base:['نقطة البداية: متوسط الشهر من آخر 3 أشهر كاملة ({f} ← {t})','Starting point: the average month of the last 3 full months ({f} to {t})','শুরু: শেষ ৩টি পূর্ণ মাসের গড় মাস ({f} থেকে {t})','آغاز: آخری 3 مکمل مہینوں کا اوسط مہینہ ({f} سے {t})'],
  fs_scope:['النطاق','Scope','পরিসর','دائرہ'],fs_company:['الشركة كلها','The whole company','পুরো কোম্পানি','پوری کمپنی'],
  fs_presets:['سيناريوهات جاهزة','Ready scenarios','প্রস্তুত দৃশ্যপট','تیار منظرنامے'],fs_pPrice:['رفع السعر 5%','Price +5%','দাম +৫%','قیمت +5%'],fs_pRent:['الإيجار +10%','Rent +10%','ভাড়া +১০%','کرایہ +10%'],
  fs_pEmp:['موظف إضافي','One more employee','আরও একজন কর্মী','ایک اور ملازم'],fs_pBranch:['فرع جديد مثل المتوسط','A new branch like the average','গড়ের মতো নতুন শাখা','اوسط جیسی نئی برانچ'],fs_pReset:['من جديد','Reset','রিসেট','دوبارہ'],
  fs_price:['تغيير الأسعار %','Price change %','দামের পরিবর্তন %','قیمت میں تبدیلی %'],fs_vol:['تغيير عدد العملاء %','Customer change %','গ্রাহকের পরিবর্তন %','گاہکوں میں تبدیلی %'],
  fs_food:['تغيير تكلفة البضاعة %','Cost of goods change %','পণ্যের খরচের পরিবর্তন %','سامان کی لاگت میں تبدیلی %'],fs_wage:['تغيير الرواتب %','Wages change %','বেতনের পরিবর্তন %','تنخواہوں میں تبدیلی %'],
  fs_rent:['تغيير الإيجار (ريال شهرياً)','Rent change (SAR a month)','ভাড়ার পরিবর্তন (মাসে রিয়াল)','کرایہ میں تبدیلی (ریال ماہانہ)'],fs_fixed:['تكلفة شهرية جديدة (ريال)','New monthly cost (SAR)','নতুন মাসিক খরচ (রিয়াল)','نئی ماہانہ لاگت (ریال)'],
  fs_inv:['استثمار مرة واحدة (ريال)','One-off investment (SAR)','এককালীন বিনিয়োগ (রিয়াল)','یکمشت سرمایہ کاری (ریال)'],
  fs_now:['الآن','Now','এখন','ابھی'],fs_after:['بعد التغيير','After','পরে','بعد میں'],fs_diff:['الفرق','Difference','পার্থক্য','فرق'],
  fs_rev:['الإيرادات','Revenue','আয়','آمدنی'],fs_var:['تكاليف متغيرة (بضاعة، عمولة التطبيقات)','Variable costs (goods, app commission)','পরিবর্তনশীল খরচ (পণ্য, অ্যাপ কমিশন)','متغیر لاگت (سامان، ایپ کمیشن)'],
  fs_lab:['الرواتب والتأمينات','Wages and insurance','বেতন ও বীমা','تنخواہیں اور انشورنس'],fs_rentL:['الإيجار','Rent','ভাড়া','کرایہ'],fs_other:['مصروفات ثابتة أخرى','Other fixed costs','অন্যান্য স্থির খরচ','دیگر مقررہ اخراجات'],
  fs_net:['صافي الربح الشهري','Monthly net profit','মাসিক নিট লাভ','ماہانہ خالص منافع'],fs_margin:['هامش الربح','Profit margin','লাভের হার','منافع کا مارجن'],fs_prime:['التكلفة الأولية (بضاعة + رواتب)','Prime cost (goods + wages)','প্রাইম খরচ (পণ্য + বেতন)','پرائم لاگت (سامان + تنخواہیں)'],
  fs_be:['مبيعات التعادل الشهرية','Monthly break-even sales','মাসিক ব্রেক-ইভেন বিক্রি','ماہانہ بریک ایون فروخت'],fs_beDay:['في اليوم','a day','দিনে','روزانہ'],
  fs_payback:['يسترد الاستثمار خلال {n} شهراً','The investment pays back in {n} months','বিনিয়োগ {n} মাসে ফেরত আসে','سرمایہ کاری {n} مہینوں میں واپس'],fs_noPayback:['لا يسترد الاستثمار بهذه الأرقام','The investment does not pay back with these figures','এই সংখ্যায় বিনিয়োগ ফেরত আসে না','ان اعداد سے سرمایہ کاری واپس نہیں آتی'],
  fs_lose:['رفع السعر {p}% يبقى أفضل من اليوم ما دام نقص العملاء أقل من {x}%.','A {p}% price rise stays ahead of today as long as customers fall by less than {x}%.','{p}% দাম বাড়ানো আজকের চেয়ে ভালো থাকে যতক্ষণ গ্রাহক {x}%-এর কম কমে।','{p}% قیمت بڑھانا آج سے بہتر رہتا ہے جب تک گاہک {x}% سے کم گھٹیں۔'],
  fs_noData:['لا توجد أرقام كافية في قائمة الدخل لآخر 3 أشهر.','Not enough income statement figures for the last 3 months.','শেষ ৩ মাসের আয় বিবরণীতে যথেষ্ট সংখ্যা নেই।','پچھلے 3 مہینوں کے آمدنی گوشوارے میں کافی اعداد نہیں۔'],
  fs_note:['تقدير مبسّط: البضاعة وعمولة التطبيقات تتغير مع المبيعات، والباقي ثابت. ليس استشارة مالية أو استثمارية.','A simplified estimate: goods and app commission move with sales, the rest is fixed. Not financial or investment advice.','সরলীকৃত হিসাব: পণ্য ও অ্যাপ কমিশন বিক্রির সাথে বদলায়, বাকিটা স্থির। আর্থিক বা বিনিয়োগ পরামর্শ নয়।','سادہ اندازہ: سامان اور ایپ کمیشن فروخت کے ساتھ بدلتے ہیں، باقی مقرر ہے۔ مالی یا سرمایہ کاری مشورہ نہیں۔']
});

/* ---------- shared ---------- */
const fiF=()=>S.fiF||(S.fiF={anM:monthKey(Date.now()),vP:'q',vK:'',v14:'',v15:'',sScope:'',price:'',vol:'',food:'',wage:'',rent:'',fixed:'',inv:''});
const fiMoney=v=>sar(Math.round(+v||0));
const fiPct=v=>v==null||!isFinite(v)?'—':(Math.round(v*10)/10)+'%';
const fiMonthAdd=(mk,n)=>{let[y,m]=mk.split('-').map(Number);m+=n;while(m<1){m+=12;y--}while(m>12){m-=12;y++}return y+'-'+String(m).padStart(2,'0')};
const fiMonthL=mk=>{try{return fromKey(mk+'-01').toLocaleDateString(LOCALE[LANG],{month:'long',year:'numeric'})}catch(e){return mk}};
const fiExp=()=>(S.expenses||[]).filter(e=>e.kind!=='income');
const fiVatOf=gross=>Math.round((+gross||0)*VAT_RATE/(100+VAT_RATE)*100)/100;
const fiSupVat=name=>{const s=typeof supFind==='function'?supFind(name,''):null;return s&&String(s.vatNo||'').trim()?s:null};
const fiAnomOk=()=>((S.finCfg||{}).anomOk)||{};

/* ---------- 1. unusual spending ---------- */
function fiAnomList(mk){const out=[],E=fiExp(),I=S.supInv||[],inM=d=>String(d||'').startsWith(mk);
  const push=(k,id,kind,desc,amount,lvl)=>out.push({key:k+'|'+id,k,id,kind,desc,amount,lvl:lvl||'warn'});
  const who=e=>String(e.payee||e.ref||'').trim().toLowerCase();
  /* duplicates among expenses: same amount and payee (or type when there is no payee) within 7 days */
  const EM=E.filter(e=>inM(e.date));
  EM.forEach(e=>{const tw=E.find(x=>x.id!==e.id&&+x.amount===+e.amount&&+e.amount>0&&(who(x)&&who(x)===who(e)||!who(x)&&!who(e)&&x.cat===e.cat&&x.place===e.place)&&Math.abs(dayDiff(x.date,e.date))<=7&&(x.date<e.date||x.date===e.date&&x.id<e.id));
    if(tw)push('dupExp',e.id,'exp',t('fa_d_dup',{a:fiMoney(e.amount),d:Math.abs(dayDiff(tw.date,e.date)),x:(e.payee||expLabel(e))+' · '+dateLabel(tw.date)}),e.amount,'bad')});
  /* duplicates among supplier invoices: same supplier and number, or same supplier and amount within 10 days */
  const IM=I.filter(i=>inM(i.date));
  IM.forEach(i=>{const tw=I.find(x=>x.id!==i.id&&x.supplier===i.supplier&&((x.number&&x.number===i.number)||(+x.amount===+i.amount&&Math.abs(dayDiff(x.date,i.date))<=10))&&(x.date<i.date||x.date===i.date&&x.id<i.id));
    if(tw)push('dupInv',i.id,'inv',t('fa_d_dup',{a:fiMoney(i.amount),d:Math.abs(dayDiff(tw.date,i.date)),x:i.supplier+(i.number?' #'+i.number:'')}),i.amount,'bad')});
  /* the same bill as an expense and a supplier invoice */
  IM.forEach(i=>{const e=E.find(x=>+x.amount===+i.amount&&+i.amount>0&&who(x)&&who(x)===String(i.supplier||'').trim().toLowerCase()&&Math.abs(dayDiff(x.date,i.date))<=10);
    if(e)push('both',i.id,'inv',t('fa_d_dup',{a:fiMoney(i.amount),d:Math.abs(dayDiff(e.date,i.date)),x:i.supplier}),i.amount,'bad')});
  /* far above the usual amount of the same type (median of the 6 months before, at least 4 entries) */
  EM.forEach(e=>{const prev=E.filter(x=>x.cat===e.cat&&x.id!==e.id&&x.date<mk+'-01'&&x.date>=fiMonthAdd(mk,-6)+'-01').map(x=>+x.amount||0).sort((a,b)=>a-b);
    if(prev.length<4)return;const med=prev[Math.floor(prev.length/2)];if(med>0&&+e.amount>=3*med&&+e.amount-med>=500)push('big',e.id,'exp',t('fa_d_big',{a:fiMoney(e.amount),m:fiMoney(med),x:sar2(+e.amount/med)})+' · '+expLabel(e),e.amount)});
  /* a type, or a supplier, whose month jumped against the average of the 3 months before */
  const jump=(rows,keyF,k,label)=>{const cur={},pre={};rows.forEach(r=>{const m=String(r.date||'').slice(0,7),key=keyF(r);if(!key)return;
      if(m===mk)cur[key]=(cur[key]||0)+(+r.amount||0);else if(m>=fiMonthAdd(mk,-3)&&m<mk)pre[key]=(pre[key]||0)+(+r.amount||0)});
    Object.entries(cur).forEach(([key,a])=>{const avg=(pre[key]||0)/3;if(avg>0&&a>avg*1.4&&a-avg>=1000)push(k,key,'none',label(key)+' · '+t('fa_d_jump',{a:fiMoney(a),m:fiMoney(avg),p:Math.round((a/avg-1)*100)}),a)})};
  jump(E,e=>e.cat,'cat',c=>t('ec_'+c));jump(I,i=>i.supplier,'sup',s=>s);
  /* VAT that is not 15% of the amount */
  [...EM.map(e=>['exp',e]),...IM.map(i=>['inv',i])].forEach(([kind,r])=>{const v=+r.vat||0,exp=fiVatOf(r.amount);if(v>0&&Math.abs(v-exp)>1&&Math.abs(v-(+r.amount||0)*VAT_RATE/100)>1)push('vat',r.id,kind,t('fa_d_vat',{a:fiMoney(r.amount),v:sar2(v),e:sar2(exp)}),r.amount)});
  /* no VAT on a bill from a supplier with a VAT number */
  [...EM.map(e=>['exp',e,e.payee]),...IM.map(i=>['inv',i,i.supplier])].forEach(([kind,r,name])=>{if(+r.vat>0||!(+r.amount>0))return;const s=fiSupVat(name);
    if(s)push('noVat',r.id,kind,t('fa_d_noVat',{s:s.name,n:s.vatNo,e:sar2(fiVatOf(r.amount))}),r.amount)});
  /* large expense with no reference */
  EM.forEach(e=>{if(+e.amount>=5000&&!String(e.ref||'').trim())push('noRef',e.id,'exp',t('fa_d_noRef',{a:fiMoney(e.amount)})+' · '+expLabel(e),e.amount)});
  const seen=new Set();return out.filter(x=>!seen.has(x.key)&&seen.add(x.key)).sort((a,b)=>(a.lvl==='bad'?0:1)-(b.lvl==='bad'?0:1)||(+b.amount||0)-(+a.amount||0))}
function fiAnomView(){const f=fiF(),L=fiAnomList(f.anM),ok=fiAnomOk(),show=S.fiShowOk,open=L.filter(x=>!ok[x.key]),done=L.filter(x=>ok[x.key]);
  const months=[0,-1,-2,-3,-4,-5].map(n=>fiMonthAdd(monthKey(Date.now()),n));
  const row=x=>`<div class="oc"><span style="flex:1;min-width:0"><span class="t"><span class="pill ${x.lvl==='bad'?'li-expired':'ms-progress'}">${esc(t('fa_k_'+x.k))}</span></span><span class="s">${esc(x.desc)}</span></span>
    <span class="side row" style="gap:6px">${x.kind==='exp'?`<button class="btn btn-navy rp-btn" data-act="exOpen" data-id="${esc(x.id)}">${t('fa_open')}</button>`:x.kind==='inv'?`<button class="btn btn-navy rp-btn" data-act="siOpen" data-id="${esc(x.id)}">${t('fa_open')}</button>`:''}
    <button class="btn ${ok[x.key]?'':'btn-sun'} rp-btn" data-act="fiOk" data-k="${esc(x.key)}" ${S.busy?'disabled':''}>${esc(t(ok[x.key]?'fa_undo':'fa_ok'))}</button></span></div>`;
  return`<h2>${t('tab_fiAnom')}</h2><p class="hint">${esc(t('fa_hint'))}</p>
    <div class="filters" style="margin:6px 0 10px">${months.map(m=>`<button class="chip" aria-pressed="${f.anM===m}" data-act="fiAnM" data-k="${m}">${esc(fiMonthL(m))}</button>`).join('')}</div>
    <div class="list">${open.length?open.map(row).join(''):`<div class="empty">${esc(t('fa_none'))}</div>`}</div>
    ${done.length?`<button class="btn rp-btn" style="margin-top:10px" data-act="fiShowOk">${esc(t('fa_showOk',{n:done.length}))}</button>${show?`<div class="list" style="margin-top:6px">${done.map(row).join('')}</div>`:''}`:''}`}

/* ---------- 2. VAT return worksheet ---------- */
function fiVatPeriods(){const out=[],now=new Date(),y=now.getFullYear();
  for(let yy=y;yy>=y-1;yy--)for(let q=4;q>=1;q--){const from=yy+'-'+String(q*3-2).padStart(2,'0'),to=yy+'-'+String(q*3).padStart(2,'0');if(from<=monthKey(now))out.push({k:'q'+yy+q,l:'Q'+q+' '+yy,from,to})}
  const mo=[];for(let n=0;n<12;n++){const m=fiMonthAdd(monthKey(now),-n);mo.push({k:'m'+m,l:fiMonthL(m),from:m,to:m})}return{q:out,m:mo}}
function fiVatCalc(from,to){const cfg=finCfg(),inP=d=>{const m=String(d||'').slice(0,7);return m>=from&&m<=to},r2=v=>Math.round(v*100)/100;
  const sal=(S.sales||[]).filter(r=>inP(r.date)),gross=sal.reduce((a,r)=>a+(+r.sales||0),0);
  const sNet=cfg.salesVat?gross/(1+VAT_RATE/100):gross,sVat=cfg.salesVat?gross-sNet:gross*VAT_RATE/100;
  const inc=(S.expenses||[]).filter(e=>e.kind==='income'&&inP(e.date)),iVat=inc.reduce((a,e)=>a+(+e.vat||0),0),iNet=inc.reduce((a,e)=>a+(+e.amount||0)-(+e.vat||0),0);
  const iStd=inc.filter(e=>+e.vat>0),iZero=inc.filter(e=>!(+e.vat>0)).reduce((a,e)=>a+(+e.amount||0),0);
  const side=rows=>{let net=0,vat=0,none=0,n0=0;rows.forEach(r=>{const a=+r.amount||0,v=+r.vat||0;if(v>0){net+=a-v;vat+=v}else{none+=a;n0++}});return{net,vat,none,n0}};
  const ex=side(fiExp().filter(e=>inP(e.date))),si=side((S.supInv||[]).filter(i=>inP(i.date)));
  const apps=(S.appInv||[]).filter(x=>x.status==='approved'&&x.month>=from&&x.month<=to),ap={net:apps.reduce((a,x)=>a+(+x.fee||0),0),vat:apps.reduce((a,x)=>a+(+x.vat||0),0)};
  const f=fiF(),b14=num(f.v14)||0,b15=num(f.v15)||0;
  const b1={amt:sNet+iStd.reduce((a,e)=>a+(+e.amount||0)-(+e.vat||0),0),vat:sVat+iVat},b3={amt:iZero,vat:0};
  const b7={amt:ex.net+si.net+ap.net,vat:ex.vat+si.vat+ap.vat},b10={amt:ex.none+si.none,vat:0};
  const b6={amt:b1.amt+b3.amt,vat:b1.vat},b12={amt:b7.amt+b10.amt,vat:b7.vat},b13=b6.vat-b12.vat,b16=b13+b14-b15;
  /* gaps: days with no sales per branch, zero-VAT expenses, VAT not 15% */
  const gaps=[];const today=dayKey(Date.now()),end=(()=>{const d=fromKey(to+'-01');d.setMonth(d.getMonth()+1);d.setDate(0);return dayKey(d)})(),last=end<today?end:addDays(today,-1);
  (S.branches||[]).forEach(b=>{const have=new Set(sal.filter(r=>r.branch===b).map(r=>r.date));let n=0;for(let d=from+'-01';d<=last;d=addDays(d,1))if(!have.has(d))n++;if(n)gaps.push(t('fv_c_days',{n,b}))});
  if(ex.n0)gaps.push(t('fv_c_noVat',{n:ex.n0,a:fiMoney(ex.none)}));
  const off=[...fiExp(),...(S.supInv||[])].filter(r=>inP(r.date)&&+r.vat>0&&Math.abs(+r.vat-fiVatOf(r.amount))>1&&Math.abs(+r.vat-(+r.amount||0)*VAT_RATE/100)>1).length;if(off)gaps.push(t('fv_c_vatOff',{n:off}));
  if((S.assets||[]).some(a=>inP(a.date)))gaps.push(t('fv_c_assets'));
  gaps.push(t(cfg.salesVat?'fv_c_sales':'fv_c_salesEx'));if(end>=today)gaps.push(t('fv_c_open'));
  const R=o=>({amt:r2(o.amt),vat:r2(o.vat)});
  return{b1:R(b1),b3:R(b3),b6:R(b6),b7:R(b7),b10:R(b10),b12:R(b12),b13:r2(b13),b14,b15,b16:r2(b16),gaps,
    src:{sales:{amt:r2(sNet),vat:r2(sVat)},inc:{amt:r2(iNet),vat:r2(iVat)},exp:ex,sup:si,app:ap}}}
function fiVatView(){const f=fiF(),P=fiVatPeriods(),list=f.vP==='m'?P.m:P.q,cur=list.find(x=>x.k===f.vK)||list[0];if(!cur)return'';
  const V=fiVatCalc(cur.from,cur.to),n=v=>sar2(Math.round((+v||0)*100)/100),z={amt:0,vat:0};
  const line=(b,o,bold)=>`<tr${bold?' style="font-weight:700"':''}><td class="num">${b}</td><td>${esc(t('fv_b'+b))}</td><td class="num">${o?n(o.amt):''}</td><td class="num">${o?'0':''}</td><td class="num">${o?n(o.vat):''}</td></tr>`;
  const inp=(id,v)=>`<input class="field num" id="${id}" data-in="fi" data-f="${id}" value="${esc(v)}" dir="ltr" inputmode="decimal" style="max-width:140px">`;
  const src=(l,o,none)=>`<tr><td>${esc(l)}</td><td class="num">${n(o.net!=null?o.net:o.amt)}</td><td class="num">${n(o.vat)}</td><td class="num">${none!=null?n(none):'—'}</td></tr>`;
  return`<h2>${t('tab_fiVat')}</h2><p class="hint keep">${esc(t('fv_hint'))}</p>
    <div class="filters" style="margin:6px 0">${['q','m'].map(k=>`<button class="chip" aria-pressed="${f.vP===k}" data-act="fiVP" data-k="${k}">${esc(t('fv_'+k))}</button>`).join('')}</div>
    <div class="filters" style="margin:0 0 10px">${list.slice(0,8).map(x=>`<button class="chip" aria-pressed="${x.k===cur.k}" data-act="fiVK" data-k="${x.k}">${esc(x.l)}</button>`).join('')}</div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>${t('fv_box')}</th><th></th><th>${t('fv_amt')}</th><th>${t('fv_adj')}</th><th>${t('fv_vat')}</th></tr></thead><tbody>
      ${line(1,V.b1)}${line(2,z)}${line(3,V.b3)}${line(4,z)}${line(5,z)}${line(6,V.b6,1)}
      ${line(7,V.b7)}${line(8,z)}${line(9,z)}${line(10,V.b10)}${line(11,z)}${line(12,V.b12,1)}
      <tr style="font-weight:700"><td class="num">13</td><td>${esc(t('fv_b13'))}</td><td></td><td></td><td class="num">${n(V.b13)}</td></tr>
      <tr><td class="num">14</td><td>${esc(t('fv_b14'))}</td><td></td><td></td><td>${inp('v14',f.v14)}</td></tr>
      <tr><td class="num">15</td><td>${esc(t('fv_b15'))}</td><td></td><td></td><td>${inp('v15',f.v15)}</td></tr>
      <tr style="font-weight:700"><td class="num">16</td><td>${esc(t('fv_b16'))}</td><td></td><td></td><td class="num">${n(V.b16)}</td></tr></tbody></table></div>
    <div class="box" style="margin-top:8px"><b>${esc(t(V.b16>=0?'fv_pay':'fv_refund'))}: <span class="num">${n(Math.abs(V.b16))} ${t('sar')}</span></b></div>
    <div class="rp-sec"><h3>${t('fv_src')}</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>${t('fv_amt')}</th><th>${t('fv_vat')}</th><th>${t('fv_sNoVat')}</th></tr></thead><tbody>
      ${src(t('fv_sSales'),V.src.sales)}${src(t('fv_sInc'),V.src.inc)}${src(t('fv_sExp'),V.src.exp,V.src.exp.none)}${src(t('fv_sSup'),V.src.sup,V.src.sup.none)}${src(t('fv_sApp'),V.src.app)}</tbody></table></div></div>
    <div class="rp-sec"><h3>${t('fv_check')}</h3>${V.gaps.map(g=>`<div class="note-bar" style="margin:4px 0">${esc(g)}</div>`).join('')}</div>`}

/* ---------- 3. decision simulator ---------- */
function fiSimBase(scope){if(typeof pnlCalc!=='function')return null;const to=fiMonthAdd(monthKey(Date.now()),-1),from=fiMonthAdd(to,-2),R=pnlCalc(from,to),x=scope&&R.P[scope]?R.P[scope]:R.C,k=3;
  if(!(x.rev>0))return null;const appFee=(x.exp.delivery||0),rent=(x.exp.rent||0);
  const fixedOther=x.opex-(x.pay+x.gosi+x.eos)-rent-appFee;
  const nBr=Math.max(1,(S.branches||[]).filter(b=>R.P[b]&&R.P[b].rev>0).length);
  return{from,to,rev:x.rev/k,var:(x.cogs+appFee)/k,cogs:x.cogs/k,lab:(x.pay+x.gosi+x.eos)/k,rent:rent/k,other:fixedOther/k,nBr,
    brAvg:(()=>{const B=(S.branches||[]).map(b=>R.P[b]).filter(p=>p&&p.rev>0);if(!B.length)return null;const s=f0=>B.reduce((a,p)=>a+f0(p),0)/B.length/k;
      return{rev:s(p=>p.rev),var:s(p=>p.cogs+(p.exp.delivery||0)),lab:s(p=>p.pay+p.gosi+p.eos),rent:s(p=>p.exp.rent||0),other:s(p=>p.opex-(p.pay+p.gosi+p.eos)-(p.exp.rent||0)-(p.exp.delivery||0))}})()}}
function fiSimRun(b,f){const p=(num(f.price)||0)/100,v=(num(f.vol)||0)/100,c=(num(f.food)||0)/100,w=(num(f.wage)||0)/100;
  const add=f._branch&&b.brAvg?b.brAvg:null;
  const rev=b.rev*(1+p)*(1+v)+(add?add.rev:0),vr=b.var*(1+v)*(1+c)+(add?add.var:0),lab=b.lab*(1+w)+(add?add.lab:0),rent=b.rent+(num(f.rent)||0)+(add?add.rent:0),other=b.other+(num(f.fixed)||0)+(add?add.other:0);
  const net=rev-vr-lab-rent-other,cm=rev?(rev-vr)/rev:0,fixed=lab+rent+other;
  return{rev,var:vr,lab,rent,other,net,margin:rev?net/rev*100:null,prime:rev?(vr+lab)/rev*100:null,be:cm>0?fixed/cm:null}}
function fiSimView(){const f=fiF(),B=fiSimBase(f.sScope);
  const scope=`<label><span class="hint">${t('fs_scope')}</span><select class="field" id="sScope" data-in="fi" data-f="sScope"><option value="">${esc(t('fs_company'))}</option>${(S.branches||[]).map(b=>`<option value="${esc(b)}" ${f.sScope===b?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
  if(!B)return`<h2>${t('tab_fiSim')}</h2><div class="box">${scope}</div><div class="empty">${esc(t('fs_noData'))}</div>`;
  const A=fiSimRun(B,{}),N=fiSimRun(B,f),inv=num(f.inv)||0,gain=N.net-A.net;
  const inp=(id,ph)=>`<label><span class="hint">${esc(t('fs_'+id))}</span><input class="field num" id="${id}" data-in="fi" data-f="${id}" value="${esc(f[id]||'')}" placeholder="${esc(ph||'0')}" dir="ltr" inputmode="decimal"></label>`;
  const row=(l,a,b,inv2,pct)=>{const d=b-a,good=inv2?d<0:d>0;return`<tr><td>${esc(l)}</td><td class="num">${pct?fiPct(a):fiMoney(a)}</td><td class="num">${pct?fiPct(b):fiMoney(b)}</td><td class="num" style="color:${Math.abs(d)<.5?'inherit':good?'var(--ok)':'var(--bad)'}">${pct?(a==null||b==null?'—':(d>0?'+':'')+(Math.round(d*10)/10)+'%'):(d>0?'+':'')+fiMoney(d)}</td></tr>`};
  /* how many customers a price rise can lose: profit equal to today */
  const p=(num(f.price)||0)/100,c=(num(f.food)||0)/100;let lose='';
  if(p>0&&!f._branch){const fixedN=N.lab+N.rent+N.other,per=B.rev*(1+p)-B.var*(1+c);if(per>0){const vol=(A.net+fixedN)/per-1;if(vol<0)lose=t('fs_lose',{p:Math.round(p*1000)/10,x:Math.round(-vol*1000)/10})}}
  const pay=inv>0?(gain>0?t('fs_payback',{n:Math.ceil(inv/gain)}):t('fs_noPayback')):'';
  return`<h2>${t('tab_fiSim')}</h2><p class="hint keep">${esc(t('fs_base',{f:fiMonthL(B.from),t:fiMonthL(B.to)}))}</p>
    <div class="box"><div class="sl-grid hr-grid">${scope}</div>
      <div style="margin-top:8px"><span class="hint">${t('fs_presets')}</span><div class="filters" style="margin-top:4px">
        ${[['price','fs_pPrice'],['rent','fs_pRent'],['emp','fs_pEmp'],['branch','fs_pBranch'],['reset','fs_pReset']].map(([k,l])=>`<button class="chip" aria-pressed="${f._preset===k}" data-act="fiPreset" data-k="${k}">${esc(t(l))}</button>`).join('')}</div></div>
      <div class="sl-grid hr-grid" style="margin-top:8px">${inp('price')}${inp('vol')}${inp('food')}${inp('wage')}${inp('rent')}${inp('fixed')}${inp('inv')}</div></div>
    <div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th></th><th>${t('fs_now')}</th><th>${t('fs_after')}</th><th>${t('fs_diff')}</th></tr></thead><tbody>
      ${row(t('fs_rev'),A.rev,N.rev)}${row(t('fs_var'),A.var,N.var,1)}${row(t('fs_lab'),A.lab,N.lab,1)}${row(t('fs_rentL'),A.rent,N.rent,1)}${row(t('fs_other'),A.other,N.other,1)}
      <tr style="font-weight:700"><td>${esc(t('fs_net'))}</td><td class="num">${fiMoney(A.net)}</td><td class="num">${fiMoney(N.net)}</td><td class="num" style="color:${gain>=0?'var(--ok)':'var(--bad)'}">${gain>0?'+':''}${fiMoney(gain)}</td></tr>
      ${row(t('fs_margin'),A.margin,N.margin,0,1)}${row(t('fs_prime'),A.prime,N.prime,1,1)}
      <tr><td>${esc(t('fs_be'))}</td><td class="num">${A.be==null?'—':fiMoney(A.be)}<div class="hint">${A.be==null?'':fiMoney(A.be/30)+' '+esc(t('fs_beDay'))}</div></td><td class="num">${N.be==null?'—':fiMoney(N.be)}<div class="hint">${N.be==null?'':fiMoney(N.be/30)+' '+esc(t('fs_beDay'))}</div></td><td></td></tr></tbody></table></div>
    ${lose?`<div class="note-bar" style="margin-top:8px">${esc(lose)}</div>`:''}${pay?`<div class="box" style="margin-top:8px"><b>${esc(pay)}</b></div>`:''}
    <p class="hint" style="margin-top:8px">${esc(t('fs_note'))}</p>`}

/* ---------- actions ---------- */
Object.assign(A,{
  fiAnM(el){fiF().anM=el.dataset.k;render()},
  fiShowOk(){S.fiShowOk=!S.fiShowOk;render()},
  fiOk(el){const k=el.dataset.k,cur=Object.assign({},fiAnomOk());if(cur[k])delete cur[k];else cur[k]=nowIso();const cfg=Object.assign({},S.finCfg||{},{anomOk:cur});
    guard(async()=>{if(S.fb)await db.doc('config/finance').set({anomOk:cur},{merge:true});else MEMSET('fincfg',cfg);S.finCfg=cfg})},
  fiVP(el){const f=fiF();f.vP=el.dataset.k;f.vK='';render()},
  fiVK(el){fiF().vK=el.dataset.k;render()},
  fiPreset(el){const f=fiF(),k=el.dataset.k,B=fiSimBase(f.sScope);Object.assign(f,{price:'',vol:'',food:'',wage:'',rent:'',fixed:'',inv:'',_branch:false,_preset:k==='reset'?'':k});
    if(k==='price')f.price='5';
    if(k==='rent'&&B)f.rent=String(Math.round(B.rent*.1));
    if(k==='emp'){const E=(S.emps||S.employees||[]).filter(e=>e.status!=='left'&&typeof payTotal==='function');const avg=E.length?E.reduce((a,e)=>a+(+payTotal(e)||0),0)/E.length:4000;f.fixed=String(Math.round(avg*1.12))}
    if(k==='branch'){f._branch=true;f.inv='350000'}
    render()}
});
{const set=ev=>{const el=ev.target;if(!el||!el.dataset||el.dataset.in!=='fi')return;const f=fiF();f[el.dataset.f]=el.value;if(el.dataset.f!=='sScope'&&f._branch&&el.dataset.f!=='inv')f._preset=f._preset;if(ev.type==='change')render()};
  document.addEventListener('input',set);document.addEventListener('change',set)}

/* ---------- pages ---------- */
EXT.tabs.push({k:'fiAnom',l:'tab_fiAnom',roles:['finance'],view:fiAnomView,badge:()=>{try{const ok=fiAnomOk(),n=fiAnomList(monthKey(Date.now())).filter(x=>!ok[x.key]&&x.lvl==='bad').length;return n?{b:n,late:true}:0}catch(e){return 0}}},
  {k:'fiVat',l:'tab_fiVat',roles:['finance'],view:fiVatView},{k:'fiSim',l:'tab_fiSim',roles:['finance'],view:fiSimView});
if(typeof NAV_ICON!=='undefined')Object.assign(NAV_ICON,{fiAnom:'alert',fiVat:'percent',fiSim:'sliders'});
