/* Sallatly catalog — the single source of truth for the demo.
   The storefront reads it through js/api.js, exactly the way it would read
   the Express API in server/. Also requirable from Node for seeding.

   Copy rules for this file: written as a Saudi grocery business would write it,
   Western digits throughout (the convention on Saudi retail sites), amounts in
   riyals, no brand names spliced into Arabic sentences. */
(function (root) {
  const categories = [
    { slug: 'vegetables', nameAr: 'الخضروات', nameEn: 'Vegetables', taglineAr: 'طازجة يومياً', color: '#7C8422', colorEnd: '#5E6517', image: 'img/categories/vegetables.jpg' },
    { slug: 'bakery', nameAr: 'المخبوزات', nameEn: 'Bakery', taglineAr: 'مخبوز طازج يومياً', color: '#6B1B5E', colorEnd: '#4C1142', image: 'img/categories/bakery.jpg' },
    { slug: 'fruits', nameAr: 'الفواكه', nameEn: 'Fruits', taglineAr: 'طازجة يومياً', color: '#12634F', colorEnd: '#0A4739', image: 'img/categories/fruits.jpg' },
    { slug: 'meat', nameAr: 'اللحوم', nameEn: 'Meat', taglineAr: 'لحوم طازجة يومياً', color: '#7A4A18', colorEnd: '#5A340F', image: 'img/categories/meat.jpg' },
    { slug: 'fish', nameAr: 'الأسماك', nameEn: 'Seafood', taglineAr: 'طازجة من البحر', color: '#8C1420', colorEnd: '#680B15', image: 'img/categories/fish.jpg' },
    { slug: 'drinks', nameAr: 'المشروبات', nameEn: 'Drinks', taglineAr: 'عصائر طبيعية', color: '#1B3A6B', colorEnd: '#122A50', image: 'img/categories/drinks.jpg' },
    { slug: 'nuts', nameAr: 'المكسرات', nameEn: 'Nuts', taglineAr: 'محمّصة يومياً', color: '#A9641B', colorEnd: '#824A0F', image: 'img/categories/nuts.jpg' },
    { slug: 'dairy', nameAr: 'الألبان والأجبان', nameEn: 'Dairy', taglineAr: 'منتجات يومية', color: '#0F5B6B', colorEnd: '#09414E', image: 'img/categories/dairy.jpg' }
  ];

  const p = (o) => Object.assign({ limited: true, featured: false, badge: '', badgeTone: 'orange' }, o);

  const products = [
    p({ slug: 'apples', nameAr: 'تفاح مكينتوش من بساتين كوفمان', nameEn: 'Kaufman Orchards McIntosh Apples', descriptionAr: 'تفاح أحمر مقرمش حلو المذاق، مقطوف هذا الأسبوع من بساتين كوفمان.', categorySlug: 'fruits', price: 1.25, oldPrice: 4.6, unit: 'كيلو', rating: 4.8, ratingCount: 1000, image: 'img/products/apples.jpg', badge: 'الأكثر مبيعاً', badgeTone: 'orange', stockLeft: 14, stockTotal: 60, featured: true }),
    p({ slug: 'bananas', nameAr: 'موز كافنديش', nameEn: 'Cavendish Bananas', descriptionAr: 'موز كافنديش ناضج بدرجة مثالية، غني بالبوتاسيوم ومناسب لفطور الصباح.', categorySlug: 'fruits', price: 8.5, oldPrice: 12.35, unit: 'كيلو', rating: 4.7, ratingCount: 860, image: 'img/products/bananas.jpg', badge: 'جديد', badgeTone: 'green', stockLeft: 22, stockTotal: 80, featured: true }),
    p({ slug: 'avocado', nameAr: 'أفوكادو هاس طازج ناضج', nameEn: 'Hass Avocado', descriptionAr: 'أفوكادو هاس بلبّ قشدي ونكهة خفيفة، جاهز للأكل اليوم.', categorySlug: 'fruits', price: 12.35, oldPrice: 16.9, unit: 'حبة', rating: 4.9, ratingCount: 640, image: 'img/products/avocado.jpg', badge: 'طازج اليوم', badgeTone: 'green', stockLeft: 9, stockTotal: 50, featured: true }),
    p({ slug: 'strawberries', nameAr: 'فراولة حمراء مختارة', nameEn: 'Selected Red Strawberries', descriptionAr: 'فراولة حمراء لامعة حلوة، معبأة في علبة تحميها من السحق.', categorySlug: 'fruits', price: 18.5, oldPrice: 24, unit: 'علبة 500 غ', rating: 4.6, ratingCount: 410, image: 'img/products/strawberries.jpg', badge: '', stockLeft: 6, stockTotal: 40, featured: true }),
    p({ slug: 'oranges', nameAr: 'برتقال أبو سرة عصيري', nameEn: 'Navel Oranges', descriptionAr: 'برتقال أبو سرة كثير العصير، مثالي للعصر الطازج صباحاً.', categorySlug: 'fruits', price: 9.9, oldPrice: 13.5, unit: 'كيلو', rating: 4.7, ratingCount: 520, image: 'img/products/oranges.jpg', badge: '', stockLeft: 18, stockTotal: 70 }),
    p({ slug: 'grapes', nameAr: 'عنب أخضر بلا بذور', nameEn: 'Seedless Green Grapes', descriptionAr: 'عنب أخضر بحبات كبيرة وبلا بذور، مقرمش وحلو.', categorySlug: 'fruits', price: 14.25, oldPrice: 19, unit: 'كيلو', rating: 4.5, ratingCount: 300, image: 'img/products/grapes.jpg', badge: '', stockLeft: 11, stockTotal: 45 }),
    p({ slug: 'watermelon', nameAr: 'بطيخ أحمر حلو', nameEn: 'Sweet Red Watermelon', descriptionAr: 'بطيخ أحمر بارد غني بالسوائل، مثالي لأيام الصيف.', categorySlug: 'fruits', price: 11, oldPrice: 15, unit: 'حبة', rating: 4.4, ratingCount: 210, image: 'img/products/watermelon.jpg', badge: '', stockLeft: 7, stockTotal: 30 }),
    p({ slug: 'dates', nameAr: 'تمر سكري القصيم فاخر', nameEn: 'Premium Qassim Sukkari Dates', descriptionAr: 'تمر سكري من القصيم، طري وحلو بشكل طبيعي، معبأ بعناية.', categorySlug: 'fruits', price: 22, oldPrice: 28, unit: 'كيلو', rating: 4.9, ratingCount: 1200, image: 'img/products/dates.jpg', badge: 'منتج بلدي', badgeTone: 'red', stockLeft: 15, stockTotal: 50, featured: true }),

    p({ slug: 'tomatoes', nameAr: 'طماطم طازجة مقطوفة اليوم', nameEn: 'Vine Tomatoes', descriptionAr: 'طماطم حمراء متوسطة الحجم، مقطوفة اليوم من البيوت المحمية المحلية.', categorySlug: 'vegetables', price: 6.75, oldPrice: 9, unit: 'كيلو', rating: 4.6, ratingCount: 700, image: 'img/products/tomatoes.jpg', badge: 'طازج اليوم', badgeTone: 'green', stockLeft: 20, stockTotal: 60, featured: true }),
    p({ slug: 'cucumbers', nameAr: 'خيار بلدي صغير', nameEn: 'Baby Cucumber', descriptionAr: 'خيار بلدي صغير مقرمش، مناسب للسلطات والأطباق الباردة.', categorySlug: 'vegetables', price: 5.5, oldPrice: 7.25, unit: 'كيلو', rating: 4.5, ratingCount: 480, image: 'img/products/cucumbers.jpg', badge: '', stockLeft: 16, stockTotal: 55 }),
    p({ slug: 'potatoes', nameAr: 'بطاطس مخملية للقلي', nameEn: 'Smooth Frying Potatoes', descriptionAr: 'بطاطس بقشرة رقيقة وقوام مخملي، تحمرّ بسرعة وبدون زيت كثير.', categorySlug: 'vegetables', price: 7.9, oldPrice: 10.5, unit: 'كيلو', rating: 4.7, ratingCount: 900, image: 'img/products/potatoes.jpg', badge: 'الأكثر مبيعاً', badgeTone: 'orange', stockLeft: 25, stockTotal: 90, featured: true }),
    p({ slug: 'onions', nameAr: 'بصل أحمر هندي', nameEn: 'Red Onion', descriptionAr: 'بصل أحمر بطعم حاد قليلاً، أساس كل طبق ساخن.', categorySlug: 'vegetables', price: 4.25, oldPrice: 6, unit: 'كيلو', rating: 4.4, ratingCount: 560, image: 'img/products/onions.jpg', badge: '', stockLeft: 30, stockTotal: 80 }),
    p({ slug: 'lettuce', nameAr: 'خس رومي أخضر', nameEn: 'Romaine Lettuce', descriptionAr: 'خس رومي بأوراق خضراء طويلة ومقرمشة، مغسول ومجهز.', categorySlug: 'vegetables', price: 3.75, oldPrice: 5, unit: 'حبة', rating: 4.5, ratingCount: 240, image: 'img/products/lettuce.jpg', badge: '', stockLeft: 12, stockTotal: 40 }),
    p({ slug: 'carrots', nameAr: 'جزر طازج مقرمش', nameEn: 'Fresh Carrots', descriptionAr: 'جزر برتقالي حلو بنكهة ترابية خفيفة، مع أوراقه الطازجة.', categorySlug: 'vegetables', price: 4.9, oldPrice: 6.5, unit: 'كيلو', rating: 4.6, ratingCount: 330, image: 'img/products/carrots.jpg', badge: '', stockLeft: 19, stockTotal: 50 }),
    p({ slug: 'capsicum', nameAr: 'فلفل حلو مشكل', nameEn: 'Sweet Bell Peppers', descriptionAr: 'فلفل أحمر وأصفر وأخضر، حلو المذاق وغني بفيتامين سي.', categorySlug: 'vegetables', price: 8.25, oldPrice: 10.75, unit: 'كيلو', rating: 4.7, ratingCount: 390, image: 'img/products/capsicum.jpg', badge: 'جديد', badgeTone: 'green', stockLeft: 10, stockTotal: 40, featured: true }),

    p({ slug: 'toast', nameAr: 'خبز توست أبيض طازج', nameEn: 'Fresh White Toast', descriptionAr: 'شرائح توست طازجة وطرية، مخبوزة هذا الصباح في مخبز الفرع.', categorySlug: 'bakery', price: 6, oldPrice: 8.5, unit: 'رغيف', rating: 4.6, ratingCount: 640, image: 'img/products/toast.jpg', badge: '', stockLeft: 14, stockTotal: 45 }),
    p({ slug: 'croissant', nameAr: 'كرواسون زبدة فرنسي', nameEn: 'French Butter Croissant', descriptionAr: 'كرواسون بطبقات هشة وزبدة فرنسية، يُخبز ثلاث مرات يومياً.', categorySlug: 'bakery', price: 12, oldPrice: 15, unit: '4 حبات', rating: 4.8, ratingCount: 520, image: 'img/products/croissant.jpg', badge: 'الأكثر مبيعاً', badgeTone: 'orange', stockLeft: 8, stockTotal: 36, featured: true }),
    p({ slug: 'cake', nameAr: 'كيك شوكولاتة بلجيكي', nameEn: 'Belgian Chocolate Cake', descriptionAr: 'قطعة كيك شوكولاتة بلجيكية غنية مع كريمة ناعمة.', categorySlug: 'bakery', price: 45, oldPrice: 55, unit: 'كيكة', rating: 4.9, ratingCount: 310, image: 'img/products/cake.jpg', badge: '', stockLeft: 5, stockTotal: 20 }),
    p({ slug: 'arabic-bread', nameAr: 'خبز عربي من التنور', nameEn: 'Tannour Arabic Bread', descriptionAr: 'خبز عربي رقيق طازج من التنور، خمسة أرغفة في كيس ورقي.', categorySlug: 'bakery', price: 4, oldPrice: 5.5, unit: '5 أرغفة', rating: 4.7, ratingCount: 980, image: 'img/products/arabic-bread.jpg', badge: 'طازج اليوم', badgeTone: 'green', stockLeft: 26, stockTotal: 70 }),

    p({ slug: 'beef-steak', nameAr: 'ستيك لحم بقري طازج', nameEn: 'Fresh Beef Steak', descriptionAr: 'قطع ستيك بقري مختارة بسماكة متوسطة، جاهزة للشوي.', categorySlug: 'meat', price: 24, oldPrice: 45, unit: 'كيلو', rating: 4.8, ratingCount: 1000, image: 'img/products/beef-steak.jpg', badge: 'الأكثر مبيعاً', badgeTone: 'orange', stockLeft: 7, stockTotal: 30, featured: true }),
    p({ slug: 'chicken-breast', nameAr: 'صدور دجاج طازجة منزوعة العظم', nameEn: 'Fresh Boneless Chicken Breast', descriptionAr: 'صدور دجاج طازجة يومياً، منزوعة العظم والجلد ومقطعة جاهزة.', categorySlug: 'meat', price: 19.5, oldPrice: 26, unit: 'كيلو', rating: 4.7, ratingCount: 720, image: 'img/products/chicken-breast.jpg', badge: '', stockLeft: 13, stockTotal: 45, featured: true }),
    p({ slug: 'lamb-chops', nameAr: 'ريش غنم طازجة', nameEn: 'Fresh Lamb Chops', descriptionAr: 'ريش غنم طازجة بتقطيع سميك، مثالية للشوي على الفحم.', categorySlug: 'meat', price: 38, oldPrice: 46, unit: 'كيلو', rating: 4.8, ratingCount: 410, image: 'img/products/lamb-chops.jpg', badge: '', stockLeft: 6, stockTotal: 24 }),
    p({ slug: 'minced-beef', nameAr: 'لحم بقري مفروم طازج', nameEn: 'Fresh Minced Beef', descriptionAr: 'لحم بقري مفروم خشناً، قليل الدهن ومناسب للكفتة والبرجر.', categorySlug: 'meat', price: 22.5, oldPrice: 29, unit: 'كيلو', rating: 4.6, ratingCount: 530, image: 'img/products/minced-beef.jpg', badge: '', stockLeft: 9, stockTotal: 35 }),

    p({ slug: 'salmon', nameAr: 'سلمون نرويجي فيليه', nameEn: 'Norwegian Salmon Fillet', descriptionAr: 'فيليه سلمون نرويجي طازج بقطع متساوٍ، غني بأوميغا 3.', categorySlug: 'fish', price: 34, oldPrice: 42, unit: 'كيلو', rating: 4.8, ratingCount: 460, image: 'img/products/salmon.jpg', badge: 'طازج من البحر', badgeTone: 'red', stockLeft: 8, stockTotal: 28, featured: true }),
    p({ slug: 'hammour', nameAr: 'سمك هامور طازج', nameEn: 'Fresh Hammour Fish', descriptionAr: 'هامور طازج كامل، يُنظّف ويُقطّع حسب طلبك عند التوصيل.', categorySlug: 'fish', price: 28.5, oldPrice: 36, unit: 'كيلو', rating: 4.7, ratingCount: 290, image: 'img/products/hammour.jpg', badge: '', stockLeft: 5, stockTotal: 22 }),
    p({ slug: 'shrimp', nameAr: 'روبيان جامبو طازج', nameEn: 'Fresh Jumbo Shrimp', descriptionAr: 'روبيان جامبو طازج على الثلج، بحجم كبير وقوام متماسك.', categorySlug: 'fish', price: 42, oldPrice: 52, unit: 'كيلو', rating: 4.9, ratingCount: 180, image: 'img/products/shrimp.jpg', badge: 'كمية محدودة', badgeTone: 'red', stockLeft: 4, stockTotal: 20, featured: true }),

    p({ slug: 'orange-juice', nameAr: 'عصير برتقال طبيعي 100%', nameEn: '100% Natural Orange Juice', descriptionAr: 'عصير برتقال طبيعي بدون سكر مضاف، معصور اليوم.', categorySlug: 'drinks', price: 7.5, oldPrice: 9.75, unit: '1 لتر', rating: 4.7, ratingCount: 610, image: 'img/products/orange-juice.jpg', badge: '', stockLeft: 17, stockTotal: 50 }),
    p({ slug: 'laban', nameAr: 'لبن طازج كامل الدسم', nameEn: 'Fresh Full Fat Laban', descriptionAr: 'لبن طازج كامل الدسم ببرودة مثالية، من مزارع محلية.', categorySlug: 'drinks', price: 3.25, oldPrice: 4.5, unit: '1 لتر', rating: 4.6, ratingCount: 880, image: 'img/products/laban.jpg', badge: '', stockLeft: 24, stockTotal: 60 }),
    p({ slug: 'sparkling-water', nameAr: 'مياه فوارة بنكهة الليمون', nameEn: 'Lemon Sparkling Water', descriptionAr: 'مياه فوارة بنكهة الليمون الطبيعي، بدون سكر أو سعرات.', categorySlug: 'drinks', price: 2, oldPrice: 3, unit: '330 مل', rating: 4.5, ratingCount: 340, image: 'img/products/sparkling-water.jpg', badge: '', stockLeft: 40, stockTotal: 90 }),
    p({ slug: 'mango-juice', nameAr: 'عصير مانجو استوائي', nameEn: 'Tropical Mango Juice', descriptionAr: 'عصير مانجو كثيف بنكهة استوائية، يُقدّم بارداً.', categorySlug: 'drinks', price: 8, oldPrice: 10.5, unit: '1 لتر', rating: 4.8, ratingCount: 400, image: 'img/products/mango-juice.jpg', badge: 'جديد', badgeTone: 'green', stockLeft: 12, stockTotal: 40 }),

    p({ slug: 'mixed-nuts', nameAr: 'مكسرات مشكلة محمصة', nameEn: 'Roasted Mixed Nuts', descriptionAr: 'خلطة مكسرات محمصة: كاجو ولوز وفستق وبندق.', categorySlug: 'nuts', price: 32, oldPrice: 40, unit: '500 غ', rating: 4.8, ratingCount: 350, image: 'img/products/mixed-nuts.jpg', badge: 'الأكثر مبيعاً', badgeTone: 'orange', stockLeft: 9, stockTotal: 30, featured: true }),
    p({ slug: 'almonds', nameAr: 'لوز مقشر محمص', nameEn: 'Roasted Peeled Almonds', descriptionAr: 'لوز مقشر محمص بقليل من الملح، مقرمش وطازج.', categorySlug: 'nuts', price: 26, oldPrice: 33, unit: '500 غ', rating: 4.7, ratingCount: 260, image: 'img/products/almonds.jpg', badge: '', stockLeft: 11, stockTotal: 35 }),

    p({ slug: 'milk', nameAr: 'حليب طازج كامل الدسم', nameEn: 'Fresh Full Fat Milk', descriptionAr: 'حليب طازج كامل الدسم مبستر، من مزارع محلية معتمدة.', categorySlug: 'dairy', price: 5.5, oldPrice: 7, unit: '2 لتر', rating: 4.7, ratingCount: 1500, image: 'img/products/milk.jpg', badge: '', stockLeft: 28, stockTotal: 80 }),
    p({ slug: 'cheese', nameAr: 'جبن غودا مقطع', nameEn: 'Gouda Cheese Wedge', descriptionAr: 'جبن غودا بقوام كريمي ونكهة غنية، مقطع وجاهز للتقديم.', categorySlug: 'dairy', price: 14, oldPrice: 18, unit: '400 غ', rating: 4.6, ratingCount: 420, image: 'img/products/cheese.jpg', badge: '', stockLeft: 10, stockTotal: 35 }),
    p({ slug: 'eggs', nameAr: 'بيض مزارع طازج', nameEn: 'Fresh Farm Eggs', descriptionAr: 'بيض بني من مزارع محلية، معبأ في كرتون يحمي البيض.', categorySlug: 'dairy', price: 13.5, oldPrice: 16, unit: '30 بيضة', rating: 4.8, ratingCount: 1100, image: 'img/products/eggs.jpg', badge: 'طازج اليوم', badgeTone: 'green', stockLeft: 16, stockTotal: 50, featured: true })
  ];

  const branches = [
    { slug: 'olaya', nameAr: 'فرع العليا', city: 'الرياض', addressAr: 'طريق العليا العام، حي السليمانية، الرياض 12241', phone: '011 465 8890', hours: 'من 7:00 ص إلى 12:00 منتصف الليل', deliveryMinutes: 30, image: 'img/branches/branch-2.jpg' },
    { slug: 'malqa', nameAr: 'فرع الملقا', city: 'الرياض', addressAr: 'شارع أنس بن مالك، حي الملقا، الرياض 13521', phone: '011 492 3310', hours: 'من 7:00 ص إلى 1:00 ص', deliveryMinutes: 35, image: 'img/branches/branch-3.jpg' },
    { slug: 'corniche', nameAr: 'فرع الكورنيش', city: 'جدة', addressAr: 'كورنيش جدة، حي الشاطئ، جدة 23611', phone: '012 606 4477', hours: 'من 8:00 ص إلى 12:00 منتصف الليل', deliveryMinutes: 45, image: 'img/branches/branch-1.jpg' }
  ];

  const offers = [
    { slug: 'first-order', titleAr: 'خصم 25% على أول طلب', subtitleAr: 'استخدم كود SALLATLY25 عند إتمام الطلب واستلم بقالتك في اليوم نفسه.', ctaAr: 'تسوق العرض', href: '#products', image: 'img/offers/offer-1.jpg', tone: 'green' },
    { slug: 'weekly-box', titleAr: 'صندوق الخضار الأسبوعي', subtitleAr: 'خضار وفواكه مختارة تكفي أسبوعاً كاملاً لعائلة من أربعة أفراد.', ctaAr: 'اعرف أكثر', href: '#products', image: 'img/offers/offer-2.jpg', tone: 'cream' }
  ];

  const reviews = [
    { slug: 'noura', name: 'نورة العتيبي', city: 'الرياض', rating: 5, textAr: 'الخضار وصلت أطزج من السوق، والتوصيل في نصف ساعة بالضبط.', dateAr: 'قبل 3 أيام', avatar: 'img/reviews/review-1.jpg' },
    { slug: 'abdullah', name: 'عبدالله الشهري', city: 'جدة', rating: 5, textAr: 'طلبت اللحوم والسمك، التغليف نظيف والتبريد ممتاز. صار طلبي الأسبوعي.', dateAr: 'قبل أسبوع', avatar: 'img/reviews/review-2.jpg' },
    { slug: 'reem', name: 'ريم القحطاني', city: 'الرياض', rating: 4, textAr: 'الأسعار أفضل من التطبيقات الثانية، والفراولة كانت حلوة فعلاً.', dateAr: 'قبل 10 أيام', avatar: 'img/reviews/review-3.jpg' }
  ];

  const users = [
    { id: 'usr_demo', name: 'عمر عبدالعزيز', email: 'omar@sallatly.sa', phone: '+966 55 214 8890', password: 'Sallatly123', role: 'customer' },
    { id: 'usr_admin', name: 'إدارة سلّتي', email: 'admin@sallatly.sa', phone: '+966 11 465 8890', password: 'Admin1234', role: 'admin' }
  ];

  const site = {
    nameEn: 'Sallatly',
    nameAr: 'سلّتي',
    taglineAr: 'بقالة طازجة إلى باب منزلك',
    phone: '920 011 480',
    whatsapp: '+966 55 214 8890',
    email: 'care@sallatly.sa',
    hours: 'يومياً من 7 صباحاً حتى منتصف الليل',
    freeDeliveryOver: 99,
    deliveryFee: 15,
    currencyAr: 'ر.س',
    currencyCode: 'SAR',
    cities: ['الرياض', 'جدة', 'الدمام', 'مكة المكرمة', 'المدينة المنورة'],
    stats: [
      { value: '40 دقيقة', labelAr: 'متوسط التوصيل' },
      { value: 'أكثر من 18 ألف', labelAr: 'طلب مكتمل' },
      { value: '3 فروع', labelAr: 'في الرياض وجدة' },
      { value: '4.8 من 5', labelAr: 'تقييم العملاء' }
    ],
    nav: [
      { labelAr: 'الرئيسية', href: '#top' },
      { labelAr: 'تسوق حسب الفئات', href: '#categories' },
      { labelAr: 'المنتجات', href: '#products' },
      { labelAr: 'العروض', href: '#offers' },
      { labelAr: 'الفروع', href: '#branches' },
      { labelAr: 'تواصل معنا', href: '#contact' }
    ]
  };

  const catalog = { site, categories, products, branches, offers, reviews, users };
  if (typeof module !== 'undefined' && module.exports) module.exports = catalog;
  root.SALLATLY_CATALOG = catalog;
})(typeof window !== 'undefined' ? window : globalThis);
