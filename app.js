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
    maxHeightMm: 2000
  },
  medium: {
    id: 'medium',
    name: 'Среднетоннажные (до 10 т | до 7.2 м)',
    shortName: 'Среднетоннажные (до 10 т)',
    maxWeightTon: 10.0,
    maxLengthMm: 7200,
    maxWidthMm: 2400,
    maxHeightMm: 2400
  },
  heavy: {
    id: 'heavy',
    name: 'Крупнотоннажные (до 20 т | до 9.6 м)',
    shortName: 'Крупнотоннажные (до 20 т)',
    maxWeightTon: 20.0,
    maxLengthMm: 9600,
    maxWidthMm: 2400,
    maxHeightMm: 2400
  },
  euro: {
    id: 'euro',
    name: 'Еврофуры (до 22 т | до 13.6 м)',
    shortName: 'Еврофура (до 22 т)',
    maxWeightTon: 22.0,
    maxLengthMm: 13600,
    maxWidthMm: 2400,
    maxHeightMm: 2400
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

// Состояние приложения
const state = {
  regionFromId: 'kyiv-reg',
  cityFromId: 'kyiv',
  regionToId: 'kyiv-reg',
  cityToId: 'bila-tserkva',
  
  weightTon: 1.5,
  lengthMm: 3200,
  widthMm: 1900,
  heightMm: 1800,

  recommendedVehicleId: 'small',
  selectedVehicleId: 'small',
  isManualVehicleOverride: false,

  distanceKm: 84,
  isRouteLoading: false,
  routeCoordinates: null,

  // Цена 1 литра дизельного топлива (грн/л) — основа для динамических тарифов
  dieselPricePerLiter: 92.40
};

// Инстансы карты Leaflet
let map = null;
let routeLayer = null;
let startMarker = null;
let endMarker = null;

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
  // 3. Крупнотоннажные: Вес до 20 т, Длина до 9.6 м (Ширина до 2.4 м, Высота до 2.4 м)
  if (weightTon <= 20.0 && lengthMm <= 9600 && widthMm <= 2400 && heightMm <= 2400) {
    return 'heavy';
  }
  // 4. Еврофуры: Вес до 22 т, Длина до 13.6 м (Ширина до 2.4 м, Высота до 2.4 м)
  return 'euro';
}

/**
 * Проверка на превышение габаритов или массы еврофуры (негабарит)
 */
function checkOversized(weightTon, lengthMm, widthMm, heightMm) {
  return (weightTon > 22.0 || lengthMm > 13600 || widthMm > 2400 || heightMm > 2400);
}

/**
 * Расчет стоимости:
 * Тариф = Цена ДТ (грн/л) × Коэффициент_авто
 * Цена за ВСЮ МАШИНУ:
 *   Итоговая цена с НДС = Расстояние (км) × Тариф
 *   Итоговая цена без НДС = Итоговая цена с НДС / 1.2
 */
function calculateCost() {
  const vehicle = VEHICLES[state.selectedVehicleId] || VEHICLES.small;
  const dist = Math.max(1, state.distanceKm);

  // Динамический тариф: Цена ДТ × коэффициент (округляем до 2 знаков)
  const coeff = VEHICLE_COEFFICIENTS[state.selectedVehicleId] || VEHICLE_COEFFICIENTS.small;
  const rate = Math.round(state.dieselPricePerLiter * coeff * 100) / 100;

  // Расчет строго по формуле
  const priceWithVat = dist * rate;
  const priceWithoutVat = priceWithVat / 1.2;

  const isLowWeight = state.weightTon < 1.0;
  const isOversized = checkOversized(state.weightTon, state.lengthMm, state.widthMm, state.heightMm);

  return {
    dist,
    rate,
    vehicle,
    priceWithVat: Math.round(priceWithVat),
    priceWithoutVat: Math.round(priceWithoutVat),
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

  // Обновляем опции выпадающего списка авто
  const vehicleSelect = document.getElementById('select-vehicle');
  if (vehicleSelect) {
    const labels = {
      small:  `Малотоннажные (до 2 т | до 4.2 м) — ${rates.small.toFixed(2)} грн / км`,
      medium: `Среднетоннажные (до 10 т | до 7.2 м) — ${rates.medium.toFixed(2)} грн / км`,
      heavy:  `Крупнотоннажные (до 20 т | до 9.6 м) — ${rates.heavy.toFixed(2)} грн / км`,
      euro:   `Еврофуры (до 22 т | до 13.6 м) — ${rates.euro.toFixed(2)} грн / км`
    };
    Array.from(vehicleSelect.options).forEach(opt => {
      if (labels[opt.value]) opt.textContent = labels[opt.value];
    });
  }
}

/**
 * Получает актуальную цену ДТ с сайта minfin.com.ua через CORS-прокси
 */
async function fetchFuelPrice() {
  const btn = document.getElementById('btn-fetch-fuel');
  const input = document.getElementById('fuel-price-input');
  const errEl = document.getElementById('fuel-price-error');
  if (!btn || !input) return;

  btn.disabled = true;
  btn.innerHTML = '⏳ Загрузка...';
  if (errEl) { errEl.classList.add('hidden'); errEl.textContent = ''; }

  try {
    const targetUrl = 'https://index.minfin.com.ua/markets/fuel/dt/';
    const proxyUrl  = 'https://api.allorigins.win/raw?url=' + encodeURIComponent(targetUrl);
    const resp = await fetch(proxyUrl, { signal: AbortSignal.timeout(7000) });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const html = await resp.text();

    // Пробуем найти среднюю цену ДТ в нескольких форматах HTML minfin
    let price = null;

    // Формат 1: JSON-данные вида "avg":"51.27" или "avg":51.27
    const jsonMatch = html.match(/"avg"\s*:\s*"?([\d]{2,3}(?:[.,]\d{1,2})?)"?/);
    if (jsonMatch) price = parseFloat(jsonMatch[1].replace(',', '.'));

    // Формат 2: таблица — первая числовая ячейка в строке с ДТ
    if (!price) {
      const tdMatch = html.match(/class="[^"]*fuel[^"]*"[^>]*>[\s\S]{0,200}?(\d{2,3}[.,]\d{1,2})/);
      if (tdMatch) price = parseFloat(tdMatch[1].replace(',', '.'));
    }

    // Формат 3: просто первое правдоподобное число цены топлива (40..200 грн)
    if (!price) {
      const allNums = [...html.matchAll(/\b(\d{2,3}[.,]\d{2})\b/g)];
      for (const m of allNums) {
        const n = parseFloat(m[1].replace(',', '.'));
        if (n >= 40 && n <= 200) { price = n; break; }
      }
    }

    if (price && price >= 40 && price <= 200) {
      state.dieselPricePerLiter = price;
      input.value = price.toFixed(2);
      updateDynamicRatesDisplay();
      renderResults();
    } else {
      throw new Error('Не удалось распознать цену топлива в ответе сервиса');
    }
  } catch (err) {
    console.warn('fetchFuelPrice error:', err);
    if (errEl) {
      errEl.textContent = `⚠️ Не удалось обновить цену: ${err.message}. Используется текущее значение.`;
      errEl.classList.remove('hidden');
    }
  } finally {
    btn.disabled = false;
    btn.innerHTML = '🔄 Обновить цену топлива';
  }
}

/**
 * Запрос дорожного маршрута через OSRM по территории Украины
 */
async function fetchRoadRoute(fromCity, toCity) {
  const cacheKey1 = `${fromCity.id}_${toCity.id}`;
  const cacheKey2 = `${toCity.id}_${fromCity.id}`;
  
  if (PRESET_DISTANCES[cacheKey1]) {
    state.distanceKm = PRESET_DISTANCES[cacheKey1];
  } else if (PRESET_DISTANCES[cacheKey2]) {
    state.distanceKm = PRESET_DISTANCES[cacheKey2];
  } else {
    state.distanceKm = calculateHaversineDistance(fromCity.lat, fromCity.lng, toCity.lat, toCity.lng);
  }

  state.routeCoordinates = [
    [fromCity.lat, fromCity.lng],
    [toCity.lat, toCity.lng]
  ];

  state.isRouteLoading = true;
  renderRouteLoading(true);

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${fromCity.lng},${fromCity.lat};${toCity.lng},${toCity.lat}?overview=full&geometries=geojson`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data && data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        state.distanceKm = Math.round(route.distance / 1000);
        if (route.geometry && route.geometry.coordinates) {
          state.routeCoordinates = route.geometry.coordinates.map(pt => [pt[1], pt[0]]);
        }
      }
    }
  } catch (err) {
    console.warn('OSRM routing offline fallback', err);
  } finally {
    state.isRouteLoading = false;
    renderRouteLoading(false);
    updateMap();
    renderResults();
  }
}

function renderRouteLoading(isLoading) {
  const badge = document.getElementById('distance-loading-indicator');
  if (badge) badge.style.display = isLoading ? 'inline-flex' : 'none';
}

/**
 * Инициализация интерактивной карты Leaflet
 */
function initMap() {
  const mapElement = document.getElementById('map');
  if (!mapElement || typeof L === 'undefined') return;

  map = L.map('map', {
    center: [48.8, 31.5],
    zoom: 6,
    zoomControl: true
  });

  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 19
  }).addTo(map);

  updateMap();
}

/**
 * Обновление маркеров и полилинии маршрута на карте
 */
function updateMap() {
  if (!map || typeof L === 'undefined') return;

  const fromCity = findCity(state.cityFromId);
  const toCity = findCity(state.cityToId);

  if (routeLayer) map.removeLayer(routeLayer);
  if (startMarker) map.removeLayer(startMarker);
  if (endMarker) map.removeLayer(endMarker);

  const startIcon = L.divIcon({
    className: 'custom-map-marker',
    html: `<div class="w-8 h-8 bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-lg font-bold border-2 border-white ring-2 ring-emerald-300 transform -translate-x-1/2 -translate-y-1/2 text-xs">А</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });

  const endIcon = L.divIcon({
    className: 'custom-map-marker',
    html: `<div class="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-lg font-bold border-2 border-white ring-2 ring-blue-300 transform -translate-x-1/2 -translate-y-1/2 text-xs">Б</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });

  startMarker = L.marker([fromCity.lat, fromCity.lng], { icon: startIcon })
    .bindPopup(`<b>Отправление:</b> ${fromCity.name}`)
    .addTo(map);

  endMarker = L.marker([toCity.lat, toCity.lng], { icon: endIcon })
    .bindPopup(`<b>Назначение:</b> ${toCity.name}`)
    .addTo(map);

  const coords = state.routeCoordinates || [
    [fromCity.lat, fromCity.lng],
    [toCity.lat, toCity.lng]
  ];

  routeLayer = L.polyline(coords, {
    color: '#2563eb',
    weight: 5,
    opacity: 0.85,
    lineJoin: 'round'
  }).addTo(map);

  const bounds = L.latLngBounds(coords);
  map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
}

/**
 * Отрисовка всех результатов в DOM
 */
function renderResults() {
  const fromCity = findCity(state.cityFromId);
  const toCity = findCity(state.cityToId);
  const calc = calculateCost();

  // Стоимость
  const elPriceWithVat = document.getElementById('res-price-with-vat');
  const elPriceWithoutVat = document.getElementById('res-price-without-vat');
  if (elPriceWithVat) elPriceWithVat.textContent = calc.priceWithVat.toLocaleString('ru-RU');
  if (elPriceWithoutVat) elPriceWithoutVat.textContent = calc.priceWithoutVat.toLocaleString('ru-RU');

  // Детализация
  const elRouteTitle = document.getElementById('res-route-title');
  const elDistance = document.getElementById('res-distance');
  const elDisplayDist = document.getElementById('display-dist-km');
  const elWeight = document.getElementById('res-weight');
  const elDimensions = document.getElementById('res-dimensions');
  const elVehicleName = document.getElementById('res-vehicle-name');
  const elVehicleBadge = document.getElementById('res-vehicle-badge');
  const elRate = document.getElementById('res-rate');
  const elFormula = document.getElementById('res-formula');

  if (elRouteTitle) elRouteTitle.textContent = `${fromCity.name.split(' (')[0]} → ${toCity.name.split(' (')[0]}`;
  if (elDistance) elDistance.textContent = `${calc.dist} км`;
  if (elDisplayDist) elDisplayDist.textContent = `${calc.dist} км`;
  if (elWeight) elWeight.textContent = `${state.weightTon.toFixed(2)} т (${Math.round(state.weightTon * 1000)} кг)`;
  if (elDimensions) elDimensions.textContent = `${state.lengthMm} × ${state.widthMm} × ${state.heightMm} мм`;
  if (elVehicleName) elVehicleName.textContent = calc.vehicle.name;
  if (elVehicleBadge) elVehicleBadge.textContent = calc.vehicle.shortName;
  if (elRate) elRate.textContent = `${calc.rate} грн / км (за авто)`;

  if (elFormula) {
    elFormula.innerHTML = `
      <span>${calc.dist} км × ${calc.rate} ₴/км = </span>
      <b class="text-emerald-700">${calc.priceWithVat.toLocaleString('ru-RU')} ₴ (с НДС)</b>
      <span class="text-slate-400"> | без НДС: </span>
      <b class="text-slate-700">${calc.priceWithoutVat.toLocaleString('ru-RU')} ₴</b>
    `;
  }

  // Большое заметное предупреждение про вес < 1т
  const elPostal = document.getElementById('postal-recommendation');
  if (elPostal) {
    elPostal.style.display = calc.isLowWeight ? 'flex' : 'none';
  }

  // Предупреждение о негабарите
  const elOversized = document.getElementById('oversized-warning');
  if (elOversized) {
    elOversized.style.display = calc.isOversized ? 'flex' : 'none';
  }

  // Индикатор автоподбора / ручного выбора
  const elRecBadge = document.getElementById('vehicle-recommendation-badge');
  const elResetAutoBtn = document.getElementById('btn-reset-auto-vehicle');
  if (elRecBadge && elResetAutoBtn) {
    if (state.isManualVehicleOverride) {
      elRecBadge.className = 'inline-flex items-center text-[10px] font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300';
      elRecBadge.textContent = 'Выбрано вручную';
      elResetAutoBtn.style.display = 'inline-block';
    } else {
      elRecBadge.className = 'inline-flex items-center text-[10px] font-semibold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 border border-blue-200';
      elRecBadge.textContent = 'Автоподбор активен';
      elResetAutoBtn.style.display = 'none';
    }
  }

  // Синхронизация селектора
  const vehicleSelect = document.getElementById('select-vehicle');
  if (vehicleSelect && vehicleSelect.value !== state.selectedVehicleId) {
    vehicleSelect.value = state.selectedVehicleId;
  }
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
 * Автоматический подбор авто при изменении массы/габаритов
 */
function updateAutoVehicle() {
  const recId = autoRecommendVehicle(state.weightTon, state.lengthMm, state.widthMm, state.heightMm);
  state.recommendedVehicleId = recId;
  if (!state.isManualVehicleOverride) {
    state.selectedVehicleId = recId;
  }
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

  const regFrom = document.getElementById('select-region-from');
  const regTo = document.getElementById('select-region-to');
  if (regFrom) regFrom.value = state.regionFromId;
  if (regTo) regTo.value = state.regionToId;

  populateCitySelect('from', state.regionFromId, state.cityFromId);
  populateCitySelect('to', state.regionToId, state.cityToId);

  const fromCity = findCity(state.cityFromId);
  const toCity = findCity(state.cityToId);
  fetchRoadRoute(fromCity, toCity);
}

/**
 * Копирование коммерческого предложения
 */
function copyCalculation() {
  const fromCity = findCity(state.cityFromId);
  const toCity = findCity(state.cityToId);
  const calc = calculateCost();

  const text = `📦 РАСЧЕТ СТОИМОСТИ ДОСТАВКИ ПО УКРАИНЕ
Маршрут: ${fromCity.name} → ${toCity.name}
Расстояние: ${calc.dist} км
Вес груза: ${state.weightTon.toFixed(2)} т (${Math.round(state.weightTon * 1000)} кг)
Габариты (Д×Ш×В): ${state.lengthMm} × ${state.widthMm} × ${state.heightMm} мм
Транспорт: ${calc.vehicle.name}
Тариф за автомобиль: ${calc.rate} грн / км (с НДС)

ИТОГО К ОПЛАТЕ:
• Стоимость С НДС (20%): ${calc.priceWithVat.toLocaleString('ru-RU')} грн
• Стоимость БЕЗ НДС: ${calc.priceWithoutVat.toLocaleString('ru-RU')} грн`;

  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('btn-copy');
    if (btn) {
      const orig = btn.innerHTML;
      btn.innerHTML = `<span>✓</span> Скопировано!`;
      btn.classList.add('bg-emerald-600', 'text-white');
      setTimeout(() => {
        btn.innerHTML = orig;
        btn.classList.remove('bg-emerald-600', 'text-white');
      }, 2000);
    }
  }).catch(() => alert(text));
}

/**
 * Привязка событий элементов управления
 */
function bindEvents() {
  // Каскад Отправления
  const regFrom = document.getElementById('select-region-from');
  const cityFrom = document.getElementById('select-city-from');
  if (regFrom) {
    regFrom.addEventListener('change', (e) => {
      state.regionFromId = e.target.value;
      populateCitySelect('from', state.regionFromId);
      const fromCity = findCity(state.cityFromId);
      const toCity = findCity(state.cityToId);
      fetchRoadRoute(fromCity, toCity);
    });
  }
  if (cityFrom) {
    cityFrom.addEventListener('change', (e) => {
      state.cityFromId = e.target.value;
      const fromCity = findCity(state.cityFromId);
      const toCity = findCity(state.cityToId);
      fetchRoadRoute(fromCity, toCity);
    });
  }

  // Каскад Назначения
  const regTo = document.getElementById('select-region-to');
  const cityTo = document.getElementById('select-city-to');
  if (regTo) {
    regTo.addEventListener('change', (e) => {
      state.regionToId = e.target.value;
      populateCitySelect('to', state.regionToId);
      const fromCity = findCity(state.cityFromId);
      const toCity = findCity(state.cityToId);
      fetchRoadRoute(fromCity, toCity);
    });
  }
  if (cityTo) {
    cityTo.addEventListener('change', (e) => {
      state.cityToId = e.target.value;
      const fromCity = findCity(state.cityFromId);
      const toCity = findCity(state.cityToId);
      fetchRoadRoute(fromCity, toCity);
    });
  }

  // Кнопка реверса
  const btnSwap = document.getElementById('btn-swap');
  if (btnSwap) btnSwap.addEventListener('click', swapLocations);

  // Параметры груза
  const weightInput = document.getElementById('cargo-weight');
  const weightKgDisplay = document.getElementById('cargo-weight-kg');
  const lengthInput = document.getElementById('cargo-length');
  const widthInput = document.getElementById('cargo-width');
  const heightInput = document.getElementById('cargo-height');

  if (weightInput) {
    weightInput.addEventListener('input', (e) => {
      const val = Math.max(0.01, parseFloat(e.target.value) || 0.1);
      state.weightTon = val;
      if (weightKgDisplay) weightKgDisplay.textContent = `${Math.round(val * 1000).toLocaleString('ru-RU')} кг`;
      updateAutoVehicle();
      renderResults();
    });
  }

  if (lengthInput) {
    lengthInput.addEventListener('input', (e) => {
      state.lengthMm = Math.max(100, parseInt(e.target.value, 10) || 100);
      updateAutoVehicle();
      renderResults();
    });
  }

  if (widthInput) {
    widthInput.addEventListener('input', (e) => {
      state.widthMm = Math.max(100, parseInt(e.target.value, 10) || 100);
      updateAutoVehicle();
      renderResults();
    });
  }

  if (heightInput) {
    heightInput.addEventListener('input', (e) => {
      state.heightMm = Math.max(100, parseInt(e.target.value, 10) || 100);
      updateAutoVehicle();
      renderResults();
    });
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

  // Кнопки действий
  const btnCopy = document.getElementById('btn-copy');
  const btnPrint = document.getElementById('btn-print');
  if (btnCopy) btnCopy.addEventListener('click', copyCalculation);
  if (btnPrint) btnPrint.addEventListener('click', () => window.print());

  // Цена дизельного топлива: ручной ввод + кнопка обновить
  const fuelInput = document.getElementById('fuel-price-input');
  const btnFetch  = document.getElementById('btn-fetch-fuel');
  if (fuelInput) {
    fuelInput.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      if (val >= 10 && val <= 300) {
        state.dieselPricePerLiter = val;
        updateDynamicRatesDisplay();
        renderResults();
      }
    });
    fuelInput.addEventListener('change', (e) => {
      const val = parseFloat(e.target.value);
      if (val >= 10 && val <= 300) {
        state.dieselPricePerLiter = val;
        updateDynamicRatesDisplay();
        renderResults();
      }
    });
  }
  if (btnFetch) btnFetch.addEventListener('click', fetchFuelPrice);
}

// Запуск при загрузке документа
document.addEventListener('DOMContentLoaded', () => {
  initRegionSelects();
  bindEvents();
  initMap();
  updateAutoVehicle();
  updateDynamicRatesDisplay(); // Инициализация динамических тарифов по ДТ

  const fromCity = findCity(state.cityFromId);
  const toCity = findCity(state.cityToId);
  fetchRoadRoute(fromCity, toCity);
});
