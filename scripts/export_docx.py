"""Generate detailed Word (.docx) and GitHub Markdown files for all 15 labs."""
from pathlib import Path
from xml.sax.saxutils import escape as xml_esc
import csv
import json
import re
import shutil
import struct
import sys
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lab_details import LAB_EXTRA_BLOCKS, TEAM_MEMBERS  # noqa: E402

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


def write_csv_file(path, headers, rows):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('w', encoding='utf-8-sig', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(headers)
        w.writerows(rows)


def copy_artifact(src_rel, dst_path):
    src = ROOT / src_rel
    if src.is_file():
        dst_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst_path)
        return True
    return False


def sync_lab_artifacts(lab_dir, num, lab):
    """Populate self-contained artifacts/ inside each lab folder and return relative links."""
    art_dir = lab_dir / 'artifacts'
    if art_dir.exists():
        shutil.rmtree(art_dir)
    art_dir.mkdir(parents=True, exist_ok=True)

    finance = json.loads((ROOT / 'data' / 'finance.json').read_text(encoding='utf-8'))

    if num == 1:
        copy_artifact('data/vacancies.csv', art_dir / 'vacancies.csv')
        copy_artifact('data/vacancy_frequency.csv', art_dir / 'vacancy_frequency.csv')
    elif num == 2:
        adr1 = (ROOT / 'docs' / 'ADR-001.txt').read_text(encoding='utf-8').strip()
        adr2 = (ROOT / 'docs' / 'ADR-002.txt').read_text(encoding='utf-8').strip()
        (art_dir / 'ADR-001_Delivery_Model.md').write_text(
            '# ADR-001: Выбор адаптивно-гибридной модели поставки Adenly\n\n'
            f'{adr1}\n\n'
            '- В рабочей архитектуре репозитория (`server/`, `dist/`, `labs/`) реализована поэтапная итеративная поставка до версии Adenly 1.2.\n',
            encoding='utf-8',
        )
        (art_dir / 'ADR-002_Storage_Architecture.md').write_text(
            '# ADR-002: Эволюция хранения данных от localStorage к PostgreSQL 17 и SQLite\n\n'
            f'{adr2}\n\n'
            '## Инженерный срез Adenly 1.2\n'
            '- Гостевой режим продолжает работать автономно в `localStorage` с валидируемым JSON экспортом/импортом.\n'
            '- Облачные профили используют PostgreSQL 17 / SQLite (`db/schema.ts`, `drizzle/`), scrypt-авторизацию и оптимистическую блокировку версий (`409`).\n',
            encoding='utf-8',
        )
    elif num == 3:
        copy_artifact('notebooks/financial_model.ipynb', art_dir / 'financial_model.ipynb')
        copy_artifact('data/finance.json', art_dir / 'finance.json')
        write_csv_file(
            art_dir / 'tco_sensitivity.csv',
            ['Сценарий', 'TCO_3_года_KZT', 'Выгоды_3_года_KZT', 'ROI_%'],
            [[r['scenario'], r['tco'], r['benefit'], r['roi_percent']] for r in finance['sensitivity']],
        )
    elif num == 4:
        copy_artifact('data/backlog.csv', art_dir / 'backlog.csv')
        copy_artifact('data/nfr.csv', art_dir / 'nfr.csv')
        (art_dir / 'story_map.md').write_text(
            '# Story Map (ЛЗ 04)\n\n```mermaid\nflowchart LR\n'
            '  MVP["MVP: Курс, Урок, SRS, Экспорт JSON, Облако"] --> R2["R2: Аудирование 0.6x, Спикинг, Блиц, PostgreSQL, ИИ-тьютор"]\n'
            '  R2 --> R3["R3: Слово дня, SVG-карточка, Подборки слов, Heatmap 84d, 3D-карточки"]\n```\n',
            encoding='utf-8',
        )
    elif num == 5:
        (art_dir / 'wbs_and_dependencies.md').write_text(
            '# WBS, зависимости и Capacity 4 участников (ЛЗ 05)\n\n```mermaid\nflowchart TB\n'
            '  ROOT["1.0 Платформа Adenly"] --> M["1.1 Инициация и Устав"]\n'
            '  ROOT --> CORE["2.0 Ядро продукта (6 курсов, Auth, PostgreSQL, ИИ)"]\n'
            '  ROOT --> REL["3.0 Качество, CI/CD, 15 ЛЗ и Защита"]\n```\n\n'
            '- Номинальный бюджет: `4 × 6 ч × 15 нед = 360 ч`.\n'
            '- Чистая доступная capacity после 20% буфера и 15% техдолга: `245 ч`.\n',
            encoding='utf-8',
        )
    elif num == 6:
        copy_artifact('notebooks/monte_carlo.ipynb', art_dir / 'monte_carlo.ipynb')
        copy_artifact('data/forecast.png', art_dir / 'forecast.png')
        copy_artifact('data/forecast.json', art_dir / 'forecast.json')
        copy_artifact('data/poker_template.csv', art_dir / 'poker_template.csv')
    elif num == 7:
        copy_artifact('data/raid_risks.csv', art_dir / 'raid_risks.csv')
        copy_artifact('docs/security-checks.txt', art_dir / 'security_checks.txt')
        (art_dir / 'stride_threat_model.md').write_text(
            '# STRIDE: Модель угроз (ЛЗ 07)\n\n```mermaid\nflowchart LR\n'
            '  Browser["Браузер (CSP + esc)"] -->|"HTTPS / Origin check"| Auth["server/auth.mjs (scrypt + rate limit)"]\n'
            '  Auth --> DB["PostgreSQL 17 / SQLite (audit log + 409 revision)"]\n'
            '  Browser -->|"8 KB limit + prompt guard"| AI["server/assistant.mjs (локальная Ollama qwen3:4b)"]\n```\n',
            encoding='utf-8',
        )
    elif num == 8:
        write_csv_file(
            art_dir / 'monthly_budget_12m.csv',
            ['Месяц', 'MAU', 'Разработка_KZT', 'Инфра_KZT', 'Поддержка_KZT', 'Контент_KZT', 'Переменные_KZT', 'Расход_KZT', 'Выручка_KZT', 'Баланс_KZT'],
            [[m['month'], m['mau'], m['development'], m['infra'], m['support'], m['content'], m['variable_cost'], m['expense'], m['revenue'], m['balance']] for m in finance['monthly_budget']],
        )
        (art_dir / 'sow_and_slo.md').write_text(
            '# SoW, SLO/SLA и юнит-экономика (ЛЗ 08)\n\n'
            '- Постоянный OPEX после разработки: `65 000 KZT/мес`.\n'
            '- Точка безубыточности: `163 MAU` (при маржинальном вкладе `400 KZT/MAU`).\n'
            '- Цели SLO: `99.5%` доступность уроков (`p95 < 400 мс`), `99.9%` сохранность прогресса.\n',
            encoding='utf-8',
        )
    elif num == 9:
        copy_artifact('data/sprint_events_template.csv', art_dir / 'sprint_events_template.csv')
        copy_artifact('data/transitions_template.csv', art_dir / 'transitions_template.csv')
        (art_dir / 'kanban_policies_and_retro.md').write_text(
            '# Политики потока Kanban, DoR/DoD и ретроспектива (ЛЗ 09)\n\n'
            '- Лимиты WIP: `In Progress <= 3`, `Review <= 2`.\n'
            '- Скрипт выгрузки и расчёта метрик потока: `scripts/project_metrics.py`.\n'
            '- Честный статус: фактические события 2 живых спринтов заполняются командой в CSV-шаблонах.\n',
            encoding='utf-8',
        )
    elif num == 10:
        copy_artifact('data/ci_evidence.json', art_dir / 'ci_evidence.json')
        (art_dir / 'release_and_rollback_checklist.md').write_text(
            '# Чек-лист релиза, ветки main и Rollback (ЛЗ 10)\n\n'
            '- Обязательные проверки до слияния: `npm run check`, `npm run lint`, `npm run build`, `npm test` (74/74), `python scripts/selfcheck.py`.\n'
            '- Защита `main` в GitHub: требуется PR и прохождение `.github/workflows/ci.yml`.\n'
            '- Откат БД и контейнера: восстановление через `scripts/backup-db.mjs` с целевым RTO <= 15 минут.\n',
            encoding='utf-8',
        )
    elif num == 11:
        uat = json.loads((ROOT / 'data' / 'uat.json').read_text(encoding='utf-8'))
        write_csv_file(art_dir / 'uat_scenarios.csv', ['ID', 'Сценарий', 'Критерий_прохождения', 'Текущий_статус'], uat)
        (art_dir / 'postmortem_and_runbook.md').write_text(
            '# Безвинный Postmortem и Runbook (ЛЗ 11)\n\n'
            '- Мониторинг демо-стенда: `compose.monitoring.yml` (Uptime Kuma) + `/healthz`.\n'
            '- Три конкретных системных действия после инцидента без поиска виноватого зафиксированы в `LZ-11`.\n',
            encoding='utf-8',
        )
    elif num == 12:
        eval_res = json.loads((ROOT / 'data' / 'eval_baseline_results.json').read_text(encoding='utf-8'))
        write_csv_file(
            art_dir / 'eval_set_30.csv',
            ['ID', 'Фраза', 'Эталон', 'Категория', 'Baseline_предсказание', 'Верно'],
            [[r['id'], r['input'], ' / '.join(r['accepted']), r['category'], r['prediction'], r['correct']] for r in eval_res['rows']],
        )
        adr3 = (ROOT / 'docs' / 'ADR-003.txt').read_text(encoding='utf-8').strip()
        (art_dir / 'ADR-003_AI_Tutor_Governance.md').write_text(
            '# ADR-003: Управление рисками и включение ИИ-тьютора (NIST AI RMF)\n\n'
            f'{adr3}\n\n'
            '## Инженерный срез Adenly 1.2\n'
            '- Подключён потоковый ИИ-тьютор (`server/assistant.mjs`) с изоляцией `message.thinking` у Ollama `qwen3:4b` и обязательным offline-fallback.\n',
            encoding='utf-8',
        )
    elif num == 13:
        copy_artifact('data/pm_report.json', art_dir / 'pm_report.json')
        copy_artifact('data/verification_log.json', art_dir / 'verification_log.json')
        (art_dir / 'pm_prompt_policy.md').write_text(
            '# Регламент промпта и запрещённых данных PM-ассистента (ЛЗ 13)\n\n'
            '- Генератор отчёта: `scripts/pm_assistant.py` + `.github/workflows/pm-report.yml`.\n'
            '- Запрещено передавать во внешние LLM: пароли, токены, email, `.env`, неопубликованный код.\n'
            '- Любая цифра и ссылка перепроверяются вручную по `verification_log.json`.\n',
            encoding='utf-8',
        )
    elif num == 14:
        wsjf = json.loads((ROOT / 'data' / 'wsjf.json').read_text(encoding='utf-8'))
        write_csv_file(
            art_dir / 'wsjf_prioritization.csv',
            ['Инициатива', 'Ценность', 'Срочность', 'Снижение_риска', 'Размер', 'WSJF', 'Основание'],
            [[r['initiative'], r['business'], r['urgency'], r['risk_reduction'], r['size'], r['wsjf'], r['basis']] for r in wsjf],
        )
        copy_artifact('notebooks/dashboard.ipynb', art_dir / 'dashboard.ipynb')
        (art_dir / 'executive_one_pager.md').write_text(
            '# Одностраничный статус-отчёт (RAG) и эскалация на 4 недели (ЛЗ 14)\n\n'
            '- Топ-3 инициативы по WSJF: 1) Резервная копия (8.0), 2) Первый интерактивный урок (6.8), 3) Проверка контента (5.8).\n'
            '- Варианты эскалации при срыве на 4 недели (A: срез скоупа в срок, B: +4 нед / +260 тыс. KZT, C: аутстафф +420 тыс. KZT) — см. таблицу в `README.md`.\n',
            encoding='utf-8',
        )
    elif num == 15:
        copy_artifact('docs/portfolio.html', art_dir / 'portfolio.html')
        copy_artifact('docs/defense.html', art_dir / 'defense.html')
        resumes_dir = art_dir / 'resumes'
        resumes_dir.mkdir(parents=True, exist_ok=True)
        for name, role in TEAM_MEMBERS:
            fname = name.replace(' ', '_') + '.md'
            (resumes_dir / fname).write_text(
                f'# {name}\n\n'
                f'- **Роль в команде Adenly:** {role}\n'
                '- **Целевая позиция:** Junior Project Manager / Project Coordinator / Delivery Coordinator\n'
                '- **Учебный проект:** Платформа языковой практики Adenly 1.2 (Node.js, PostgreSQL 17, Docker, ИИ-тьютор, 15 ЛЗ)\n'
                '- **Личные контакты, образование, уровни языков (kk/ru/en):** заполнить владельцем перед откликом\n\n'
                '> **Честный статус черновика:** Контакты, реальный коммерческий опыт и личные подтверждённые достижения заполняются и заверяются самим участником.\n',
                encoding='utf-8',
            )

    files = sorted(p for p in art_dir.rglob('*') if p.is_file())
    return [f'./artifacts/{p.relative_to(art_dir).as_posix()}' for p in files]


def render_lab_markdown(lab, all_labs, artifact_links=()):
    num = int(lab['number'])
    spec = LAB_SPECS[num]
    prev_link = f"[← ЛЗ {num - 1:02d}](../{LAB_SPECS[num - 1]['dir']}/README.md)" if num > 1 else 'Начало курса'
    next_link = f"[ЛЗ {num + 1:02d} →](../{LAB_SPECS[num + 1]['dir']}/README.md)" if num < 15 else 'Финал курса'
    nav = f"{prev_link} | [Все 15 ЛЗ](../README.md) | [Архитектура репозитория](../../ARCHITECTURE.md) | {next_link}"
    local_art_links = ' · '.join(f"[`{Path(a).name}`]({a})" for a in artifact_links) or '—'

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
        f"| Артефакты в этой папке | {local_art_links} |",
        f"| HTML-отчёт | [`docs/LZ-{num:02d}.html`](../../docs/LZ-{num:02d}.html) |",
        f"| Связанные файлы в корне | {', '.join(f'`{p}`' for p in spec['files'])} |",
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
            local_img = './artifacts/' + Path(b['path']).name
            img_ref = local_img if local_img in artifact_links else f"../../{b['path']}"
            out += [f"![{b.get('caption', '')}]({img_ref})", '']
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
        'Каждое лабораторное занятие хранится как **самодостаточная папка** `labs/LZ-XX_.../` со своей страницей `README.md`, документом Word (`.docx`) и вложенной папкой `artifacts/` (CSV-таблицы, ноутбуки `.ipynb`, графики, схемы Mermaid, ADR, резюме).',
        '',
        '```text',
        'labs/',
        '├── README.md                              # этот каталог 15 ЛЗ',
        '├── Adenly_Полный_пакет_ЛЗ_1-15.docx        # единый Word-файл всех 15 работ',
        '└── LZ-01_... / ... / LZ-15_.../',
        '    ├── README.md                            # отчёт и ссылки для чтения прямо на GitHub',
        '    ├── LZ-XX_....docx                       # готовый документ Microsoft Word',
        '    └── artifacts/                           # данные, схемы, CSV, ноутбуки, резюме',
        '```',
        '',
    ]
    for part in parts_order:
        lines += [
            f'## {part}',
            '',
            '| Неделя | Лабораторная работа | РО | Word (.docx) | GitHub папка & артефакты |',
            '| --- | --- | --- | --- | --- |',
        ]
        for lab in labs:
            num = int(lab['number'])
            spec = LAB_SPECS[num]
            if spec['part'] != part:
                continue
            lines.append(
                f"| {spec['week']} | **ЛЗ {num:02d}. {lab['title']}** | {spec['ro']} | "
                f"[`{spec['docx']}`](./{spec['dir']}/{spec['docx']}) | "
                f"[`{spec['dir']}/`](./{spec['dir']}/README.md) · [`artifacts/`](./{spec['dir']}/artifacts) |"
            )
        lines.append('')

    lines += [
        '## Сборка и обновление Word-файлов и папок ЛЗ',
        '',
        'Все 16 `.docx` файлов, `README.md` и папки `artifacts/` пересобираются из `data/` и `scripts/lab_details.py` одной командой:',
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

    # Individual .docx + README.md + self-contained artifacts/ per lab
    for lab in labs:
        num = int(lab['number'])
        spec = LAB_SPECS[num]
        lab_dir = LABS_DIR / spec['dir']
        lab_dir.mkdir(parents=True, exist_ok=True)

        artifact_links = sync_lab_artifacts(lab_dir, num, lab)

        doc = DocxBuilder()
        doc.paragraph('Adenly · Курс «Управление ИТ-проектами» (2026/2027)', bold=True, color='6E668A', size_half=18, after=40)
        append_lab_to_doc(doc, lab, heading_style='Title')
        doc.write(lab_dir / spec['docx'])

        (lab_dir / 'README.md').write_text(render_lab_markdown(lab, labs, artifact_links), encoding='utf-8')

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
