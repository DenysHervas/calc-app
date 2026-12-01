/**
 * Калькулятор стоимости доставки по Украине
 * 
 * Правила расчета:
 * 1. Тариф динамически рассчитывается от цены 1 литра дизельного топлива (ДТ).
 *    По умолчанию: 92.40 грн/л. Пользователь может изменить вручную или
 *    получить актуальную цену через кнопку "Обновить цену топлива".
 *    Коэффициенты по типу авто:
 *    - Еврофуры:        Цена ДТ × 1.0000 (100%)
 *    - Крупнотоннажные: Цена ДТ × 0.8333 (~83.33%)
 *    - Среднетоннажные: Цена ДТ × 0.6667 (~66.67%)
 *    - Малотоннажные:   Цена ДТ × 0.5556 (~55.56%)
 *    Итого с НДС = Расстояние (км) × Тариф_машины
 *    Итого без НДС = Итого с НДС / 1.2
 * 
 * 2. Автоматический подбор авто:
 *    - Минимально необходимый тип авто, подходящий И по весу, И по габаритам.
 *    - Если хоть 1 параметр превышен, авто повышается до подходящего.
 *    - Еврофура макс: Вес 22 т, Длина 13.6 м, Ширина 2.4 м, Высота 2.4 м.
 *    - Если больше Еврофуры -> Предупреждение о негабаритном грузе.
 * 
 * 3. Предупреждение про вес < 1т:
 *    - Большой, заметный и яркий баннер с рекомендацией почтовых служб / догруза.
 * 
 * 4. База городов:
 *    - Расширенная база районных и областных центров по всем областям Украины.
 *    - Маршруты строго по территории Украины (с разрешенным участком М15 через Паланку).
 */

// 1. РАСШИРЕННАЯ БАЗА ОБЛАСТЕЙ И ГОРОДОВ УКРАИНЫ
const UKRAINE_REGIONS = [
  {
    id: 'kyiv-reg',
    name: 'г. Киев и Киевская обл.',
    cities: [
      { id: 'kyiv', name: 'Киев (Київ)', lat: 50.4501, lng: 30.5234 },
      { id: 'bila-tserkva', name: 'Белая Церковь (Біла Церква)', lat: 49.7989, lng: 30.1153 },
      { id: 'brovary', name: 'Бровары (Бровари)', lat: 50.5113, lng: 30.7901 },
      { id: 'boryspil', name: 'Борисполь (Бориспіль)', lat: 50.3444, lng: 30.9536 },
      { id: 'irpin', name: 'Ирпень (Ірпінь)', lat: 50.5215, lng: 30.2458 },
      { id: 'bucha', name: 'Буча (Буча)', lat: 50.5433, lng: 30.2189 },
      { id: 'fastiv', name: 'Фастов (Фастів)', lat: 50.0781, lng: 29.9158 },
      { id: 'vasylkiv', name: 'Васильков (Васильків)', lat: 50.1783, lng: 30.3164 },
      { id: 'vyshhorod', name: 'Вышгород (Вишгород)', lat: 50.5847, lng: 30.4900 },
      { id: 'obukhiv', name: 'Обухов (Обухів)', lat: 50.1172, lng: 30.6231 },
      { id: 'pereiaslav', name: 'Переяслав (Переяслав)', lat: 50.0650, lng: 31.4450 },
      { id: 'yahotyn', name: 'Яготин (Яготин)', lat: 50.2561, lng: 31.7778 },
      { id: 'skvyra', name: 'Сквира (Сквира)', lat: 49.7333, lng: 29.6833 }
    ]
  },
  {
    id: 'odesa-reg',
    name: 'Одесская обл.',
    cities: [
      { id: 'odesa', name: 'Одесса (Одеса)', lat: 46.4825, lng: 30.7233 },
      { id: 'izmail', name: 'Измаил (Ізмаїл)', lat: 45.3517, lng: 28.8358 },
      { id: 'chornomorsk', name: 'Черноморск (Чорноморськ)', lat: 46.3014, lng: 30.6569 },
      { id: 'bilhorod-dnistrovskyi', name: 'Белгород-Днестровский (Білгород-Дністровський)', lat: 46.1928, lng: 30.3447 },
      { id: 'podilsk', name: 'Подольск (Подільськ)', lat: 47.7428, lng: 29.5350 },
      { id: 'yuzhne', name: 'Южное (Південне)', lat: 46.6225, lng: 31.1008 },
      { id: 'kiliya', name: 'Килия (Кілія)', lat: 45.4633, lng: 29.2633 },
      { id: 'reni', name: 'Рени (Рені)', lat: 45.4542, lng: 28.2736 },
      { id: 'bolhrad', name: 'Болград (Болград)', lat: 45.6828, lng: 28.6139 },
      { id: 'artsyz', name: 'Арциз (Арциз)', lat: 45.9936, lng: 29.4183 },
      { id: 'balta', name: 'Балта (Балта)', lat: 47.9353, lng: 29.6208 }
    ]
  },
  {
    id: 'dnipro-reg',
    name: 'Днепропетровская обл.',
    cities: [
      { id: 'dnipro', name: 'Днепр (Дніпро)', lat: 48.4647, lng: 35.0462 },
      { id: 'kryvyi-rih', name: 'Кривой Рог (Кривий Ріг)', lat: 47.9105, lng: 33.3918 },
      { id: 'kamianske', name: 'Каменское (Кам’янське)', lat: 48.5167, lng: 34.6167 },
      { id: 'nikopol', name: 'Никополь (Нікополь)', lat: 47.5759, lng: 34.3986 },
      { id: 'pavlohrad', name: 'Павлоград (Павлоград)', lat: 48.5342, lng: 35.8698 },
      { id: 'novomoskovsk', name: 'Новомосковск (Самар)', lat: 48.6319, lng: 35.2269 },
      { id: 'zhovti-vody', name: 'Желтые Воды (Жовті Води)', lat: 48.3478, lng: 33.5042 },
      { id: 'marhanets', name: 'Марганец (Марганець)', lat: 47.6439, lng: 34.6289 },
      { id: 'synelnykove', name: 'Синельниково (Синельникове)', lat: 48.3228, lng: 35.5186 }
    ]
  },
  {
    id: 'kharkiv-reg',
    name: 'Харьковская обл.',
    cities: [
      { id: 'kharkiv', name: 'Харьков (Харків)', lat: 49.9935, lng: 36.2304 },
      { id: 'lozova', name: 'Лозовая (Лозова)', lat: 48.8906, lng: 36.3167 },
      { id: 'izium', name: 'Изюм (Ізюм)', lat: 49.2081, lng: 37.2831 },
      { id: 'chuhuiv', name: 'Чугуев (Чугуїв)', lat: 49.8356, lng: 36.6858 },
      { id: 'kupiansk', name: 'Купянск (Куп’янськ)', lat: 49.7078, lng: 37.6169 },
      { id: 'balakliia', name: 'Балаклея (Балаклія)', lat: 49.4608, lng: 36.8625 },
      { id: 'krasnohrad', name: 'Красноград (Красноград)', lat: 49.3736, lng: 35.4558 },
      { id: 'bohodukhiv', name: 'Богодухов (Богодухів)', lat: 50.1639, lng: 35.5250 }
    ]
  },
  {
    id: 'lviv-reg',
    name: 'Львовская обл.',
    cities: [
      { id: 'lviv', name: 'Львов (Львів)', lat: 49.8397, lng: 24.0297 },
      { id: 'drogobych', name: 'Дрогобыч (Дрогобич)', lat: 49.3514, lng: 23.5061 },
      { id: 'stryi', name: 'Стрый (Стрий)', lat: 49.2558, lng: 23.8517 },
      { id: 'chervonohrad', name: 'Шептицкий / Червоноград', lat: 50.3872, lng: 24.2308 },
      { id: 'sambir', name: 'Самбор (Самбір)', lat: 49.5183, lng: 23.1975 },
      { id: 'truskavets', name: 'Трускавец (Трускавець)', lat: 49.2783, lng: 23.5050 },
      { id: 'boryslav', name: 'Борислав (Борислав)', lat: 49.2889, lng: 23.4181 },
      { id: 'zolochiv', name: 'Золочев (Золочів)', lat: 49.8067, lng: 24.8967 },
      { id: 'brody', name: 'Броды (Броди)', lat: 50.0850, lng: 25.1489 },
      { id: 'yavoriv', name: 'Яворов (Яворів)', lat: 49.9467, lng: 23.3933 }
    ]
  },
  {
    id: 'poltava-reg',
    name: 'Полтавская обл.',
    cities: [
      { id: 'poltava', name: 'Полтава (Полтава)', lat: 49.5883, lng: 34.5514 },
      { id: 'kremenchuk', name: 'Кременчуг (Кременчук)', lat: 49.0630, lng: 33.4040 },
      { id: 'horishni-plavni', name: 'Горишние Плавни (Горішні Плавні)', lat: 49.0117, lng: 33.6450 },
      { id: 'lubny', name: 'Лубны (Лубни)', lat: 50.0150, lng: 32.9961 },
      { id: 'myrhorod', name: 'Миргород (Миргород)', lat: 49.9658, lng: 33.6125 },
      { id: 'hadiach', name: 'Гадяч (Гадяч)', lat: 50.3667, lng: 33.9833 },
      { id: 'pyriatyn', name: 'Пирятин (Пирятин)', lat: 50.2417, lng: 32.5028 }
    ]
  },
  {
    id: 'vinnytsia-reg',
    name: 'Винницкая обл.',
    cities: [
      { id: 'vinnytsia', name: 'Винница (Вінниця)', lat: 49.2331, lng: 28.4682 },
      { id: 'zhmerynka', name: 'Жмеринка (Жмеринка)', lat: 49.0378, lng: 28.1106 },
      { id: 'mohyliv-podilskyi', name: 'Могилев-Подольский (Могилів-Подільський)', lat: 48.4558, lng: 27.7942 },
      { id: 'koziatyn', name: 'Казатин (Козятин)', lat: 49.7153, lng: 28.8353 },
      { id: 'ladyzhyn', name: 'Ладыжин (Ладижин)', lat: 48.6933, lng: 29.2433 },
      { id: 'khmilnyk', name: 'Хмельник (Хмільник)', lat: 49.5567, lng: 27.9578 },
      { id: 'haisyn', name: 'Гайсин (Гайсин)', lat: 48.8106, lng: 29.3847 },
      { id: 'bar', name: 'Бар (Бар)', lat: 49.0764, lng: 27.6828 }
    ]
  },
  {
    id: 'volyn-reg',
    name: 'Волынская обл.',
    cities: [
      { id: 'lutsk', name: 'Луцк (Луцьк)', lat: 50.7472, lng: 25.3254 },
      { id: 'kovel', name: 'Ковель (Ковель)', lat: 51.2189, lng: 24.7178 },
      { id: 'novovolynsk', name: 'Нововолынск (Нововолинськ)', lat: 50.7303, lng: 24.1611 },
      { id: 'volodymyr', name: 'Владимир (Володимир)', lat: 50.8486, lng: 24.3222 },
      { id: 'kivertsi', name: 'Киверцы (Ківерці)', lat: 50.8333, lng: 25.4667 }
    ]
  },
  {
    id: 'donetsk-reg',
    name: 'Донецкая обл.',
    cities: [
      { id: 'kramatorsk', name: 'Краматорск (Краматорськ)', lat: 48.7389, lng: 37.5844 },
      { id: 'sloviansk', name: 'Славянск (Слов’янськ)', lat: 48.8530, lng: 37.6067 },
      { id: 'pokrovsk', name: 'Покровск (Покровськ)', lat: 48.2828, lng: 37.1794 },
      { id: 'kostiantynivka', name: 'Константиновка (Костянтинівка)', lat: 48.5333, lng: 37.7167 },
      { id: 'bakhmut', name: 'Бахмут (Бахмут)', lat: 48.5947, lng: 38.0006 },
      { id: 'mariupol', name: 'Мариуполь (Маріуполь)', lat: 47.0971, lng: 37.5434 },
      { id: 'druzhkivka', name: 'Дружковка (Дружківка)', lat: 48.6186, lng: 37.5264 }
    ]
  },
  {
    id: 'zhytomyr-reg',
    name: 'Житомирская обл.',
    cities: [
      { id: 'zhytomyr', name: 'Житомир (Житомир)', lat: 50.2547, lng: 28.6587 },
      { id: 'berdychiv', name: 'Бердичев (Бердичів)', lat: 49.8966, lng: 28.5833 },
      { id: 'korosten', name: 'Коростень (Коростень)', lat: 50.9497, lng: 28.6472 },
      { id: 'zvyagel', name: 'Звягель (Звягель)', lat: 50.5833, lng: 27.6333 },
      { id: 'malyn', name: 'Малин (Малин)', lat: 50.7717, lng: 29.2394 }
    ]
  },
  {
    id: 'zakarpattia-reg',
    name: 'Закарпатская обл.',
    cities: [
      { id: 'uzhhorod', name: 'Ужгород (Ужгород)', lat: 48.6208, lng: 22.2879 },
      { id: 'mukachevo', name: 'Мукачево (Мукачево)', lat: 48.4412, lng: 22.7178 },
      { id: 'khust', name: 'Хуст (Хуст)', lat: 48.1750, lng: 23.2989 },
      { id: 'berehove', name: 'Берегово (Берегове)', lat: 48.2078, lng: 22.6453 },
      { id: 'vynohradiv', name: 'Виноградов (Виноградів)', lat: 48.1408, lng: 23.0336 },
      { id: 'svaliava', name: 'Свалява (Свалява)', lat: 48.5475, lng: 22.9864 },
      { id: 'rakhiv', name: 'Рахов (Рахів)', lat: 48.0558, lng: 24.2056 }
    ]
  },
  {
    id: 'zaporizhzhia-reg',
    name: 'Запорожская обл.',
    cities: [
      { id: 'zaporizhzhia', name: 'Запорожье (Запоріжжя)', lat: 47.8388, lng: 35.1396 },
      { id: 'melitopol', name: 'Мелитополь (Мелітополь)', lat: 46.8550, lng: 35.3587 },
      { id: 'berdyansk', name: 'Бердянск (Бердянськ)', lat: 46.7556, lng: 36.7889 },
      { id: 'enerhodar', name: 'Энергодар (Енергодар)', lat: 47.4989, lng: 34.6569 },
      { id: 'tokmak', name: 'Токмак (Токмак)', lat: 47.2514, lng: 35.7042 }
    ]
  },
  {
    id: 'ivano-frankivsk-reg',
    name: 'Ивано-Франковская обл.',
    cities: [
      { id: 'ivano-frankivsk', name: 'Ивано-Франковск (Івано-Франківськ)', lat: 48.9226, lng: 24.7111 },
      { id: 'kalush', name: 'Калуш (Калуш)', lat: 49.0439, lng: 24.3619 },
      { id: 'kolomyia', name: 'Коломыя (Коломия)', lat: 48.5306, lng: 25.0403 },
      { id: 'nadvirna', name: 'Надворная (Надвірна)', lat: 48.6328, lng: 24.5847 },
      { id: 'dolyna', name: 'Долина (Долина)', lat: 48.9717, lng: 24.0117 },
      { id: 'yaremche', name: 'Яремче (Яремче)', lat: 48.4592, lng: 24.5564 }
    ]
  },
  {
    id: 'kropyvnytskyi-reg',
    name: 'Кировоградская обл.',
    cities: [
      { id: 'kropyvnytskyi', name: 'Кропивницкий (Кропивницький)', lat: 48.5079, lng: 32.2623 },
      { id: 'oleksandriia', name: 'Александрия (Олександрія)', lat: 48.6697, lng: 33.1158 },
      { id: 'svitlovodsk', name: 'Светловодск (Світловодськ)', lat: 49.0531, lng: 33.2081 },
      { id: 'znamianka', name: 'Знаменка (Знам’янка)', lat: 48.7139, lng: 32.6739 },
      { id: 'novoukrainka', name: 'Новоукраинка (Новоукраїнка)', lat: 48.3183, lng: 31.5283 }
    ]
  },
  {
    id: 'luhansk-reg',
    name: 'Луганская обл.',
    cities: [
      { id: 'sievierodonetsk', name: 'Северодонецк (Сєвєродонецьк)', lat: 48.9481, lng: 38.4914 },
      { id: 'lysychansk', name: 'Лисичанск (Лисичанськ)', lat: 48.9064, lng: 38.4303 },
      { id: 'luhansk', name: 'Луганск (Луганськ)', lat: 48.5740, lng: 39.3078 },
      { id: 'rubizhne', name: 'Рубежное (Рубіжне)', lat: 49.0117, lng: 38.3750 }
    ]
  },
  {
    id: 'mykolaiv-reg',
    name: 'Николаевская обл.',
    cities: [
      { id: 'mykolaiv', name: 'Николаев (Миколаїв)', lat: 46.9750, lng: 31.9946 },
      { id: 'pervomaisk', name: 'Первомайск (Первомайськ)', lat: 48.0439, lng: 30.8500 },
      { id: 'voznesensk', name: 'Вознесенск (Вознесенськ)', lat: 47.5622, lng: 31.3325 },
      { id: 'yuzhnoukrainsk', name: 'Южноукраинск (Південноукраїнськ)', lat: 47.8219, lng: 31.1764 },
      { id: 'ochakiv', name: 'Очаков (Очаків)', lat: 46.6178, lng: 31.5494 }
    ]
  },
  {
    id: 'rivne-reg',
    name: 'Ровненская обл.',
    cities: [
      { id: 'rivne', name: 'Ровно (Рівне)', lat: 50.6199, lng: 26.2516 },
      { id: 'varash', name: 'Вараш (Вараш)', lat: 51.3436, lng: 25.8572 },
      { id: 'dubno', name: 'Дубно (Дубно)', lat: 50.4189, lng: 25.7339 },
      { id: 'sarny', name: 'Сарны (Сарни)', lat: 51.3325, lng: 26.6083 },
      { id: 'kostopil', name: 'Костополь (Костопіль)', lat: 50.8833, lng: 26.4500 },
      { id: 'ostroh', name: 'Острог (Острог)', lat: 50.3297, lng: 26.5161 }
    ]
  },
  {
    id: 'sumy-reg',
    name: 'Сумская обл.',
    cities: [
      { id: 'sumy', name: 'Сумы (Суми)', lat: 50.9077, lng: 34.7981 },
      { id: 'konotop', name: 'Конотоп (Конотоп)', lat: 51.2403, lng: 33.2036 },
      { id: 'shostka', name: 'Шостка (Шостка)', lat: 51.8631, lng: 33.4864 },
      { id: 'okhtyrka', name: 'Ахтырка (Охтирка)', lat: 50.3106, lng: 34.8989 },
      { id: 'romny', name: 'Ромны (Ромни)', lat: 50.7483, lng: 33.4739 },
      { id: 'hlukhiv', name: 'Глухов (Глухів)', lat: 51.6811, lng: 33.9111 }
    ]
  },
  {
    id: 'ternopil-reg',
    name: 'Тернопольская обл.',
    cities: [
      { id: 'ternopil', name: 'Тернополь (Тернопіль)', lat: 49.5535, lng: 25.5948 },
      { id: 'chortkiv', name: 'Чортков (Чортків)', lat: 49.0167, lng: 25.7833 },
      { id: 'kremenets', name: 'Кременец (Кременець)', lat: 50.1044, lng: 25.7275 },
      { id: 'berezhany', name: 'Бережаны (Бережани)', lat: 49.4442, lng: 24.9367 }
    ]
  },
  {
    id: 'kherson-reg',
    name: 'Херсонская обл.',
    cities: [
      { id: 'kherson', name: 'Херсон (Херсон)', lat: 46.6354, lng: 32.6169 },
      { id: 'nova-kakhovka', name: 'Новая Каховка (Нова Каховка)', lat: 46.7508, lng: 33.3606 },
      { id: 'kakhovka', name: 'Каховка (Каховка)', lat: 46.8125, lng: 33.4758 },
      { id: 'skadovsk', name: 'Скадовск (Скадовськ)', lat: 46.1189, lng: 32.9158 },
      { id: 'henichesk', name: 'Геническ (Генічеськ)', lat: 46.1764, lng: 34.8050 }
    ]
  },
  {
    id: 'khmelnytskyi-reg',
    name: 'Хмельницкая обл.',
    cities: [
      { id: 'khmelnytskyi', name: 'Хмельницкий (Хмельницький)', lat: 49.4230, lng: 26.9871 },
      { id: 'kamianets-podilskyi', name: 'Каменец-Подольский (Кам’янець-Подільський)', lat: 48.6833, lng: 26.5833 },
      { id: 'shepetivka', name: 'Шепетовка (Шепетівка)', lat: 50.1806, lng: 27.0667 },
      { id: 'netishyn', name: 'Нетешин (Нетішин)', lat: 50.3333, lng: 26.6500 },
      { id: 'slavuta', name: 'Славута (Славута)', lat: 50.3017, lng: 26.8683 },
      { id: 'starokostiantyniv', name: 'Староконстантинов (Старокостянтинів)', lat: 49.7561, lng: 27.2208 }
    ]
  },
  {
    id: 'cherkasy-reg',
    name: 'Черкасская обл.',
    cities: [
      { id: 'cherkasy', name: 'Черкассы (Черкаси)', lat: 49.4444, lng: 32.0598 },
      { id: 'uman', name: 'Умань (Умань)', lat: 48.7484, lng: 30.2218 },
      { id: 'smila', name: 'Смела (Сміла)', lat: 49.2217, lng: 31.8708 },
      { id: 'zolotonosha', name: 'Золотоноша (Золотоноша)', lat: 49.6694, lng: 32.0436 },
      { id: 'kaniv', name: 'Канев (Канів)', lat: 49.7547, lng: 31.4581 },
      { id: 'korsun-shevchenkivskyi', name: 'Корсунь-Шевченковский', lat: 49.4289, lng: 31.2789 }
    ]
  },
  {
    id: 'chernivtsi-reg',
    name: 'Черновицкая обл.',
    cities: [
      { id: 'chernivtsi', name: 'Черновцы (Чернівці)', lat: 48.2921, lng: 25.9358 },
      { id: 'storozhynets', name: 'Сторожинец (Сторожинець)', lat: 48.1611, lng: 25.7194 },
      { id: 'novodnistrovsk', name: 'Новоднестровск (Новодністровськ)', lat: 48.5833, lng: 27.4333 },
      { id: 'khotyn', name: 'Хотин (Хотин)', lat: 48.5083, lng: 26.4917 }
    ]
  },
  {
    id: 'chernihiv-reg',
    name: 'Черниговская обл.',
    cities: [
      { id: 'chernihiv', name: 'Чернигов (Чернігів)', lat: 51.4982, lng: 31.2893 },
      { id: 'nizhyn', name: 'Нежин (Ніжин)', lat: 51.0478, lng: 31.8867 },
      { id: 'pryluki', name: 'Прилуки (Прилуки)', lat: 50.5958, lng: 32.3889 },
      { id: 'bakhmach', name: 'Бахмач (Бахмач)', lat: 51.1808, lng: 32.8272 },
      { id: 'novhorod-siverskyi', name: 'Новгород-Северский', lat: 52.0083, lng: 33.2722 }
    ]
  }
];

// 2. СЕТКА АВТОТРАНСПОРТА (параметры вместимости; тариф рассчитывается динамически от цены ДТ)
const VEHICLES = {
  small: {
    id: 'small',
    name: 'Малотоннажные (до 2 т | до 4.2 м)',
    shortName: 'Малотоннажные (до 2 т)',
    maxWeightTon: 2.0,
    maxLengthMm: 4200,
    maxWidthMm: 2000,
    maxHeightMm: 2000,
    maxPallets: 8
  },
  medium: {
    id: 'medium',
    name: 'Среднетоннажные (до 10 т | до 7.2 м)',
    shortName: 'Среднетоннажные (до 10 т)',
    maxWeightTon: 10.0,
    maxLengthMm: 7200,
    maxWidthMm: 2400,
    maxHeightMm: 2400,
    maxPallets: 18
  },
  heavy: {
    id: 'heavy',
    name: 'Крупнотоннажные (до 14 т | до 9.6 м)',
    shortName: 'Крупнотоннажные (до 14 т)',
    maxWeightTon: 14.0,
    maxLengthMm: 9600,
    maxWidthMm: 2400,
    maxHeightMm: 2400,
    maxPallets: 24
  },
  euro: {
    id: 'euro',
    name: 'Еврофуры (до 22 т | до 13.6 м)',
    shortName: 'Еврофура (до 22 т)',
    maxWeightTon: 22.0,
    maxLengthMm: 13600,
    maxWidthMm: 2400,
    maxHeightMm: 2400,
    maxPallets: 33
  }
};

// Коэффициенты к цене 1 л ДТ для каждого типа авто
const VEHICLE_COEFFICIENTS = {
  small:  0.5556,  // ~55.56% от цены ДТ
  medium: 0.6667,  // ~66.67% от цены ДТ
  heavy:  0.8333,  // ~83.33% от цены ДТ
  euro:   1.0000   // 100% от цены ДТ (базовый)
};

// Точные проверенные расстояния между ключевыми точками
const PRESET_DISTANCES = {
  'kyiv_bila-tserkva': 84,
  'kyiv_brovary': 24,
  'kyiv_boryspil': 36,
  'kyiv_irpin': 27,
  'dnipro_zaporizhzhia': 85,
  'dnipro_kamianske': 42,
  'dnipro_pavlohrad': 75,
  'uzhhorod_mukachevo': 41,
  'lviv_stryi': 72,
  'lviv_drogobych': 82,
  'odesa_izmail': 235, // Трасса М15 через Маяки-Паланку
  'odesa_reni': 295,
  'odesa_bilhorod-dnistrovskyi': 85,
  'kyiv_lviv': 540,
  'kyiv_odesa': 475,
  'kyiv_kharkiv': 480,
  'kyiv_dnipro': 485,
  'kharkiv_dnipro': 215,
  'lviv_ivano-frankivsk': 135
};

// Лимиты минимального пробега и доплаты за промежуточные точки
const MIN_BILLABLE_DISTANCE_KM = 100;
const EXTRA_STOP_FEE_WITH_VAT = 1300;

// Состояние приложения
const state = {
  regionFromId: 'kyiv-reg',
  cityFromId: 'kyiv',
  regionToId: 'kyiv-reg',
  cityToId: 'bila-tserkva',
  waypoints: [],

  cargoMode: 'standard',
  weightTon: 1.5,
  lengthMm: 3200,
  widthMm: 1900,
  heightMm: 1800,
  palletCount: 4,
  palletWeightKg: 500,

  recommendedVehicleId: 'small',
  selectedVehicleId: 'small',
  isManualVehicleOverride: false,
  activeWarningKey: null,
  dismissedWarningKey: null,

  distanceKm: 84,
  isRouteLoading: false,
  routeCoordinates: null,
  routeSource: 'fallback',
  routeViaPalanka: false,
  routeDurationSec: 0,
  routeErrorMessage: '',
  activeTileStyle: 'osm',

  // Цена 1 литра дизельного топлива (грн/л) — основа для динамических тарифов
  dieselPricePerLiter: 92.40,
  fuelSourceName: '',
  fuelUpdatedAt: ''
};

// Инстансы карты Leaflet и контроллер отмены запросов маршрута
let map = null;
let baseTileLayer = null;
let routeLayer = null;
let startMarker = null;
let endMarker = null;
let waypointMarkers = [];
let nextWaypointUid = 1;
let routeAbortController = null;
let tileErrorCount = 0;
let toastTimer = null;
let lastFocusedBeforeToast = null;
let warningModalTimer = null;

const TILE_LAYERS = {
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }
  },
  esri: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    options: {
      attribution: 'Tiles &copy; Esri',
      maxZoom: 18
    }
  }
};

/**
 * Поиск объекта города по ID
 */
function findCity(cityId) {
  for (const reg of UKRAINE_REGIONS) {
    const found = reg.cities.find(c => c.id === cityId);
    if (found) return found;
  }
  return UKRAINE_REGIONS[0].cities[0];
}

/**
 * Расчет расстояния по формуле гаверсинусов (с учетом реального дорожного фактора Украины)
 */
function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 1.26);
}

/**
 * Алгоритм автоматического подбора авто:
 * Выбирает минимально необходимый тип авто, подходящий И по весу, И по габаритам.
 * Если хотя бы один параметр превышен — повышает тип авто.
 */
function autoRecommendVehicle(weightTon, lengthMm, widthMm, heightMm) {
  // 1. Малотоннажные: Вес до 2 т, Длина до 4.2 м (Ширина до 2.0 м, Высота до 2.0 м)
  if (weightTon <= 2.0 && lengthMm <= 4200 && widthMm <= 2000 && heightMm <= 2000) {
    return 'small';
  }
  // 2. Среднетоннажные: Вес до 10 т, Длина до 7.2 м (Ширина до 2.4 м, Высота до 2.4 м)
  if (weightTon <= 10.0 && lengthMm <= 7200 && widthMm <= 2400 && heightMm <= 2400) {
    return 'medium';
  }
  // 3. Крупнотоннажные: Вес до 14 т, Длина до 9.6 м (Ширина до 2.4 м, Высота до 2.4 м)
  if (weightTon <= 14.0 && lengthMm <= 9600 && widthMm <= 2400 && heightMm <= 2400) {
    return 'heavy';
  }
  // 4. Еврофуры: Вес до 22 т, Длина до 13.6 м (Ширина до 2.4 м, Высота до 2.4 м)
  return 'euro';
}

/**
 * Метрики груза в режиме европаллет (1200×800 мм)
 */
function getPalletMetrics() {
  const count = Math.max(1, parseInt(state.palletCount, 10) || 1);
  const weightKg = Math.max(1, parseFloat(state.palletWeightKg) || 1);
  const totalKg = count * weightKg;
  const totalTon = totalKg / 1000;
  const areaM2 = Math.round(count * 0.96 * 100) / 100;
  const ldm = Math.round(count * 0.4 * 10) / 10;
  return { count, weightKg, totalKg, totalTon, areaM2, ldm };
}

/**
 * Метрики груза в комбинированном режиме (обычный груз + европаллеты)
 */
function getCombinedMetrics() {
  const pm = getPalletMetrics();
  const totalTon = Math.round((state.weightTon + pm.totalTon) * 1000) / 1000;
  const totalKg = Math.round(totalTon * 1000);
  const totalLoadingLengthM = Math.round(((state.lengthMm / 1000) + (pm.count * 0.4)) * 100) / 100;
  return {
    totalTon,
    totalKg,
    totalLoadingLengthM,
    palletCount: pm.count,
    palletWeightKg: pm.weightKg,
    palletAreaM2: pm.areaM2
  };
}

/**
 * Текущая эффективная масса груза (т) с учетом выбранного режима
 */
function getEffectiveWeightTon() {
  if (state.cargoMode === 'pallets') return getPalletMetrics().totalTon;
  if (state.cargoMode === 'combined') return getCombinedMetrics().totalTon;
  return state.weightTon;
}

/**
 * Автоподбор транспорта в режиме европаллет (по суммарному весу И количеству паллетомест)
 */
function autoRecommendVehicleForPallets(totalWeightTon, palletCount) {
  const order = ['small', 'medium', 'heavy', 'euro'];
  for (const id of order) {
    const vehicle = VEHICLES[id];
    if (totalWeightTon <= vehicle.maxWeightTon && palletCount <= vehicle.maxPallets) {
      return id;
    }
  }
  return 'euro';
}

/**
 * Автоподбор транспорта в комбинированном режиме
 */
function autoRecommendVehicleForCombined(totalWeightTon, totalLoadingLengthM, widthMm, heightMm, palletCount) {
  const order = ['small', 'medium', 'heavy', 'euro'];
  for (const id of order) {
    const v = VEHICLES[id];
    if (
      totalWeightTon <= v.maxWeightTon &&
      totalLoadingLengthM <= v.maxLengthMm / 1000 &&
      widthMm <= v.maxWidthMm &&
      heightMm <= v.maxHeightMm &&
      palletCount <= v.maxPallets
    ) {
      return id;
    }
  }
  return 'euro';
}

/**
 * Проверка на превышение габаритов или массы еврофуры (негабарит)
 */
function checkOversized(weightTon, lengthMm, widthMm, heightMm) {
  return (weightTon > 22.0 || lengthMm > 13600 || widthMm > 2400 || heightMm > 2400);
}

/**
 * Расчет стоимости с учетом минимального пробега (100 км) и доплаты за промежуточные точки (1300 грн с НДС):
 *   billableKm = Math.max(actualKm, 100)
 *   Итого с НДС = billableKm * rate + extraStopsCount * 1300
 *   Итого без НДС = Итого с НДС / 1.2
 */
function calculateCost() {
  const vehicle = VEHICLES[state.selectedVehicleId] || VEHICLES.small;
  const actualKm = Math.max(0, Math.round(state.distanceKm));
  const billableKm = Math.max(actualKm, MIN_BILLABLE_DISTANCE_KM);
  const isMinDistanceApplied = actualKm < MIN_BILLABLE_DISTANCE_KM;

  const extraStopsCount = state.waypoints.length;
  const extraStopsFeeWithVat = extraStopsCount * EXTRA_STOP_FEE_WITH_VAT;

  // Динамический тариф: Цена ДТ × коэффициент (округляем до 2 знаков)
  const coeff = VEHICLE_COEFFICIENTS[state.selectedVehicleId] || VEHICLE_COEFFICIENTS.small;
  const rate = Math.round(state.dieselPricePerLiter * coeff * 100) / 100;

  // Расчет строго по формуле
  const baseFreightWithVat = billableKm * rate;
  const priceWithVat = baseFreightWithVat + extraStopsFeeWithVat;
  const priceWithoutVat = priceWithVat / 1.2;

  const effectiveWeightTon = getEffectiveWeightTon();
  let isLowWeight = false;
  let isOversized = false;

  if (state.cargoMode === 'pallets') {
    isLowWeight = state.palletCount <= 2;
    isOversized = effectiveWeightTon > 22.0 || state.palletCount > 33;
  } else if (state.cargoMode === 'combined') {
    const cm = getCombinedMetrics();
    isOversized = cm.totalTon > 22.0 || cm.totalLoadingLengthM > 13.6 || cm.palletCount > 33 || state.widthMm > 2400 || state.heightMm > 2400;
  } else {
    isLowWeight = effectiveWeightTon < 1.0;
    isOversized = checkOversized(state.weightTon, state.lengthMm, state.widthMm, state.heightMm);
  }

  return {
    dist: actualKm,
    actualKm,
    billableKm,
    isMinDistanceApplied,
    extraStopsCount,
    extraStopsFeeWithVat,
    baseFreightWithVat: Math.round(baseFreightWithVat),
    rate,
    vehicle,
    priceWithVat: Math.round(priceWithVat),
    priceWithoutVat: Math.round(priceWithoutVat),
    effectiveWeightTon,
    isLowWeight,
    isOversized
  };
}

/**
 * Обновляет отображение динамических тарифов в блоке ДТ и в таблице тарифов (правая колонка)
 */
function updateDynamicRatesDisplay() {
  const dt = state.dieselPricePerLiter;
  // Рассчитываем тарифы для всех типов авто
  const rates = {
    small:  Math.round(dt * VEHICLE_COEFFICIENTS.small  * 100) / 100,
    medium: Math.round(dt * VEHICLE_COEFFICIENTS.medium * 100) / 100,
    heavy:  Math.round(dt * VEHICLE_COEFFICIENTS.heavy  * 100) / 100,
    euro:   Math.round(dt * VEHICLE_COEFFICIENTS.euro   * 100) / 100
  };

  // Обновляем мини-сетку под инпутом ДТ (если существует)
  const rSmall  = document.getElementById('dyn-rate-small');
  const rMedium = document.getElementById('dyn-rate-medium');
  const rHeavy  = document.getElementById('dyn-rate-heavy');
  const rEuro   = document.getElementById('dyn-rate-euro');
  if (rSmall)  rSmall.textContent  = `${rates.small.toFixed(2)} ₴/км`;
  if (rMedium) rMedium.textContent = `${rates.medium.toFixed(2)} ₴/км`;
  if (rHeavy)  rHeavy.textContent  = `${rates.heavy.toFixed(2)} ₴/км`;
  if (rEuro)   rEuro.textContent   = `${rates.euro.toFixed(2)} ₴/км`;

  // Обновляем ячейки тарифной таблицы в правой колонке
  const tSmall  = document.getElementById('table-rate-small');
  const tMedium = document.getElementById('table-rate-medium');
  const tHeavy  = document.getElementById('table-rate-heavy');
  const tEuro   = document.getElementById('table-rate-euro');
  if (tSmall)  tSmall.textContent  = `${rates.small.toFixed(2)} ₴ / км`;
  if (tMedium) tMedium.textContent = `${rates.medium.toFixed(2)} ₴ / км`;
  if (tHeavy)  tHeavy.textContent  = `${rates.heavy.toFixed(2)} ₴ / км`;
  if (tEuro)   tEuro.textContent   = `${rates.euro.toFixed(2)} ₴ / км`;

  // Обновляем отображение цены ДТ в шапке
  const headerFuel = document.getElementById('header-fuel-rate');
  if (headerFuel) headerFuel.textContent = `${dt.toFixed(2)} ₴/л`;

  // Обновляем опции выпадающего списка авто
  const vehicleSelect = document.getElementById('select-vehicle');
  if (vehicleSelect) {
    const labels = {
      small:  `Малотоннажные (до 2 т | до 4.2 м | до 8 пал.) — ${rates.small.toFixed(2)} грн / км`,
      medium: `Среднетоннажные (до 10 т | до 7.2 м | до 18 пал.) — ${rates.medium.toFixed(2)} грн / км`,
      heavy:  `Крупнотоннажные (до 14 т | до 9.6 м | до 24 пал.) — ${rates.heavy.toFixed(2)} грн / км`,
      euro:   `Еврофуры (до 22 т | до 13.6 м | до 33 пал.) — ${rates.euro.toFixed(2)} грн / км`
    };
    Array.from(vehicleSelect.options).forEach(opt => {
      if (labels[opt.value]) opt.textContent = labels[opt.value];
    });
  }
}

/**
 * Доступное объявление для скринридеров (ariaNotify с фолбэком на live region)
 */
function announceStatus(message) {
  if (!message) return;
  if (typeof document.ariaNotify === 'function') {
    document.ariaNotify(message);
    return;
  }
  const region = document.getElementById('sr-announcer');
  if (region) {
    region.textContent = '';
    setTimeout(() => { region.textContent = message; }, 30);
  }
}

/**
 * Показывает доступное тост-уведомление (Popover API с фолбэком)
 */
function showToast(message, durationMs = 3500) {
  const toast = document.getElementById('app-toast');
  const msgEl = document.getElementById('app-toast-message');
  if (!toast || !msgEl) return;

  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }

  lastFocusedBeforeToast = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  msgEl.textContent = message;

  const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');
  if (supportsPopover) {
    try {
      if (!toast.matches(':popover-open')) {
        toast.showPopover();
      }
    } catch (_) {
      toast.classList.add('is-open');
    }
  } else {
    toast.classList.add('is-open');
  }

  announceStatus(message);

  const scheduleHide = () => {
    toastTimer = setTimeout(() => {
      if (toast.contains(document.activeElement)) {
        scheduleHide();
        return;
      }
      hideToast(false);
    }, durationMs);
  };
  scheduleHide();
}

function hideToast(restoreFocus = true) {
  const toast = document.getElementById('app-toast');
  if (!toast) return;
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }

  const hadFocus = toast.contains(document.activeElement);
  const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');
  if (supportsPopover) {
    try {
      if (toast.matches(':popover-open')) {
        toast.hidePopover();
      }
    } catch (_) {
      toast.classList.remove('is-open');
    }
  } else {
    toast.classList.remove('is-open');
  }

  if (restoreFocus && hadFocus && lastFocusedBeforeToast && document.contains(lastFocusedBeforeToast)) {
    lastFocusedBeforeToast.focus();
  }
}

/**
 * Получает актуальную среднюю цену ДТ по Украине через серверный эндпоинт (/api/fuel)
 */
async function fetchFuelPrice(forceRefresh = true) {
  const btn = document.getElementById('btn-fetch-fuel');
  const input = document.getElementById('fuel-price-input');
  const errEl = document.getElementById('fuel-price-error');
  const metaEl = document.getElementById('fuel-meta');
  if (!input) return;

  const origBtnHtml = btn ? btn.innerHTML : '';
  if (btn && forceRefresh) {
    btn.disabled = true;
    btn.textContent = 'Загрузка…';
  }
  if (errEl) {
    errEl.hidden = true;
    errEl.textContent = '';
  }

  try {
    const endpoint = forceRefresh ? '/api/fuel?refresh=1' : '/api/fuel';
    const resp = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000)
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

    const data = await resp.json();
    const price = Number(data && data.price);
    if (!Number.isFinite(price) || price < 20 || price > 300) {
      throw new Error('Сервер вернул некорректную цену ДТ');
    }

    // При автоматической фоновой загрузке не перезаписываем ручную цену, если пришел лишь офлайн-резерв
    if (forceRefresh || !data.fallback) {
      state.dieselPricePerLiter = price;
      input.value = price.toFixed(2);
      state.fuelSourceName = data.sourceName || '';
      state.fuelUpdatedAt = data.updatedAt || '';
      updateDynamicRatesDisplay();
      renderResults();
    }

    if (metaEl) {
      const parts = [];
      if (data.sourceName) parts.push(`Источник: ${data.sourceName}`);
      if (data.updatedAt) parts.push(data.updatedAt);
      if (data.cached && !data.stale) parts.push('кэш');
      if (data.fallback) parts.push('резерв');
      metaEl.textContent = parts.join(' · ') || 'Цена обновлена';
    }

    if (data.warning && errEl && forceRefresh) {
      errEl.textContent = data.warning;
      errEl.hidden = false;
    } else if (forceRefresh) {
      showToast(`Актуальная цена ДТ обновлена: ${price.toFixed(2)} ₴/л`);
    }
  } catch (err) {
    console.warn('fetchFuelPrice error:', err);
    if (forceRefresh && errEl) {
      errEl.textContent = `Не удалось обновить цену ДТ: ${err.message}. Используется текущее значение.`;
      errEl.hidden = false;
    }
  } finally {
    if (btn && forceRefresh) {
      btn.disabled = false;
      btn.innerHTML = origBtnHtml;
    }
  }
}

/**
 * Форматирует длительность маршрута в часах и минутах
 */
function formatDuration(seconds) {
  if (!seconds || seconds < 60) return '';
  const totalMin = Math.round(seconds / 60);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return hours > 0 ? `~${hours} ч ${mins} мин` : `~${mins} мин`;
}

function getRouteCitiesList() {
  const fromCity = findCity(state.cityFromId);
  const toCity = findCity(state.cityToId);
  const mids = state.waypoints.map(wp => findCity(wp.cityId));
  return [fromCity, ...mids, toCity];
}

function estimateSegmentDistance(cityA, cityB) {
  if (cityA.id === cityB.id) return 0;
  const k1 = `${cityA.id}_${cityB.id}`;
  const k2 = `${cityB.id}_${cityA.id}`;
  if (PRESET_DISTANCES[k1]) return PRESET_DISTANCES[k1];
  if (PRESET_DISTANCES[k2]) return PRESET_DISTANCES[k2];
  return calculateHaversineDistance(cityA.lat, cityA.lng, cityB.lat, cityB.lng);
}

/**
 * Запрос дорожного маршрута (2+ точек) через серверный эндпоинт OpenRouteService (/api/route)
 */
async function fetchRoadRoute() {
  if (routeAbortController) {
    routeAbortController.abort();
  }
  routeAbortController = new AbortController();
  const currentController = routeAbortController;

  const routeCities = getRouteCitiesList();
  let estTotalKm = 0;
  for (let i = 0; i < routeCities.length - 1; i += 1) {
    estTotalKm += estimateSegmentDistance(routeCities[i], routeCities[i + 1]);
  }
  state.distanceKm = estTotalKm;
  state.routeCoordinates = routeCities.map(c => [c.lat, c.lng]);
  state.routeSource = 'fallback';
  state.routeViaPalanka = false;
  state.routeDurationSec = 0;
  state.routeErrorMessage = '';

  state.isRouteLoading = true;
  renderRouteLoading(true);
  updateRouteStatusUI();

  try {
    const timeoutMs = routeCities.length > 2 ? 20000 : 14000;
    const timeoutId = setTimeout(() => currentController.abort(), timeoutMs);
    const response = await fetch('/api/route', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        waypoints: routeCities.map(c => [c.lng, c.lat]),
        profile: 'driving-car'
      }),
      signal: currentController.signal
    });
    clearTimeout(timeoutId);

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }

    if (typeof data.distanceKm === 'number' && Array.isArray(data.coordinates) && data.coordinates.length > 0) {
      state.distanceKm = data.distanceKm;
      state.routeCoordinates = data.coordinates;
      state.routeSource = 'ors';
      state.routeViaPalanka = Boolean(data.viaPalanka);
      state.routeDurationSec = Number(data.durationSeconds || 0);
      state.routeErrorMessage = '';
    } else {
      throw new Error('OpenRouteService вернул неполный ответ');
    }
  } catch (err) {
    if (err.name === 'AbortError' && routeAbortController !== currentController) {
      return;
    }
    state.routeSource = 'fallback';
    state.routeErrorMessage = err.name === 'AbortError'
      ? 'Превышено время ожидания ответа от маршрутизатора ORS.'
      : err.message;
    console.warn('ORS routing fallback:', err);
  } finally {
    if (routeAbortController === currentController) {
      state.isRouteLoading = false;
      renderRouteLoading(false);
      updateRouteStatusUI();
      updateMap();
      renderResults();
    }
  }
}

function updateRouteStatusUI() {
  const banner = document.getElementById('route-status-banner');
  const bannerText = document.getElementById('route-status-text');
  const headerChip = document.getElementById('header-route-chip');
  const headerLabel = document.getElementById('header-route-label');
  const durationEl = document.getElementById('display-duration');

  if (durationEl) {
    const durStr = state.routeSource === 'ors' ? formatDuration(state.routeDurationSec) : '';
    durationEl.textContent = durStr;
    durationEl.hidden = !durStr;
  }

  if (!banner || !bannerText) return;

  if (state.isRouteLoading) {
    banner.className = 'route-banner route-banner--info';
    bannerText.textContent = 'Запрос дорожного маршрута через OpenRouteService строго по территории Украины…';
    return;
  }

  if (state.routeSource === 'ors') {
    banner.className = 'route-banner route-banner--ok';
    bannerText.textContent = state.routeViaPalanka
      ? 'Маршрут ORS построен строго по Украине с транзитом по трассе М15 через участок Паланки.'
      : 'Маршрут ORS построен строго по территории Украины без пересечения внешних границ.';
    if (headerChip && headerLabel) {
      headerChip.className = 'header-chip header-chip--route';
      headerLabel.textContent = state.routeViaPalanka ? 'ORS · М15 Паланка' : 'ORS · Украина';
    }
  } else {
    banner.className = 'route-banner route-banner--warn';
    const reason = state.routeErrorMessage ? `${state.routeErrorMessage} ` : '';
    bannerText.textContent = `${reason}Показана расчетная оценка расстояния (прямая линия на карте).`;
    if (headerChip && headerLabel) {
      headerChip.className = 'header-chip header-chip--warn';
      headerLabel.textContent = 'Оценка · Фолбэк';
    }
  }
}

function renderRouteLoading(isLoading) {
  const badge = document.getElementById('distance-loading-indicator');
  if (badge) badge.style.display = isLoading ? 'inline-flex' : 'none';
}

/**
 * Переключает базовый слой тайлов карты (OSM / Esri, без Carto)
 */
function setBaseTileLayer(styleKey) {
  if (!map || typeof L === 'undefined') return;
  const spec = TILE_LAYERS[styleKey] || TILE_LAYERS.osm;
  state.activeTileStyle = styleKey in TILE_LAYERS ? styleKey : 'osm';
  tileErrorCount = 0;

  if (baseTileLayer) {
    map.removeLayer(baseTileLayer);
  }

  baseTileLayer = L.tileLayer(spec.url, spec.options);
  baseTileLayer.on('tileerror', () => {
    tileErrorCount += 1;
    if (state.activeTileStyle === 'osm' && tileErrorCount >= 4) {
      setBaseTileLayer('esri');
    }
  });
  baseTileLayer.addTo(map);

  document.querySelectorAll('.layer-btn').forEach(btn => {
    const isActive = btn.dataset.tile === state.activeTileStyle;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}

/**
 * Инициализация интерактивной карты Leaflet (тайлы OpenStreetMap без API-ключа)
 */
function initMap() {
  const mapElement = document.getElementById('map');
  if (!mapElement || typeof L === 'undefined') return;

  map = L.map('map', {
    center: [48.8, 31.5],
    zoom: 6,
    zoomControl: true
  });

  setBaseTileLayer(state.activeTileStyle);
  updateMap();
}

/**
 * Обновление маркеров (А, 1..N, Б) и полилинии маршрута на карте
 */
function updateMap() {
  if (!map || typeof L === 'undefined') return;

  const fromCity = findCity(state.cityFromId);
  const toCity = findCity(state.cityToId);
  const midCities = state.waypoints.map(wp => findCity(wp.cityId));

  if (routeLayer) map.removeLayer(routeLayer);
  if (startMarker) map.removeLayer(startMarker);
  if (endMarker) map.removeLayer(endMarker);
  waypointMarkers.forEach(m => map.removeLayer(m));
  waypointMarkers = [];

  const startIcon = L.divIcon({
    className: 'custom-map-marker',
    html: '<div class="map-pin map-pin--start">А</div>',
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });

  const endIcon = L.divIcon({
    className: 'custom-map-marker',
    html: '<div class="map-pin map-pin--end">Б</div>',
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });

  startMarker = L.marker([fromCity.lat, fromCity.lng], { icon: startIcon })
    .bindPopup(`<b>Отправление:</b> ${fromCity.name}`)
    .addTo(map);

  midCities.forEach((city, idx) => {
    const wpIcon = L.divIcon({
      className: 'custom-map-marker',
      html: `<div class="map-pin map-pin--waypoint">${idx + 1}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    const wpMarker = L.marker([city.lat, city.lng], { icon: wpIcon })
      .bindPopup(`<b>Точка ${idx + 1} (догруз / выгрузка):</b> ${city.name}`)
      .addTo(map);
    waypointMarkers.push(wpMarker);
  });

  endMarker = L.marker([toCity.lat, toCity.lng], { icon: endIcon })
    .bindPopup(`<b>Назначение:</b> ${toCity.name}`)
    .addTo(map);

  const coords = state.routeCoordinates || [
    [fromCity.lat, fromCity.lng],
    ...midCities.map(c => [c.lat, c.lng]),
    [toCity.lat, toCity.lng]
  ];

  const isRealRoute = state.routeSource === 'ors' && coords.length > 2;
  routeLayer = L.polyline(coords, {
    color: isRealRoute ? '#1d4ed8' : '#d97706',
    weight: isRealRoute ? 5 : 3,
    opacity: isRealRoute ? 0.88 : 0.75,
    dashArray: isRealRoute ? null : '8 8',
    lineJoin: 'round'
  }).addTo(map);

  const allPointsForBounds = [
    ...coords,
    [fromCity.lat, fromCity.lng],
    ...midCities.map(c => [c.lat, c.lng]),
    [toCity.lat, toCity.lng]
  ];
  const bounds = L.latLngBounds(allPointsForBounds);
  map.fitBounds(bounds, { padding: [44, 44], maxZoom: 12 });
}

/**
 * Возвращает спецификацию предупреждения для модального окна или null
 */
function getActiveWarningSpec() {
  if (state.cargoMode === 'pallets') {
    const pm = getPalletMetrics();
    if (pm.totalTon > 22.0 || pm.count > 33) {
      return {
        key: 'pallets_overload',
        tone: 'danger',
        title: 'Превышен лимит одной еврофуры',
        text: 'Количество паллет (более 33 шт.) или общий вес груза (более 22 т) превышает вместимость одной стандартной еврофуры. Для такой перевозки потребуется несколько машин или спецтранспорт.'
      };
    }
    if (pm.count <= 2) {
      return {
        key: 'pallets_novaposhta',
        tone: 'amber',
        title: 'Рекомендация: паллетная доставка «Нова Пошта»',
        text: 'Для 1–2 европаллет обычно дешевле и быстрее воспользоваться паллетной доставкой «Новой Почты», чем заказывать отдельную машину.'
      };
    }
    return null;
  }

  if (state.cargoMode === 'combined') {
    const cm = getCombinedMetrics();
    if (cm.totalTon > 22.0 || cm.totalLoadingLengthM > 13.6 || cm.palletCount > 33 || state.widthMm > 2400 || state.heightMm > 2400) {
      return {
        key: 'combined_overload',
        tone: 'danger',
        title: 'Превышен лимит одной еврофуры',
        text: 'Суммарный вес (> 22 т), погрузочная длина (> 13.6 м), габариты или число паллет (> 33 шт.) превышают вместимость одной стандартной еврофуры. Потребуется несколько машин или спецтранспорт.'
      };
    }
    return null;
  }

  if (checkOversized(state.weightTon, state.lengthMm, state.widthMm, state.heightMm)) {
    return {
      key: 'standard_overload',
      tone: 'danger',
      title: 'Превышен лимит одной еврофуры',
      text: 'Параметры груза превышают лимиты одной еврофуры (вес до 22 т, длина до 13.6 м, ширина и высота до 2.4 м). Потребуется несколько машин или негабаритный спецтранспорт.'
    };
  }

  if (state.weightTon < 1.0) {
    return {
      key: 'standard_consolidated',
      tone: 'amber',
      title: 'Рекомендация: отправка догрузом',
      text: 'Этот груз выгоднее отправить догрузом, отдельная машина может быть нерентабельна.'
    };
  }

  return null;
}

const WARNING_ICONS = {
  amber: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
  danger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>'
};

function openWarningModal(spec) {
  const dialog = document.getElementById('warning-modal');
  const titleEl = document.getElementById('warning-modal-title');
  const textEl = document.getElementById('warning-modal-text');
  const iconEl = document.getElementById('warning-modal-icon');
  if (!dialog || !titleEl || !textEl || !iconEl) return;

  dialog.classList.remove('warning-dialog--amber', 'warning-dialog--danger');
  dialog.classList.add(spec.tone === 'danger' ? 'warning-dialog--danger' : 'warning-dialog--amber');
  iconEl.innerHTML = WARNING_ICONS[spec.tone] || WARNING_ICONS.amber;
  titleEl.textContent = spec.title;
  textEl.textContent = spec.text;

  if (!dialog.open) {
    dialog.showModal();
  }
}

/**
 * Оценивает необходимость показа модального предупреждения с защитой от повторного спама
 */
function evaluateWarningModal(timing = 'none') {
  if (timing === 'none') return;

  if (warningModalTimer) {
    clearTimeout(warningModalTimer);
    warningModalTimer = null;
  }

  const spec = getActiveWarningSpec();
  if (!spec) {
    state.activeWarningKey = null;
    state.dismissedWarningKey = null;
    return;
  }

  state.activeWarningKey = spec.key;
  if (spec.key === state.dismissedWarningKey) {
    return;
  }

  const delayMs = timing === 'immediate' ? 0 : 550;
  warningModalTimer = setTimeout(() => {
    warningModalTimer = null;
    const latest = getActiveWarningSpec();
    if (!latest || latest.key !== spec.key || latest.key === state.dismissedWarningKey) {
      return;
    }
    state.activeWarningKey = latest.key;
    openWarningModal(latest);
  }, delayMs);
}

/**
 * Отрисовка всех результатов в DOM
 */
function renderResults(modalTiming = 'none') {
  const fromCity = findCity(state.cityFromId);
  const toCity = findCity(state.cityToId);
  const midCities = state.waypoints.map(wp => findCity(wp.cityId));
  const calc = calculateCost();
  const isPallets = state.cargoMode === 'pallets';
  const isCombined = state.cargoMode === 'combined';
  const pm = (isPallets || isCombined) ? getPalletMetrics() : null;
  const cm = isCombined ? getCombinedMetrics() : null;

  // Обновляем резюме в блоке паллет
  if (isPallets && pm) {
    const elPalletWeight = document.getElementById('pallet-total-weight');
    const elPalletArea = document.getElementById('pallet-area-ldm');
    if (elPalletWeight) {
      elPalletWeight.textContent = `${pm.totalTon.toFixed(2)} т (${Math.round(pm.totalKg).toLocaleString('ru-RU')} кг)`;
    }
    if (elPalletArea) {
      elPalletArea.textContent = `${pm.areaM2.toFixed(2)} м² · ${pm.ldm.toFixed(1)} LDM`;
    }
  }

  // Обновляем сводку в комбинированном режиме
  if (isCombined && cm) {
    const elCombWeight = document.getElementById('combined-total-weight');
    const elCombLen = document.getElementById('combined-total-length');
    const elCombPallets = document.getElementById('combined-pallets-count');
    if (elCombWeight) {
      elCombWeight.textContent = `${cm.totalTon.toFixed(2)} т (${cm.totalKg.toLocaleString('ru-RU')} кг)`;
    }
    if (elCombLen) {
      elCombLen.textContent = `${cm.totalLoadingLengthM.toFixed(2)} м`;
    }
    if (elCombPallets) {
      elCombPallets.textContent = `${cm.palletCount} шт.`;
    }
  }

  // Стоимость
  const elPriceWithVat = document.getElementById('res-price-with-vat');
  const elPriceWithoutVat = document.getElementById('res-price-without-vat');
  if (elPriceWithVat) elPriceWithVat.textContent = calc.priceWithVat.toLocaleString('ru-RU');
  if (elPriceWithoutVat) elPriceWithoutVat.textContent = calc.priceWithoutVat.toLocaleString('ru-RU');

  // Пометка о минимальной ставке (100 км)
  const elMinRateNote = document.getElementById('res-min-rate-note');
  if (elMinRateNote) {
    elMinRateNote.hidden = !calc.isMinDistanceApplied;
    if (calc.isMinDistanceApplied) {
      elMinRateNote.textContent = `Применена минимальная ставка (100 км вместо ${calc.actualKm} км)`;
    }
  }

  // Детализация
  const elRouteTitle = document.getElementById('res-route-title');
  const elDistance = document.getElementById('res-distance');
  const elDisplayDist = document.getElementById('display-dist-km');
  const elWaypointsRow = document.getElementById('res-waypoints-row');
  const elWaypointsList = document.getElementById('res-waypoints-list');
  const elExtraStopsRow = document.getElementById('res-extra-stops-row');
  const elExtraStopsCount = document.getElementById('res-extra-stops-count');
  const elExtraStopsCost = document.getElementById('res-extra-stops-cost');
  const elPalletsRow = document.getElementById('res-pallets-row');
  const elPalletsInfo = document.getElementById('res-pallets-info');
  const elWeight = document.getElementById('res-weight');
  const elDimensionsLabel = document.getElementById('res-dimensions-label');
  const elDimensions = document.getElementById('res-dimensions');
  const elVehicleName = document.getElementById('res-vehicle-name');
  const elVehicleBadge = document.getElementById('res-vehicle-badge');
  const elRate = document.getElementById('res-rate');
  const elFormula = document.getElementById('res-formula');
  const elLegendWaypoints = document.getElementById('legend-waypoints-item');

  const shortName = (city) => city.name.split(' (')[0];
  if (elRouteTitle) {
    if (midCities.length === 0) {
      elRouteTitle.textContent = `${shortName(fromCity)} → ${shortName(toCity)}`;
    } else if (midCities.length <= 2) {
      elRouteTitle.textContent = [fromCity, ...midCities, toCity].map(shortName).join(' → ');
    } else {
      elRouteTitle.textContent = `${shortName(fromCity)} → … (+${midCities.length}) → ${shortName(toCity)}`;
    }
  }

  if (elDistance) {
    elDistance.textContent = calc.isMinDistanceApplied
      ? `${calc.actualKm} км (расчет: ${calc.billableKm} км мин.)`
      : `${calc.actualKm} км`;
  }
  if (elDisplayDist) elDisplayDist.textContent = `${calc.actualKm} км`;

  if (elLegendWaypoints) elLegendWaypoints.hidden = midCities.length === 0;

  if (elWaypointsRow && elWaypointsList) {
    elWaypointsRow.hidden = midCities.length === 0;
    if (midCities.length > 0) {
      elWaypointsList.textContent = midCities.map((c, idx) => `${idx + 1}. ${shortName(c)}`).join(' · ');
    }
  }

  if (elExtraStopsRow && elExtraStopsCount && elExtraStopsCost) {
    elExtraStopsRow.hidden = calc.extraStopsCount === 0;
    if (calc.extraStopsCount > 0) {
      elExtraStopsCount.textContent = `${calc.extraStopsCount} × 1 300 ₴`;
      elExtraStopsCost.textContent = `+${calc.extraStopsFeeWithVat.toLocaleString('ru-RU')} ₴`;
    }
  }

  if (elPalletsRow && elPalletsInfo) {
    elPalletsRow.hidden = !(isPallets || isCombined);
    if ((isPallets || isCombined) && pm) {
      elPalletsInfo.textContent = `${pm.count} шт. × ${pm.weightKg} кг`;
    }
  }

  if (elWeight) {
    elWeight.textContent = `${calc.effectiveWeightTon.toFixed(2)} т (${Math.round(calc.effectiveWeightTon * 1000).toLocaleString('ru-RU')} кг)`;
  }

  if (elDimensionsLabel && elDimensions) {
    if (isCombined && cm) {
      elDimensionsLabel.textContent = 'Погрузочная длина / габариты';
      elDimensions.textContent = `${cm.totalLoadingLengthM.toFixed(2)} м (${state.lengthMm}×${state.widthMm}×${state.heightMm} мм + ${cm.palletCount} пал.)`;
    } else if (isPallets && pm) {
      elDimensionsLabel.textContent = 'Занимаемая площадь';
      elDimensions.textContent = `${pm.areaM2.toFixed(2)} м² (${pm.ldm.toFixed(1)} LDM)`;
    } else {
      elDimensionsLabel.textContent = 'Габариты (Д × Ш × В)';
      elDimensions.textContent = `${state.lengthMm} × ${state.widthMm} × ${state.heightMm} мм`;
    }
  }

  if (elVehicleName) elVehicleName.textContent = calc.vehicle.name;
  if (elVehicleBadge) elVehicleBadge.textContent = calc.vehicle.shortName;
  if (elRate) elRate.textContent = `${calc.rate.toFixed(2)} грн / км (за авто)`;

  if (elFormula) {
    const distPart = calc.isMinDistanceApplied
      ? `${calc.billableKm} км (мин. вместо ${calc.actualKm} км)`
      : `${calc.billableKm} км`;
    const stopsPart = calc.extraStopsCount > 0
      ? ` + ${calc.extraStopsCount} × ${EXTRA_STOP_FEE_WITH_VAT.toLocaleString('ru-RU')} ₴ (догруз)`
      : '';
    elFormula.innerHTML = `
      <span>${distPart} × ${calc.rate.toFixed(2)} ₴/км${stopsPart} = </span>
      <strong class="formula-accent">${calc.priceWithVat.toLocaleString('ru-RU')} ₴ (с НДС)</strong>
      <span class="formula-muted"> | без НДС: </span>
      <strong>${calc.priceWithoutVat.toLocaleString('ru-RU')} ₴</strong>
    `;
  }

  // Индикатор загрузки выбранного авто по весу (и паллетоместам в паллетном/комбинированном режиме)
  const fitPctEl = document.getElementById('fit-weight-pct');
  const fitBarEl = document.getElementById('fit-weight-bar');
  if (fitPctEl && fitBarEl) {
    const rawPct = Math.round((calc.effectiveWeightTon / calc.vehicle.maxWeightTon) * 100);
    const barWidth = Math.min(100, Math.max(2, rawPct));
    fitPctEl.textContent = `${rawPct}% (из ${calc.vehicle.maxWeightTon} т)`;
    fitBarEl.style.width = `${barWidth}%`;
    fitBarEl.classList.toggle('is-warn', rawPct >= 85 && rawPct <= 100);
    fitBarEl.classList.toggle('is-over', rawPct > 100);
  }

  const fitPalletsGroup = document.getElementById('fit-pallets-group');
  const fitPalletsPct = document.getElementById('fit-pallets-pct');
  const fitPalletsBar = document.getElementById('fit-pallets-bar');
  if (fitPalletsGroup && fitPalletsPct && fitPalletsBar) {
    const showPalletBar = isPallets || isCombined;
    fitPalletsGroup.hidden = !showPalletBar;
    if (showPalletBar && pm) {
      const palletPct = Math.round((pm.count / calc.vehicle.maxPallets) * 100);
      const palletWidth = Math.min(100, Math.max(3, palletPct));
      fitPalletsPct.textContent = `${pm.count} из ${calc.vehicle.maxPallets} паллет (${palletPct}%)`;
      fitPalletsBar.style.width = `${palletWidth}%`;
      fitPalletsBar.classList.toggle('is-warn', palletPct >= 85 && palletPct <= 100);
      fitPalletsBar.classList.toggle('is-over', palletPct > 100);
    }
  }

  // Подсветка активной строки в таблице тарифов
  document.querySelectorAll('.tariff-table tbody tr[data-vehicle]').forEach(row => {
    row.classList.toggle('is-active-row', row.dataset.vehicle === state.selectedVehicleId);
  });

  // Индикатор автоподбора / ручного выбора
  const elRecBadge = document.getElementById('vehicle-recommendation-badge');
  const elResetAutoBtn = document.getElementById('btn-reset-auto-vehicle');
  if (elRecBadge && elResetAutoBtn) {
    if (state.isManualVehicleOverride) {
      elRecBadge.className = 'status-pill status-pill--manual';
      elRecBadge.textContent = 'Выбрано вручную';
      elResetAutoBtn.style.display = 'inline-block';
    } else {
      elRecBadge.className = 'status-pill status-pill--auto';
      elRecBadge.textContent = 'Автоподбор активен';
      elResetAutoBtn.style.display = 'none';
    }
  }

  // Синхронизация селектора
  const vehicleSelect = document.getElementById('select-vehicle');
  if (vehicleSelect && vehicleSelect.value !== state.selectedVehicleId) {
    vehicleSelect.value = state.selectedVehicleId;
  }

  evaluateWarningModal(modalTiming);
}

/**
 * Инициализация селекторов областей
 */
function initRegionSelects() {
  const regFrom = document.getElementById('select-region-from');
  const regTo = document.getElementById('select-region-to');
  if (!regFrom || !regTo) return;

  regFrom.innerHTML = '';
  regTo.innerHTML = '';

  UKRAINE_REGIONS.forEach(reg => {
    const optFrom = document.createElement('option');
    optFrom.value = reg.id;
    optFrom.textContent = reg.name;
    if (reg.id === state.regionFromId) optFrom.selected = true;
    regFrom.appendChild(optFrom);

    const optTo = document.createElement('option');
    optTo.value = reg.id;
    optTo.textContent = reg.name;
    if (reg.id === state.regionToId) optTo.selected = true;
    regTo.appendChild(optTo);
  });

  populateCitySelect('from', state.regionFromId, state.cityFromId);
  populateCitySelect('to', state.regionToId, state.cityToId);
}

/**
 * Заполнение городов выбранной области
 */
function populateCitySelect(type, regionId, selectCityId = null) {
  const reg = UKRAINE_REGIONS.find(r => r.id === regionId) || UKRAINE_REGIONS[0];
  const select = document.getElementById(type === 'from' ? 'select-city-from' : 'select-city-to');
  if (!select) return;

  select.innerHTML = '';
  reg.cities.forEach((city, idx) => {
    const opt = document.createElement('option');
    opt.value = city.id;
    opt.textContent = city.name;
    if (selectCityId && city.id === selectCityId) {
      opt.selected = true;
    } else if (!selectCityId && idx === 0) {
      opt.selected = true;
    }
    select.appendChild(opt);
  });

  if (type === 'from') {
    state.cityFromId = select.value;
  } else {
    state.cityToId = select.value;
  }
}

/**
 * Автоматический подбор авто при изменении параметров груза
 */
function updateAutoVehicle() {
  let recId;
  if (state.cargoMode === 'pallets') {
    recId = autoRecommendVehicleForPallets(getEffectiveWeightTon(), state.palletCount);
  } else if (state.cargoMode === 'combined') {
    const cm = getCombinedMetrics();
    recId = autoRecommendVehicleForCombined(
      cm.totalTon,
      cm.totalLoadingLengthM,
      state.widthMm,
      state.heightMm,
      cm.palletCount
    );
  } else {
    recId = autoRecommendVehicle(state.weightTon, state.lengthMm, state.widthMm, state.heightMm);
  }
  state.recommendedVehicleId = recId;
  if (!state.isManualVehicleOverride) {
    state.selectedVehicleId = recId;
  }
}

/**
 * Переключение режима «Обычный груз» / «Европаллеты» / «Комбинированный»
 */
function switchCargoMode(mode) {
  const allowed = ['standard', 'pallets', 'combined'];
  const nextMode = allowed.includes(mode) ? mode : 'standard';
  if (state.cargoMode === nextMode) return;

  state.cargoMode = nextMode;
  state.dismissedWarningKey = null;

  const tabpanel = document.getElementById('cargo-tabpanel');
  const standardTab = document.getElementById('tab-cargo-standard');
  const palletsTab = document.getElementById('tab-cargo-pallets');
  const combinedTab = document.getElementById('tab-cargo-combined');
  const standardPanel = document.getElementById('panel-cargo-standard');
  const palletsPanel = document.getElementById('panel-cargo-pallets');
  const palletSummary = document.getElementById('pallet-summary');
  const combinedSummary = document.getElementById('combined-summary');
  const noteEl = document.getElementById('vehicle-capacity-note');

  const tabMap = {
    standard: standardTab,
    pallets: palletsTab,
    combined: combinedTab
  };
  Object.entries(tabMap).forEach(([key, tabEl]) => {
    if (!tabEl) return;
    const selected = key === nextMode;
    tabEl.setAttribute('aria-selected', selected ? 'true' : 'false');
    tabEl.tabIndex = selected ? 0 : -1;
  });

  if (tabpanel && tabMap[nextMode]) {
    tabpanel.setAttribute('aria-labelledby', tabMap[nextMode].id);
  }

  if (standardPanel) standardPanel.hidden = nextMode === 'pallets';
  if (palletsPanel) palletsPanel.hidden = nextMode === 'standard';
  if (palletSummary) palletSummary.hidden = nextMode !== 'pallets';
  if (combinedSummary) combinedSummary.hidden = nextMode !== 'combined';

  if (noteEl) {
    if (nextMode === 'pallets') {
      noteEl.textContent = 'Автоподбор выбирает минимально достаточный транспорт одновременно по суммарному весу и количеству паллетомест.';
    } else if (nextMode === 'combined') {
      noteEl.textContent = 'Автоподбор учитывает суммарный вес, погрузочную длину (груз + 0.4 м/паллету), ширину, высоту и паллетоместа.';
    } else {
      noteEl.textContent = 'Автоподбор выбирает минимально достаточный транспорт одновременно по массе и всем габаритам.';
    }
  }

  updateAutoVehicle();
  renderResults('immediate');
}

/**
 * Рендерит список промежуточных точек (догруз / доп. выгрузка) с каскадом Область -> Город
 */
function renderWaypoints() {
  const container = document.getElementById('waypoints-list');
  if (!container) return;
  container.innerHTML = '';

  state.waypoints.forEach((wp, index) => {
    const reg = UKRAINE_REGIONS.find(r => r.id === wp.regionId) || UKRAINE_REGIONS[0];
    wp.regionId = reg.id;
    if (!reg.cities.some(c => c.id === wp.cityId)) {
      wp.cityId = reg.cities[0].id;
    }

    const card = document.createElement('div');
    card.className = 'waypoint-card';
    card.dataset.uid = String(wp.uid);

    const head = document.createElement('div');
    head.className = 'waypoint-head';

    const title = document.createElement('span');
    title.className = 'waypoint-title';
    title.innerHTML = `<span class="legend-dot legend-dot--waypoint" aria-hidden="true"></span> Точка ${index + 1} (догруз +1 300 ₴)`;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'waypoint-remove-btn';
    removeBtn.setAttribute('aria-label', `Удалить промежуточную точку ${index + 1}`);
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => removeWaypoint(wp.uid));

    head.appendChild(title);
    head.appendChild(removeBtn);

    const pair = document.createElement('div');
    pair.className = 'field-pair';

    const regField = document.createElement('div');
    regField.className = 'field';
    const regId = `wp-region-${wp.uid}`;
    const regLabel = document.createElement('label');
    regLabel.setAttribute('for', regId);
    regLabel.textContent = 'Область';
    const regSelect = document.createElement('select');
    regSelect.id = regId;
    regSelect.name = `wp_region_${wp.uid}`;
    regSelect.className = 'control';
    UKRAINE_REGIONS.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.name;
      if (r.id === wp.regionId) opt.selected = true;
      regSelect.appendChild(opt);
    });

    const cityField = document.createElement('div');
    cityField.className = 'field';
    const cityId = `wp-city-${wp.uid}`;
    const cityLabel = document.createElement('label');
    cityLabel.setAttribute('for', cityId);
    cityLabel.textContent = 'Город / райцентр';
    const citySelect = document.createElement('select');
    citySelect.id = cityId;
    citySelect.name = `wp_city_${wp.uid}`;
    citySelect.className = 'control control--strong';

    const fillWpCities = (targetRegId, selectedCityId) => {
      const foundReg = UKRAINE_REGIONS.find(r => r.id === targetRegId) || UKRAINE_REGIONS[0];
      citySelect.innerHTML = '';
      foundReg.cities.forEach((c, idx) => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name;
        if ((selectedCityId && c.id === selectedCityId) || (!selectedCityId && idx === 0)) {
          opt.selected = true;
        }
        citySelect.appendChild(opt);
      });
      wp.cityId = citySelect.value;
    };

    fillWpCities(wp.regionId, wp.cityId);

    regSelect.addEventListener('change', (e) => {
      wp.regionId = e.target.value;
      fillWpCities(wp.regionId, null);
      fetchRoadRoute();
    });

    citySelect.addEventListener('change', (e) => {
      wp.cityId = e.target.value;
      fetchRoadRoute();
    });

    regField.appendChild(regLabel);
    regField.appendChild(regSelect);
    cityField.appendChild(cityLabel);
    cityField.appendChild(citySelect);

    pair.appendChild(regField);
    pair.appendChild(cityField);

    card.appendChild(head);
    card.appendChild(pair);
    container.appendChild(card);
  });
}

function addWaypoint() {
  const defaultReg = UKRAINE_REGIONS.find(r => r.id === 'vinnytsia-reg') || UKRAINE_REGIONS[0];
  state.waypoints.push({
    uid: nextWaypointUid++,
    regionId: defaultReg.id,
    cityId: defaultReg.cities[0].id
  });
  renderWaypoints();
  fetchRoadRoute();
}

function removeWaypoint(uid) {
  state.waypoints = state.waypoints.filter(wp => wp.uid !== uid);
  renderWaypoints();
  fetchRoadRoute();
}

/**
 * Смена направления (⇄)
 */
function swapLocations() {
  const tempReg = state.regionFromId;
  const tempCity = state.cityFromId;

  state.regionFromId = state.regionToId;
  state.cityFromId = state.cityToId;
  state.regionToId = tempReg;
  state.cityToId = tempCity;
  state.waypoints.reverse();

  const regFrom = document.getElementById('select-region-from');
  const regTo = document.getElementById('select-region-to');
  if (regFrom) regFrom.value = state.regionFromId;
  if (regTo) regTo.value = state.regionToId;

  populateCitySelect('from', state.regionFromId, state.cityFromId);
  populateCitySelect('to', state.regionToId, state.cityToId);
  renderWaypoints();

  fetchRoadRoute();
}

/**
 * Копирование коммерческого предложения
 */
function copyCalculation() {
  const fromCity = findCity(state.cityFromId);
  const toCity = findCity(state.cityToId);
  const midCities = state.waypoints.map(wp => findCity(wp.cityId));
  const calc = calculateCost();
  const isPallets = state.cargoMode === 'pallets';
  const isCombined = state.cargoMode === 'combined';
  const pm = (isPallets || isCombined) ? getPalletMetrics() : null;
  const cm = isCombined ? getCombinedMetrics() : null;

  let cargoLines;
  if (isCombined && cm) {
    cargoLines = `Тип загрузки: Комбинированный (обычный груз + европаллеты)
Обычный груз: ${state.weightTon.toFixed(2)} т, габариты ${state.lengthMm} × ${state.widthMm} × ${state.heightMm} мм
Европаллеты (1200×800): ${cm.palletCount} шт. (вес 1 паллеты: ${cm.palletWeightKg} кг)
Общий вес груза: ${cm.totalTon.toFixed(2)} т (${cm.totalKg.toLocaleString('ru-RU')} кг)
Общая погрузочная длина: ${cm.totalLoadingLengthM.toFixed(2)} м`;
  } else if (isPallets && pm) {
    cargoLines = `Тип загрузки: Европаллеты (1200×800)
Количество паллет: ${pm.count} шт. (вес 1 паллеты: ${pm.weightKg} кг)
Общий вес груза: ${pm.totalTon.toFixed(2)} т (${Math.round(pm.totalKg).toLocaleString('ru-RU')} кг)
Занимаемая площадь: ${pm.areaM2.toFixed(2)} м² (${pm.ldm.toFixed(1)} LDM)`;
  } else {
    cargoLines = `Вес груза: ${state.weightTon.toFixed(2)} т (${Math.round(state.weightTon * 1000)} кг)
Габариты (Д×Ш×В): ${state.lengthMm} × ${state.widthMm} × ${state.heightMm} мм`;
  }

  const routeChain = [fromCity, ...midCities, toCity].map(c => c.name).join(' → ');
  const midLines = midCities.length > 0
    ? `\nПромежуточные точки (${midCities.length} шт.): ${midCities.map((c, idx) => `${idx + 1}. ${c.name}`).join('; ')}\nДоплата за догруз / доп. выгрузку: +${calc.extraStopsFeeWithVat.toLocaleString('ru-RU')} грн (с НДС)`
    : '';
  const minLine = calc.isMinDistanceApplied
    ? `\nПримечание: применена минимальная ставка (100 км вместо ${calc.actualKm} км)`
    : '';

  const text = `РАСЧЕТ СТОИМОСТИ ДОСТАВКИ ПО УКРАИНЕ
Маршрут: ${routeChain}
Расстояние: ${calc.actualKm} км${minLine}${midLines}
${cargoLines}
Транспорт: ${calc.vehicle.name}
Тариф за автомобиль: ${calc.rate.toFixed(2)} грн / км (с НДС)

ИТОГО К ОПЛАТЕ:
• Стоимость С НДС (20%): ${calc.priceWithVat.toLocaleString('ru-RU')} грн
• Стоимость БЕЗ НДС: ${calc.priceWithoutVat.toLocaleString('ru-RU')} грн`;

  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('btn-copy');
    if (btn) {
      const orig = btn.innerHTML;
      btn.textContent = '✓ Скопировано!';
      btn.classList.add('is-copied');
      setTimeout(() => {
        btn.innerHTML = orig;
        btn.classList.remove('is-copied');
      }, 2000);
    }
    showToast('Расчет скопирован в буфер обмена');
  }).catch(() => {
    showToast('Не удалось скопировать автоматически — используйте Печать');
  });
}

const cargoFieldErrors = new Map();
const palletFieldErrors = new Map();

function syncFieldErrorBanner(errBox, errorMap = cargoFieldErrors) {
  if (!errBox) return;
  const firstMsg = errorMap.values().next().value;
  if (firstMsg) {
    errBox.textContent = firstMsg;
    errBox.hidden = false;
  } else {
    errBox.hidden = true;
    errBox.textContent = '';
  }
}

/**
 * Привязка валидации после взаимодействия (blur -> проверка, input -> сброс ошибки)
 */
function bindAfterInteractionValidation(inputEl, minVal, maxVal, errBox, labelText, errorMap = null) {
  if (!inputEl) return;
  inputEl.addEventListener('blur', () => {
    const num = parseFloat(inputEl.value);
    const invalid = !Number.isFinite(num) || num < minVal || num > maxVal;
    inputEl.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    if (errorMap) {
      if (invalid) {
        errorMap.set(inputEl.id, `${labelText}: допустимый диапазон от ${minVal} до ${maxVal}.`);
      } else {
        errorMap.delete(inputEl.id);
      }
      syncFieldErrorBanner(errBox, errorMap);
    } else if (errBox) {
      if (invalid) {
        errBox.textContent = `${labelText}: допустимый диапазон от ${minVal} до ${maxVal}.`;
        errBox.hidden = false;
      } else {
        errBox.hidden = true;
        errBox.textContent = '';
      }
    }
  });
}

/**
 * Привязка событий элементов управления
 */
function bindEvents() {
  const form = document.getElementById('calculator-form');
  if (form) {
    form.addEventListener('submit', (e) => e.preventDefault());
  }

  // Каскад Отправления
  const regFrom = document.getElementById('select-region-from');
  const cityFrom = document.getElementById('select-city-from');
  if (regFrom) {
    regFrom.addEventListener('change', (e) => {
      state.regionFromId = e.target.value;
      populateCitySelect('from', state.regionFromId);
      fetchRoadRoute();
    });
  }
  if (cityFrom) {
    cityFrom.addEventListener('change', (e) => {
      state.cityFromId = e.target.value;
      fetchRoadRoute();
    });
  }

  // Каскад Назначения
  const regTo = document.getElementById('select-region-to');
  const cityTo = document.getElementById('select-city-to');
  if (regTo) {
    regTo.addEventListener('change', (e) => {
      state.regionToId = e.target.value;
      populateCitySelect('to', state.regionToId);
      fetchRoadRoute();
    });
  }
  if (cityTo) {
    cityTo.addEventListener('change', (e) => {
      state.cityToId = e.target.value;
      fetchRoadRoute();
    });
  }

  // Быстрый выбор популярных маршрутов
  document.querySelectorAll('.quick-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const { fromReg, fromCity, toReg, toCity } = chip.dataset;
      if (!fromReg || !fromCity || !toReg || !toCity) return;
      state.regionFromId = fromReg;
      state.cityFromId = fromCity;
      state.regionToId = toReg;
      state.cityToId = toCity;
      state.waypoints = [];
      if (regFrom) regFrom.value = fromReg;
      if (regTo) regTo.value = toReg;
      populateCitySelect('from', fromReg, fromCity);
      populateCitySelect('to', toReg, toCity);
      renderWaypoints();
      fetchRoadRoute();
    });
  });

  // Добавление промежуточной точки и реверс
  const btnAddWaypoint = document.getElementById('btn-add-waypoint');
  if (btnAddWaypoint) btnAddWaypoint.addEventListener('click', addWaypoint);

  const btnSwap = document.getElementById('btn-swap');
  if (btnSwap) btnSwap.addEventListener('click', swapLocations);

  // Параметры груза (обычный режим)
  const weightInput = document.getElementById('cargo-weight');
  const weightKgDisplay = document.getElementById('cargo-weight-kg');
  const lengthInput = document.getElementById('cargo-length');
  const widthInput = document.getElementById('cargo-width');
  const heightInput = document.getElementById('cargo-height');
  const cargoErrBox = document.getElementById('cargo-validation-error');

  if (weightInput) {
    weightInput.addEventListener('input', (e) => {
      const rawStr = e.target.value.trim();
      const raw = parseFloat(rawStr);
      if (Number.isFinite(raw) && raw >= 0.1 && raw <= 30) {
        weightInput.setAttribute('aria-invalid', 'false');
        cargoFieldErrors.delete(weightInput.id);
        syncFieldErrorBanner(cargoErrBox, cargoFieldErrors);
      }
      const val = Math.max(0.01, raw || 0.1);
      state.weightTon = val;
      if (weightKgDisplay) weightKgDisplay.textContent = `${Math.round(val * 1000).toLocaleString('ru-RU')} кг`;
      updateAutoVehicle();
      renderResults(rawStr === '' ? 'none' : 'debounced');
    });
    weightInput.addEventListener('change', () => renderResults('immediate'));
    bindAfterInteractionValidation(weightInput, 0.1, 30, cargoErrBox, 'Вес груза (т)', cargoFieldErrors);
  }

  if (lengthInput) {
    lengthInput.addEventListener('input', (e) => {
      const rawStr = e.target.value.trim();
      const raw = parseInt(rawStr, 10);
      if (Number.isFinite(raw) && raw >= 100 && raw <= 18000) {
        lengthInput.setAttribute('aria-invalid', 'false');
        cargoFieldErrors.delete(lengthInput.id);
        syncFieldErrorBanner(cargoErrBox, cargoFieldErrors);
      }
      state.lengthMm = Math.max(100, raw || 100);
      updateAutoVehicle();
      renderResults(rawStr === '' ? 'none' : 'debounced');
    });
    lengthInput.addEventListener('change', () => renderResults('immediate'));
    bindAfterInteractionValidation(lengthInput, 100, 18000, cargoErrBox, 'Длина груза (мм)', cargoFieldErrors);
  }

  if (widthInput) {
    widthInput.addEventListener('input', (e) => {
      const rawStr = e.target.value.trim();
      const raw = parseInt(rawStr, 10);
      if (Number.isFinite(raw) && raw >= 100 && raw <= 4000) {
        widthInput.setAttribute('aria-invalid', 'false');
        cargoFieldErrors.delete(widthInput.id);
        syncFieldErrorBanner(cargoErrBox, cargoFieldErrors);
      }
      state.widthMm = Math.max(100, raw || 100);
      updateAutoVehicle();
      renderResults(rawStr === '' ? 'none' : 'debounced');
    });
    widthInput.addEventListener('change', () => renderResults('immediate'));
    bindAfterInteractionValidation(widthInput, 100, 4000, cargoErrBox, 'Ширина груза (мм)', cargoFieldErrors);
  }

  if (heightInput) {
    heightInput.addEventListener('input', (e) => {
      const rawStr = e.target.value.trim();
      const raw = parseInt(rawStr, 10);
      if (Number.isFinite(raw) && raw >= 100 && raw <= 4000) {
        heightInput.setAttribute('aria-invalid', 'false');
        cargoFieldErrors.delete(heightInput.id);
        syncFieldErrorBanner(cargoErrBox, cargoFieldErrors);
      }
      state.heightMm = Math.max(100, raw || 100);
      updateAutoVehicle();
      renderResults(rawStr === '' ? 'none' : 'debounced');
    });
    heightInput.addEventListener('change', () => renderResults('immediate'));
    bindAfterInteractionValidation(heightInput, 100, 4000, cargoErrBox, 'Высота груза (мм)', cargoFieldErrors);
  }

  // Переключатель вкладок «Обычный груз» / «Европаллеты»
  const tabList = document.getElementById('cargo-mode-tablist');
  if (tabList) {
    const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        switchCargoMode(tab.dataset.mode);
      });
    });
    tabList.addEventListener('keydown', (e) => {
      const currentIdx = tabs.indexOf(document.activeElement);
      if (currentIdx === -1) return;
      let nextIdx = currentIdx;
      if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      else return;
      e.preventDefault();
      tabs[nextIdx].focus();
      switchCargoMode(tabs[nextIdx].dataset.mode);
    });
  }

  // Параметры европаллет
  const palletCountInput = document.getElementById('pallet-count');
  const palletWeightInput = document.getElementById('pallet-weight');
  const palletErrBox = document.getElementById('pallet-validation-error');

  if (palletCountInput) {
    palletCountInput.addEventListener('input', (e) => {
      const rawStr = e.target.value.trim();
      const raw = parseInt(rawStr, 10);
      if (Number.isFinite(raw) && raw >= 1 && raw <= 66) {
        palletCountInput.setAttribute('aria-invalid', 'false');
        palletFieldErrors.delete(palletCountInput.id);
        syncFieldErrorBanner(palletErrBox, palletFieldErrors);
      }
      state.palletCount = Math.max(1, raw || 1);
      updateAutoVehicle();
      renderResults(rawStr === '' ? 'none' : 'debounced');
    });
    palletCountInput.addEventListener('change', () => renderResults('immediate'));
    bindAfterInteractionValidation(palletCountInput, 1, 66, palletErrBox, 'Количество паллет (шт.)', palletFieldErrors);
  }

  if (palletWeightInput) {
    palletWeightInput.addEventListener('input', (e) => {
      const rawStr = e.target.value.trim();
      const raw = parseFloat(rawStr);
      if (Number.isFinite(raw) && raw >= 1 && raw <= 5000) {
        palletWeightInput.setAttribute('aria-invalid', 'false');
        palletFieldErrors.delete(palletWeightInput.id);
        syncFieldErrorBanner(palletErrBox, palletFieldErrors);
      }
      state.palletWeightKg = Math.max(1, raw || 1);
      updateAutoVehicle();
      renderResults(rawStr === '' ? 'none' : 'debounced');
    });
    palletWeightInput.addEventListener('change', () => renderResults('immediate'));
    bindAfterInteractionValidation(palletWeightInput, 1, 5000, palletErrBox, 'Вес 1 паллеты (кг)', palletFieldErrors);
  }

  // Модальное окно предупреждений
  const warningDialog = document.getElementById('warning-modal');
  const warningCloseBtn = document.getElementById('warning-modal-close');
  const warningAckBtn = document.getElementById('warning-modal-ack');
  if (warningDialog) {
    warningDialog.addEventListener('close', () => {
      state.dismissedWarningKey = state.activeWarningKey;
    });
    if (warningCloseBtn) {
      warningCloseBtn.addEventListener('click', () => warningDialog.close('dismiss'));
    }
    if (warningAckBtn) {
      warningAckBtn.addEventListener('click', () => warningDialog.close('ack'));
    }
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (ev) => {
        const r = warningDialog.getBoundingClientRect();
        return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
      };
      warningDialog.addEventListener('pointerdown', (ev) => { pressedOutside = isOutside(ev); });
      warningDialog.addEventListener('pointerup', (ev) => {
        if (pressedOutside && isOutside(ev)) warningDialog.close('backdrop');
      });
    }
  }

  // Ручной выбор транспорта
  const vehicleSelect = document.getElementById('select-vehicle');
  if (vehicleSelect) {
    vehicleSelect.addEventListener('change', (e) => {
      state.selectedVehicleId = e.target.value;
      state.isManualVehicleOverride = true;
      renderResults();
    });
  }

  // Сброс на автоматический подбор
  const btnResetAuto = document.getElementById('btn-reset-auto-vehicle');
  if (btnResetAuto) {
    btnResetAuto.addEventListener('click', () => {
      state.isManualVehicleOverride = false;
      updateAutoVehicle();
      renderResults();
    });
  }

  // Переключатель стилей карты (OSM / Светлая)
  document.querySelectorAll('.layer-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setBaseTileLayer(btn.dataset.tile);
    });
  });

  // Закрытие тоста для фокус-менеджмента и фолбэка без Popover API
  const toastClose = document.getElementById('app-toast-close');
  if (toastClose) {
    toastClose.addEventListener('click', () => hideToast(true));
  }

  // Кнопки действий
  const btnCopy = document.getElementById('btn-copy');
  const btnPrint = document.getElementById('btn-print');
  if (btnCopy) btnCopy.addEventListener('click', copyCalculation);
  if (btnPrint) btnPrint.addEventListener('click', () => window.print());

  // Цена дизельного топлива: ручной ввод + кнопка обновить
  const fuelInput = document.getElementById('fuel-price-input');
  const fuelErrEl = document.getElementById('fuel-price-error');
  const btnFetch = document.getElementById('btn-fetch-fuel');
  if (fuelInput) {
    const syncFuel = (val) => {
      if (val >= 10 && val <= 300) {
        fuelInput.setAttribute('aria-invalid', 'false');
        if (fuelErrEl) fuelErrEl.hidden = true;
        state.dieselPricePerLiter = val;
        updateDynamicRatesDisplay();
        renderResults();
      }
    };
    fuelInput.addEventListener('input', (e) => syncFuel(parseFloat(e.target.value)));
    fuelInput.addEventListener('change', (e) => syncFuel(parseFloat(e.target.value)));
    bindAfterInteractionValidation(fuelInput, 10, 300, fuelErrEl, 'Цена дизельного топлива (грн/л)');
  }
  if (btnFetch) btnFetch.addEventListener('click', () => fetchFuelPrice(true));
}

// Запуск при загрузке документа
document.addEventListener('DOMContentLoaded', () => {
  initRegionSelects();
  renderWaypoints();
  bindEvents();
  initMap();
  updateAutoVehicle();
  updateDynamicRatesDisplay();
  renderResults();

  fetchRoadRoute();
  fetchFuelPrice(false);
});
