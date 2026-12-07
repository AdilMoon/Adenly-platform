import test from 'node:test';import assert from 'node:assert/strict';
import {translateText} from '../frontend/src/core/i18n.mjs';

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
 assert.equal(translateText('пн, 7 декабря','kk'),'дс, 7 желтоқсан');
 assert.equal(translateText('Введи фразу на English для проверки грамматики…','kk'),'Грамматиканы тексеру үшін English тілінде сөйлем жаз…');
 assert.equal(translateText('Выбери сценарий выше или напиши любую фразу на русском или English: я переведу, проверю естественность или поддержу диалог.','kk'),'Жоғарыдағы сценарийді таңда немесе қазақша не English тілінде кез келген сөйлем жаз: мен аударып, табиғилығын тексеремін немесе диалогты жалғастырамын.');
 assert.equal(translateText('Горячие клавиши и управление','kk'),'Пернелер және басқару');
 assert.equal(translateText('Уровень 15: Хранитель языков','kk'),'15-деңгей: Тіл сақтаушысы');
 assert.equal(translateText('Hello','kk'),'Hello');
 assert.equal(translateText('A cup of coffee','kk'),'A cup of coffee');
 assert.equal(translateText('Bonjour','kk'),'Bonjour');
});
