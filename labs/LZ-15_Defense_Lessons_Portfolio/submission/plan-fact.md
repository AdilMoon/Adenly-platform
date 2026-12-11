# Болжам мен факт — 11.12.2026

| Өлшем | Жоспар | Факт | Ауытқу және себебі |
| --- | --- | --- | --- |
| Мерзім | 15 оқу аптасы | Прототип срезі 11.12.2026 | Δ белгісіз. Қабылдау күні тіркелмеген. |
| Көлем | MVP және 15 ЛЗ | 15 қалта. Прототип бар. | Қабылдау толық емес. Сыртқы UAT ашық. |
| Еңбек | 360 сағ номинал, 245 сағ capacity | Табель жоқ | Δ белгісіз. Сағат журналданбаған. |
| Резерв | Номиналдың 20%-ы = 72 сағ | Шығыс тіркелмеген | Δ белгісіз. Резерв журналы жоқ. |
| Ағым / DORA | 2 спринт пен deploy журналы | Метрикалар бос | Start/Done және deploy оқиғалары жоқ. |
| Қабылдау | 10 UAT сценарийі | Локал smoke және engine тексерісі | Сыртқы қабылдау ашық. Хаттама жоқ. |
| Қаржы | 3 жылға 4 490 000 ₸ TCO | Нақты шығын/түсім есебі жоқ | Δ есептелмейді. Бұл жорамалдық модель. |

- **Мерзім.** Flask референсі бойынша бес тапсырмаға P50 = 4 апта, P85 = 8 апта, P95 = 11 апта. Adenly-дің қабылдау мерзімін бекітуге өзіндік done тарихы қажет. [ЛЗ 06](https://github.com/AdilMoon/Adenly-platform/blob/6a59dcb/data/forecast.json)
- **Көлем.** Репозиторийде 15 зертханалық бума бар. Өнімде сабақ, сөздік, прогресс және Auth жолдары бар. Екі интервью, сыртқы UAT және LLM өлшемі ашық. Scope өзгерісінің келісілген хаттамасы табылмады. [ЛЗ 15](https://github.com/AdilMoon/Adenly-platform/blob/6a59dcb/labs/LZ-15_Defense_Lessons_Portfolio/README.md)
- **Резерв пен еңбек.** WBS номиналы 4 × 6 × 15 = 360 сағ. Резерв жоспары 72 сағ. WBS-та таза capacity 245 сағ деп берілген. 360 × 0,8 × 0,85 = 244,8 сағ, яғни екі шегерім бірінен соң бірі қолданылса есебі сәйкеседі. [WBS](https://github.com/AdilMoon/Adenly-platform/blob/6a59dcb/labs/LZ-05_WBS_Releases_RACI/artifacts/wbs_and_dependencies.md)
- **Ағым.** Throughput, Cycle Time орташа мәні мен p85 үшін start/done уақыты қажет. [Метрика есебі](https://github.com/AdilMoon/Adenly-platform/blob/6a59dcb/data/project_metrics.json)
- **DORA.** Deploy жиілігі, lead time, change failure rate және failed deployment recovery time үшін тұрақты журнал қажет. Бір реттік CI run мен GitHub-тың deployment санағышы толық есеп бермейді. [CI](https://github.com/AdilMoon/Adenly-platform/blob/6a59dcb/data/ci_evidence.json)
- **UAT.** U01/U02/U04 үшін локал smoke, U08 бойынша экран ендері, U10 бойынша фокус тексерісі тіркелген. Сыртқы алушының қол қойылған хаттамасы жоқ. [10 сценарий](https://github.com/AdilMoon/Adenly-platform/blob/6a59dcb/data/uat.json)
