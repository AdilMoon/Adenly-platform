import test from 'node:test';import assert from 'node:assert/strict';
import {translateText} from '../dist/modules/i18n.mjs';

test('Локализация интерфейса на казахский (kk) переводит строки и не затрагивает иностранные слова',()=>{
 assert.equal(translateText('Мой день','ru'),'Мой день');
 assert.equal(translateText('Мой день','kk'),'Менің күнім');
 assert.equal(translateText('Цель на сегодня','kk'),'Бүгінгі мақсат');
 assert.equal(translateText('Слово дня','kk'),'Күн сөзі');
 assert.equal(translateText('Карточка прогресса','kk'),'Прогресс карточкасы');
 assert.equal(translateText('Проверить фразу','kk'),'Сөйлемді тексеру');
 assert.equal(translateText('Привет, Арнур','kk'),'Сәлем, Арнур');
 assert.equal(translateText('Ур. 3 / 240 XP','kk'),'3-деңгей / 240 XP');
 assert.equal(translateText('7 из 14 уроков пройдено','kk'),'14 сабақтың 7-і өтілді');
 assert.equal(translateText('Hello','kk'),'Hello');
 assert.equal(translateText('A cup of coffee','kk'),'A cup of coffee');
 assert.equal(translateText('Bonjour','kk'),'Bonjour');
});
