export const dialogues=[
 {id:'en-cafe',lang:'en',title:'Утро в кафе',context:'Заказ кофе и воды у бариста',turns:[
  {line:'Hello! Welcome. What would you like?',translation:'Здравствуйте! Добро пожаловать. Что желаете?',prompt:'Попроси меню вежливо',reply:'The menu please',distractors:['The bill please','Goodbye','Where is the airport'],wordId:'en-3-2'},
  {line:'Here you go. Are you ready to order?',translation:'Вот, пожалуйста. Готовы сделать заказ?',prompt:'Закажи чашку кофе',reply:'A cup of coffee',distractors:['Turn left','My passport','Today is Monday'],wordId:'en-3-0'},
  {line:'Sure! Anything else with your coffee?',translation:'Конечно! Что-нибудь ещё к кофе?',prompt:'Попроси воду',reply:'Water please',distractors:['I am a student','No','See you tomorrow'],wordId:'en-3-1'}
 ]},
 {id:'en-travel',lang:'en',title:'На вокзале',context:'Покупка билета и оплата картой',turns:[
  {line:'Good morning! How can I help you?',translation:'Доброе утро! Чем могу помочь?',prompt:'Попроси один билет',reply:'One ticket please',distractors:['I like reading','Good night','The park'],wordId:'en-5-2'},
  {line:'That is twelve pounds.',translation:'С вас двенадцать фунтов.',prompt:'Спроси про оплату картой',reply:'Can I pay by card',distractors:['Where is the airport','I am hungry','Turn right'],wordId:'en-6-1'},
  {line:'Of course! Here is your ticket.',translation:'Конечно! Вот ваш билет.',prompt:'Поблагодари от души',reply:'Thank you very much',distractors:['It is too expensive','No','My name is Anna'],wordId:'en-6-5'}
 ]},
 {id:'es-cafe',lang:'es',title:'Кофе в Мадриде',context:'Заказ напитков и счёта в кафе',turns:[
  {line:'¡Buenos días! ¿Qué deseas tomar?',translation:'Доброе утро! Что будешь пить?',prompt:'Попроси кофе',reply:'Un café',distractors:['La estación','Adiós','A la izquierda'],wordId:'es-2-0'},
  {line:'Muy bien. ¿Algo más?',translation:'Отлично. Что-нибудь ещё?',prompt:'Попроси воду вежливо',reply:'Agua por favor',distractors:['Soy estudiante','El museo','Todo recto'],wordId:'es-2-1'},
  {line:'Aquí tienes. ¡Que aproveche!',translation:'Вот, пожалуйста. Приятного аппетита!',prompt:'Похвали напиток',reply:'Está delicioso',distractors:['Cómo estás','No','El parque'],wordId:'es-2-5'}
 ]},
 {id:'es-travel',lang:'es',title:'Билет до Барселоны',context:'Покупка билета и оплата на вокзале',turns:[
  {line:'Hola, ¿en qué puedo ayudarte?',translation:'Здравствуйте, чем могу помочь?',prompt:'Попроси один билет',reply:'Un billete por favor',distractors:['Buenas noches','Tengo hambre','El museo'],wordId:'es-5-2'},
  {line:'Son quince euros.',translation:'Пятнадцать евро.',prompt:'Уточни про оплату картой',reply:'Puedo pagar con tarjeta',distractors:['Es muy caro','Me gusta leer','A la derecha'],wordId:'es-6-1'},
  {line:'Sí, claro. ¡Buen viaje!',translation:'Да, конечно. Хорошей поездки!',prompt:'Поблагодари',reply:'Muchas gracias',distractors:['No','Dónde está el aeropuerto','Adiós'],wordId:'es-6-5'}
 ]},
 {id:'fr-cafe',lang:'fr',title:'Пауза в Париже',context:'Утренний заказ в бистро',turns:[
  {line:'Bonjour ! Vous désirez ?',translation:'Здравствуйте! Что желаете?',prompt:'Закажи кофе',reply:'Un café',distractors:['La gare','Au revoir','À gauche'],wordId:'fr-2-0'},
  {line:'Tout de suite. Et avec ça ?',translation:'Сейчас будет. Что-нибудь ещё?',prompt:'Попроси воды',reply:'De l’eau',distractors:['Je suis étudiant','Bonsoir','Le musée'],wordId:'fr-2-1'},
  {line:'Voilà votre commande !',translation:'Вот ваш заказ!',prompt:'Скажи, что это вкусно',reply:'C’est délicieux',distractors:['À demain','Non','Tout droit'],wordId:'fr-2-5'}
 ]},
 {id:'fr-travel',lang:'fr',title:'В кассе вокзала',context:'Покупка билета во Франции',turns:[
  {line:'Bonjour, je peux vous aider ?',translation:'Здравствуйте, могу вам помочь?',prompt:'Попроси один билет',reply:'Un billet s’il vous plaît',distractors:['Bonne nuit','J’ai faim','Le parc'],wordId:'fr-5-2'},
  {line:'Cela fait dix-huit euros.',translation:'Это стоит восемнадцать евро.',prompt:'Спроси, можно ли оплатить картой',reply:'Je peux payer par carte',distractors:['C’est trop cher','J’aime lire','À droite'],wordId:'fr-6-1'},
  {line:'Oui, bien sûr. Bon voyage !',translation:'Да, конечно. Хорошей поездки!',prompt:'Поблагодари',reply:'Merci beaucoup',distractors:['Non','Où est l’aéroport','Bonsoir'],wordId:'fr-6-5'}
 ]},
 {id:'de-cafe',lang:'de',title:'Заказ в Берлине',context:'Разговор с официантом в кафе',turns:[
  {line:'Guten Morgen! Was möchten Sie?',translation:'Доброе утро! Что желаете?',prompt:'Закажи кофе',reply:'Ein Kaffee',distractors:['Der Bahnhof','Auf Wiedersehen','Nach links'],wordId:'de-2-0'},
  {line:'Gerne. Noch etwas dazu?',translation:'С удовольствием. Что-нибудь ещё?',prompt:'Попроси воду вежливо',reply:'Wasser bitte',distractors:['Ich bin Student','Der Park','Nein'],wordId:'de-2-1'},
  {line:'Hier bitte. Schmeckt es Ihnen?',translation:'Вот, пожалуйста. Вам нравится?',prompt:'Ответь, что это вкусно',reply:'Das ist lecker',distractors:['Bis morgen','Die Rechnung','Geradeaus'],wordId:'de-2-5'}
 ]},
 {id:'de-travel',lang:'de',title:'На вокзале в Мюнхене',context:'Покупка билета и оплата',turns:[
  {line:'Guten Tag! Bitte schön?',translation:'Добрый день! Слушаю вас.',prompt:'Попроси один билет',reply:'Eine Fahrkarte bitte',distractors:['Gute Nacht','Ich habe Hunger','Das Museum'],wordId:'de-5-2'},
  {line:'Das macht vierzehn Euro.',translation:'С вас четырнадцать евро.',prompt:'Спроси про оплату картой',reply:'Kann ich mit Karte zahlen',distractors:['Das ist zu teuer','Ich lese gern','Nach rechts'],wordId:'de-6-1'},
  {line:'Natürlich! Gute Reise.',translation:'Конечно! Хорошей поездки.',prompt:'Поблагодари',reply:'Vielen Dank',distractors:['Nein','Wo ist der Flughafen','Auf Wiedersehen'],wordId:'de-6-5'}
 ]},
 {id:'it-cafe',lang:'it',title:'Эспрессо в Риме',context:'Короткий диалог у стойки бара',turns:[
  {line:'Buongiorno! Cosa prende?',translation:'Доброе утро! Что будете брать?',prompt:'Закажи кофе',reply:'Un caffè',distractors:['La stazione','Arrivederci','A sinistra'],wordId:'it-2-0'},
  {line:'Subito! Desidera altro?',translation:'Сейчас! Желаете что-нибудь ещё?',prompt:'Попроси воду вежливо',reply:'Acqua per favore',distractors:['Sono studente','Il museo','No'],wordId:'it-2-1'},
  {line:'Ecco a Lei!',translation:'Вот, пожалуйста!',prompt:'Поблагодари бариста',reply:'Grazie',distractors:['Ho fame','Sempre dritto','Il parco'],wordId:'it-2-3'}
 ]},
 {id:'it-travel',lang:'it',title:'Поезд во Флоренцию',context:'Покупка билета и оплата картой',turns:[
  {line:'Buongiorno, desidera?',translation:'Доброе утро, что желаете?',prompt:'Попроси один билет',reply:'Un biglietto per favore',distractors:['Buonanotte','Ho fame','Il parco'],wordId:'it-5-2'},
  {line:'Sono sedici euro.',translation:'Шестнадцать евро.',prompt:'Спроси про оплату картой',reply:'Posso pagare con carta',distractors:['È troppo caro','Mi piace leggere','A destra'],wordId:'it-6-1'},
  {line:'Certo! Buon viaggio.',translation:'Конечно! Хорошей поездки.',prompt:'Поблагодари от души',reply:'Grazie mille',distractors:['No','Dov’è l’aeroporto','Arrivederci'],wordId:'it-6-5'}
 ]},
 {id:'tr-cafe',lang:'tr',title:'Кофе в Стамбуле',context:'Вежливый заказ в кофейне',turns:[
  {line:'Merhaba! Hoş geldiniz, ne alırsınız?',translation:'Здравствуйте! Добро пожаловать, что будете?',prompt:'Закажи кофе',reply:'Bir kahve',distractors:['İstasyon','Güle güle','Sola'],wordId:'tr-2-0'},
  {line:'Tabii. Yanında bir şey ister misiniz?',translation:'Конечно. Хотите что-нибудь к нему?',prompt:'Попроси воду вежливо',reply:'Su lütfen',distractors:['Öğrenciyim','Müze','Hayır'],wordId:'tr-2-1'},
  {line:'Buyurun, afiyet olsun!',translation:'Пожалуйста, приятного аппетита!',prompt:'Поблагодари',reply:'Teşekkürler',distractors:['Açım','Düz git','Park'],wordId:'tr-0-3'}
 ]},
 {id:'tr-travel',lang:'tr',title:'Поездка по Турции',context:'Покупка билета и оплата картой',turns:[
  {line:'Günaydın! Nasıl yardımcı olabilirim?',translation:'Доброе утро! Чем могу помочь?',prompt:'Попроси один билет',reply:'Bir bilet lütfen',distractors:['İyi geceler','Açım','Park'],wordId:'tr-5-2'},
  {line:'Yüz lira lütfen.',translation:'Сто лир, пожалуйста.',prompt:'Спроси про оплату картой',reply:'Kartla ödeyebilir miyim',distractors:['Çok pahalı','Okumayı seviyorum','Sağa'],wordId:'tr-6-1'},
  {line:'Evet, buyurun biletiniz.',translation:'Да, вот ваш билет.',prompt:'Поблагодари вежливо',reply:'Çok teşekkür ederim',distractors:['Hayır','Havalimanı nerede','Güle güle'],wordId:'tr-6-5'}
 ]}
];
export const stories=[
 {id:'en-london',lang:'en',title:'Утро у Кингс-Кросс',place:'Лондон',lines:[
  ['Hello! My name is Anna.','Привет! Меня зовут Анна.','хэлоу май нейм из анна'],
  ['Today is Monday, and I wake up early.','Сегодня понедельник, и я просыпаюсь рано.','тудэй из мандэй энд ай уэйк ап ёрли'],
  ['Excuse me, where is the station?','Извините, где вокзал?','уэр из зэ стейшн'],
  ['Turn left, then a cup of coffee please!','Поверните налево, а затем чашку кофе, пожалуйста!','тёрн лефт э кап оф кофи плиз']
 ],question:'Что Анна ищет утром в Лондоне?',answer:'Вокзал и чашку кофе',options:['Вокзал и чашку кофе','Аэропорт и паспорт','Закрытый музей'],wordIds:['en-1-0','en-2-0','en-3-0']},
 {id:'en-bookshop',lang:'en',title:'Книжная лавка у парка',place:'Лондон',lines:[
  ['Is the shop open today?','Магазин сегодня открыт?','из зэ шоп оупен тудэй'],
  ['Yes! I like reading very much.','Да! Я очень люблю читать.','йес ай лайк ридинг'],
  ['How much is this book? Can I pay by card?','Сколько стоит эта книга? Можно оплатить картой?','хау мач из зис кэн ай пэй бай кард'],
  ['Thank you very much. See you tomorrow!','Большое спасибо. Увидимся завтра!','сэнк ю вери мач си ю тумороу']
 ],question:'Как покупатель оплачивает книгу?',answer:'Банковской картой',options:['Банковской картой','Двумя билетами','Только наличными'],wordIds:['en-4-2','en-6-0','en-6-1']},
 {id:'es-malaga',lang:'es',title:'Вечер в Андалусии',place:'Малага',lines:[
  ['Buenas tardes! Me llamo Ana.','Добрый день! Меня зовут Анна.','ме йямо ана'],
  ['Tengo una reserva cerca del parque.','У меня есть бронь рядом с парком.','тенго уна ресерва'],
  ['Un café y agua por favor.','Кофе и воду, пожалуйста.','ун кафе и агуа пор фавор'],
  ['Está delicioso. Muchas gracias!','Это вкусно. Большое спасибо!','эста делисьосо мучас грасьяс']
 ],question:'Где у Анны оформлена бронь?',answer:'Рядом с парком',options:['Рядом с парком','В аэропорту','У вокзала'],wordIds:['es-5-0','es-2-0','es-6-5']},
 {id:'es-museo',lang:'es',title:'Два билета в музей',place:'Мадрид',lines:[
  ['Buenos días! Está abierto hoy el museo?','Доброе утро! Музей сегодня открыт?','буэнос диас эста абьерто ой'],
  ['Sí, todo recto y a la derecha.','Да, всё прямо и направо.','тодо ректо а ла дереча'],
  ['Dos entradas por favor. Puedo pagar con tarjeta?','Два билета, пожалуйста. Можно оплатить картой?','дос энтрадас пуэдо пагар кон тархета'],
  ['Muchas gracias y buen viaje!','Большое спасибо и хорошей поездки!','мучас грасьяс буэн вьяхе']
 ],question:'Сколько билетов покупает герой?',answer:'Два билета',options:['Два билета','Один билет на поезд','Счёт в кафе'],wordIds:['es-3-1','es-6-3','es-6-1']},
 {id:'fr-market',lang:'fr',title:'Суббота на рынке',place:'Франция',lines:[
  ['Bonjour! Je me lève tôt aujourd’hui.','Здравствуйте! Сегодня я встаю рано.','бонжур жё мё лев то'],
  ['C’est ouvert? Combien ça coûte?','Открыто? Сколько это стоит?','сэ увер комбьян са кут'],
  ['Je peux payer par carte, s’il vous plaît?','Можно оплатить картой, пожалуйста?','жё пё пейе пар карт'],
  ['Un café après le marché: c’est délicieux!','Кофе после рынка: это очень вкусно!','эн кафе сэ делисьё']
 ],question:'Как герой хочет оплатить покупку?',answer:'Банковской картой',options:['Банковской картой','Наличными у кассы','Билетом на поезд'],wordIds:['fr-4-0','fr-6-0','fr-6-1']},
 {id:'fr-gare',lang:'fr',title:'Поезд с Лионского вокзала',place:'Париж',lines:[
  ['Bonjour, où est la gare s’il vous plaît?','Здравствуйте, где вокзал, пожалуйста?','ля гар силь ву пле'],
  ['Tout droit, puis à gauche.','Прямо, затем налево.','ту друа а гош'],
  ['Un billet s’il vous plaît, et de l’eau.','Один билет, пожалуйста, и воды.','эн бийе силь ву пле дё ло'],
  ['Merci beaucoup! Bon voyage!','Большое спасибо! Хорошей поездки!','мерси боку бон вуаяж']
 ],question:'Как пройти к вокзалу?',answer:'Прямо, затем налево',options:['Прямо, затем налево','Сразу направо в парк','Через аэропорт'],wordIds:['fr-3-0','fr-5-2','fr-5-5']},
 {id:'de-munster',lang:'de',title:'Поезд через Мюнстер',place:'Мюнстер',lines:[
  ['Guten Morgen! Ich stehe früh auf.','Доброе утро! Я встаю рано.','гутен морген ихь штее фрю ауф'],
  ['Wo ist der Bahnhof? Geradeaus und nach links.','Где вокзал? Прямо и налево.','дер банхоф герадеаус'],
  ['Eine Fahrkarte bitte. Kann ich mit Karte zahlen?','Один билет, пожалуйста. Можно оплатить картой?','айне фаркарте битте'],
  ['Ein Kaffee am Gleis. Gute Reise!','Кофе у платформы. Хорошей поездки!','айн кафе гуте райзе']
 ],question:'Куда нужно идти до вокзала?',answer:'Прямо и налево',options:['Прямо и налево','Направо к парку','Назад к музею'],wordIds:['de-2-0','de-3-0','de-5-2']},
 {id:'de-abend',lang:'de',title:'Вечернее кафе в городе',place:'Берлин',lines:[
  ['Hallo! Ist heute geöffnet?','Привет! Сегодня открыто?','халло ист хойте геёфнет'],
  ['Ja, bitte! Hier ist die Speisekarte.','Да, пожалуйста! Вот меню.','ди шпайзекарте'],
  ['Ich habe Hunger. Ein Kaffee und Wasser bitte.','Я голоден. Кофе и воду, пожалуйста.','ихь хабе хунгер вассер битте'],
  ['Das ist lecker. Die Rechnung bitte, vielen Dank!','Это вкусно. Счёт, пожалуйста, большое спасибо!','ди рехнунг филен данк']
 ],question:'Что просит посетитель в конце ужина?',answer:'Принести счёт',options:['Принести счёт','Показать дорогу в аэропорт','Проверить паспорт'],wordIds:['de-2-2','de-2-3','de-6-5']},
 {id:'it-firenze',lang:'it',title:'Огни над Арно',place:'Флоренция',lines:[
  ['Buongiorno! Ho una prenotazione a Firenze.','Доброе утро! У меня бронь во Флоренции.','буонджорно о уна пренотацьоне'],
  ['Un caffè e acqua per favore.','Кофе и воду, пожалуйста.','ун каффе э аккуа пер фаворе'],
  ['Dov’è il museo? Sempre dritto!','Где музей? Всё время прямо!','иль музео семпре дритто'],
  ['La sera sul ponte. Grazie mille!','Вечер на мосту. Большое спасибо!','грацие милле']
 ],question:'Как пройти к музею во Флоренции?',answer:'Всё время прямо',options:['Всё время прямо','Сразу налево','Через аэропорт'],wordIds:['it-5-0','it-2-0','it-3-5']},
 {id:'it-stazione',lang:'it',title:'Билет до Рима',place:'Рим',lines:[
  ['Buongiorno! Dov’è la stazione?','Доброе утро! Где вокзал?','ла стацьоне'],
  ['A sinistra dopo il parco.','Налево после парка.','а синистра иль парко'],
  ['Due biglietti per favore. Posso pagare con carta?','Два билета, пожалуйста. Можно оплатить картой?','дуэ бильетти поссо пагаре кон карта'],
  ['Certo, buon viaggio e a domani!','Конечно, хорошей поездки и до завтра!','буон вьяджо а домани']
 ],question:'Где находится вокзал?',answer:'Налево после парка',options:['Налево после парка','Справа у аэропорта','Закрыт до понедельника'],wordIds:['it-3-0','it-6-3','it-5-5']},
 {id:'tr-bosphorus',lang:'tr',title:'Утро у Босфора',place:'Стамбул',lines:[
  ['Günaydın! Bugün erken uyanıyorum.','Доброе утро! Сегодня я просыпаюсь рано.','гюнайдын эркен уяныйорум'],
  ['İstasyon nerede? Düz git ve sola.','Где станция? Идите прямо и налево.','истасьон дюз гит'],
  ['Bir bilet lütfen ve bir kahve.','Один билет, пожалуйста, и кофе.','бир билет лютфен бир кахве'],
  ['Çok lezzetli! Çok teşekkür ederim.','Очень вкусно! Большое спасибо.','чок леззетли чок тешеккюр эдерим']
 ],question:'Что заказывает герой вместе с билетом?',answer:'Чашку кофе',options:['Чашку кофе','Два билета в музей','Счёт в отеле'],wordIds:['tr-1-5','tr-5-2','tr-2-0']},
 {id:'tr-carsi',lang:'tr',title:'Прогулка по базару',place:'Стамбул',lines:[
  ['Merhaba! Bugün açık mı?','Здравствуйте! Сегодня открыто?','мерхаба бугюн ачык мы'],
  ['Evet! Bu ne kadar?','Да! Сколько это стоит?','эвет бу не кадар'],
  ['Kartla ödeyebilir miyim? Teşekkürler!','Можно оплатить картой? Спасибо!','картла ёдейебилир мийим тешеккюрлер'],
  ['Yarın görüşürüz, iyi yolculuklar!','Увидимся завтра, хорошей поездки!','ярын гёрюшюрюз ийи йолджулуклар']
 ],question:'О чём спрашивает покупатель перед оплатой?',answer:'Можно ли оплатить картой',options:['Можно ли оплатить картой','Где находится аэропорт','Как пройти в парк'],wordIds:['tr-6-4','tr-6-0','tr-6-1']}
];
