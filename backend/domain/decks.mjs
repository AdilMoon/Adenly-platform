import {randomBytes} from 'node:crypto';

export const curatedDecks=[
 {code:'ADN-ENIT',lang:'en',title:'IT и работа в команде',authorName:'Редакция Adenly',importsCount:12,words:[
  {word:'Code review',translation:'Проверка кода',hint:'коуд ревью',topic:'IT и команда'},
  {word:'Deploy to production',translation:'Выкатить в продакшен',hint:'деплой ту продакшн',topic:'IT и команда'},
  {word:'Fix a bug',translation:'Исправить ошибку',hint:'фикс э баг',topic:'IT и команда'},
  {word:'Daily standup',translation:'Короткая планёрка',hint:'дэйли стэндап',topic:'IT и команда'},
  {word:'Pull request',translation:'Запрос на слияние',hint:'пул рикуэст',topic:'IT и команда'}
 ]},
 {code:'ADN-ESFD',lang:'es',title:'Тапас и вечер в городе',authorName:'Редакция Adenly',importsCount:9,words:[
  {word:'Una mesa para dos',translation:'Столик на двоих',hint:'уна меса пара дос',topic:'Гастрономия'},
  {word:'Sin hielo por favor',translation:'Без льда, пожалуйста',hint:'син йело пор фавор',topic:'Гастрономия'},
  {word:'Pan con tomate',translation:'Хлеб с томатами',hint:'пан кон томате',topic:'Гастрономия'},
  {word:'Qué recomiendas',translation:'Что порекомендуешь',hint:'ке рекомьендас',topic:'Гастрономия'},
  {word:'Para llevar',translation:'С собой навынос',hint:'пара йевар',topic:'Гастрономия'}
 ]},
 {code:'ADN-FRCF',lang:'fr',title:'Булочная и утренний кофе',authorName:'Редакция Adenly',importsCount:8,words:[
  {word:'Un croissant chaud',translation:'Тёплый круассан',hint:'эн круассан шо',topic:'Булочная'},
  {word:'Une baguette tradition',translation:'Традиционный багет',hint:'юн багет традисьон',topic:'Булочная'},
  {word:'Sur place ou à emporter',translation:'В зале или с собой',hint:'сюр пляс у а ампорте',topic:'Булочная'},
  {word:'Un café crème',translation:'Кофе со сливками',hint:'эн кафе крем',topic:'Булочная'},
  {word:'Bonne journée',translation:'Хорошего дня',hint:'бон журне',topic:'Булочная'}
 ]},
 {code:'ADN-DETR',lang:'de',title:'Вокзал и пересадка',authorName:'Редакция Adenly',importsCount:7,words:[
  {word:'Welches Gleis',translation:'Какая платформа',hint:'вельхес глайс',topic:'Поезда'},
  {word:'Pünktlich',translation:'Вовремя, по расписанию',hint:'пюнктлихь',topic:'Поезда'},
  {word:'Umsteigen',translation:'Сделать пересадку',hint:'умштайген',topic:'Поезда'},
  {word:'Sitzplatz reservieren',translation:'Забронировать место',hint:'зитцплатц резервирен',topic:'Поезда'},
  {word:'Nächster Halt',translation:'Следующая остановка',hint:'нехстер хальт',topic:'Поезда'}
 ]},
 {code:'ADN-ITAR',lang:'it',title:'Прогулка и джелато',authorName:'Редакция Adenly',importsCount:10,words:[
  {word:'Un gelato piccolo',translation:'Маленькое мороженое',hint:'ун джелато пикколо',topic:'Город'},
  {word:'Che bella vista',translation:'Какой красивый вид',hint:'ке белла виста',topic:'Город'},
  {word:'Ingresso libero',translation:'Свободный вход',hint:'ингрессо либеро',topic:'Город'},
  {word:'Un bicchiere d’acqua',translation:'Стакан воды',hint:'ун биккьере даккуа',topic:'Город'},
  {word:'A più tardi',translation:'До скорого сегодня',hint:'а пью тарди',topic:'Город'}
 ]},
 {code:'ADN-TRBZ',lang:'tr',title:'Чайная и паром',authorName:'Редакция Adenly',importsCount:11,words:[
  {word:'Bir çay lütfen',translation:'Один чай, пожалуйста',hint:'бир чай лютфен',topic:'Стамбул'},
  {word:'Vapur iskelesi',translation:'Причал парома',hint:'вапур искелеси',topic:'Стамбул'},
  {word:'Taze simit',translation:'Свежий симит',hint:'тазе симит',topic:'Стамбул'},
  {word:'Ellerinize sağlık',translation:'Спасибо повару (золотые руки)',hint:'эллеринизе саалык',topic:'Стамбул'},
  {word:'Kolay gelsin',translation:'Лёгкой работы',hint:'колай гельсин',topic:'Стамбул'}
 ]}
];

export function makeDeckCode(){
 const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ',bytes=randomBytes(4);
 return 'ADN-'+Array.from(bytes,b=>alphabet[b%alphabet.length]).join('');
}
