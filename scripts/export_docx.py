"""Generate detailed Word (.docx) and GitHub Markdown files for all 15 labs."""
from pathlib import Path
from xml.sax.saxutils import escape as xml_esc
import json
import re
import struct
import sys
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lab_details import LAB_EXTRA_BLOCKS  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
LABS_DIR = ROOT / 'labs'
CONTENT_WIDTH_DXA = 9866  # A4 (11906) - left margin (1134) - right margin (906)
MAX_IMG_EMU = 160 * 36000  # 160 mm max inline picture width

LAB_SPECS = {
    1: {
        'dir': 'LZ-01_Market_and_Case',
        'docx': 'LZ-01_Рынок_труда_и_кейс.docx',
        'part': 'Часть I. Контекст и инициация',
        'week': 'Неделя 1',
        'ro': 'РО1',
        'files': ['data/vacancies.csv', 'data/vacancies.json', 'data/vacancy_frequency.csv', 'docs/LZ-01.html'],
    },
    2: {
        'dir': 'LZ-02_Delivery_Model_ADR',
        'docx': 'LZ-02_Модель_поставки_и_ADR.docx',
        'part': 'Часть I. Контекст и инициация',
        'week': 'Неделя 2',
        'ro': 'РО1',
        'files': ['docs/ADR-001.txt', 'docs/ADR-002.txt', 'docs/LZ-02.html', 'server/', 'dist/'],
        'v12': (
            'В релизе Adenly 1.2 в репозитории развёрнуты самостоятельный Node.js-сервер (server/), '
            'PostgreSQL 17 и SQLite (db/schema.ts, drizzle/), Docker Compose (Dockerfile, docker-compose.yml), '
            'модульный фронтенд (dist/) и структурированный каталог лабораторных (labs/). '
            'Настройка командной доски во внешнем трекере остаётся за командой.'
        ),
    },
    3: {
        'dir': 'LZ-03_Business_Case_Charter_TCO',
        'docx': 'LZ-03_Бизнес-кейс_устав_TCO.docx',
        'part': 'Часть I. Контекст и инициация',
        'week': 'Неделя 3',
        'ro': 'РО2',
        'files': ['data/finance.json', 'notebooks/financial_model.ipynb', 'docs/LZ-03.html'],
    },
    4: {
        'dir': 'LZ-04_Stakeholders_StoryMap_NFR',
        'docx': 'LZ-04_Стейкхолдеры_StoryMap_НФТ.docx',
        'part': 'Часть I. Контекст и инициация',
        'week': 'Неделя 4',
        'ro': 'РО3',
        'files': ['data/backlog.json', 'data/backlog.csv', 'data/nfr.json', 'data/nfr.csv', 'docs/LZ-04.html'],
    },
    5: {
        'dir': 'LZ-05_WBS_Releases_RACI',
        'docx': 'LZ-05_WBS_релизы_зависимости_RACI.docx',
        'part': 'Часть II. Планирование, оценка, риски, деньги',
        'week': 'Неделя 5',
        'ro': 'РО3, РО4',
        'files': ['data/backlog.json', 'docs/LZ-05.html'],
    },
    6: {
        'dir': 'LZ-06_Monte_Carlo_Forecast',
        'docx': 'LZ-06_Прогноз_Монте-Карло.docx',
        'part': 'Часть II. Планирование, оценка, риски, деньги',
        'week': 'Неделя 6',
        'ro': 'РО4',
        'files': ['data/forecast.json', 'data/forecast.png', 'data/reference_issues.json', 'data/poker_template.csv', 'notebooks/monte_carlo.ipynb', 'docs/LZ-06.html'],
    },
    7: {
        'dir': 'LZ-07_RAID_STRIDE_Compliance',
        'docx': 'LZ-07_RAID_STRIDE_соответствие.docx',
        'part': 'Часть II. Планирование, оценка, риски, деньги',
        'week': 'Неделя 7',
        'ro': 'РО5',
        'files': ['data/risks.json', 'data/raid_risks.csv', 'docs/security-checks.txt', 'docs/LZ-07.html'],
        'v12': (
            'В рабочей реализации Adenly 1.2 (server/app.mjs, server/auth.mjs) применяются Content-Security-Policy, '
            'хеширование паролей scrypt (N=32768, r=8, p=3), HttpOnly/SameSite=Lax cookie-сессии, ограничение подбора паролей, '
            'журнал аудита безопасности и проверка Origin. Отдельные прогоны gitleaks, Threat Dragon и юридическая проверка '
            'персональных данных РК остаются невыполненными.'
        ),
    },
    8: {
        'dir': 'LZ-08_SoW_SLO_Budget_FinOps',
        'docx': 'LZ-08_SoW_SLO_бюджет_FinOps.docx',
        'part': 'Часть II. Планирование, оценка, риски, деньги',
        'week': 'Неделя 8',
        'ro': 'РО6',
        'files': ['data/finance.json', 'notebooks/financial_model.ipynb', 'docs/LZ-08.html'],
    },
    9: {
        'dir': 'LZ-09_Sprints_and_Flow_Metrics',
        'docx': 'LZ-09_Два_спринта_и_поток.docx',
        'part': 'Часть III. Поставка, инженерная эффективность, качество',
        'week': 'Неделя 9',
        'ro': 'РО7',
        'files': ['data/sprint_events_template.csv', 'data/transitions_template.csv', 'scripts/project_metrics.py', 'docs/sprint-protocols.html', 'docs/LZ-09.html'],
    },
    10: {
        'dir': 'LZ-10_CICD_DORA_Release',
        'docx': 'LZ-10_CICD_DORA_релиз.docx',
        'part': 'Часть III. Поставка, инженерная эффективность, качество',
        'week': 'Неделя 10',
        'ro': 'РО7',
        'files': ['.github/workflows/ci.yml', 'data/ci_evidence.json', 'data/project_metrics.py', 'scripts/project_metrics.py', 'docs/LZ-10.html'],
        'v12': (
            'В контуре Adenly 1.2 работают npm run check, eslint (npm run lint), сборка Worker (npm run build), '
            'scripts/selfcheck.py и 74/74 автоматизированных теста (npm test), включая интеграционный прогон PostgreSQL 17 по TCP. '
            'Настройка branch protection в GitHub и расчёт DORA по двум реальным спринтам команды остаются открытыми.'
        ),
    },
    11: {
        'dir': 'LZ-11_QA_UAT_Postmortem_Runbook',
        'docx': 'LZ-11_Тестирование_UAT_Postmortem_Runbook.docx',
        'part': 'Часть III. Поставка, инженерная эффективность, качество',
        'week': 'Неделя 11',
        'ro': 'РО5, РО7',
        'files': ['data/uat.json', 'compose.monitoring.yml', 'scripts/*.test.mjs', 'docs/LZ-11.html'],
        'v12': (
            'Набор автотестов расширен до 74 сценариев (scripts/*.test.mjs), добавлен мониторинг-стек compose.monitoring.yml '
            'и выполнена браузерная проверка живого сервера (http://127.0.0.1:4173) с 0 ошибками консоли и 0 нарушениями CSP. '
            'Независимая внешняя UAT-приёмка другой командой или реальным заказчиком по-прежнему открыта.'
        ),
    },
    12: {
        'dir': 'LZ-12_AI_Evals_Cost_ADR',
        'docx': 'LZ-12_ИИ_функция_evals_стоимость_ADR.docx',
        'part': 'Часть IV. ИИ, ценность, люди',
        'week': 'Неделя 12',
        'ro': 'РО8',
        'files': ['data/eval_set.json', 'data/eval_baseline_results.json', 'scripts/evaluate.py', 'scripts/prompt_tokens.py', 'docs/ADR-003.txt', 'server/assistant.mjs', 'docs/LZ-12.html'],
        'v12': (
            'Помимо baseline-прогона 24/30 (scripts/evaluate.py), в Adenly 1.2 реализован серверный ИИ-тьютор (server/assistant.mjs) '
            'с потоковым /api/assistant/stream, ролевыми сценариями, проверкой фраз (task: check) и интеграцией Ollama qwen3:4b '
            'с изоляцией message.thinking от пользовательского вывода. Формальный eval-замер на 30 эталонах для LLM ещё не проведён.'
        ),
    },
    13: {
        'dir': 'LZ-13_PM_AI_Assistant',
        'docx': 'LZ-13_PM_ассистент_и_верификация.docx',
        'part': 'Часть IV. ИИ, ценность, люди',
        'week': 'Неделя 13',
        'ro': 'РО9',
        'files': ['scripts/pm_assistant.py', '.github/workflows/pm-report.yml', 'data/pm_report.json', 'data/verification_log.json', 'docs/LZ-13.html'],
    },
    14: {
        'dir': 'LZ-14_WSJF_Dashboard_Status',
        'docx': 'LZ-14_WSJF_дашборд_статус.docx',
        'part': 'Часть IV. ИИ, ценность, люди',
        'week': 'Неделя 14',
        'ro': 'РО10',
        'files': ['data/wsjf.json', 'docs/dashboard.html', 'notebooks/dashboard.ipynb', 'docs/LZ-14.html'],
    },
    15: {
        'dir': 'LZ-15_Defense_Lessons_Portfolio',
        'docx': 'LZ-15_Защита_уроки_резюме.docx',
        'part': 'Часть IV. ИИ, ценность, люди',
        'week': 'Неделя 15',
        'ro': 'РО1–РО10',
        'files': ['docs/defense.html', 'docs/portfolio.html', 'labs/Adenly_Полный_пакет_ЛЗ_1-15.docx', 'ARCHITECTURE.md', 'docs/LZ-15.html'],
        'v12': (
            'Итоговое портфолио собрано в единую архитектуру GitHub (ARCHITECTURE.md, labs/LZ-01..15) и пакет из 16 Word-документов (.docx), '
            'а продукт доведён до версии Adenly 1.2 (PostgreSQL 17, Docker, ИИ-тьютор, Слово дня, SVG-карточка, подборки слов, '
            'тепловая карта 84 дней, 3D-флешкарточки). Очная защита команды и собеседования не проводились.'
        ),
    },
}

XML_CTRL_RE = re.compile(r'[\x00-\x08\x0b\x0c\x0e-\x1f]')


def clean_xml_text(text):
    return XML_CTRL_RE.sub('', str(text or ''))


def xe(text):
    return xml_esc(clean_xml_text(text))


STYLES_XML = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Segoe UI" w:hAnsi="Segoe UI" w:cs="Segoe UI"/>
        <w:color w:val="1F1B33"/>
        <w:sz w:val="21"/>
        <w:szCs w:val="21"/>
        <w:lang w:val="ru-RU" w:eastAsia="en-US" w:bidi="ru-RU"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="110" w:line="276" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Title">
    <w:name w:val="Title"/>
    <w:basedOn w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:spacing w:before="60" w:after="140"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="251F42"/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:keepNext/><w:spacing w:before="240" w:after="100"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="251F42"/><w:sz w:val="30"/><w:szCs w:val="30"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:keepNext/>
      <w:spacing w:before="200" w:after="80"/>
      <w:pBdr><w:bottom w:val="single" w:sz="4" w:space="4" w:color="DEDAF0"/></w:pBdr>
    </w:pPr>
    <w:rPr><w:b/><w:color w:val="4B3FE0"/><w:sz w:val="25"/><w:szCs w:val="25"/></w:rPr>
  </w:style>
</w:styles>
'''

RELS_ROOT_XML = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>
'''


def content_types_xml(has_png):
    png_line = '<Default Extension="png" ContentType="image/png"/>' if has_png else ''
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        f'{png_line}'
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
        '</Types>'
    )


def doc_rels_xml(media_items):
    rels = [
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
    ]
    for rid, target in media_items:
        rels.append(
            f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="{xe(target)}"/>'
        )
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/relationships">'
        + ''.join(rels)
        + '</Relationships>'
    )


class DocxBuilder:
    """Minimal OOXML builder producing Word documents without external packages."""

    def __init__(self):
        self.parts = []
        self.media = []  # list of (rid, archive_target, raw_bytes)
        self._img_seq = 0

    def paragraph(self, text, style=None, bold=False, color=None, size_half=None, after=110):
        style_xml = f'<w:pStyle w:val="{style}"/>' if style else ''
        rpr_bits = []
        if bold:
            rpr_bits.append('<w:b/>')
        if color:
            rpr_bits.append(f'<w:color w:val="{color}"/>')
        if size_half:
            rpr_bits.append(f'<w:sz w:val="{size_half}"/><w:szCs w:val="{size_half}"/>')
        rpr = f'<w:rPr>{"".join(rpr_bits)}</w:rPr>' if rpr_bits else ''
        self.parts.append(
            f'<w:p><w:pPr>{style_xml}<w:spacing w:after="{after}"/></w:pPr>'
            f'<w:r>{rpr}<w:t xml:space="preserve">{xe(text)}</w:t></w:r></w:p>'
        )

    def callout(self, label, text, fill='F2EFFB', accent='5B4BFF'):
        self.parts.append(
            f'<w:p><w:pPr>'
            f'<w:shd w:val="clear" w:color="auto" w:fill="{fill}"/>'
            f'<w:pBdr><w:left w:val="single" w:sz="24" w:space="10" w:color="{accent}"/></w:pBdr>'
            f'<w:ind w:left="140" w:right="120"/>'
            f'<w:spacing w:before="80" w:after="140" w:line="276" w:lineRule="auto"/>'
            f'</w:pPr>'
            f'<w:r><w:rPr><w:b/><w:color w:val="251F42"/></w:rPr><w:t xml:space="preserve">{xe(label)}: </w:t></w:r>'
            f'<w:r><w:t xml:space="preserve">{xe(text)}</w:t></w:r></w:p>'
        )

    def code_block(self, text):
        lines = clean_xml_text(text).splitlines() or ['']
        runs = []
        for idx, ln in enumerate(lines):
            if idx > 0:
                runs.append('<w:r><w:br/></w:r>')
            runs.append(
                '<w:r><w:rPr>'
                '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>'
                '<w:color w:val="251F42"/><w:sz w:val="18"/><w:szCs w:val="18"/>'
                '</w:rPr><w:t xml:space="preserve">'
                + xe(ln)
                + '</w:t></w:r>'
            )
        self.parts.append(
            '<w:p><w:pPr>'
            '<w:shd w:val="clear" w:color="auto" w:fill="F4F3F8"/>'
            '<w:pBdr>'
            '<w:top w:val="single" w:sz="4" w:space="6" w:color="DCD8EC"/>'
            '<w:left w:val="single" w:sz="16" w:space="10" w:color="635BFF"/>'
            '<w:bottom w:val="single" w:sz="4" w:space="6" w:color="DCD8EC"/>'
            '<w:right w:val="single" w:sz="4" w:space="8" w:color="DCD8EC"/>'
            '</w:pBdr>'
            '<w:ind w:left="120" w:right="120"/>'
            '<w:spacing w:before="100" w:after="140" w:line="240" w:lineRule="auto"/>'
            '</w:pPr>'
            + ''.join(runs)
            + '</w:p>'
        )

    def table(self, headers, rows, widths=None):
        cols = max(1, len(headers) if headers else (len(rows[0]) if rows else 1))
        if widths and len(widths) == cols and sum(widths) > 0:
            total_w = sum(widths)
            col_widths = [max(700, round(CONTENT_WIDTH_DXA * (w / total_w))) for w in widths]
        else:
            even = CONTENT_WIDTH_DXA // cols
            col_widths = [even] * cols
        diff = CONTENT_WIDTH_DXA - sum(col_widths)
        col_widths[-1] += diff

        grid_xml = ''.join(f'<w:gridCol w:w="{w}"/>' for w in col_widths)
        rows_xml = []

        def make_cell(text, width_dxa, is_header=False, zebra=False):
            fill = '251F42' if is_header else ('F8F7FC' if zebra else 'FFFFFF')
            txt_color = 'FFFFFF' if is_header else '1F1B33'
            bold_xml = '<w:b/>' if is_header else ''
            sz = '19' if cols >= 5 else '20'
            return (
                f'<w:tc><w:tcPr>'
                f'<w:tcW w:w="{width_dxa}" w:type="dxa"/>'
                f'<w:shd w:val="clear" w:color="auto" w:fill="{fill}"/>'
                f'<w:tcMar><w:top w:w="90" w:type="dxa"/><w:left w:w="110" w:type="dxa"/>'
                f'<w:bottom w:w="90" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tcMar>'
                f'<w:vAlign w:val="center"/>'
                f'</w:tcPr>'
                f'<w:p><w:pPr><w:spacing w:before="20" w:after="20" w:line="240" w:lineRule="auto"/></w:pPr>'
                f'<w:r><w:rPr>{bold_xml}<w:color w:val="{txt_color}"/><w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/></w:rPr>'
                f'<w:t xml:space="preserve">{xe(text)}</w:t></w:r></w:p></w:tc>'
            )

        if headers:
            hdr_cells = ''.join(make_cell(headers[i] if i < len(headers) else '', col_widths[i], is_header=True) for i in range(cols))
            rows_xml.append(f'<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>{hdr_cells}</w:tr>')
        for r_idx, row in enumerate(rows):
            cells = ''.join(make_cell(row[i] if i < len(row) else '', col_widths[i], zebra=(r_idx % 2 == 1)) for i in range(cols))
            rows_xml.append(f'<w:tr><w:trPr><w:cantSplit/></w:trPr>{cells}</w:tr>')

        self.parts.append(
            '<w:tbl><w:tblPr>'
            f'<w:tblW w:w="{CONTENT_WIDTH_DXA}" w:type="dxa"/>'
            '<w:tblBorders>'
            '<w:top w:val="single" w:sz="6" w:space="0" w:color="D7D3E8"/>'
            '<w:left w:val="single" w:sz="4" w:space="0" w:color="D7D3E8"/>'
            '<w:bottom w:val="single" w:sz="8" w:space="0" w:color="B7B0D8"/>'
            '<w:right w:val="single" w:sz="4" w:space="0" w:color="D7D3E8"/>'
            '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="E5E2F2"/>'
            '<w:insideV w:val="single" w:sz="4" w:space="0" w:color="ECEAF6"/>'
            '</w:tblBorders>'
            '<w:tblLayout w:type="fixed"/>'
            f'</w:tblPr><w:tblGrid>{grid_xml}</w:tblGrid>{"".join(rows_xml)}</w:tbl>'
            '<w:p><w:pPr><w:spacing w:after="90"/></w:pPr></w:p>'
        )

    def image(self, path, caption=''):
        img_path = (ROOT / path).resolve()
        if not img_path.is_file():
            self.paragraph(f'[Изображение не найдено: {path}]', color='6B6485')
            return
        raw = img_path.read_bytes()
        if raw[:8] != b'\x89PNG\r\n\x1a\n':
            self.paragraph(f'[Неподдерживаемый формат: {path}]', color='6B6485')
            return
        px_w, px_h = struct.unpack('>II', raw[16:24])
        cx, cy = px_w * 9525, px_h * 9525
        if cx > MAX_IMG_EMU:
            scale = MAX_IMG_EMU / cx
            cx, cy = MAX_IMG_EMU, round(cy * scale)
        self._img_seq += 1
        rid = f'rId{1 + self._img_seq}'
        target = f'media/image{self._img_seq}.png'
        self.media.append((rid, target, raw))
        self.parts.append(
            '<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="100" w:after="60"/></w:pPr>'
            '<w:r><w:drawing>'
            '<wp:inline distT="0" distB="0" distL="0" distR="0" '
            'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">'
            f'<wp:extent cx="{cx}" cy="{cy}"/>'
            f'<wp:docPr id="{self._img_seq}" name="Figure {self._img_seq}"/>'
            '<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>'
            '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'
            '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
            '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'
            f'<pic:nvPicPr><pic:cNvPr id="{self._img_seq}" name="{xe(img_path.name)}"/><pic:cNvPicPr/></pic:nvPicPr>'
            f'<pic:blipFill><a:blip r:embed="{rid}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm>'
            '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>'
            '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
        )
        if caption:
            self.parts.append(
                '<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="140"/></w:pPr>'
                '<w:r><w:rPr><w:i/><w:color w:val="5E5877"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr>'
                f'<w:t xml:space="preserve">{xe(caption)}</w:t></w:r></w:p>'
            )

    def page_break(self):
        self.parts.append('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')

    def write(self, out_path):
        out_path.parent.mkdir(parents=True, exist_ok=True)
        doc_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            '<w:body>'
            + ''.join(self.parts)
            + '<w:sectPr>'
            '<w:pgSz w:w="11906" w:h="16838"/>'
            '<w:pgMar w:top="1020" w:right="906" w:bottom="1020" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/>'
            '</w:sectPr></w:body></w:document>'
        )
        with zipfile.ZipFile(out_path, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
            zf.writestr('[Content_Types].xml', content_types_xml(bool(self.media)).encode('utf-8'))
            zf.writestr('_rels/.rels', RELS_ROOT_XML.encode('utf-8'))
            zf.writestr('word/styles.xml', STYLES_XML.encode('utf-8'))
            zf.writestr('word/document.xml', doc_xml.encode('utf-8'))
            zf.writestr('word/_rels/document.xml.rels', doc_rels_xml([(rid, tgt) for rid, tgt, _ in self.media]).encode('utf-8'))
            for _, target, raw in self.media:
                zf.writestr(f'word/{target}', raw)


def append_lab_to_doc(doc, lab, heading_style='Title'):
    num = int(lab['number'])
    spec = LAB_SPECS[num]
    doc.paragraph(f"{spec['part']} · {spec['week']} · {spec['ro']}", bold=True, color='5B4BFF', size_half=19, after=40)
    doc.paragraph(f"ЛЗ {num:02d}. {lab['title']}", style=heading_style)
    doc.callout('Цель работы', lab['goal'])
    doc.callout('Честный статус выполнения', lab['status'], fill='F7F6FA', accent='7B729E')
    if spec.get('v12'):
        doc.callout('Актуальный инженерный срез Adenly 1.2', spec['v12'], fill='EEF5FF', accent='3B6CE6')
    doc.callout('Связанные артефакты в репозитории', ', '.join(spec['files']), fill='F8F7FC', accent='483F72')

    for b in [*lab['blocks'], *LAB_EXTRA_BLOCKS.get(num, [])]:
        btype = b.get('type')
        if btype == 'h':
            doc.paragraph(b['text'], style='Heading2')
        elif btype == 'p':
            doc.paragraph(b['text'])
        elif btype == 'code':
            doc.code_block(b['text'])
        elif btype == 'table':
            doc.table(b.get('headers', []), b.get('rows', []), b.get('widths'))
        elif btype == 'image':
            doc.image(b['path'], b.get('caption', ''))


def md_cell(val):
    return str(val or '').replace('|', '\\|').replace('\n', '<br>')


def render_lab_markdown(lab, all_labs):
    num = int(lab['number'])
    spec = LAB_SPECS[num]
    prev_link = f"[← ЛЗ {num - 1:02d}](../{LAB_SPECS[num - 1]['dir']}/README.md)" if num > 1 else 'Начало курса'
    next_link = f"[ЛЗ {num + 1:02d} →](../{LAB_SPECS[num + 1]['dir']}/README.md)" if num < 15 else 'Финал курса'
    nav = f"{prev_link} | [Все 15 ЛЗ](../README.md) | [Архитектура репозитория](../../ARCHITECTURE.md) | {next_link}"

    out = [
        f"# ЛЗ {num:02d}. {lab['title']}",
        '',
        nav,
        '',
        '| Параметр | Значение |',
        '| --- | --- |',
        f"| Раздел силлабуса | {spec['part']} ({spec['week']}) |",
        f"| Результаты обучения | {spec['ro']} |",
        f"| Word-версия (.docx) | [`{spec['docx']}`](./{spec['docx']}) |",
        f"| HTML-отчёт | [`docs/LZ-{num:02d}.html`](../../docs/LZ-{num:02d}.html) |",
        f"| Связанные файлы | {', '.join(f'`{p}`' for p in spec['files'])} |",
        '',
        f"> **Цель:** {lab['goal']}",
        '',
        f"> **Честный статус:** {lab['status']}",
        '',
    ]
    if spec.get('v12'):
        out += [f"> **Инженерный срез Adenly 1.2:** {spec['v12']}", '']

    for b in [*lab['blocks'], *LAB_EXTRA_BLOCKS.get(num, [])]:
        btype = b.get('type')
        if btype == 'h':
            out += [f"## {b['text']}", '']
        elif btype == 'p':
            out += [b['text'], '']
        elif btype == 'code':
            lang = 'mermaid' if 'flowchart' in b['text'] or 'graph ' in b['text'] else ''
            out += [f"```{lang}", b['text'], '```', '']
        elif btype == 'table':
            headers = b.get('headers', [])
            rows = b.get('rows', [])
            if headers:
                out.append('| ' + ' | '.join(md_cell(h) for h in headers) + ' |')
                out.append('| ' + ' | '.join('---' for _ in headers) + ' |')
            for r in rows:
                out.append('| ' + ' | '.join(md_cell(r[i] if i < len(r) else '') for i in range(len(headers))) + ' |')
            out.append('')
        elif btype == 'image':
            out += [f"![{b.get('caption', '')}](../../{b['path']})", '']
            if b.get('caption'):
                out += [f"*{b['caption']}*", '']

    out += ['---', nav, '']
    return '\n'.join(out)


def render_labs_index(labs):
    parts_order = [
        'Часть I. Контекст и инициация',
        'Часть II. Планирование, оценка, риски, деньги',
        'Часть III. Поставка, инженерная эффективность, качество',
        'Часть IV. ИИ, ценность, люди',
    ]
    lines = [
        '# Пакет 15 лабораторных занятий Adenly (Word + GitHub)',
        '',
        '[← Главный README](../README.md) | [Архитектура репозитория](../ARCHITECTURE.md) | [Скачать единый Word-пакет ЛЗ 1–15](./Adenly_Полный_пакет_ЛЗ_1-15.docx)',
        '',
        'Каждое лабораторное занятие расположено в отдельной именованной папке `labs/LZ-XX_.../` и содержит **готовый документ Microsoft Word (`.docx`)** и **страницу `README.md` для чтения прямо на GitHub**, а также прямые ссылки на исходные расчётные файлы (`data/`, `notebooks/`, `scripts/`, `docs/`, `server/`).',
        '',
    ]
    for part in parts_order:
        lines += [
            f'## {part}',
            '',
            '| Неделя | Лабораторная работа | РО | Word (.docx) | GitHub README | Ключевые артефакты |',
            '| --- | --- | --- | --- | --- | --- |',
        ]
        for lab in labs:
            num = int(lab['number'])
            spec = LAB_SPECS[num]
            if spec['part'] != part:
                continue
            files_col = ', '.join(f'`{f}`' for f in spec['files'][:3])
            lines.append(
                f"| {spec['week']} | **ЛЗ {num:02d}. {lab['title']}** | {spec['ro']} | "
                f"[`{spec['docx']}`](./{spec['dir']}/{spec['docx']}) | "
                f"[Открыть](./{spec['dir']}/README.md) | {files_col} |"
            )
        lines.append('')

    lines += [
        '## Сборка и обновление Word-файлов',
        '',
        'Все `.docx` файлы и `README.md` папок `labs/` генерируются без внешних зависимостей стандартной библиотекой Python из `data/labs.json`:',
        '',
        '```sh',
        'python scripts/export_docx.py',
        '```',
        '',
    ]
    return '\n'.join(lines)


def main():
    labs = json.loads((ROOT / 'data' / 'labs.json').read_text(encoding='utf-8'))
    LABS_DIR.mkdir(parents=True, exist_ok=True)

    # Individual .docx + README.md per lab
    for lab in labs:
        num = int(lab['number'])
        spec = LAB_SPECS[num]
        lab_dir = LABS_DIR / spec['dir']
        lab_dir.mkdir(parents=True, exist_ok=True)

        doc = DocxBuilder()
        doc.paragraph('Adenly · Курс «Управление ИТ-проектами» (2026/2027)', bold=True, color='6E668A', size_half=18, after=40)
        append_lab_to_doc(doc, lab, heading_style='Title')
        doc.write(lab_dir / spec['docx'])

        (lab_dir / 'README.md').write_text(render_lab_markdown(lab, labs), encoding='utf-8')

    # Combined portfolio .docx
    bundle = DocxBuilder()
    bundle.paragraph('УЧЕБНЫЙ ПРОЕКТ ADENLY · ПОЛНОЕ ПОРТФОЛИО PM-АРТЕФАКТОВ', bold=True, color='5B4BFF', size_half=20, after=80)
    bundle.paragraph('Полный пакет лабораторных работ № 1–15', style='Title')
    bundle.paragraph('Дисциплина: Управление ИТ-проектами (2026/2027) · Команда: Жайрбек Арнур, Байгул Шынгыс, Ашимбай Кайсар, Есеркенов Абдулазиз', color='5E5877', after=120)
    bundle.callout(
        'О репозитории и версии Adenly 1.2',
        'Рабочая учебная платформа изучения языков с PostgreSQL 17, Docker Compose, ИИ-тьютором (Ollama qwen3:4b / fallback), '
        'SVG-карточкой прогресса, общими подборками слов, «Словом дня», 84-дневной тепловой картой, 3D-флешкарточками и 74/74 автотестами. '
        'Репозиторий: https://github.com/AdilMoon/Adenly-platform',
    )
    summary_rows = [
        [f'ЛЗ {int(x["number"]):02d}', x['title'], LAB_SPECS[int(x['number'])]['ro'], x['status']]
        for x in labs
    ]
    bundle.table(['ЛЗ', 'Тема лабораторной работы', 'РО', 'Текущий статус'], summary_rows, widths=[1, 4, 1.2, 4.8])

    for lab in labs:
        bundle.page_break()
        append_lab_to_doc(bundle, lab, heading_style='Heading1')

    bundle.write(LABS_DIR / 'Adenly_Полный_пакет_ЛЗ_1-15.docx')
    (LABS_DIR / 'README.md').write_text(render_labs_index(labs), encoding='utf-8')
    print(f'Generated {len(labs)} individual lab .docx + README.md files and combined portfolio .docx in {LABS_DIR}')


if __name__ == '__main__':
    main()
