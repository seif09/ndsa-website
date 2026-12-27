import json
from datetime import date
from html import escape
from string import Template
from urllib.parse import urlsplit

from publisher import ADMIN, ROOT, apply

STORE = ADMIN / 'admissions.json'
STAGES = ('Kindergarten', 'Grundschule', 'Mittelstufe', 'Oberstufe', 'Starter Plus')
STARTER_PLUS = STAGES[-1]


def load():
    state = json.loads(STORE.read_text(encoding='utf-8'))
    for record in state['admissions']:
        legacy_open = record.pop('open', False)
        record.setdefault('forceClosed', bool(record['start'] and not legacy_open))
    return state


def fields(record, limits):
    if not isinstance(record, dict):
        raise ValueError('Ungültige Eingabe.')
    result = {}
    for name, limit in limits.items():
        value = record.get(name)
        if not isinstance(value, str) or len(value) > limit:
            raise ValueError(f'Ungültige Eingabe für {name}.')
        result[name] = value.strip()
    return result


def clean_record(record, stage):
    clean = fields(record, {'start': 10, 'end': 10, 'interview': 240, 'url': 2048})
    force_closed = record.get('forceClosed')
    if not isinstance(force_closed, bool):
        raise ValueError(f'{stage} - Bitte wählen Sie einen Bewerbungsmodus.')
    start, end = clean['start'], clean['end']
    open_ended = stage == STARTER_PLUS
    if start and (end or open_ended) and not force_closed and not (clean['interview'] and clean['url']):
        raise ValueError(f'{stage} - Bitte geben Sie Gespräch / Einstufung und Bewerbungslink ein.')
    if start or end:
        try:
            valid_start = date.fromisoformat(start).isoformat() == start
            valid_end = (date.fromisoformat(end).isoformat() == end and start <= end) if end else open_ended
            if not (valid_start and valid_end):
                raise ValueError()
        except ValueError:
            raise ValueError(f'{stage} – Bitte geben Sie einen gültigen Zeitraum mit Beginn und Ende ein.') from None
    if clean['url']:
        try:
            url = urlsplit(clean['url'])
            valid = url.scheme == 'https' and url.hostname and not any(char.isspace() for char in clean['url'])
        except ValueError:
            valid = False
        if not valid:
            raise ValueError(f'{stage} – Bitte geben Sie einen gültigen HTTPS-Bewerbungslink ein.')
    return {**clean, 'forceClosed': force_closed}


def period(record):
    if not record['start']:
        return 'Wird noch bekannt gegeben'
    times = [f'<time datetime="{value}">{date.fromisoformat(value):%d.%m.%Y}</time>'
             for value in (record['start'], record['end']) if value]
    return ' - '.join(times) if record['end'] else f'Ab {times[0]}'


def link(record, label, css=''):
    return f'<a{css} href="{escape(record["url"])}" target="_blank" rel="noopener noreferrer">{escape(label)} ↗</a>'


def scheduled_link(record, label, css=''):
    if record['forceClosed'] or not record['start'] or not record['url']:
        return ''
    return (f'<template data-admission-start="{record["start"]}" data-admission-end="{record["end"]}">'
            f'{link(record, label, css)}</template>')


def application_action(record, label):
    return (f'<button class="button" type="button" data-admission-disabled disabled>{escape(label)}</button>'
              '<div class="admissions-note" data-admission-status>Bewerbung geschlossen</div>'
            + scheduled_link(record, label, ' class="button"'))


def row(stage, record):
    action = application_action(record, 'Jetzt bewerben')
    interview = escape(record['interview']) or 'Wird noch bekannt gegeben'
    if stage == STARTER_PLUS:
        interview = (f'<strong>Klasse 3 und 4</strong><br>{interview}<br>'
                     '<a href="starter-plus.html">Mehr zu Starter Plus</a>')
    return (f'<tr><th scope="row">{stage}</th><td>{period(record)}</td>'
            f'<td>{interview}</td><td>{action}</td></tr>')


def render_banner(banner, records):
    if not banner['visible']:
        return ''
    record = records[banner['stage']]
    details = [escape(banner['message']), period(record)]
    details.append('<a href="anmeldung.html#fristen">Alle Infos</a>')
    template = Template((ADMIN / 'admissions-banner.html').read_text(encoding='utf-8'))
    return template.substitute(title=escape(banner['title']), details=' · '.join(filter(None, details)),
                               button=scheduled_link(record, banner['button'])).strip()


def replace_section(source, name, content):
    start = f'<!-- anmeldung:{name}:start -->'
    end = f'<!-- anmeldung:{name}:end -->'
    before, marker, remaining = source.partition(start)
    if not marker or end not in remaining:
        raise ValueError('Die Markierungen für die Anmeldung fehlen.')
    return f'{before}{start}\n{content}\n{end}{remaining.split(end, 1)[1]}'


def change(payload):
    records = payload.get('admissions')
    if not isinstance(records, list) or len(records) != len(STAGES):
        raise ValueError('Die Schulstufen fehlen.')
    records = [clean_record(record, stage) for stage, record in zip(STAGES, records)]
    raw = payload.get('banner')
    banner = fields(raw, {'title': 100, 'message': 180, 'button': 45})
    stage = raw.get('stage')
    visible = raw.get('visible')
    if type(stage) is not int or not 0 <= stage < len(STAGES) - 1 or not isinstance(visible, bool):
        raise ValueError('Bitte wählen Sie eine Schulstufe und die Sichtbarkeit für den Hinweis.')
    if visible and (not banner['title'] or (records[stage]['start'] and not records[stage]['forceClosed'] and not banner['button'])):
        raise ValueError('Bitte ergänzen Sie die Überschrift und bei automatischer Öffnung den Buttontext.')
    banner.update(stage=stage, visible=visible)

    home = ROOT / 'index.html'
    page = ROOT / 'anmeldung.html'
    home_content = replace_section(home.read_text(encoding='utf-8'), 'banner', render_banner(banner, records))
    stages_and_records = list(zip(STAGES, records))
    table_rows = [stages_and_records[0], stages_and_records[-1], *stages_and_records[1:-1]]
    page_content = replace_section(page.read_text(encoding='utf-8'), 'rows',
                                   '\n'.join(row(stage, record) for stage, record in table_rows))
    starter = records[-1]
    starter_page = ROOT / 'starter-plus.html'
    starter_content = replace_section(starter_page.read_text(encoding='utf-8'), 'starter-plus-action',
                                   f'<p><strong>Bewerbung</strong> · {period(starter)}</p>\n'
                                   f'<div>{application_action(starter, "Für Starter Plus bewerben")}</div>')
    state = {'admissions': records, 'banner': banner}
    apply({home: home_content.encode(), page: page_content.encode(), starter_page: starter_content.encode(),
           STORE: (json.dumps(state, ensure_ascii=False, indent=2) + '\n').encode()})
    return state

