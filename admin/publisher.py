import base64
import binascii
import html
import json
import os
import re
import unicodedata
from datetime import date
from pathlib import Path
from string import Template
from tempfile import NamedTemporaryFile

ADMIN = Path(__file__).resolve().parent
ROOT = ADMIN.parent
STORE = ADMIN / 'posts.json'
CATEGORIES = ('Veranstaltungen', 'Projekte', 'Ausflüge', 'Erfolge')
MONTHS = ('Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August',
          'September', 'Oktober', 'November', 'Dezember')
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')
PHOTO = re.compile(r'data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)')


def load():
    return json.loads(STORE.read_text(encoding='utf-8'))


def school_year(value):
    start = value.year if value.month >= 8 else value.year - 1
    return f'{start}/{(start + 1) % 100:02}'


def display_date(value):
    return f'{value.day}. {MONTHS[value.month - 1]} {value.year}'


def article_path(slug):
    if not SLUG.fullmatch(slug):
        raise ValueError('Ungültiger Dateiname.')
    return ROOT / f'schulleben-{slug}.html'


def render_card(post):
    value = date.fromisoformat(post['date'])
    title = html.escape(post['title'])
    category = html.escape(post['category'])
    photo = ''
    if post.get('photo'):
        src = html.escape(post['photo'])
        alt = html.escape(post.get('alt', ''))
        photo = f'  <img class="post-card-photo" src="{src}" alt="{alt}" loading="lazy">\n'
    return f'''<article class="post-card" data-category="{category}" data-year="{school_year(value)}">
{photo}  <div class="post-card-copy">
    <p class="post-card-category">{category}</p>
    <time class="post-card-date" datetime="{value}">{display_date(value)}</time>
    <h3><a href="{article_path(post['slug']).name}">{title}</a></h3>
  </div>
</article>'''


def render_article(post):
    template = Template((ADMIN / 'article-template.html').read_text(encoding='utf-8'))
    value = date.fromisoformat(post['date'])
    photo = ''
    if post['photo']:
        src = html.escape(post['photo'])
        alt = html.escape(post['alt'])
        photo = f'<img src="{src}" alt="{alt}" style="max-width:100%;height:auto">'
        if post['alt'].startswith('Symbolbild:'):
            photo = f'<figure>{photo}<figcaption>Symbolbild</figcaption></figure>'
    body = '\n      '.join(f'<p>{html.escape(line.strip())}</p>'
                            for line in post['text'].splitlines() if line.strip())
    summary = html.escape(post['summary'])
    if post['summary'] not in post['text'].splitlines():
        body = f'<p><strong>{summary}</strong></p>\n      {body}'
    if post.get('press_links'):
        links = '\n'.join(
            f'<li><a href="{html.escape(url)}">{html.escape(label)}</a></li>'
            for label, url in post['press_links'].items()
        )
        body += f'\n      <h2>Presseberichte zum Umweltcamp</h2>\n      <ul>{links}</ul>'
    return template.substitute(title=html.escape(post['title']), category=html.escape(post['category']),
                               year=school_year(value), date=value, display_date=display_date(value),
                               photo=photo, body=body)


def update_section(source, name, replacement):
    start = f'<!-- schulleben:{name}:start -->'
    end = f'<!-- schulleben:{name}:end -->'
    before, marker, rest = source.partition(start)
    if not marker or end not in rest:
        raise ValueError(f'Die Markierung für {name} fehlt.')
    return f'{before}{start}\n{replacement}\n{end}{rest.split(end, 1)[1]}'


def listing_files(state):
    published = sorted((post for post in state['posts'] if post['status'] == 'published'),
                       key=lambda post: post['date'], reverse=True)
    cards = [render_card(post) for post in published]
    years = sorted({school_year(date.fromisoformat(post['date'])) for post in published}, reverse=True)
    options = '\n'.join(f'      <option>{year}</option>' for year in years)
    archive = ROOT / 'schulleben.html'
    home = ROOT / 'index.html'
    archive_content = update_section(archive.read_text(encoding='utf-8'), 'archive', '\n'.join(cards))
    archive_content = update_section(archive_content, 'years', options)
    home_content = update_section(home.read_text(encoding='utf-8'), 'home',
                                  '\n'.join(cards[:3]) or '<p>Derzeit sind keine Beiträge veröffentlicht.</p>')
    return {archive: archive_content.encode(), home: home_content.encode()}


def put(path, content):
    if content is None:
        path.unlink(missing_ok=True)
        return
    with NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        name = Path(temp.name)
        temp.write(content)
    try:
        os.replace(name, path)
    finally:
        name.unlink(missing_ok=True)


def apply(changes):
    previous = {path: path.read_bytes() if path.exists() else None for path in changes}
    completed = []
    try:
        for path, content in changes.items():
            put(path, content)
            completed.append(path)
    except OSError:
        for path in reversed(completed):
            put(path, previous[path])
        raise


def clean_fields(payload):
    limits = {'title': 120, 'date': 10, 'category': 30, 'summary': 200,
              'text': 6000, 'alt': 200, 'photo': 1_340_000}
    fields = {}
    for name, limit in limits.items():
        value = payload.get(name, '')
        if not isinstance(value, str) or len(value) > limit:
            raise ValueError(f'Ungültige Eingabe für {name}.')
        fields[name] = value.strip()
    if not all(fields[name] for name in ('title', 'date', 'summary', 'text')):
        raise ValueError('Bitte Titel, Datum, Kurztext und Beitragstext ausfüllen.')
    if fields['category'] not in CATEGORIES:
        raise ValueError('Bitte eine vorhandene Kategorie auswählen.')
    try:
        fields['date'] = date.fromisoformat(fields['date']).isoformat()
    except ValueError:
        raise ValueError('Bitte ein gültiges Datum eingeben.') from None
    if fields['photo']:
        match = PHOTO.fullmatch(fields['photo'])
        if not match or not fields['alt']:
            raise ValueError('Bitte ein JPG-, PNG- oder WebP-Foto mit Alternativtext angeben.')
        try:
            photo = base64.b64decode(match[2], validate=True)
        except binascii.Error:
            raise ValueError('Das Foto konnte nicht gelesen werden.') from None
        if len(photo) > 1_000_000:
            raise ValueError('Das Foto darf höchstens 1 MB groß sein.')
    return fields


def new_slug(title, state):
    ascii_title = unicodedata.normalize('NFKD', title.lower()).encode('ascii', 'ignore').decode()
    base = re.sub(r'[^a-z0-9]+', '-', ascii_title).strip('-')[:65].rstrip('-') or 'beitrag'
    reserved = {post['slug'] for post in state['posts']}
    reserved.update(state['deleted'])
    slug = base
    suffix = 2
    while slug in reserved or article_path(slug).exists():
        slug = f'{base}-{suffix}'
        suffix += 1
    return slug


def change(payload):
    state = load()
    action = payload.get('action')
    slug = payload.get('slug')
    previous = next((post for post in state['posts'] if post['slug'] == slug), None)
    if slug and previous is None:
        raise ValueError('Der Beitrag wurde bereits entfernt. Bitte die Seite neu laden.')
    changes = {}
    if action in ('publish', 'draft'):
        fields = clean_fields(payload)
        slug = slug or new_slug(fields['title'], state)
        post = {**fields, 'slug': slug, 'status': 'published' if action == 'publish' else 'draft'}
        if previous:
            if 'press_links' in previous:
                post['press_links'] = previous['press_links']
            state['posts'].remove(previous)
        state['posts'].append(post)
        if action == 'publish':
            changes[article_path(slug)] = render_article(post).encode()
    elif action == 'deactivate' and previous and previous['status'] == 'published':
        previous['status'] = 'inactive'
    elif action == 'delete' and previous:
        path = article_path(slug)
        if path.exists():
            changes[path] = None
            state['deleted'].append(slug)
        state['posts'].remove(previous)
    else:
        raise ValueError('Diese Aktion ist für den Beitrag nicht verfügbar.')
    changes.update(listing_files(state))
    changes[STORE] = (json.dumps(state, ensure_ascii=False, indent=2) + '\n').encode()
    apply(changes)
    return state

