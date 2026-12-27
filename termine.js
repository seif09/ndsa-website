(() => {
  // Use ISO dates. The optional end date is inclusive.
  const events = [
    {
      start: '2027-01-21',
      title: 'Informationstag zu Starter Plus',
      details: '17:00 Uhr · Aula der NDSA',
      href: 'starter-plus.html#informationstag'
    }
  ].sort((a, b) => a.start.localeCompare(b.start));

  const cairo = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const monthLabel = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'UTC', month: 'long', year: 'numeric'
  });
  const dayLabel = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
  const shortMonth = new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', month: 'short' });
  const toDate = value => new Date(value + 'T00:00:00Z');
  const iso = date => date.toISOString().slice(0, 10);
  const monthStart = value => toDate(value.slice(0, 7) + '-01');

  function todayInCairo() {
    const { year, month, day } = Object.fromEntries(
      cairo.formatToParts(new Date()).map(({ type, value }) => [type, value])
    );
    return `${year}-${month}-${day}`;
  }

  function element(tag, className, label) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = label ?? '';
    return node;
  }

  function dateTile(value) {
    const date = toDate(value);
    const tile = element('time', 'event-date');
    tile.dateTime = value;
    tile.append(
      element('strong', '', value.slice(-2)),
      element('span', '', shortMonth.format(date).replace('.', ''))
    );
    return tile;
  }

  function showEvents(list, entries, emptyMessage, headingTag) {
    if (!entries.length) {
      list.replaceChildren(element('p', 'events-empty', emptyMessage));
      return;
    }
    const rows = element('ul', 'event-list');
    for (const event of entries) {
      const row = element('li', 'event-row');
      const dates = element('div', 'event-dates');
      dates.append(dateTile(event.start));
      if (event.end && event.end !== event.start) {
        dates.append(element('span', 'event-date-dash', '–'), dateTile(event.end));
      }
      const copy = element('div', 'event-copy');
      const heading = element(headingTag, 'event-title');
      const link = element('a', '', event.title);
      link.href = event.href;
      heading.append(link);
      copy.append(heading);
      if (event.details) copy.append(element('p', 'event-details', event.details));
      row.append(dates, copy);
      rows.append(row);
    }
    list.replaceChildren(rows);
  }

  const upcoming = document.querySelector('[data-upcoming-events] [data-event-list]');
  if (upcoming) {
    const today = todayInCairo();
    showEvents(upcoming, events.filter(event => (event.end ?? event.start) >= today).slice(0, 3),
      'Derzeit sind keine kommenden Termine veröffentlicht.', 'h3');
  }

  const calendar = document.querySelector('[data-calendar]');
  if (!calendar) return;
  const controls = calendar.querySelector('[data-calendar-controls]');
  const grid = calendar.querySelector('table');
  const agenda = calendar.querySelector('#calendar-agenda');
  const title = calendar.querySelector('#calendar-month');
  const agendaTitle = calendar.querySelector('[data-agenda-title]');
  const list = calendar.querySelector('[data-event-list]');
  const clearDay = calendar.querySelector('[data-clear-day]');
  const viewButtons = [...calendar.querySelectorAll('[data-view]')];
  let month = monthStart(todayInCairo());
  let selectedDay = null;
  let view = window.matchMedia('(max-width: 40rem)').matches ? 'agenda' : 'month';

  function render(focusDay = false) {
    const today = todayInCairo();
    const year = month.getUTCFullYear();
    const monthNumber = month.getUTCMonth();
    const lastDay = new Date(Date.UTC(year, monthNumber + 1, 0)).getUTCDate();
    const offset = (month.getUTCDay() + 6) % 7;
    const monthEvents = events.filter(event =>
      event.start <= iso(new Date(Date.UTC(year, monthNumber, lastDay))) &&
      (event.end ?? event.start) >= iso(month));
    title.textContent = monthLabel.format(month);
    grid.hidden = view !== 'month';
    for (const button of viewButtons) button.setAttribute('aria-pressed', button.dataset.view === view);

    const body = grid.tBodies[0];
    body.replaceChildren();
    for (let i = 0; i < Math.ceil((offset + lastDay) / 7) * 7; i++) {
      if (i % 7 === 0) body.insertRow();
      const cell = body.rows[body.rows.length - 1].insertCell();
      const day = i - offset + 1;
      if (day < 1 || day > lastDay) continue;
      const date = new Date(Date.UTC(year, monthNumber, day));
      const value = iso(date);
      const hasEvents = monthEvents.some(event => event.start <= value && (event.end ?? event.start) >= value);
      const button = element('button', hasEvents ? 'calendar-day has-events' : 'calendar-day', day);
      button.type = 'button';
      button.setAttribute('aria-label', dayLabel.format(date) + (hasEvents ? ', mit Terminen' : ''));
      button.setAttribute('aria-pressed', value === selectedDay);
      if (value === today) button.setAttribute('aria-current', 'date');
      button.addEventListener('click', () => {
        selectedDay = value;
        render(true);
      });
      cell.append(button);
      if (focusDay && value === selectedDay) button.focus();
    }

    clearDay.hidden = !selectedDay;
    agendaTitle.textContent = selectedDay ? dayLabel.format(toDate(selectedDay)) : 'Termine im Monat';
    const visibleEvents = selectedDay ? monthEvents.filter(event =>
      event.start <= selectedDay && (event.end ?? event.start) >= selectedDay) : monthEvents;
    showEvents(list, visibleEvents, selectedDay
      ? 'Für diesen Tag sind keine Termine veröffentlicht.'
      : 'Für diesen Monat sind keine Termine veröffentlicht.', 'h4');
  }

  for (const button of calendar.querySelectorAll('[data-month-step]')) {
    button.addEventListener('click', () => {
      month.setUTCMonth(month.getUTCMonth() + Number(button.dataset.monthStep));
      selectedDay = null;
      render();
    });
  }
  calendar.querySelector('[data-calendar-today]').addEventListener('click', () => {
    month = monthStart(todayInCairo());
    selectedDay = null;
    render();
  });
  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      view = button.dataset.view;
      selectedDay = null;
      render();
    });
  }
  clearDay.addEventListener('click', () => {
    selectedDay = null;
    render();
    viewButtons.find(button => button.dataset.view === view).focus();
  });

  controls.hidden = false;
  agenda.hidden = false;
  render();
})();
