(() => {
  const { stages, categories, isPreview, node } = window.ndsaStaff;
  if (!isPreview) return;

  const feedback = document.querySelector('#feedback');
  const admissions = document.querySelector('#admissions-form');
  const posts = document.querySelector('#post-form');
  const picker = document.querySelector('#post-picker');
  const unpublish = document.querySelector('#unpublish');
  const preview = document.querySelector('#post-preview');

  function report(message) {
    feedback.textContent = message;
    feedback.scrollIntoView({ block: 'nearest' });
  }

  document.querySelector('#unavailable').hidden = true;
  document.querySelector('#editor').hidden = false;
  const panelButtons = document.querySelectorAll('[data-panel]');
  for (const button of panelButtons) {
    button.addEventListener('click', () => {
      feedback.textContent = '';
      for (const control of panelButtons) {
        const active = control === button;
        control.setAttribute('aria-pressed', active);
        document.getElementById(control.dataset.panel).hidden = !active;
      }
    });
  }

  const fields = [
    ['start', 'Beginn', 'date'], ['end', 'Ende', 'date'],
    ['interview', 'Gespräch / Einstufung', 'text'], ['url', 'Bewerbungslink (HTTPS)', 'url']
  ];
  const bannerFields = ['title', 'message', 'button'];
  const stageSelect = admissions.elements.stage;
  const visibility = admissions.elements.visible;
  const bannerFieldsGroup = document.querySelector('#banner-fields');

  function updateVisibility() {
    bannerFieldsGroup.hidden = !visibility.checked;
  }

  for (const [index, stage] of stages.entries()) {
    if (stage !== 'Starter Plus') {
      stageSelect.add(new Option(stage, String(index)));
    }
    const group = node('fieldset');
    group.append(node('legend', stage));
    if (stage === 'Starter Plus') {
      group.append(node('p', 'Ohne Enddatum bleibt die Bewerbung ab Beginn geöffnet, bis Sie sie vorzeitig schließen.'));
    }
    const statusLabel = node('label', 'Bewerbungsmodus');
    const status = node('select', '', { name: 'mode' + index });
    status.add(new Option('Automatisch nach Zeitraum', 'scheduled'));
    status.add(new Option('Manuell geschlossen', 'closed'));
    statusLabel.append(status);
    group.append(statusLabel);
    for (const [name, label, type] of fields) {
      const wrapper = node('label', label);
      wrapper.append(node('input', '', { name: name + index, type, maxlength: name === 'url' ? 2048 : 240 }));
      group.append(wrapper);
    }
    document.querySelector('#admission-records').append(group);
  }

  visibility.addEventListener('change', updateVisibility);
  admissions.inert = true;
  request({}, 'admissions').then(data => {
    for (const [index, record] of data.admissions.entries()) {
      admissions.elements['mode' + index].value = record.forceClosed ? 'closed' : 'scheduled';
      for (const [name] of fields) admissions.elements[name + index].value = record[name];
    }
    for (const name of bannerFields) admissions.elements[name].value = data.banner[name];
    stageSelect.value = data.banner.stage;
    visibility.checked = data.banner.visible;
    updateVisibility();
    admissions.inert = false;
  }).catch(() => report('Die Einstellungen für die Anmeldung konnten nicht geladen werden.'));

  admissions.addEventListener('submit', async event => {
    event.preventDefault();
    const values = new FormData(admissions);
    const records = stages.map((_, index) => ({
      ...Object.fromEntries(fields.map(([name]) => [name, values.get(name + index).trim()])),
      forceClosed: values.get('mode' + index) === 'closed'
    }));
    const banner = {
      ...Object.fromEntries(bannerFields.map(name => [name, values.get(name).trim()])),
      stage: Number(stageSelect.value),
      visible: visibility.checked
    };
    admissions.inert = true;
    try {
      await request({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ admissions: records, banner })
      }, 'admissions');
      report('Gespeichert. Prüfen Sie die Vorschau und laden Sie index.html und anmeldung.html zu SiteGround hoch.');
    } catch (error) {
      report(error.message);
    } finally {
      admissions.inert = false;
    }
  });

  const deletePost = document.querySelector('#delete-post');
  const statusLabels = { published: 'Veröffentlicht', draft: 'Entwurf', inactive: 'Deaktiviert' };
  const postFields = ['title', 'date', 'category', 'summary', 'text', 'alt'];
  let records = [];

  for (const category of categories) posts.elements.category.add(new Option(category));

  function selectedPost() {
    return records.find(post => post.slug === picker.value);
  }

  function loadPost() {
    const selected = selectedPost();
    posts.reset();
    for (const name of postFields) {
      if (selected) posts.elements[name].value = selected[name];
    }
    unpublish.hidden = selected?.status !== 'published';
    deletePost.hidden = !selected;
    preview.hidden = true;
  }

  function refreshList(data, slug = '') {
    records = data.posts;
    picker.replaceChildren(new Option('Neuer Beitrag', ''));
    for (const post of records) {
      picker.add(new Option(post.title + ' (' + statusLabels[post.status] + ')', post.slug));
    }
    picker.value = slug;
    loadPost();
    document.querySelector('#public-files').textContent =
      'Laden Sie schulleben.html, index.html und die öffentlichen Beitragsdateien aus dem Website-Ordner hoch.';
    const removed = document.querySelector('#removed-files');
    removed.hidden = !data.deleted.length;
    removed.textContent = 'In SiteGround separat löschen, falls vorhanden: ' +
      data.deleted.map(slug => 'schulleben-' + slug + '.html').join(', ');
  }

  async function request(options, resource = 'posts') {
    const response = await fetch('/admin/api/' + resource, options);
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Die Dateien konnten nicht aktualisiert werden.');
    return body;
  }

  picker.addEventListener('change', loadPost);
  picker.disabled = true;
  posts.inert = true;
  request().then(data => {
    refreshList(data);
    picker.disabled = false;
    posts.inert = false;
  }).catch(() => report('Die Beitragsdatei konnte nicht geladen werden.'));

  async function savePost(action, fields = {}) {
    const slug = picker.value;
    picker.disabled = true;
    posts.inert = true;
    try {
      const data = await request({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, action, slug })
      });
      const saved = slug ? data.posts.find(post => post.slug === slug) : data.posts.at(-1);
      refreshList(data, saved?.slug);
      const messages = {
        publish: 'Veröffentlicht. Beitragsseite, Startseite und Schulleben wurden lokal aktualisiert.',
        draft: 'Entwurf gespeichert. Der Beitrag erscheint nicht in den Übersichten.',
        deactivate: 'Deaktiviert. Die Beitragsseite bleibt unter ihrem direkten Link erreichbar.',
        delete: 'Beitrag lokal gelöscht. Prüfen Sie unten, ob eine Datei in SiteGround entfernt werden muss.'
      };
      report(messages[action]);
      if (action === 'publish') {
        feedback.append(' ', node('a', 'Beitragsseite öffnen ↗', {
          href: '/schulleben-' + saved.slug + '.html', target: '_blank', rel: 'noopener'
        }));
      }
    } catch (error) {
      report(error.message);
    } finally {
      posts.inert = false;
      picker.disabled = false;
    }
  }

  async function readDraft() {
    const values = new FormData(posts);
    const draft = Object.fromEntries(postFields.map(name => [name, values.get(name).trim()]));
    if (!draft.title || !draft.summary || !draft.text) {
      throw new Error('Bitte Titel, Kurztext und Beitragstext eingeben.');
    }
    const file = values.get('photo');
    draft.photo = values.has('removePhoto') ? '' : selectedPost()?.photo || '';
    if (file.size && !values.has('removePhoto')) {
      if (file.size > 1_000_000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        throw new Error('Bitte wählen Sie ein JPG-, PNG- oder WebP-Foto mit maximal 1 MB.');
      }
      draft.photo = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Das Foto konnte nicht gelesen werden.'));
        reader.readAsDataURL(file);
      });
    }
    if (draft.photo && !draft.alt) {
      throw new Error('Bitte beschreiben Sie das Foto im Feld Alternativtext.');
    }
    return draft;
  }

  function showPreview(draft) {
    const article = node('article');
    article.append(node('p', draft.category + ' · ' + draft.date, { class: 'eyebrow' }),
      node('h3', draft.title), node('p', draft.summary));
    if (draft.photo) article.append(node('img', '', { src: draft.photo, alt: draft.alt }));
    article.append(...draft.text.split(/\n+/).map(line => node('p', line)));
    document.querySelector('#preview-card').replaceChildren(article);
    preview.hidden = false;
    document.querySelector('#preview-title').focus();
  }

  posts.addEventListener('submit', async event => {
    event.preventDefault();
    const action = event.submitter?.value || 'preview';
    if (action === 'draft' && selectedPost()?.status === 'published' &&
        !confirm('Der Beitrag wird aus den Übersichten entfernt. Die Beitragsseite bleibt bestehen. Fortfahren?')) return;
    try {
      const pending = readDraft();
      posts.inert = true;
      picker.disabled = true;
      const draft = await pending;
      if (action === 'preview') showPreview(draft);
      else await savePost(action, draft);
    } catch (error) {
      report(error.message);
    } finally {
      posts.inert = false;
      picker.disabled = false;
    }
  });

  unpublish.addEventListener('click', () => savePost('deactivate'));
  deletePost.addEventListener('click', () => {
    if (confirm('Beitrag und vorhandene Beitragsseite endgültig löschen?')) savePost('delete');
  });
})();
